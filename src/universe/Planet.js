import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { createPlanetTexture, createCloudTexture, createRingTexture } from '../utils/textures.js';
import { mulberry32 } from '../utils/noise.js';

const ATMO_VERT = /* glsl */ `
varying vec3 vNormal;
varying vec3 vView;
void main() {
  vNormal = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vView = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

const ATMO_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uIntensity;
varying vec3 vNormal;
varying vec3 vView;
void main() {
  float rim = pow(1.0 - max(dot(vNormal, vView), 0.0), 3.0);
  gl_FragColor = vec4(uColor, rim * uIntensity);
}
`;

export const PLANET_TYPES = {
  rocky: 'Rocoso',
  earth: 'Habitable',
  gas: 'Gigante gaseoso',
  ice: 'Helado',
  lava: 'Volcánico',
};

let uid = 0;

export class Planet {
  constructor(config) {
    this.config = {
      name: 'Planeta',
      type: 'rocky',
      color: '#b08a5a',
      radius: 3,
      distance: 60,
      orbitSpeed: 0.2,
      rotationSpeed: 0.4,
      tilt: 0.1,
      inclination: 0,
      eccentricity: 0.05,
      phase: Math.random() * Math.PI * 2,
      rings: false,
      ringColor: '#cbb89a',
      moons: 0,
      atmosphere: false,
      atmosphereColor: '#6fb7ff',
      seed: Math.floor(Math.random() * 1e6),
      ...config,
    };

    this.id = ++uid;
    this.angle = this.config.phase;

    // orbitGroup (inclinación) > group (posición orbital) > tiltGroup > mesh
    this.orbitGroup = new THREE.Group();
    this.group = new THREE.Group();
    this.tiltGroup = new THREE.Group();
    this.orbitGroup.add(this.group);
    this.group.add(this.tiltGroup);

    this.buildMesh();
    this.buildOrbitLine();
    this.buildLabel();
    this.setMoons(this.config.moons);
    this.orbitGroup.rotation.x = this.config.inclination;
  }

  buildMesh() {
    const c = this.config;
    const tex = createPlanetTexture(c);
    const isLava = c.type === 'lava';

    this.material = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: c.type === 'ice' ? 0.35 : 0.9,
      metalness: 0.02,
      emissive: isLava ? new THREE.Color('#ff4400') : new THREE.Color('#000000'),
      emissiveMap: isLava ? tex : null,
      emissiveIntensity: isLava ? 0.9 : 0,
    });

    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 48), this.material);
    this.mesh.scale.setScalar(c.radius);
    this.mesh.userData.planet = this;
    this.tiltGroup.rotation.z = c.tilt;
    this.tiltGroup.add(this.mesh);

    // Nubes para planetas habitables
    if (c.type === 'earth') {
      this.clouds = new THREE.Mesh(
        new THREE.SphereGeometry(1.018, 48, 48),
        new THREE.MeshStandardMaterial({
          map: createCloudTexture(c.seed),
          transparent: true,
          depthWrite: false,
          roughness: 1,
        })
      );
      this.clouds.scale.setScalar(c.radius);
      this.tiltGroup.add(this.clouds);
    }

    // Atmósfera (resplandor por Fresnel)
    if (c.atmosphere || c.type === 'earth') {
      this.atmo = new THREE.Mesh(
        new THREE.SphereGeometry(1.12, 48, 48),
        new THREE.ShaderMaterial({
          uniforms: {
            uColor: { value: new THREE.Color(c.atmosphereColor) },
            uIntensity: { value: 0.9 },
          },
          vertexShader: ATMO_VERT,
          fragmentShader: ATMO_FRAG,
          transparent: true,
          blending: THREE.AdditiveBlending,
          side: THREE.BackSide,
          depthWrite: false,
        })
      );
      this.atmo.scale.setScalar(c.radius);
      this.tiltGroup.add(this.atmo);
    }

    if (c.rings) this.buildRings();
  }

  buildRings() {
    const c = this.config;
    const inner = 1.45, outer = 2.5;
    const geo = new THREE.RingGeometry(inner, outer, 128, 1);
    // Reasignar UVs para que u recorra el radio
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const v3 = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v3.fromBufferAttribute(pos, i);
      const r = (v3.length() - inner) / (outer - inner);
      uv.setXY(i, r, 0.5);
    }
    this.rings = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({
        map: createRingTexture(c.ringColor, c.seed),
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false,
      })
    );
    this.rings.rotation.x = Math.PI / 2;
    this.rings.scale.setScalar(c.radius);
    this.tiltGroup.add(this.rings);
  }

  setMoons(n) {
    this.config.moons = n;
    if (this.moonGroup) {
      this.moonGroup.removeFromParent();
      this.moonGroup.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
    }
    this.moonGroup = new THREE.Group();
    this.moons = [];
    const rand = mulberry32(this.config.seed + 13);
    for (let i = 0; i < n; i++) {
      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(1, 20, 20),
        new THREE.MeshStandardMaterial({
          map: createPlanetTexture(
            { type: 'rocky', color: '#9a9a9a', seed: this.config.seed + i * 31 },
            128,
            64
          ),
          roughness: 1,
        })
      );
      const size = this.config.radius * (0.1 + rand() * 0.14);
      moon.scale.setScalar(size);
      moon.userData.orbit = {
        r: this.config.radius * (1.8 + i * 0.9 + rand() * 0.5),
        speed: 0.6 + rand() * 1.2,
        phase: rand() * Math.PI * 2,
        incl: (rand() - 0.5) * 0.6,
      };
      this.moonGroup.add(moon);
      this.moons.push(moon);
    }
    this.group.add(this.moonGroup);
  }

  buildOrbitLine() {
    const c = this.config;
    const a = c.distance;
    const e = c.eccentricity;
    const b = a * Math.sqrt(1 - e * e);
    const cx = -a * e;
    const pts = [];
    for (let i = 0; i <= 256; i++) {
      const t = (i / 256) * Math.PI * 2;
      pts.push(new THREE.Vector3(cx + a * Math.cos(t), 0, b * Math.sin(t)));
    }
    if (this.orbitLine) {
      this.orbitLine.geometry.dispose();
      this.orbitLine.removeFromParent();
    }
    this.orbitLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12 })
    );
    this.orbitGroup.add(this.orbitLine);
  }

  buildLabel() {
    const div = document.createElement('div');
    div.className = 'planet-label';
    div.textContent = this.config.name;
    this.label = new CSS2DObject(div);
    this.label.position.set(0, 1.6, 0);
    this.group.add(this.label);
    this.updateLabelOffset();
  }

  updateLabelOffset() {
    this.label.position.y = this.config.radius * 1.7 + 1;
  }

  setName(name) {
    this.config.name = name;
    this.label.element.textContent = name;
  }

  /** Reconstruye malla + texturas (cambio de tipo, color, anillos…). */
  rebuild() {
    this.tiltGroup.clear();
    this.disposeMeshes();
    this.clouds = null;
    this.atmo = null;
    this.rings = null;
    this.buildMesh();
    this.mesh.scale.setScalar(this.config.radius);
    this.updateLabelOffset();
  }

  setRadius(r) {
    this.config.radius = r;
    this.mesh.scale.setScalar(r);
    if (this.clouds) this.clouds.scale.setScalar(r);
    if (this.atmo) this.atmo.scale.setScalar(r);
    if (this.rings) this.rings.scale.setScalar(r);
    this.updateLabelOffset();
  }

  setDistance(d) {
    this.config.distance = d;
    this.buildOrbitLine();
  }

  update(dt, elapsed) {
    const c = this.config;
    this.angle += c.orbitSpeed * dt * 0.25;

    const a = c.distance;
    const e = c.eccentricity;
    const b = a * Math.sqrt(1 - e * e);
    this.group.position.set(-a * e + a * Math.cos(this.angle), 0, b * Math.sin(this.angle));

    this.mesh.rotation.y += c.rotationSpeed * dt;
    if (this.clouds) this.clouds.rotation.y += c.rotationSpeed * dt * 1.35;

    for (const m of this.moons) {
      const o = m.userData.orbit;
      const t = elapsed * o.speed + o.phase;
      m.position.set(
        Math.cos(t) * o.r,
        Math.sin(t * 0.7) * o.r * o.incl * 0.4,
        Math.sin(t) * o.r
      );
      m.rotation.y += dt;
    }
  }

  getWorldPosition(target) {
    return this.group.getWorldPosition(target);
  }

  disposeMeshes() {
    const kill = (m) => {
      if (!m) return;
      m.geometry?.dispose();
      if (m.material) {
        m.material.map?.dispose();
        m.material.dispose();
      }
    };
    kill(this.mesh);
    kill(this.clouds);
    kill(this.atmo);
    kill(this.rings);
  }

  dispose() {
    this.disposeMeshes();
    this.orbitLine?.geometry.dispose();
    this.label?.element.remove();
    this.label?.removeFromParent();
    this.setMoons(0);
    this.orbitGroup.removeFromParent();
  }
}
