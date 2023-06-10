import * as THREE from 'three';
import { createGlowTexture } from '../utils/textures.js';

// Ruido simplex 3D (Ashima / Ian McEwan) para el shader de la superficie solar.
const SIMPLEX = /* glsl */ `
vec3 mod289(vec3 x){return x - floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x - floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}
float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
            i.z + vec4(0.0, i1.z, i2.z, 1.0))
          + i.y + vec4(0.0, i1.y, i2.y, 1.0))
          + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}
float fbm(vec3 p){
  float f = 0.0;
  f += 0.5000 * snoise(p); p *= 2.02;
  f += 0.2500 * snoise(p); p *= 2.03;
  f += 0.1250 * snoise(p); p *= 2.01;
  f += 0.0625 * snoise(p);
  return f;
}
`;

const VERT = /* glsl */ `
uniform float uTime;
uniform float uActivity;
varying vec3 vNormal;
varying vec3 vPos;
${SIMPLEX}
void main() {
  vNormal = normalize(normalMatrix * normal);
  float d = fbm(normal * 2.4 + uTime * 0.15) * 0.05 * uActivity;
  vec3 displaced = position + normal * d * length(position);
  vPos = normal;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
}
`;

const FRAG = /* glsl */ `
uniform float uTime;
uniform float uActivity;
uniform vec3 uColorHot;
uniform vec3 uColorCool;
varying vec3 vNormal;
varying vec3 vPos;
${SIMPLEX}
void main() {
  vec3 p = vPos * 3.0;
  float n = fbm(p + vec3(uTime * 0.1, uTime * 0.07, 0.0));
  float cells = fbm(p * 2.5 - vec3(0.0, uTime * 0.12, uTime * 0.05));
  float t = clamp(n * 0.6 + cells * 0.7 + 0.45, 0.0, 1.4);

  vec3 col = mix(uColorCool, uColorHot, t);
  // Manchas solares
  float spots = smoothstep(0.18, 0.0, n + 0.25);
  col = mix(col, uColorCool * 0.25, spots * 0.8);

  // Borde brillante (limbo)
  float fres = pow(1.0 - abs(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0))), 2.0);
  col += uColorHot * fres * 0.8 * uActivity;

  gl_FragColor = vec4(col * (1.1 + 0.4 * uActivity), 1.0);
}
`;

export class Sun {
  constructor({ radius = 14 } = {}) {
    this.group = new THREE.Group();
    this.radius = radius;

    this.uniforms = {
      uTime: { value: 0 },
      uActivity: { value: 1 },
      uColorHot: { value: new THREE.Color('#fff3c4') },
      uColorCool: { value: new THREE.Color('#ff5a00') },
    };

    const geo = new THREE.SphereGeometry(1, 96, 96);
    this.mesh = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: VERT,
        fragmentShader: FRAG,
      })
    );
    this.mesh.name = 'sun';
    this.group.add(this.mesh);

    // Corona: sprites aditivos en capas
    const coronaTex = createGlowTexture('rgba(255,200,90,1)', 'rgba(255,90,0,0)', 256);
    this.corona = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: coronaTex,
        color: 0xffb050,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    this.corona.scale.setScalar(radius * 4.4);
    this.group.add(this.corona);

    const haloTex = createGlowTexture('rgba(255,240,200,0.5)', 'rgba(255,140,40,0)', 256);
    this.halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      })
    );
    this.halo.scale.setScalar(radius * 8);
    this.group.add(this.halo);

    // Luz principal del sistema (decaimiento suave para iluminar planetas lejanos)
    this.light = new THREE.PointLight(0xffe2b0, 400, 0, 1);
    this.group.add(this.light);

    this.setRadius(radius);
  }

  setRadius(r) {
    this.radius = r;
    this.mesh.scale.setScalar(r);
    this.corona.scale.setScalar(r * 4.4);
    this.halo.scale.setScalar(r * 8);
  }

  setActivity(a) {
    this.uniforms.uActivity.value = a;
    this.corona.material.opacity = 0.5 + a * 0.35;
  }

  setColors(hot, cool) {
    this.uniforms.uColorHot.value.set(hot);
    this.uniforms.uColorCool.value.set(cool);
  }

  update(t) {
    this.uniforms.uTime.value = t;
    const pulse = 1 + Math.sin(t * 0.8) * 0.02 + Math.sin(t * 2.3) * 0.01;
    this.corona.scale.setScalar(this.radius * 4.4 * pulse);
  }
}
