import * as THREE from 'three';
import { mulberry32 } from '../utils/noise.js';

export class AsteroidBelt {
  constructor({ count = 1400, inner = 118, outer = 142, seed = 5 } = {}) {
    const rand = mulberry32(seed);
    const geo = new THREE.DodecahedronGeometry(1, 0);
    const mat = new THREE.MeshStandardMaterial({ color: 0x8a7f72, roughness: 1, flatShading: true });
    this.mesh = new THREE.InstancedMesh(geo, mat, count);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    this.defaultRange = [inner, outer];
    this.items = [];
    for (let i = 0; i < count; i++) {
      const rNorm = rand();
      this.items.push({
        rNorm,
        r: inner + rNorm * (outer - inner),
        angle: rand() * Math.PI * 2,
        speed: 0.05 + rand() * 0.06,
        y: (rand() - 0.5) * 5,
        scale: 0.12 + Math.pow(rand(), 2.2) * 0.85,
        spin: rand() * Math.PI * 2,
        spinSpeed: (rand() - 0.5) * 2,
      });
    }

    this.dummy = new THREE.Object3D();
    this.update(0, 0);
  }

  update(dt, elapsed) {
    for (let i = 0; i < this.items.length; i++) {
      const a = this.items[i];
      const ang = a.angle + elapsed * a.speed;
      this.dummy.position.set(Math.cos(ang) * a.r, a.y, Math.sin(ang) * a.r);
      this.dummy.rotation.set(a.spin + elapsed * a.spinSpeed, ang, a.spin * 0.7);
      this.dummy.scale.setScalar(a.scale);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  setVisible(v) {
    this.mesh.visible = v;
  }

  /** Reubica el cinturón en un nuevo rango de radios (p. ej. a escala real). */
  setRange(inner, outer) {
    for (const a of this.items) a.r = inner + a.rNorm * (outer - inner);
  }
}
