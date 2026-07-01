// LayoutEngine: deterministic 3D placement of people, generation by generation.
// Generations stack along Y (ancestors up, descendants down); each generation
// spreads on a ring in the XZ plane. Positions are computed once per node and
// cached, so lazy expansion grows the tree outward without ever reshuffling.
import * as THREE from 'three';
import { CONFIG, hash } from '../config.js';

const HEIGHT_STEP = 17; // vertical distance between generations

export class LayoutEngine {
  constructor(model) {
    this.model = model;
    this.reset();
  }

  reset(rootId) {
    this.positions = new Map(); // id -> Vector3
    this.gen = new Map(); // id -> generation (0 = root, negatives = ancestors)
    this.angle = new Map(); // id -> ring angle
    this.active = new Set(); // materialized ids
    this.rootId = rootId || this.model.rootId;
  }

  placeRoot() {
    const id = this.rootId;
    this.positions.set(id, new THREE.Vector3(0, 0, 0));
    this.gen.set(id, 0);
    this.angle.set(id, (hash(id) % 360) * (Math.PI / 180));
    this.active.add(id);
    return id;
  }

  positionOf(id) {
    return this.positions.get(id);
  }

  isActive(id) {
    return this.active.has(id);
  }

  // Materialize a person's immediate relatives. Returns newly-activated ids.
  expand(id) {
    if (!this.active.has(id)) return [];
    const g = this.gen.get(id) || 0;
    const srcAngle = this.angle.get(id) ?? (hash(id) % 360) * (Math.PI / 180);
    const rel = this.model.relativesOf(id);

    // Group new relatives by their destination generation/ring.
    const groups = [
      { ids: rel.parents.filter((x) => !this.active.has(x)), gen: g - 1 },
      { ids: rel.spouses.filter((x) => !this.active.has(x)), gen: g },
      { ids: rel.children.filter((x) => !this.active.has(x)), gen: g + 1 },
    ];

    const added = [];
    const isRoot = g === 0 && id === this.rootId && this.active.size <= 3;

    for (const grp of groups) {
      const n = grp.ids.length;
      grp.ids.forEach((rid, i) => {
        const ag = grp.gen;
        const radius = CONFIG.shellRadius + Math.abs(ag) * CONFIG.shellStep;
        // Cluster near the source angle; root fans relatives around the circle.
        let a;
        if (isRoot) {
          a = srcAngle + (i / Math.max(1, n)) * Math.PI * 2;
        } else {
          const gap = 0.85 / (Math.abs(ag) + 1);
          a = srcAngle + (i - (n - 1) / 2) * gap;
        }
        // Deterministic jitter so the ring feels organic, never mechanical.
        const j = hash(rid);
        a += (((j % 100) / 100) - 0.5) * 0.18;
        const zj = (((j >> 8) % 100) / 100 - 0.5) * CONFIG.zJitter;

        const pos = new THREE.Vector3(
          Math.cos(a) * radius,
          -ag * HEIGHT_STEP + zj,
          Math.sin(a) * radius
        );
        this.positions.set(rid, pos);
        this.gen.set(rid, ag);
        this.angle.set(rid, a);
        this.active.add(rid);
        added.push(rid);
      });
    }
    return added;
  }

  // All edges among currently-active people (both endpoints active), typed.
  activeEdges() {
    const edges = [];
    const seen = new Set();
    const add = (a, b, type) => {
      const key = a < b ? `${a}|${b}` : `${b}|${a}`;
      if (seen.has(key)) return;
      seen.add(key);
      edges.push({ a, b, type });
    };
    for (const id of this.active) {
      const rel = this.model.relativesOf(id);
      rel.children.forEach((c) => this.active.has(c) && add(id, c, 'parent'));
      rel.spouses.forEach((s) => this.active.has(s) && add(id, s, 'spouse'));
    }
    return edges;
  }
}
