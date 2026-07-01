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

  // "Align": place *every* person at once in one organized, connected view.
  // Generations stack in flat rows (ancestors up, descendants down); within a
  // row, people are ordered to keep families together and reduce crossings.
  // Returns all ids, now active. The camera is fit to the result by the caller.
  layoutAll() {
    this.reset();
    const model = this.model;
    const ids = model.all().map((p) => p.id);
    if (!ids.length) return [];

    // 1) Assign a generation to every person by breadth-first propagation:
    //    parents sit one row up, children one row down, spouses on the same row.
    const gen = new Map();
    const seed = (start) => {
      const queue = [start];
      gen.set(start, gen.get(start) || 0);
      while (queue.length) {
        const id = queue.shift();
        const g = gen.get(id);
        const rel = model.relativesOf(id);
        const push = (nid, ng) => {
          if (!gen.has(nid)) {
            gen.set(nid, ng);
            queue.push(nid);
          }
        };
        rel.parents.forEach((p) => push(p, g - 1));
        rel.children.forEach((c) => push(c, g + 1));
        rel.spouses.forEach((s) => push(s, g));
      }
    };
    const root = model.has(this.rootId) ? this.rootId : ids[0];
    gen.set(root, 0);
    seed(root);
    // Any people not reachable from the root get seeded into their own island.
    for (const id of ids) if (!gen.has(id)) { gen.set(id, 0); seed(id); }

    // 2) Group ids into generation rows.
    const rows = new Map(); // gen -> [ids]
    for (const id of ids) {
      const g = gen.get(id);
      if (!rows.has(g)) rows.set(g, []);
      rows.get(g).push(id);
    }
    const gens = [...rows.keys()].sort((a, b) => a - b);

    // 3) Seed a family-clustered order with a DFS (spouses, then children,
    //    then parents), so nuclear families start adjacent within their rows.
    const orderIndex = new Map();
    const visited = new Set();
    let counter = 0;
    const dfs = (id) => {
      if (visited.has(id)) return;
      visited.add(id);
      orderIndex.set(id, counter++);
      const rel = model.relativesOf(id);
      [...rel.spouses, ...rel.children, ...rel.parents].forEach(dfs);
    };
    dfs(root);
    ids.forEach((id) => dfs(id));
    for (const g of gens) rows.get(g).sort((a, b) => orderIndex.get(a) - orderIndex.get(b));

    // 4) A few barycenter sweeps: order each row by the mean position of its
    //    neighbours in the adjacent row, alternating direction — light-weight
    //    crossing reduction that keeps parents above their children.
    const positionsInRow = () => {
      const m = new Map();
      for (const g of gens) rows.get(g).forEach((id, i) => m.set(id, i));
      return m;
    };
    for (let sweep = 0; sweep < 4; sweep++) {
      const pos = positionsInRow();
      const down = sweep % 2 === 0;
      const order = down ? gens : [...gens].reverse();
      for (const g of order) {
        const adj = down ? g - 1 : g + 1;
        const bary = (id) => {
          const rel = model.relativesOf(id);
          const neigh = (down ? rel.parents : rel.children).filter((n) => gen.get(n) === adj);
          const idx = neigh.map((n) => pos.get(n)).filter((v) => v != null);
          return idx.length ? idx.reduce((s, v) => s + v, 0) / idx.length : pos.get(id);
        };
        rows.get(g).sort((a, b) => bary(a) - bary(b));
      }
    }

    // 5) Lay out: even columns within each row, rows stacked by generation.
    const COL = CONFIG.alignColStep;
    const ROW = CONFIG.alignRowStep;
    for (const g of gens) {
      const row = rows.get(g);
      const n = row.length;
      row.forEach((id, i) => {
        this.positions.set(id, new THREE.Vector3((i - (n - 1) / 2) * COL, -g * ROW, 0));
        this.gen.set(id, g);
        this.angle.set(id, 0);
        this.active.add(id);
      });
    }
    return ids;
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
