import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

import { Sun } from './universe/Sun.js';
import { Planet, PLANET_TYPES } from './universe/Planet.js';
import { Starfield } from './universe/Starfield.js';
import { NebulaField } from './universe/Nebula.js';
import { AsteroidBelt } from './universe/AsteroidBelt.js';
import { Comet } from './universe/Comet.js';
import { MilkyWay } from './universe/MilkyWay.js';
import { WonderManager } from './universe/Wonders.js';
import { PRESETS, randomPlanetConfig } from './data/presets.js';
import { buildPanel } from './ui/panel.js';
import { CivManager } from './civs/CivManager.js';
import { ERAS } from './civs/events.js';

// ============================================================
//  Escena base
// ============================================================
const container = document.getElementById('app');

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
container.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(window.innerWidth, window.innerHeight);
labelRenderer.domElement.style.position = 'fixed';
labelRenderer.domElement.style.inset = '0';
labelRenderer.domElement.style.pointerEvents = 'none';
container.appendChild(labelRenderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x010103);

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 9000);
const DEFAULT_CAM = new THREE.Vector3(0, 95, 265);
camera.position.copy(DEFAULT_CAM);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 8;
controls.maxDistance = 1500;

scene.add(new THREE.AmbientLight(0x445066, 0.5));

// Postprocesado: bloom cinematográfico
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.9,
  0.6,
  0.18
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// ============================================================
//  Configuración global
// ============================================================
const settings = {
  timeScale: 1,
  paused: false,
  realScale: true,
  showOrbits: true,
  showLabels: true,
  showBelt: true,
  showComet: true,
  showNebulae: true,
  bloomStrength: 0.9,
  bloomRadius: 0.6,
  bloomThreshold: 0.18,
  exposure: 1.0,
  twinkle: 1,
  starCount: 12000,
  showMilkyWay: true,
  sunRadius: 14,
  sunActivity: 1,
  sunHot: '#fff3c4',
  sunCool: '#ff5a00',
  lightIntensity: 400,
  civsEnabled: true,
  historySpeed: 40, // años simulados por segundo (a velocidad de tiempo 1)
  lifeChance: 2.5, // ‰ anual de que surja vida en un planeta habitable
};

// ============================================================
//  Construcción del universo
// ============================================================
// Todo el sistema estelar vive en este grupo: se oculta al visitar maravillas
const systemGroup = new THREE.Group();
scene.add(systemGroup);

const sun = new Sun({ radius: settings.sunRadius });
systemGroup.add(sun.group);

// Etiqueta con el nombre real de la estrella del sistema
const sunLabelDiv = document.createElement('div');
sunLabelDiv.className = 'planet-label';
const sunLabel = new CSS2DObject(sunLabelDiv);
sun.group.add(sunLabel);

const starfield = new Starfield({ count: settings.starCount });
scene.add(starfield.points);

const milkyway = new MilkyWay();
scene.add(milkyway.group);

const nebulae = new NebulaField();
scene.add(nebulae.group);

const belt = new AsteroidBelt();
systemGroup.add(belt.mesh);

const comet = new Comet();
systemGroup.add(comet.group);

const wonders = new WonderManager(scene);

const app = {
  renderer,
  scene,
  camera,
  controls,
  bloomPass,
  settings,
  sun,
  starfield,
  milkyway,
  nebulae,
  belt,
  comet,
  wonders,
  planets: [],
  focused: null,
  cinematic: false,
  currentWonder: null,
  starName: 'Estrella',
  starInfo: null,
  sunLabel,
};

function createPlanet(cfg) {
  const planet = new Planet(cfg);
  planet.orbitLine.visible = settings.showOrbits;
  planet.label.visible = settings.showLabels;
  // Valores "artísticos" originales, para poder alternar con la escala real
  planet.artistic = {
    distance: planet.config.distance,
    orbitSpeed: planet.config.orbitSpeed,
  };
  systemGroup.add(planet.orbitGroup);
  app.planets.push(planet);
  return planet;
}

/**
 * Alterna entre distancias artísticas (navegables) y órbitas a escala real:
 * proporciones reales en UA y velocidades según la 3ª ley de Kepler.
 */
function applyScale() {
  controls.maxDistance = settings.realScale ? 5500 : 1500;
  if (app.planets.length === 0) return;

  if (!settings.realScale) {
    for (const p of app.planets) {
      p.config.orbitSpeed = p.artistic.orbitSpeed;
      p.setDistance(p.artistic.distance);
    }
    belt.setRange(...belt.defaultRange);
    return;
  }

  const aus = app.planets.map((p) => p.config.au ?? p.artistic.distance / 60);
  const minAU = Math.min(...aus);
  // El planeta más interno define la escala: queda justo fuera de la estrella
  const scale = (sun.radius * 1.8 + 8) / minAU;
  const innerIdx = aus.indexOf(minAU);
  const innerSpeed = app.planets[innerIdx].artistic.orbitSpeed;

  app.planets.forEach((p, i) => {
    p.setDistance(aus[i] * scale);
    p.config.orbitSpeed = innerSpeed * Math.pow(aus[i] / minAU, -1.5);
  });

  // Cinturón de asteroides real: 2,2 - 3,3 UA
  belt.setRange(
    Math.max(2.2 * scale, sun.radius * 2.4),
    Math.max(3.3 * scale, sun.radius * 3.4)
  );
}
app.applyScale = applyScale;

function clearPlanets() {
  for (const p of app.planets) p.dispose();
  app.planets.length = 0;
  app.focused = null;
  hideInfo();
}

app.addPlanet = () => {
  const planet = createPlanet(randomPlanetConfig(app.planets.length));
  applyScale();
  panel.refreshSelectors();
  panel.selectPlanet(planet);
  app.focusPlanet(planet);
};

app.removePlanet = (planet) => {
  const i = app.planets.indexOf(planet);
  if (i === -1) return;
  civs.onPlanetRemoved(planet);
  if (app.focused === planet) app.focusPlanet(null);
  planet.dispose();
  app.planets.splice(i, 1);
  applyScale();
  panel.refreshSelectors();
  panel.selectPlanet(app.planets[0] ?? null);
};

app.applyPreset = (name) => {
  const preset = PRESETS[name];
  if (!preset) return;
  exitWonder();
  panel.clearWonder?.();
  clearPlanets();
  Object.assign(settings, preset.settings);
  bloomPass.strength = settings.bloomStrength;
  bloomPass.radius = settings.bloomRadius;
  bloomPass.threshold = settings.bloomThreshold;
  renderer.toneMappingExposure = settings.exposure;
  sun.setColors(settings.sunHot, settings.sunCool);
  sun.setRadius(settings.sunRadius);
  sun.setActivity(settings.sunActivity);
  sun.light.intensity = settings.lightIntensity;
  belt.setVisible(settings.showBelt);
  app.starName = preset.star.name;
  app.starInfo = preset.star;
  sunLabelDiv.textContent = preset.star.name;
  for (const cfg of preset.planets) createPlanet(structuredClone(cfg));
  civs.reset();
  feedEl.innerHTML = '';
  applyScale();
  panel.refreshSelectors();
  panel.selectPlanet(app.planets[0] ?? null);
  panel.syncSettings();
  app.resetCamera();
};

// ============================================================
//  Cámara: enfoque, seguimiento y modo cinemático
// ============================================================
const tmpV = new THREE.Vector3();
const followDelta = new THREE.Vector3();
let zoomAnim = false;
let camAnim = null; // { pos: Vector3, target: Vector3 } — vuelo suave de cámara

app.focusPlanet = (planet) => {
  app.focused = planet;
  zoomAnim = !!planet;
  camAnim = null;
  if (planet) showInfo(planet);
  else hideInfo();
};

app.resetCamera = () => {
  app.focused = null;
  zoomAnim = false;
  camAnim = { pos: DEFAULT_CAM.clone(), target: new THREE.Vector3() };
  hideInfo();
};

function updateCamera(dt) {
  if (app.focused) {
    app.focused.getWorldPosition(tmpV);
    followDelta.subVectors(tmpV, controls.target);
    controls.target.copy(tmpV);
    camera.position.add(followDelta);

    if (zoomAnim) {
      const desiredDist = app.focused.config.radius * 6.5 + 5;
      const dir = tmpV.copy(camera.position).sub(controls.target).normalize();
      const desired = dir.multiplyScalar(desiredDist).add(controls.target);
      camera.position.lerp(desired, 1 - Math.pow(0.04, dt));
      if (camera.position.distanceTo(desired) < 0.4) zoomAnim = false;
    }
  } else if (camAnim) {
    controls.target.lerp(camAnim.target, 1 - Math.pow(0.02, dt));
    camera.position.lerp(camAnim.pos, 1 - Math.pow(0.02, dt));
    if (camera.position.distanceTo(camAnim.pos) < 1) camAnim = null;
  }

  controls.autoRotate = app.cinematic;
  controls.autoRotateSpeed = 0.45;
}

// ============================================================
//  Maravillas del universo (agujeros negros y objetos famosos)
// ============================================================
function exitWonder() {
  if (!app.currentWonder) return;
  wonders.hide();
  app.currentWonder = null;
  systemGroup.visible = true;
}

app.visitWonder = (name) => {
  if (!name) {
    exitWonder();
    app.resetCamera();
    return;
  }
  const meta = wonders.show(name);
  app.currentWonder = name;
  systemGroup.visible = false;
  app.focused = null;
  zoomAnim = false;
  hideInfo();

  const d = meta.camDist;
  camAnim = {
    pos: new THREE.Vector3(d * 0.3, d * 0.35, d),
    target: new THREE.Vector3(),
  };

  document.getElementById('info-name').textContent = name;
  document.getElementById('info-type').textContent = meta.info.type;
  setInfoRows(meta.info.rows);
  renderCivBlock(null);
  infoCard.classList.remove('hidden');
};

// Modo cinemático: recorre planetas automáticamente
let tourTimer = 0;
let tourIndex = 0;
function updateCinematic(dt) {
  if (!app.cinematic || app.currentWonder || app.planets.length === 0) return;
  tourTimer += dt;
  if (tourTimer > 13) {
    tourTimer = 0;
    tourIndex = (tourIndex + 1) % (app.planets.length + 1);
    if (tourIndex === app.planets.length) app.resetCamera();
    else app.focusPlanet(app.planets[tourIndex]);
  }
}

// ============================================================
//  Selección con ratón (raycasting)
// ============================================================
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = null;

renderer.domElement.addEventListener('pointerdown', (e) => {
  downPos = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downPos) return;
  const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
  downPos = null;
  if (moved > 6) return;
  if (app.currentWonder) return;

  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const targets = [sun.mesh, ...app.planets.map((p) => p.mesh)];
  const hits = raycaster.intersectObjects(targets, false);
  if (!hits.length) return;

  const obj = hits[0].object;
  if (obj === sun.mesh) {
    app.focusStar();
  } else if (obj.userData.planet) {
    app.focusPlanet(obj.userData.planet);
    panel.selectPlanet(obj.userData.planet);
  }
});

// ============================================================
//  Tarjeta de información
// ============================================================
const infoCard = document.getElementById('info-card');

function setInfoRows(rows) {
  rows.forEach(([label, value], i) => {
    document.getElementById(`info-l${i + 1}`).textContent = label;
    document.getElementById(`info-v${i + 1}`).textContent = value;
  });
}

function showInfo(planet) {
  const c = planet.config;
  document.getElementById('info-name').textContent = c.name;
  document.getElementById('info-type').textContent = PLANET_TYPES[c.type] ?? c.type;
  const period = c.orbitSpeed > 0 ? ((Math.PI * 2) / (c.orbitSpeed * 0.25) / 3.6).toFixed(1) : '∞';
  const distLabel = c.au
    ? `${c.au.toLocaleString('es', { maximumFractionDigits: 3 })} UA`
    : `${(c.distance * 1.45).toFixed(1)} M km`;
  setInfoRows([
    ['Radio', `${(c.radius * 2370).toLocaleString('es')} km`],
    ['Distancia a la estrella', distLabel],
    ['Periodo orbital', `${period} días`],
    ['Lunas', c.moons],
  ]);
  renderCivBlock(planet);
  infoCard.classList.remove('hidden');
}

function showStarInfo() {
  const star = app.starInfo;
  if (!star) return;
  document.getElementById('info-name').textContent = star.name;
  document.getElementById('info-type').textContent = star.class;
  setInfoRows([
    ['Radio real', star.radius],
    ['Distancia a la Tierra', star.distance],
    ['Edad', star.age],
    ['Planetas', app.planets.length],
  ]);
  renderCivBlock(null);
  infoCard.classList.remove('hidden');
}

app.focusStar = () => {
  app.resetCamera();
  showStarInfo();
};

function hideInfo() {
  infoCard.classList.add('hidden');
}

// ============================================================
//  Civilizaciones: ficha, línea temporal y feed de eventos
// ============================================================
const civBlock = document.getElementById('civ-block');
const feedEl = document.getElementById('event-feed');
const yearEl = document.getElementById('hud-year');
const fmtPop = new Intl.NumberFormat('es', { notation: 'compact', maximumFractionDigits: 1 });

// Los nombres de planeta los edita el usuario: escapar antes de insertar HTML
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function renderCivBlock(planet) {
  const civ = planet?.civ;
  if (!civ || !settings.civsEnabled) {
    civBlock.classList.add('hidden');
    civBlock.innerHTML = '';
    return;
  }
  const isColony = civ.planet !== planet;
  const rows = [
    ['Fundada', `Año ${civ.birthYear.toLocaleString('es')}`],
    ['Especie dominante', civ.name],
    ['Idioma', civ.language],
    ['Nivel tecnológico', `${civ.era}/10 · Era ${ERAS[civ.era].name}`],
    ['Gobierno', civ.government],
    ['Religión', civ.religion],
    ['Capital', civ.capital],
    ['Población', fmtPop.format(Math.round(civ.population))],
    ['Esperanza de vida', `${civ.lifeExpectancy} años`],
    ['Nivel militar', `${civ.military.toFixed(1)}/10`],
    ['Economía', civ.economyLabel],
    ['Exportaciones', civ.resources.join(', ')],
    ['Conflictos', civ.conflicts.at(-1) ?? '—'],
    ['Colonias', civ.colonyNames.length ? civ.colonyNames.join(', ') : '—'],
  ]
    .map(([l, v]) => `<li><span>${l}</span><strong>${esc(v)}</strong></li>`)
    .join('');

  const timeline = civ.history
    .slice(-60)
    .reverse()
    .map((e) => `<div class="tl-item"><span>Año ${e.year.toLocaleString('es')}</span>${e.icon} ${esc(e.text)}</div>`)
    .join('');

  const title = isColony ? `Colonia de los ${civ.name}` : `Civilización · los ${civ.name}`;
  const scroll = document.getElementById('civ-timeline')?.scrollTop ?? 0;
  civBlock.innerHTML = `
    <p class="civ-title">${esc(title)}${civ.alive ? '' : ' · EXTINTA'}</p>
    <ul>${rows}</ul>
    <p class="civ-title">Historia</p>
    <div id="civ-timeline">${timeline}</div>`;
  document.getElementById('civ-timeline').scrollTop = scroll;
  civBlock.classList.remove('hidden');
}

function pushFeed(civ, entry) {
  const div = document.createElement('div');
  div.className = 'feed-item';
  const year = document.createElement('span');
  year.textContent = `Año ${entry.year.toLocaleString('es')}`;
  div.appendChild(year);
  div.appendChild(document.createTextNode(` ${entry.icon} ${entry.text}`));
  feedEl.prepend(div);
  while (feedEl.children.length > 5) feedEl.lastChild.remove();
  setTimeout(() => {
    div.classList.add('fade');
    setTimeout(() => div.remove(), 1100);
  }, 9000);
}

const civs = new CivManager(app, pushFeed);
app.civs = civs;

document.getElementById('info-close').addEventListener('click', () => app.resetCamera());

// ============================================================
//  Captura de pantalla
// ============================================================
app.screenshot = () => {
  composer.render();
  const a = document.createElement('a');
  a.href = renderer.domElement.toDataURL('image/png');
  a.download = `universo-${Date.now()}.png`;
  a.click();
};

// ============================================================
//  Panel de personalización + universo inicial
// ============================================================
const panel = buildPanel(app);
window.app = app; // handle de depuración en consola

app.applyPreset('Sistema Solar');

// ============================================================
//  Bucle de animación
// ============================================================
const clock = new THREE.Clock();
let simT = 0;
let shownYear = 0;
let civCardT = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const realT = clock.elapsedTime;

  const simDt = settings.paused ? 0 : dt * settings.timeScale;
  simT += simDt;

  civs.update(simDt);
  if (settings.civsEnabled && civs.year !== shownYear) {
    shownYear = civs.year;
    yearEl.textContent = `Año ${shownYear.toLocaleString('es')}`;
  } else if (!settings.civsEnabled && shownYear !== 0) {
    shownYear = 0;
    yearEl.textContent = '';
  }
  // Refrescar (o retirar) la ficha de civilización mientras se observa un planeta
  if (realT - civCardT > 0.5) {
    civCardT = realT;
    if (app.focused && !infoCard.classList.contains('hidden')) renderCivBlock(app.focused);
  }

  starfield.update(realT);
  nebulae.update(realT);

  if (app.currentWonder) {
    wonders.update(dt, realT);
  } else {
    sun.update(realT);
    sunLabel.position.y = sun.radius * 1.5 + 2;
    for (const p of app.planets) p.update(simDt, simT);
    belt.update(simDt, simT);
    if (comet.group.visible && simDt > 0) comet.update(simDt, simT);
  }

  updateCinematic(dt);
  updateCamera(dt);
  controls.update();

  composer.render();
  labelRenderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

animate();

// Ocultar pantalla de carga
requestAnimationFrame(() => {
  setTimeout(() => document.getElementById('loader').classList.add('done'), 400);
});
