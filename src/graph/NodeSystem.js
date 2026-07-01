// NodeSystem: one camera-facing photograph per active person. Prints are drawn
// procedurally (sepia placeholder) and swapped to the real photo when a person
// has an image URL. Each print sits at a slight, fixed tilt like a scattered
// stack of family pictures; new ones fade in, the selected one straightens.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { printCanvas } from './portrait.js';
import { hash } from '../config.js';

const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const TEX_W = 300;
const TEX_H = 384; // 1.28 portrait aspect

export class NodeSystem {
  constructor(scene, model, layout) {
    this.scene = scene;
    this.model = model;
    this.layout = layout;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.nodes = new Map(); // id -> { sprite, wBase, hBase, tilt, spawn, hover }
    this._loadQueue = [];
    this._loading = 0;
    this.selectedId = null;
  }

  isBW(p) {
    return (p.born && p.born.year && p.born.year < 1960) || false;
  }

  materialize(ids) {
    for (const id of ids) {
      if (this.nodes.has(id)) continue;
      const p = this.model.get(id);
      if (!p) continue;
      const sprite = this._makeSprite(p);
      sprite.position.copy(this.layout.positionOf(id));
      sprite.userData.personId = id;
      sprite.renderOrder = 2; // always above the connecting threads
      const isRoot = this.layout.gen.get(id) === 0;
      const wBase = CONFIG.nodeScale * (isRoot ? 1.28 : 1);
      const hBase = wBase * (TEX_H / TEX_W);
      // Deterministic gentle tilt, like photos laid on a table.
      const tilt = (((hash(id) % 100) / 100) - 0.5) * 0.14;
      sprite.material.rotation = tilt;
      sprite.scale.set(0.01, 0.01, 1);
      this.group.add(sprite);
      this.nodes.set(id, { sprite, wBase, hBase, tilt, spawn: performance.now(), hover: false });

      const photo = (p.photos || []).find((ph) => ph.url);
      if (photo) this._queuePhoto(id, photo);
    }
  }

  _makeSprite(p) {
    const canvas = printCanvas(TEX_W, TEX_H, {
      name: p.name,
      seedStr: p.id,
      bw: this.isBW(p),
    });
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false });
    return new THREE.Sprite(mat);
  }

  _queuePhoto(id, photo) {
    this._loadQueue.push({ id, photo });
    this._pump();
  }

  _pump() {
    while (this._loading < CONFIG.maxTextureLoads && this._loadQueue.length) {
      const { id, photo } = this._loadQueue.shift();
      this._loading++;
      const img = new Image();
      img.onload = () => {
        const node = this.nodes.get(id);
        if (node) {
          const p = this.model.get(id);
          const canvas = printCanvas(TEX_W, TEX_H, {
            name: p.name,
            seedStr: p.id,
            bw: photo.bw != null ? photo.bw : this.isBW(p),
            img,
          });
          node.sprite.material.map.dispose();
          const tex = new THREE.CanvasTexture(canvas);
          tex.colorSpace = THREE.SRGBColorSpace;
          node.sprite.material.map = tex;
          node.sprite.material.needsUpdate = true;
        }
        this._loading--;
        this._pump();
      };
      img.onerror = () => {
        this._loading--; // keep the sepia placeholder
        this._pump();
      };
      img.src = photo.url;
    }
  }

  setSelected(id) {
    this.selectedId = id;
  }

  setHover(id) {
    for (const [nid, node] of this.nodes) node.hover = nid === id;
  }

  spritesArray() {
    return [...this.nodes.values()].map((n) => n.sprite);
  }

  screenPosition(id, camera, w, h) {
    const node = this.nodes.get(id);
    if (!node) return null;
    const v = node.sprite.position.clone().project(camera);
    if (v.z > 1) return null;
    return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h };
  }

  update(dt) {
    const now = performance.now();
    for (const [id, node] of this.nodes) {
      const spawnT = Math.min(1, (now - node.spawn) / 620);
      const grow = easeOut(spawnT);
      node.sprite.material.opacity = Math.min(1, spawnT * 1.3);

      const focused = node.hover || id === this.selectedId;
      const emphasis = node.hover ? CONFIG.hoverScale : id === this.selectedId ? 1.14 : 1;
      const tw = node.wBase * grow * emphasis;
      const th = node.hBase * grow * emphasis;
      const k = Math.min(1, dt * 8);
      node.sprite.scale.x += (tw - node.sprite.scale.x) * k;
      node.sprite.scale.y += (th - node.sprite.scale.y) * k;

      // Focused photos straighten; others hold their gentle tilt.
      const targetRot = focused ? 0 : node.tilt;
      node.sprite.material.rotation += (targetRot - node.sprite.material.rotation) * k;
    }
  }
}
