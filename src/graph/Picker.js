// Picker: raycasts pointer events against node sprites and emits hover/select.
// Distinguishes a click from an orbit-drag so rotating the view never selects.
import * as THREE from 'three';

export class Picker {
  constructor(camera, dom, getSprites, bus) {
    this.camera = camera;
    this.dom = dom;
    this.getSprites = getSprites;
    this.bus = bus;
    this.ray = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this._down = null;
    this._hoverId = null;

    dom.addEventListener('pointermove', (e) => this._onMove(e));
    dom.addEventListener('pointerdown', (e) => {
      this._down = { x: e.clientX, y: e.clientY, t: performance.now() };
    });
    dom.addEventListener('pointerup', (e) => this._onUp(e));
  }

  _cast(e) {
    const r = this.dom.getBoundingClientRect();
    this.pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    this.pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    this.ray.setFromCamera(this.pointer, this.camera);
    const hits = this.ray.intersectObjects(this.getSprites(), false);
    return hits.length ? hits[0].object.userData.personId : null;
  }

  _onMove(e) {
    const id = this._cast(e);
    if (id !== this._hoverId) {
      this._hoverId = id;
      this.dom.style.cursor = id ? 'pointer' : 'grab';
      this.bus.emit('node:hover', id);
    }
  }

  _onUp(e) {
    if (!this._down) return;
    const dx = e.clientX - this._down.x;
    const dy = e.clientY - this._down.y;
    const moved = Math.hypot(dx, dy);
    const dt = performance.now() - this._down.t;
    this._down = null;
    if (moved < 6 && dt < 600) {
      const id = this._cast(e);
      if (id) this.bus.emit('node:select', id);
    }
  }
}
