import GUI from 'lil-gui';
import { PLANET_TYPES } from '../universe/Planet.js';
import { PRESETS } from '../data/presets.js';
import { WONDER_NAMES } from '../universe/Wonders.js';

/**
 * Panel de personalización completo (lil-gui).
 * `app` expone: settings, sun, starfield, nebulae, belt, comet, planets,
 * addPlanet(), removePlanet(p), applyPreset(name), focusPlanet(p), resetCamera(), screenshot().
 */
export function buildPanel(app) {
  const gui = new GUI({ title: '◈ Personalización' });
  const s = app.settings;

  // ---------- Simulación ----------
  const fSim = gui.addFolder('◷ Simulación');
  fSim.add(s, 'timeScale', 0, 12, 0.1).name('Velocidad del tiempo');
  fSim.add(s, 'paused').name('Pausar');
  fSim.add(s, 'realScale').name('Órbitas a escala real').onChange(() => app.applyScale());
  fSim.add(s, 'showOrbits').name('Mostrar órbitas').onChange((v) => {
    app.planets.forEach((p) => (p.orbitLine.visible = v));
  });
  fSim.add(s, 'showLabels').name('Mostrar nombres').onChange((v) => {
    app.planets.forEach((p) => (p.label.visible = v));
    app.sunLabel.visible = v;
  });
  fSim.add(s, 'showBelt').name('Cinturón de asteroides').onChange((v) => app.belt.setVisible(v));
  fSim.add(s, 'showComet').name('Cometa').onChange((v) => app.comet.setVisible(v));
  fSim.add(s, 'showNebulae').name('Nebulosas').onChange((v) => app.nebulae.setVisible(v));

  // ---------- Civilizaciones ----------
  const fCiv = gui.addFolder('⚘ Civilizaciones');
  fCiv.add(s, 'civsEnabled').name('Activar civilizaciones').onChange((v) => {
    if (!v) app.civs.reset();
  });
  fCiv.add(s, 'historySpeed', 0, 300, 5).name('Años por segundo');
  fCiv.add(s, 'lifeChance', 0, 10, 0.5).name('Prob. de vida (‰/año)');

  // ---------- Efectos ----------
  const fFx = gui.addFolder('✦ Efectos visuales');
  fFx.add(s, 'bloomStrength', 0, 3, 0.05).name('Bloom · intensidad').onChange((v) => (app.bloomPass.strength = v));
  fFx.add(s, 'bloomRadius', 0, 1.5, 0.05).name('Bloom · radio').onChange((v) => (app.bloomPass.radius = v));
  fFx.add(s, 'bloomThreshold', 0, 1, 0.01).name('Bloom · umbral').onChange((v) => (app.bloomPass.threshold = v));
  fFx.add(s, 'exposure', 0.2, 2.5, 0.05).name('Exposición').onChange((v) => (app.renderer.toneMappingExposure = v));
  fFx.add(s, 'twinkle', 0, 1, 0.05).name('Parpadeo estrellas').onChange((v) => (app.starfield.uniforms.uTwinkle.value = v));
  fFx.add(s, 'starCount', 2000, 30000, 1000).name('Nº de estrellas').onFinishChange((v) => app.starfield.setCount(v));
  fFx.add(s, 'showMilkyWay').name('Vía Láctea').onChange((v) => app.milkyway.setVisible(v));
  fFx.close();

  // ---------- Sol ----------
  const fSun = gui.addFolder('☀︎ Estrella');
  fSun.add(s, 'sunRadius', 5, 30, 0.5).name('Tamaño').onChange((v) => app.sun.setRadius(v));
  fSun.add(s, 'sunActivity', 0, 2.5, 0.05).name('Actividad').onChange((v) => app.sun.setActivity(v));
  fSun.addColor(s, 'sunHot').name('Color núcleo').onChange(() => app.sun.setColors(s.sunHot, s.sunCool));
  fSun.addColor(s, 'sunCool').name('Color superficie').onChange(() => app.sun.setColors(s.sunHot, s.sunCool));
  fSun.add(s, 'lightIntensity', 0, 1500, 10).name('Intensidad de luz').onChange((v) => (app.sun.light.intensity = v));
  fSun.close();

  // ---------- Cámara ----------
  const fCam = gui.addFolder('◎ Cámara');
  const camActions = {
    cinematic: false,
    reset: () => app.resetCamera(),
  };
  fCam.add(camActions, 'cinematic').name('Modo cinemático').onChange((v) => (app.cinematic = v));
  fCam.add(camActions, 'reset').name('↺ Restablecer cámara');
  let focusCtrl = null;
  function rebuildFocus() {
    if (focusCtrl) focusCtrl.destroy();
    const opts = { [`★ ${app.starName}`]: null };
    app.planets.forEach((p) => (opts[p.config.name] = p.id));
    focusCtrl = fCam
      .add({ focus: app.focused?.id ?? null }, 'focus', opts)
      .name('Enfocar')
      .onChange((id) => {
        const planet = app.planets.find((p) => p.id === id) ?? null;
        if (planet) app.focusPlanet(planet);
        else app.focusStar();
      });
  }
  rebuildFocus();

  // ---------- Sistemas estelares reales ----------
  const fPre = gui.addFolder('❖ Sistemas estelares');
  const preState = { preset: 'Sistema Solar' };
  fPre.add(preState, 'preset', Object.keys(PRESETS)).name('Sistema').onChange((name) => {
    app.applyPreset(name);
  });

  // ---------- Maravillas del universo ----------
  const fWon = gui.addFolder('✧ Maravillas del universo');
  const wonState = { wonder: '' };
  const wonOpts = { '— Sistema estelar —': '' };
  WONDER_NAMES.forEach((n) => (wonOpts[n] = n));
  const wonCtrl = fWon
    .add(wonState, 'wonder', wonOpts)
    .name('Visitar')
    .onChange((name) => app.visitWonder(name || null));

  // ---------- Planetas ----------
  const fPlanets = gui.addFolder('◍ Editor de planetas');
  let editorFolder = null;
  let selectorCtrl = null;
  const selState = { selected: null };

  function buildEditor(planet) {
    if (editorFolder) {
      editorFolder.destroy();
      editorFolder = null;
    }
    if (!planet) return;
    const c = planet.config;
    editorFolder = fPlanets.addFolder(`✎ ${c.name}`);

    editorFolder.add(c, 'name').name('Nombre').onChange((v) => {
      planet.setName(v);
      refreshSelectors();
    });
    editorFolder
      .add(c, 'type', Object.fromEntries(Object.entries(PLANET_TYPES).map(([k, v]) => [v, k])))
      .name('Tipo')
      .onChange(() => planet.rebuild());
    editorFolder.addColor(c, 'color').name('Color base').onFinishChange(() => planet.rebuild());
    editorFolder.add(c, 'radius', 0.5, 12, 0.1).name('Radio').onChange((v) => planet.setRadius(v));
    editorFolder.add(c, 'distance', 22, 400, 1).name('Distancia').onChange((v) => {
      planet.setDistance(v);
      if (!s.realScale) planet.artistic.distance = v;
    });
    editorFolder.add(c, 'orbitSpeed', 0, 3, 0.01).name('Vel. orbital').onChange((v) => {
      if (!s.realScale) planet.artistic.orbitSpeed = v;
    });
    editorFolder.add(c, 'rotationSpeed', 0, 3, 0.01).name('Vel. rotación');
    editorFolder.add(c, 'eccentricity', 0, 0.5, 0.01).name('Excentricidad').onChange(() => planet.buildOrbitLine());
    editorFolder.add(c, 'tilt', -1.6, 1.6, 0.05).name('Inclinación eje').onChange((v) => (planet.tiltGroup.rotation.z = v));
    editorFolder.add(c, 'rings').name('Anillos').onChange(() => planet.rebuild());
    editorFolder.addColor(c, 'ringColor').name('Color anillos').onFinishChange(() => {
      if (c.rings) planet.rebuild();
    });
    editorFolder.add(c, 'moons', 0, 6, 1).name('Lunas').onFinishChange((v) => planet.setMoons(v));
    editorFolder.add(c, 'atmosphere').name('Atmósfera').onChange(() => planet.rebuild());
    editorFolder.addColor(c, 'atmosphereColor').name('Color atmósfera').onFinishChange(() => {
      if (c.atmosphere || c.type === 'earth') planet.rebuild();
    });
    editorFolder
      .add(
        {
          regen: () => {
            c.seed = (Math.random() * 1e6) | 0;
            planet.rebuild();
          },
        },
        'regen'
      )
      .name('↻ Regenerar superficie');
    editorFolder
      .add({ del: () => app.removePlanet(planet) }, 'del')
      .name('✕ Eliminar planeta');
  }

  function rebuildSelector() {
    if (selectorCtrl) selectorCtrl.destroy();
    const opts = {};
    app.planets.forEach((p) => (opts[p.config.name] = p.id));
    selectorCtrl = fPlanets
      .add(selState, 'selected', opts)
      .name('Planeta')
      .onChange((id) => {
        const planet = app.planets.find((p) => p.id === id);
        buildEditor(planet);
      });
  }

  function refreshSelectors() {
    rebuildSelector();
    rebuildFocus();
  }

  fPlanets
    .add({ add: () => app.addPlanet() }, 'add')
    .name('+ Añadir planeta aleatorio');
  rebuildSelector();

  // ---------- Acciones ----------
  gui.add({ shot: () => app.screenshot() }, 'shot').name('▣ Capturar imagen');

  // API para que main.js sincronice el panel
  return {
    gui,
    refreshSelectors,
    clearWonder() {
      wonState.wonder = '';
      wonCtrl.updateDisplay();
    },
    selectPlanet(planet) {
      selState.selected = planet?.id ?? null;
      rebuildSelector();
      selectorCtrl.setValue(planet?.id ?? null);
      buildEditor(planet);
    },
    syncSettings() {
      gui.controllersRecursive().forEach((ctrl) => ctrl.updateDisplay());
    },
  };
}
