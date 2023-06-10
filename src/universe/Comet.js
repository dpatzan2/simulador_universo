import * as THREE from 'three';
import { createGlowTexture, createStarTexture } from '../utils/textures.js';

const TRAIL = 320;

export class Comet {
  constructor({ a = 260, e = 0.72, incl = 0.35, speed = 0.16, phase = 0 } = {}) {
    this.params = { a, e, incl, speed, phase };
    this.group = new THREE.Group();
    this.group.rotation.x = incl;
    this.angle = phase;

    // Núcleo brillante
    this.core = new THREE.Mesh(
      new THREE.SphereGeometry(0.9, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xcfe9ff })
    );
    this.glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture('rgba(190,230,255,1)', 'rgba(80,150,255,0)', 128),
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      })
    );
    this.glow.scale.setScalar(9);
    this.core.add(this.glow);
    this.group.add(this.core);

    // Cola de partículas (historial de posiciones)
    this.trailPositions = new Float32Array(TRAIL * 3);
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(this.trailPositions, 3));
    const alphas = new Float32Array(TRAIL);
    for (let i = 0; i < TRAIL; i++) alphas[i] = 1 - i / TRAIL;
    trailGeo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));

    this.trail = new THREE.Points(
      trailGeo,
      new THREE.ShaderMaterial({
        uniforms: { uMap: { value: createStarTexture(32) } },
        vertexShader: /* glsl */ `
          attribute float aAlpha;
          varying float vAlpha;
          void main() {
            vAlpha = aAlpha;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = (3.0 + aAlpha * 9.0) * (160.0 / -mv.z);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMap;
          varying float vAlpha;
          void main() {
            vec4 tex = texture2D(uMap, gl_PointCoord);
            vec3 col = mix(vec3(0.3, 0.55, 1.0), vec3(0.85, 0.95, 1.0), vAlpha);
            gl_FragColor = vec4(col, tex.a * vAlpha * 0.85);
          }`,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.group.add(this.trail);

    this.initialized = false;
  }

  update(dt, _elapsed) {
    const { a, e, speed } = this.params;
    const b = a * Math.sqrt(1 - e * e);
    // Más rápido cerca del perihelio (aprox. 2ª ley de Kepler)
    const r = Math.sqrt(
      Math.pow(-a * e + a * Math.cos(this.angle), 2) + Math.pow(b * Math.sin(this.angle), 2)
    );
    this.angle += speed * dt * (a / Math.max(r, 1)) ** 1.5;

    const x = -a * e + a * Math.cos(this.angle);
    const z = b * Math.sin(this.angle);
    this.core.position.set(x, 0, z);

    const p = this.trailPositions;
    if (!this.initialized) {
      for (let i = 0; i < TRAIL; i++) {
        p[i * 3] = x;
        p[i * 3 + 1] = 0;
        p[i * 3 + 2] = z;
      }
      this.initialized = true;
    } else {
      for (let i = TRAIL - 1; i > 0; i--) {
        p[i * 3] = p[(i - 1) * 3];
        p[i * 3 + 1] = p[(i - 1) * 3 + 1];
        p[i * 3 + 2] = p[(i - 1) * 3 + 2];
      }
      p[0] = x;
      p[1] = 0;
      p[2] = z;
    }
    this.trail.geometry.attributes.position.needsUpdate = true;
  }

  setVisible(v) {
    this.group.visible = v;
  }
}
