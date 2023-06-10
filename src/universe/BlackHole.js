import * as THREE from 'three';
import { SIMPLEX_GLSL } from '../utils/shaders.js';
import { createAnnulusTexture, createGlowTexture, createStreakTexture } from '../utils/textures.js';

const DISK_VERT = /* glsl */ `
varying vec2 vPos;
void main() {
  vPos = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const DISK_FRAG = /* glsl */ `
uniform float uTime;
uniform float uInner;
uniform float uOuter;
uniform float uSpeed;
uniform float uBeaming;
uniform float uBrightness;
uniform vec3 uColorHot;
uniform vec3 uColorMid;
uniform vec3 uColorEdge;
varying vec2 vPos;
${SIMPLEX_GLSL}
void main() {
  float r = length(vPos);
  float t = clamp((r - uInner) / (uOuter - uInner), 0.0, 1.0);
  float ang = atan(vPos.y, vPos.x);

  // Rotación diferencial: el gas interior orbita mucho más rápido (Kepler)
  float rot = uTime * uSpeed / pow(max(r / uInner, 0.35), 1.5);

  // Vetas de gas turbulento arrastradas por la rotación
  vec2 sw = vec2(cos(ang + rot), sin(ang + rot)) * r * 0.32;
  float n1 = fbm(vec3(sw, r * 0.55));
  float n2 = fbm(vec3(sw * 2.7 + 13.0, uTime * 0.06));
  float streaks = 0.5 + 0.7 * n1 + 0.35 * n2;

  // Gradiente térmico: blanco incandescente dentro, rojo oscuro fuera
  vec3 col = mix(uColorHot, uColorMid, smoothstep(0.0, 0.45, t));
  col = mix(col, uColorEdge, smoothstep(0.45, 1.0, t));

  // "Doppler beaming": el lado que se acerca al observador brilla más
  float beam = 1.0 + uBeaming * sin(ang);

  float intensity = (1.8 - t * 1.45) * streaks * beam * uBrightness;
  float alpha = smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.7, 1.0, t));
  alpha *= clamp(intensity, 0.0, 1.0);

  gl_FragColor = vec4(col * max(intensity, 0.0), alpha);
}
`;

const JET_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const JET_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uColor;
varying vec2 vUv;
${SIMPLEX_GLSL}
void main() {
  // vUv.y = 0 en la base (agujero negro), 1 en el extremo
  float pulse = fbm(vec3(vUv.x * 6.0, vUv.y * 9.0 - uTime * 1.6, 0.5));
  float core = smoothstep(0.5, 0.0, abs(vUv.x - 0.5));
  float fade = (1.0 - vUv.y) * smoothstep(0.0, 0.04, vUv.y);
  float a = core * fade * (0.55 + 0.45 * pulse);
  gl_FragColor = vec4(uColor * (1.2 + pulse * 0.6), a);
}
`;

/**
 * Agujero negro estilizado: horizonte de sucesos, disco de acreción con
 * rotación kepleriana y beaming relativista, anillo de fotones y jets opcionales.
 */
export class BlackHole {
  constructor({
    radius = 8,
    diskOuter = 5.2, // múltiplos del radio
    tilt = 0.35,
    colorHot = '#fff6e8',
    colorMid = '#ffae42',
    colorEdge = '#7a1e05',
    beaming = 0.75,
    brightness = 1.0,
    diskSpeed = 0.55,
    jets = false,
    jetColor = '#9fd0ff',
    jetLength = 18, // múltiplos del radio
  } = {}) {
    this.group = new THREE.Group();
    this.radius = radius;

    // Horizonte de sucesos: absolutamente negro, ocluye lo que hay detrás
    this.horizon = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 48, 48),
      new THREE.MeshBasicMaterial({ color: 0x000000 })
    );
    this.group.add(this.horizon);

    // Anillo de fotones: siempre de cara al observador (sprite)
    this.photonRing = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createAnnulusTexture(colorMid),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.95,
      })
    );
    this.photonRing.scale.setScalar(radius * 3.4);
    this.group.add(this.photonRing);

    // Resplandor general
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture('rgba(255,190,110,0.55)', 'rgba(120,40,0,0)', 256),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glow.scale.setScalar(radius * 9);
    this.group.add(glow);

    // Disco de acreción
    this.diskUniforms = {
      uTime: { value: 0 },
      uInner: { value: radius * 1.6 },
      uOuter: { value: radius * diskOuter },
      uSpeed: { value: diskSpeed },
      uBeaming: { value: beaming },
      uBrightness: { value: brightness },
      uColorHot: { value: new THREE.Color(colorHot) },
      uColorMid: { value: new THREE.Color(colorMid) },
      uColorEdge: { value: new THREE.Color(colorEdge) },
    };
    this.disk = new THREE.Mesh(
      new THREE.RingGeometry(radius * 1.45, radius * diskOuter, 160, 6),
      new THREE.ShaderMaterial({
        uniforms: this.diskUniforms,
        vertexShader: DISK_VERT,
        fragmentShader: DISK_FRAG,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.disk.rotation.x = Math.PI / 2 + tilt;
    this.group.add(this.disk);

    // Jets relativistas opcionales (cuásares, M87)
    this.jets = [];
    if (jets) {
      this.jetUniforms = { uTime: { value: 0 }, uColor: { value: new THREE.Color(jetColor) } };
      for (const dir of [1, -1]) {
        const len = radius * jetLength;
        const jet = new THREE.Mesh(
          new THREE.ConeGeometry(radius * 0.85, len, 24, 12, true),
          new THREE.ShaderMaterial({
            uniforms: this.jetUniforms,
            vertexShader: JET_VERT,
            fragmentShader: JET_FRAG,
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
        );
        // El cono apunta hacia fuera desde los polos del disco
        jet.position.y = dir * (len / 2 + radius * 0.5);
        if (dir === 1) jet.rotation.x = Math.PI;
        const beamGlow = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: createGlowTexture('rgba(170,215,255,0.7)', 'rgba(40,80,200,0)', 128),
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        beamGlow.scale.set(radius * 3, radius * 3, 1);
        beamGlow.position.y = dir * radius * 2;
        this.group.add(jet, beamGlow);
        this.jets.push(jet);
      }
      // Alinear los jets con el eje del disco
      for (const jet of this.jets) {
        jet.position.applyAxisAngle(new THREE.Vector3(1, 0, 0), tilt);
        jet.rotation.x += tilt;
      }
    }
  }

  /** Estrella compañera con flujo de materia (binarias de rayos X tipo Cygnus X-1). */
  addCompanion({ distance = 60, radius = 14, color = '#cfe2ff' } = {}) {
    this.companion = new THREE.Group();

    const star = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 48, 48),
      new THREE.MeshBasicMaterial({ color })
    );
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture('rgba(205,225,255,0.9)', 'rgba(80,120,255,0)', 256),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.scale.setScalar(radius * 4.5);
    this.companion.add(star, halo);
    this.companion.position.set(distance, 0, 0);

    // Flujo de materia arrancada de la estrella hacia el disco
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(distance - radius * 0.8, 0, 0),
      new THREE.Vector3(distance * 0.62, radius * 0.25, -distance * 0.1),
      new THREE.Vector3(distance * 0.3, radius * 0.1, -distance * 0.16),
      new THREE.Vector3(this.radius * 2.6, 0, -this.radius * 1.4),
    ]);
    this.streamTex = createStreakTexture();
    this.streamTex.repeat.set(3, 1);
    const stream = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 48, this.radius * 0.45, 10, false),
      new THREE.MeshBasicMaterial({
        map: this.streamTex,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    // Estrella y flujo giran juntos alrededor del agujero
    this.binary = new THREE.Group();
    this.binary.add(this.companion, stream);
    this.group.add(this.binary);
  }

  update(dt, t) {
    this.diskUniforms.uTime.value = t;
    if (this.jetUniforms) this.jetUniforms.uTime.value = t;
    if (this.streamTex) this.streamTex.offset.x = -t * 0.55;
    if (this.binary) this.binary.rotation.y = t * 0.05;
  }
}
