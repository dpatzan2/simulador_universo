import * as THREE from 'three';
import { mulberry32 } from '../utils/noise.js';
import { createMilkyWayTexture, createGalaxyTexture, createStarTexture } from '../utils/textures.js';

/**
 * Fondo galáctico realista: esfera celeste con la banda de la Vía Láctea,
 * estrellas concentradas en el plano galáctico y galaxias lejanas.
 */
export class MilkyWay {
  constructor({ radius = 4200, seed = 3 } = {}) {
    this.group = new THREE.Group();

    // Esfera celeste con el panorama galáctico
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 64, 48),
      new THREE.MeshBasicMaterial({
        map: createMilkyWayTexture(seed),
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      })
    );
    sky.renderOrder = -10;
    this.group.add(sky);

    // Estrellas densas a lo largo del plano galáctico
    const rand = mulberry32(seed + 41);
    const count = 9000;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const r0 = radius * 0.55;

    for (let i = 0; i < count; i++) {
      const theta = rand() * Math.PI * 2;
      // Distribución gaussiana aproximada alrededor del plano
      const lat = (rand() + rand() + rand() - 1.5) * 0.16;
      const phi = Math.PI / 2 - lat;
      const r = r0 * (0.8 + rand() * 0.35);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const warm = rand();
      const bright = 0.35 + rand() * 0.5;
      colors[i * 3] = (0.75 + 0.25 * warm) * bright;
      colors[i * 3 + 1] = (0.75 + 0.1 * warm) * bright;
      colors[i * 3 + 2] = (0.95 - 0.25 * warm) * bright;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.bandStars = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size: 3.2,
        map: createStarTexture(32),
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      })
    );
    this.group.add(this.bandStars);

    // Galaxias lejanas (tipo Andrómeda)
    for (let i = 0; i < 4; i++) {
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: createGalaxyTexture(seed + i * 7),
          transparent: true,
          opacity: 0.5 + rand() * 0.3,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          rotation: rand() * Math.PI,
        })
      );
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = radius * 0.88;
      sprite.position.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi),
        r * Math.sin(phi) * Math.sin(theta)
      );
      sprite.scale.set(260 + rand() * 240, 150 + rand() * 130, 1);
      this.group.add(sprite);
    }

    // Inclinación del plano galáctico respecto al sistema (como la eclíptica real, ~60°)
    this.group.rotation.set(1.05, 0.4, 0.2);
  }

  setVisible(v) {
    this.group.visible = v;
  }
}
