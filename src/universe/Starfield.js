import * as THREE from 'three';
import { mulberry32 } from '../utils/noise.js';
import { createStarTexture } from '../utils/textures.js';

const VERT = /* glsl */ `
attribute float aSize;
attribute float aPhase;
uniform float uTime;
uniform float uTwinkle;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vColor = color;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float tw = 0.7 + 0.3 * sin(uTime * 1.6 + aPhase);
  vAlpha = mix(1.0, tw, uTwinkle);
  gl_PointSize = aSize * mix(1.0, tw, uTwinkle) * (420.0 / -mv.z);
  gl_Position = projectionMatrix * mv;
}
`;

const FRAG = /* glsl */ `
uniform sampler2D uMap;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec4 tex = texture2D(uMap, gl_PointCoord);
  gl_FragColor = vec4(vColor, tex.a * vAlpha);
}
`;

const STAR_COLORS = [
  [1.0, 1.0, 1.0],
  [0.7, 0.82, 1.0],
  [1.0, 0.88, 0.7],
  [1.0, 0.72, 0.55],
  [0.85, 0.95, 1.0],
];

export class Starfield {
  constructor({ count = 12000, radius = 2400, seed = 7 } = {}) {
    this.uniforms = {
      uTime: { value: 0 },
      uTwinkle: { value: 1 },
      uMap: { value: createStarTexture() },
    };
    this.build(count, radius, seed);
  }

  build(count, radius, seed) {
    const rand = mulberry32(seed);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Distribución esférica con sesgo hacia la lejanía
      const r = radius * (0.45 + 0.55 * Math.cbrt(rand()));
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const c = STAR_COLORS[(rand() * STAR_COLORS.length) | 0];
      const bright = 0.6 + rand() * 0.4;
      colors[i * 3] = c[0] * bright;
      colors[i * 3 + 1] = c[1] * bright;
      colors[i * 3 + 2] = c[2] * bright;

      sizes[i] = 1.2 + Math.pow(rand(), 3) * 5.5;
      phases[i] = rand() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: VERT,
      fragmentShader: FRAG,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    if (this.points) {
      this.points.geometry.dispose();
      this.points.material.dispose();
      const parent = this.points.parent;
      this.points.removeFromParent();
      this.points = new THREE.Points(geo, mat);
      parent?.add(this.points);
    } else {
      this.points = new THREE.Points(geo, mat);
    }
  }

  setCount(count) {
    this.build(count, 2400, 7);
  }

  update(t) {
    this.uniforms.uTime.value = t;
  }
}
