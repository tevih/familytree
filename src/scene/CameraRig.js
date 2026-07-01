// CameraRig: OrbitControls for free-look + a hand-rolled fly-to tween that
// moves both camera.position and controls.target with easing. Adds a subtle
// idle drift so the scene feels alive when the user is still.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CONFIG } from '../config.js';

const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export class CameraRig {
  constructor(camera, domElement) {
    this.camera = camera;
    this.controls = new OrbitControls(camera, domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.rotateSpeed = 0.55;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 900;
    this.controls.target.set(0, 0, 0);

    this._flight = null; // active fly-to
    this._idleT = 0;
    this._userActive = 0;
    this.controls.addEventListener('start', () => {
      this._userActive = performance.now();
    });
  }

  // Fly the camera to look at `pos` (THREE.Vector3), framing it from `standoff`.
  flyTo(pos, standoff = CONFIG.standoff) {
    const targetTo = pos.clone();
    // Approach along the current view direction so motion feels natural.
    const dir = this.camera.position.clone().sub(this.controls.target).normalize();
    const camTo = targetTo.clone().add(dir.multiplyScalar(standoff));
    this._flight = {
      camFrom: this.camera.position.clone(),
      camTo,
      tgtFrom: this.controls.target.clone(),
      tgtTo: targetTo,
      start: performance.now(),
      dur: CONFIG.flyDuration,
    };
    this.controls.enabled = false;
  }

  // Frame a whole set of world-space points (the aligned tree). Computes the
  // bounding box and tweens camera + target so everything fits on screen.
  fitToPositions(points, pad = CONFIG.nodeScale) {
    if (!points || !points.length) return;
    const box = new THREE.Box3();
    for (const p of points) box.expandByPoint(p);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());

    const fov = (this.camera.fov * Math.PI) / 180;
    const halfV = Math.tan(fov / 2);
    const halfH = halfV * this.camera.aspect;
    const distV = (size.y / 2 + pad) / halfV;
    const distW = (size.x / 2 + pad) / halfH;
    const margin = 1.18;
    const dist = Math.min(
      this.controls.maxDistance,
      Math.max(60, Math.max(distV, distW) * margin)
    );

    this._flight = {
      camFrom: this.camera.position.clone(),
      camTo: center.clone().add(new THREE.Vector3(0, 0, dist)),
      tgtFrom: this.controls.target.clone(),
      tgtTo: center,
      start: performance.now(),
      dur: CONFIG.flyDuration,
    };
    this.controls.enabled = false;
  }

  update(dt) {
    if (this._flight) {
      const f = this._flight;
      const t = Math.min(1, (performance.now() - f.start) / f.dur);
      const e = easeInOutCubic(t);
      this.camera.position.lerpVectors(f.camFrom, f.camTo, e);
      this.controls.target.lerpVectors(f.tgtFrom, f.tgtTo, e);
      if (t >= 1) {
        this._flight = null;
        this.controls.enabled = true;
      }
    } else if (CONFIG.idleDrift) {
      // Idle parallax: only when the user hasn't touched controls recently.
      const idle = performance.now() - this._userActive > 3500;
      if (idle) {
        this._idleT += dt;
        const a = 0.04 * dt;
        // Small orbital nudge around the target.
        const offset = this.camera.position.clone().sub(this.controls.target);
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), a * 0.15);
        this.camera.position.copy(this.controls.target).add(offset);
      }
    }
    this.controls.update();
  }
}
