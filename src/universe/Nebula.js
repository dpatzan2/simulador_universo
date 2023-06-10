import * as THREE from 'three';
import { mulberry32 } from '../utils/noise.js';
import { createNebulaTexture } from '../utils/textures.js';

export class NebulaField {
  constructor({ count = 9, radius = 1700, seed = 21 } = {}) {
    this.group = new THREE.Group();
    const rand = mulberry32(seed);
    const hues = [0.72, 0.58, 0.86, 0.02, 0.48];

    for (let i = 0; i < count; i++) {
      const hue = hues[i % hues.length] + (rand() - 0.5) * 0.06;
      const tex = createNebulaTexture(hue, seed + i * 17);
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: tex,
          transparent: true,
          opacity: 0.07 + rand() * 0.08,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );

      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = radius * (0.85 + rand() * 0.3);
      sprite.position.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi) * 0.6,
        r * Math.sin(phi) * Math.sin(theta)
      );
      sprite.scale.setScalar(500 + rand() * 900);
      sprite.material.rotation = rand() * Math.PI * 2;
      this.group.add(sprite);
    }
  }

  setVisible(v) {
    this.group.visible = v;
  }

  update(t) {
    // Rotación casi imperceptible para dar vida al fondo
    this.group.rotation.y = t * 0.004;
  }
}
