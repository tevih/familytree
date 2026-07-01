// MyHeritage — bootstrap. Wires the scene, graph systems, camera, and HTML
// overlay into a single loop, and exposes a small debug API for testing.
import * as THREE from 'three';
import { Stage } from './scene/Stage.js';
import { Starfield } from './scene/Starfield.js';
import { CameraRig } from './scene/CameraRig.js';
import { DataModel } from './graph/dataModel.js';
import { LayoutEngine } from './graph/layout.js';
import { NodeSystem } from './graph/NodeSystem.js';
import { EdgeSystem } from './graph/EdgeSystem.js';
import { Picker } from './graph/Picker.js';
import { Emitter } from './state/emitter.js';
import { persistence } from './state/persistence.js';
import { Overlay } from './ui/Overlay.js';

class App {
  constructor() {
    this.bus = new Emitter();
    this.model = new DataModel();
    this.clock = new THREE.Clock();
  }

  async boot() {
    const canvas = document.getElementById('stage');
    this.stage = new Stage(canvas);
    this.starfield = new Starfield(this.stage.scene);
    this.rig = new CameraRig(this.stage.camera, canvas);

    this.layout = new LayoutEngine(this.model);
    this.nodes = new NodeSystem(this.stage.scene, this.model, this.layout);
    this.edges = new EdgeSystem(this.stage.scene, this.layout);
    this.picker = new Picker(
      this.stage.camera,
      canvas,
      () => this.nodes.spritesArray(),
      this.bus
    );

    this.overlay = new Overlay(this.model, this.bus);
    this._wireEvents();

    await this._loadInitial();
    this._start();
  }

  async _loadInitial() {
    let data = persistence.load();
    if (!data) {
      const res = await fetch('./src/data/family.sample.json');
      data = await res.json();
    }
    this.model.load(data);
    this._resetToRoot();
  }

  _resetToRoot() {
    // Clear scene graph systems and rebuild from the root.
    this.nodes.group.clear();
    this.nodes.nodes.clear();
    this.layout.reset();
    const rootId = this.layout.placeRoot();
    const added = this.layout.expand(rootId);
    this.nodes.materialize([rootId, ...added]);
    this.edges.rebuild(this.layout.activeEdges());
    this.selectedId = rootId;
    this.nodes.setSelected(rootId);
    this.rig.controls.target.set(0, 0, 0);
    this.stage.camera.position.set(0, 10, 96);
  }

  // Whole-tree view: materialize everyone in one organized, aligned layout and
  // fit the camera so the entire family is visible at once.
  _alignAll() {
    this.overlay.detail.close();
    this.nodes.group.clear();
    this.nodes.nodes.clear();
    const ids = this.layout.layoutAll();
    this.nodes.materialize(ids);
    this.edges.rebuild(this.layout.activeEdges());
    this.selectedId = this.layout.rootId;
    this.nodes.setSelected(this.selectedId);
    this.rig.fitToPositions([...this.layout.positions.values()]);
  }

  _select(id) {
    if (!this.model.has(id)) return;
    this.selectedId = id;
    this.nodes.setSelected(id);
    // Materialize this person if they weren't on screen yet (search jumps).
    if (!this.layout.isActive(id)) {
      // Reachable relatives are expanded from active neighbors; if fully
      // disconnected from the active set, seed it as a local root.
      this.layout.positions.set(id, new THREE.Vector3(0, 0, 0));
      this.layout.gen.set(id, 0);
      this.layout.active.add(id);
      this.nodes.materialize([id]);
    }
    const added = this.layout.expand(id);
    this.nodes.materialize(added);
    this.edges.rebuild(this.layout.activeEdges());
    const pos = this.layout.positionOf(id);
    if (pos) this.rig.flyTo(pos);
    this.overlay.detail.open(id);
  }

  _wireEvents() {
    this.bus.on('node:select', (id) => this._select(id));
    this.bus.on('node:hover', (id) => {
      this.nodes.setHover(id);
      if (id) this.overlay.tooltip.show(id);
      else this.overlay.tooltip.hide();
    });
    this.bus.on('panel:close', () => this.overlay.detail.close());
    this.bus.on('view:reset', () => {
      this.overlay.detail.close();
      this._resetToRoot();
    });
    this.bus.on('view:align', () => this._alignAll());
    this.bus.on('model:import', (data) => {
      if (!data || !data.people) return alert('That file is not a MyHeritage tree.');
      this.model.load(data);
      persistence.save(this.model);
      this.overlay.detail.close();
      this._resetToRoot();
    });
    // Autosave on any edit.
    this.model.on('model:dirty', () => persistence.save(this.model));
  }

  _start() {
    this.overlay.hideBoot();
    const loop = () => {
      const dt = Math.min(0.05, this.clock.getDelta());
      this.starfield.update(dt);
      this.rig.update(dt);
      this.nodes.update(dt);
      this.edges.update(dt);

      // Anchor tooltip to the hovered node each frame.
      const tt = this.overlay.tooltip;
      if (tt.id) {
        const sp = this.nodes.screenPosition(
          tt.id,
          this.stage.camera,
          window.innerWidth,
          window.innerHeight
        );
        if (sp) tt.place(sp.x, sp.y);
      }

      this.stage.render();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);

    // Debug/test hooks — deterministic control independent of camera state.
    window.__ft = {
      selectPerson: (id) => this.bus.emit('node:select', id),
      focusPerson: (id) => this.bus.emit('node:select', id),
      reset: () => this.bus.emit('view:reset'),
      align: () => this.bus.emit('view:align'),
      state: () => ({
        selected: this.selectedId,
        activeCount: this.layout.active.size,
        nodeCount: this.nodes.nodes.size,
        edgeCount: this.edges.edges.length,
        peopleCount: this.model.people.size,
      }),
    };
    window.__ftReady = true;
  }
}

const app = new App();
app.boot().catch((err) => {
  console.error('MyHeritage failed to start:', err);
  const boot = document.getElementById('boot');
  if (boot) boot.querySelector('.boot-sub').textContent = 'Something went wrong — see console.';
});
