// EdgeSystem: quiet connective threads between related people. Thin, dim, and
// rendered behind the photographs — no glow, no traveling pulses. Spouse links
// are a touch warmer than descent links, but both stay understated.
import * as THREE from 'three';

const DESCENT = 0x6b6152; // muted warm grey
const SPOUSE = 0x8a6f57; // slightly warmer

export class EdgeSystem {
  constructor(scene, layout) {
    this.layout = layout;
    this.group = new THREE.Group();
    this.group.renderOrder = -1;
    scene.add(this.group);
    this.edges = [];
  }

  rebuild(edgeList) {
    for (const e of this.edges) {
      e.line.geometry.dispose();
      e.line.material.dispose();
    }
    this.group.clear();
    this.edges = [];

    for (const { a, b, type } of edgeList) {
      const pa = this.layout.positionOf(a);
      const pb = this.layout.positionOf(b);
      if (!pa || !pb) continue;

      // Gentle sag toward the midpoint so lines read as soft threads, not beams.
      const mid = pa.clone().add(pb).multiplyScalar(0.5);
      mid.y -= pa.distanceTo(pb) * 0.06;
      const curve = new THREE.QuadraticBezierCurve3(pa.clone(), mid, pb.clone());
      const pts = curve.getPoints(20);

      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({
          color: type === 'spouse' ? SPOUSE : DESCENT,
          transparent: true,
          opacity: type === 'spouse' ? 0.32 : 0.22,
          depthWrite: false,
        })
      );
      line.renderOrder = -1;
      this.group.add(line);
      this.edges.push({ line });
    }
  }

  update() {
    /* threads are static and calm — nothing to animate */
  }
}
