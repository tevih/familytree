// Starfield + drifting nebula haze — the deep-space backdrop.
import * as THREE from 'three';
import { rng } from '../config.js';

export class Starfield {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
    // Fewer, dimmer stars — a quiet night sky, not a light show.
    this._stars(1800, 1600, 0.7, 0xcfd6e6, 0.22);
    this._stars(500, 900, 1.2, 0xaab4c8, 0.3);
    this._haze();
  }

  _stars(count, spread, size, color, opacity) {
    const rand = rng(count * 7 + Math.floor(spread));
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Distribute on a rough spherical shell for depth.
      const r = spread * (0.6 + rand() * 0.4);
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      pos[i * 3 + 2] = r * Math.cos(phi);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color,
      size,
      transparent: true,
      opacity,
      sizeAttenuation: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.group.add(new THREE.Points(geo, mat));
  }

  _haze() {
    // A couple of very faint, neutral clouds for depth — barely there.
    const tex = nebulaTexture();
    const rand = rng(99);
    for (let i = 0; i < 3; i++) {
      const mat = new THREE.SpriteMaterial({
        map: tex,
        color: 0x2a2f3c,
        transparent: true,
        opacity: 0.1,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const s = new THREE.Sprite(mat);
      const R = 800 + rand() * 500;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      s.position.set(
        R * Math.sin(phi) * Math.cos(theta),
        R * Math.sin(phi) * Math.sin(theta) * 0.5,
        R * Math.cos(phi)
      );
      const scale = 600 + rand() * 500;
      s.scale.set(scale, scale, 1);
      this.group.add(s);
    }
  }

  update(dt) {
    // Barely-perceptible drift so the sky isn't dead-static.
    this.group.rotation.y += dt * 0.003;
  }
}

function nebulaTexture() {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.25)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
