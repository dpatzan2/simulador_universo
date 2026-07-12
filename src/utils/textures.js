import * as THREE from 'three';
import { makeNoise3D, mulberry32 } from './noise.js';

const TAU = Math.PI * 2;

function canvasTexture(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function mixColor(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function hexToRgb(hex) {
  const c = new THREE.Color(hex);
  return [c.r * 255, c.g * 255, c.b * 255];
}

function shade(rgb, f) {
  return [clamp01(rgb[0] * f / 255) * 255, clamp01(rgb[1] * f / 255) * 255, clamp01(rgb[2] * f / 255) * 255];
}

/**
 * Textura procedural de planeta (envolvente horizontal sin costuras,
 * muestreando el ruido sobre un cilindro).
 */
export function createPlanetTexture({ type = 'rocky', color = '#b08a5a', seed = 1 }, w = 512, h = 256) {
  const { fbm, ridged } = makeNoise3D(seed);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const data = img.data;

  const base = hexToRgb(color);
  const cBase = new THREE.Color(color);

  // Paletas auxiliares
  const hsl = {};
  cBase.getHSL(hsl);
  const hueShift = (dh, ds = 0, dl = 0) => {
    const c = new THREE.Color().setHSL((hsl.h + dh + 1) % 1, clamp01(hsl.s + ds), clamp01(hsl.l + dl));
    return [c.r * 255, c.g * 255, c.b * 255];
  };

  for (let y = 0; y < h; y++) {
    const v = y / h;
    const lat = Math.abs(v - 0.5) * 2; // 0 ecuador → 1 polos
    for (let x = 0; x < w; x++) {
      const u = x / w;
      // Coordenadas cilíndricas para que la textura sea continua en X
      const nx = Math.cos(u * TAU) * 1.6;
      const nz = Math.sin(u * TAU) * 1.6;
      const ny = v * 3.2;

      let rgb;

      if (type === 'gas') {
        const turb = fbm(nx * 1.2, ny * 1.2, nz * 1.2, 5) * 1.6;
        const band = Math.sin((v * 9 + turb) * Math.PI);
        const t = band * 0.5 + 0.5;
        const swirl = fbm(nx * 3, ny * 6 + 10, nz * 3, 4);
        rgb = mixColor(hueShift(-0.05, 0.05, -0.14), hueShift(0.05, -0.02, 0.16), t);
        rgb = mixColor(rgb, hueShift(0.1, 0.1, 0.05), swirl * 0.35);
      } else if (type === 'earth') {
        const hgt = fbm(nx, ny, nz, 6);
        const detail = fbm(nx * 4 + 7, ny * 4, nz * 4, 4);
        if (hgt < 0.48) {
          rgb = mixColor([8, 26, 74], [22, 84, 158], clamp01(hgt / 0.48));
        } else if (hgt < 0.51) {
          rgb = [196, 178, 122]; // costa
        } else {
          const land = clamp01((hgt - 0.51) / 0.3);
          rgb = mixColor([54, 110, 48], [104, 86, 58], land);
          rgb = mixColor(rgb, [78, 64, 46], detail * 0.4);
          if (hgt > 0.72) rgb = mixColor(rgb, [235, 238, 242], clamp01((hgt - 0.72) / 0.1));
        }
        if (lat > 0.82) rgb = mixColor(rgb, [240, 245, 250], clamp01((lat - 0.82) / 0.12));
      } else if (type === 'lava') {
        const rock = fbm(nx * 1.5, ny * 1.5, nz * 1.5, 5);
        const veins = ridged(nx * 2.2, ny * 2.2, nz * 2.2, 5);
        const glow = Math.pow(veins, 3.2);
        const dark = mixColor([16, 8, 6], [52, 30, 22], rock);
        const hot = mixColor(base, [255, 240, 180], glow * 0.5);
        rgb = mixColor(dark, hot, clamp01(glow * 1.6));
      } else if (type === 'ice') {
        const n = fbm(nx * 1.3, ny * 1.3, nz * 1.3, 5);
        const cracks = ridged(nx * 3.5, ny * 3.5, nz * 3.5, 4);
        rgb = mixColor([235, 244, 252], hexToRgb(color), n * 0.55);
        rgb = mixColor(rgb, [96, 140, 190], Math.pow(cracks, 4) * 0.7);
      } else {
        // rocky
        const n = fbm(nx * 1.4, ny * 1.4, nz * 1.4, 6);
        const craters = fbm(nx * 6 + 31, ny * 6, nz * 6, 4);
        rgb = mixColor(shade(base, 0.45), shade(base, 1.15), n);
        if (craters > 0.62) rgb = mixColor(rgb, shade(base, 0.3), clamp01((craters - 0.62) * 3));
      }

      const i = (y * w + x) * 4;
      data[i] = rgb[0];
      data[i + 1] = rgb[1];
      data[i + 2] = rgb[2];
      data[i + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvasTexture(canvas);
}

/**
 * Luces de ciudad nocturnas de una civilización. En planetas "earth" usa el
 * mismo ruido/semilla que la superficie para que las luces caigan en tierra
 * firme; en otros tipos, cúpulas coloniales dispersas.
 */
export function createCityLightsTexture({ type = 'rocky', seed = 1 }, w = 512, h = 256) {
  const { fbm } = makeNoise3D(seed);
  const { fbm: cityFbm } = makeNoise3D(seed + 4242);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const data = img.data;
  const isEarth = type === 'earth';

  for (let y = 0; y < h; y++) {
    const v = y / h;
    const lat = Math.abs(v - 0.5) * 2;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const nx = Math.cos(u * TAU) * 1.6;
      const nz = Math.sin(u * TAU) * 1.6;
      const ny = v * 3.2;

      let land = lat < 0.85;
      if (land && isEarth) {
        const hgt = fbm(nx, ny, nz, 6); // mismo muestreo que createPlanetTexture
        land = hgt >= 0.5 && hgt < 0.75;
      }

      let a = 0;
      if (land) {
        const clusters = cityFbm(nx * 3.5, ny * 3.5, nz * 3.5, 4);
        const detail = cityFbm(nx * 12 + 31, ny * 12, nz * 12, 3);
        const thr = isEarth ? 0.52 : 0.58; // colonias: más dispersas
        a = clamp01((clusters - thr) * 5) * clamp01((detail - 0.4) * 2.5);
      }

      const i = (y * w + x) * 4;
      data[i] = 255;
      data[i + 1] = 214;
      data[i + 2] = 140;
      data[i + 3] = a * 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvasTexture(canvas);
}

/** Nubes blancas semitransparentes para planetas tipo "earth". */
export function createCloudTexture(seed = 1, w = 512, h = 256) {
  const { fbm } = makeNoise3D(seed + 777);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const data = img.data;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const nx = Math.cos(u * TAU) * 2;
      const nz = Math.sin(u * TAU) * 2;
      const ny = v * 4;
      const n = fbm(nx, ny, nz, 5);
      const a = clamp01((n - 0.52) * 4.5);
      const i = (y * w + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = a * 235;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvasTexture(canvas);
}

/** Textura radial para anillos planetarios (u = radio). */
export function createRingTexture(color = '#cbb89a', seed = 1) {
  const w = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = 8;
  const ctx = canvas.getContext('2d');
  const { fbm } = makeNoise3D(seed + 99);
  const rgb = hexToRgb(color);

  for (let x = 0; x < w; x++) {
    const t = x / w;
    const n = fbm(t * 26, 0.5, 0.5, 4);
    const stripes = 0.45 + 0.55 * Math.abs(Math.sin(t * 60 + n * 9));
    const edge = Math.min(1, t * 9) * Math.min(1, (1 - t) * 5);
    const a = clamp01(stripes * edge * (0.35 + n * 0.8));
    ctx.fillStyle = `rgba(${rgb[0] | 0},${rgb[1] | 0},${rgb[2] | 0},${a})`;
    ctx.fillRect(x, 0, 1, 8);
  }

  const tex = canvasTexture(canvas);
  return tex;
}

/** Sprite radial suave (halos, corona solar, estrellas). */
export function createGlowTexture(innerColor = '#fff7e0', outerColor = 'rgba(255,140,0,0)', size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.25, innerColor.replace?.('1)', '0.55)') ?? innerColor);
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return canvasTexture(canvas);
}

/** Punto de estrella con núcleo brillante. */
export function createStarTexture(size = 64) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.3, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return canvasTexture(canvas);
}

/**
 * Panorama de la Vía Láctea: banda galáctica con nubes estelares,
 * franjas de polvo oscuro y bulbo central cálido. Continua en horizontal.
 */
export function createMilkyWayTexture(seed = 3, w = 1024, h = 512) {
  const { fbm, ridged } = makeNoise3D(seed);
  const rand = mulberry32(seed + 9);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const data = img.data;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const nx = Math.cos(u * TAU) * 2.2;
      const nz = Math.sin(u * TAU) * 2.2;
      const ny = v * 4.4;

      // Banda ondulada por ruido (el plano galáctico no es una línea perfecta)
      const wave = (fbm(nx * 0.6, 1.5, nz * 0.6, 3) - 0.5) * 0.22;
      const lat = (v - 0.5) * 2 + wave;
      const band = Math.exp(-Math.pow(lat * 3.4, 2));

      // Nubes estelares y franjas de polvo oscuro
      const clouds = fbm(nx * 1.6, ny * 1.6, nz * 1.6, 5);
      const dust = ridged(nx * 2.8, ny * 2.8 + 17, nz * 2.8, 5);
      const dark = Math.pow(Math.max(0, dust - 0.42) * 1.8, 1.4) * Math.exp(-Math.pow(lat * 4.5, 2));

      // Bulbo central, más brillante y cálido
      const du = Math.min(Math.abs(u - 0.5), 1 - Math.abs(u - 0.5)) * 2;
      const core = Math.exp(-Math.pow(du * 3.4, 2)) * Math.exp(-Math.pow(lat * 3.6, 2));

      let bright = band * (0.3 + 0.7 * clouds) * (1 - Math.min(1, dark)) + core * (0.5 + 0.4 * clouds);
      bright = Math.min(1.25, bright);

      const warm = Math.min(1, core * 1.6 + 0.25);
      let r = bright * (0.62 + 0.38 * warm) * 120;
      let g = bright * (0.64 + 0.22 * warm) * 120;
      let b = bright * (0.85 - 0.18 * warm) * 120;

      // Estrellitas incrustadas, más densas en la banda
      if (rand() < 0.0022 * (0.25 + band)) {
        const s = 120 + rand() * 135;
        r += s;
        g += s;
        b += s;
      }

      const i = (y * w + x) * 4;
      data[i] = Math.min(255, r);
      data[i + 1] = Math.min(255, g);
      data[i + 2] = Math.min(255, b);
      data[i + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvasTexture(canvas);
}

/** Galaxia lejana: disco elíptico con bulbo y ruido espiral suave. */
export function createGalaxyTexture(seed = 1, size = 256) {
  const { fbm } = makeNoise3D(seed + 432);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const data = img.data;
  const c = size / 2;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - c) / c;
      const dy = ((y - c) / c) * 2.6; // aplastada: disco visto inclinado
      const d = Math.sqrt(dx * dx + dy * dy);
      const ang = Math.atan2(dy, dx);
      const spiral = fbm(Math.cos(ang + d * 4) * 2, Math.sin(ang + d * 4) * 2, d * 3, 4);
      const disk = Math.exp(-Math.pow(d * 1.9, 2)) * (0.5 + 0.5 * spiral);
      const bulge = Math.exp(-Math.pow(d * 5.5, 2)) * 1.4;
      const bright = Math.min(1, disk + bulge);
      const i = (y * size + x) * 4;
      data[i] = 235 * bright;
      data[i + 1] = 225 * bright;
      data[i + 2] = 255 * bright;
      data[i + 3] = bright * 235;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvasTexture(canvas);
}

/** Anillo brillante (anillo de fotones de un agujero negro). */
export function createAnnulusTexture(color = '#ffd9a0', size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const g = ctx.createRadialGradient(cx, cx, 0, cx, cx, cx);
  g.addColorStop(0.0, 'rgba(0,0,0,0)');
  g.addColorStop(0.52, 'rgba(0,0,0,0)');
  g.addColorStop(0.62, color);
  g.addColorStop(0.7, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.78, color);
  g.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return canvasTexture(canvas);
}

/** Rayas longitudinales para flujos de materia (texture scrolling). */
export function createStreakTexture(size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(77);
  ctx.clearRect(0, 0, size, 16);
  for (let i = 0; i < 26; i++) {
    const x = rand() * size;
    const len = 8 + rand() * 30;
    const a = 0.25 + rand() * 0.5;
    const grad = ctx.createLinearGradient(x, 0, x + len, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.5, `rgba(220,240,255,${a})`);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, rand() * 12, len, 3);
  }
  const tex = canvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Nube nebulosa difusa coloreada con ruido. */
export function createNebulaTexture(hue = 0.7, seed = 1, size = 256) {
  const { fbm } = makeNoise3D(seed + 1234);
  const rand = mulberry32(seed + 55);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const data = img.data;

  const c1 = new THREE.Color().setHSL(hue, 0.8, 0.55);
  const c2 = new THREE.Color().setHSL((hue + 0.12) % 1, 0.7, 0.4);
  const cx = size / 2 + (rand() - 0.5) * 30;
  const cy = size / 2 + (rand() - 0.5) * 30;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - cx) / (size / 2);
      const dy = (y - cy) / (size / 2);
      const d = Math.sqrt(dx * dx + dy * dy);
      const n = fbm(x / 38, y / 38, 0.5, 5);
      const fall = clamp01(1 - d);
      const a = Math.pow(fall, 2.4) * Math.pow(n, 1.6) * 255;
      const t = fbm(x / 90 + 40, y / 90, 1.5, 3);
      const i = (y * size + x) * 4;
      data[i] = (c1.r + (c2.r - c1.r) * t) * 255;
      data[i + 1] = (c1.g + (c2.g - c1.g) * t) * 255;
      data[i + 2] = (c1.b + (c2.b - c1.b) * t) * 255;
      data[i + 3] = a;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvasTexture(canvas);
}
