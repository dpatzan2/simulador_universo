import { Civilization } from './Civilization.js';

const SOLID = new Set(['rocky', 'earth', 'ice', 'lava']);
const RELATIONS = ['paz', 'comercio', 'tensión'];

/**
 * Dueño de todas las civilizaciones del sistema: avanza el año, hace nacer
 * vida en planetas habitables, gestiona colonización y contacto entre civs,
 * y sincroniza las señales visuales (luces, satélites) de cada planeta.
 */
export class CivManager {
  constructor(app, onEvent = () => {}) {
    this.app = app;
    this.onEvent = onEvent;
    this.year = 1;
    this.acc = 0;
    this.civs = [];
    this.relations = new Map();
  }

  reset() {
    this.year = 1;
    this.acc = 0;
    this.civs = [];
    this.relations.clear();
    for (const p of this.app.planets) {
      p.civ = null;
      p.setCivLevel(0);
    }
  }

  onPlanetRemoved(planet) {
    const civ = planet.civ;
    if (!civ) return;
    if (civ.planet === planet) {
      civ.alive = false;
      this.civs = this.civs.filter((c) => c !== civ);
      for (const col of civ.colonies) {
        if (col.civ === civ) {
          col.civ = null;
          col.setCivLevel(0);
        }
      }
    } else {
      civ.colonies = civ.colonies.filter((p) => p !== planet);
      civ.colonyNames = civ.colonyNames.filter((n) => n !== planet.config.name);
    }
    planet.civ = null;
  }

  update(simDt) {
    const s = this.app.settings;
    if (!s.civsEnabled || simDt <= 0) return;
    this.acc += simDt * s.historySpeed;
    // ponytail: tope de años por frame para no congelar a velocidades altas
    let n = Math.min(Math.floor(this.acc), 1500);
    this.acc -= n;
    while (n-- > 0) this.tickYear();
  }

  tickYear() {
    const year = ++this.year;
    const s = this.app.settings;

    for (const p of this.app.planets) {
      if (p.config.type !== 'earth') continue;
      if (p.civ?.alive) continue;
      if (Math.random() < s.lifeChance / 1000) this.spawnCiv(p, year);
    }

    for (const civ of this.civs) {
      if (!civ.alive) continue;
      for (const e of civ.tickYear(year)) this.onEvent(civ, e);
      if (civ.alive) this.maybeColonize(civ, year);
      this.syncVisuals(civ);
    }

    this.updateRelations(year);
  }

  spawnCiv(planet, year) {
    const civ = new Civilization({
      seed: (Math.random() * 1e9) | 0,
      planetName: planet.config.name,
      planetType: planet.config.type,
      year,
    });
    civ.planet = planet;
    civ.colonies = [];
    planet.civ = civ;
    this.civs.push(civ);
    this.onEvent(civ, civ.history[0]);
  }

  maybeColonize(civ, year) {
    if (civ.era < 10 || civ.rand() > 0.01) return;
    const targets = this.app.planets.filter(
      (p) => SOLID.has(p.config.type) && p !== civ.planet && !p.civ?.alive
    );
    if (!targets.length) return;
    const p = targets[(civ.rand() * targets.length) | 0];
    if (p.civ) this.onPlanetRemoved(p); // ruinas de una civ muerta
    p.civ = civ;
    civ.colonies.push(p);
    civ.colonyNames.push(p.config.name);
    this.onEvent(civ, civ.log(year, '➤', `Los ${civ.name} colonizan ${p.config.name}.`));
  }

  updateRelations(year) {
    const space = this.civs.filter((c) => c.alive && c.era >= 9);
    for (let i = 0; i < space.length; i++) {
      for (let j = i + 1; j < space.length; j++) {
        const a = space[i], b = space[j];
        const key = `${a.id}|${b.id}`;
        if (!this.relations.has(key)) {
          this.relations.set(key, RELATIONS[(Math.random() * RELATIONS.length) | 0]);
          b.log(year, '✉', `Primer contacto entre los ${a.name} y los ${b.name}.`);
          this.onEvent(a, a.log(year, '✉', `Primer contacto entre los ${a.name} y los ${b.name}.`));
          continue;
        }
        if (Math.random() > 0.01) continue;
        const rel = this.relations.get(key);
        if (rel === 'tensión') this.interstellarWar(a, b, key, year);
        else this.relations.set(key, RELATIONS[(Math.random() * RELATIONS.length) | 0]);
      }
    }
  }

  interstellarWar(a, b, key, year) {
    const w = a.namer.war();
    a.population *= 1 - (0.05 + Math.random() * 0.15);
    b.population *= 1 - (0.05 + Math.random() * 0.15);
    a.military = Math.min(10, a.military + 1);
    b.military = Math.min(10, b.military + 1);
    a.conflicts.push(w);
    b.conflicts.push(w);
    b.log(year, '✦⚔', `${w}: los ${a.name} y los ${b.name} entran en guerra interplanetaria.`);
    this.onEvent(a, a.log(year, '✦⚔', `${w}: los ${a.name} y los ${b.name} entran en guerra interplanetaria.`));

    if (Math.random() < 0.2) {
      const [winner, loser] = a.military + Math.random() > b.military + Math.random() ? [a, b] : [b, a];
      loser.alive = false;
      this.onEvent(loser, loser.log(year, '☠', `Los ${loser.name} son conquistados por los ${winner.name}.`));
      this.syncVisuals(loser);
    }
    this.relations.set(key, 'paz');
  }

  /** Luces de ciudad desde la era Industrial, satélites desde la Espacial. */
  syncVisuals(civ) {
    const lvl = !civ.alive ? 0 : civ.era >= 9 ? 2 : civ.era >= 6 ? 1 : 0;
    if (civ.planet.civ === civ) civ.planet.setCivLevel(lvl);
    for (const p of civ.colonies) {
      if (p.civ === civ) p.setCivLevel(civ.alive ? 2 : 0);
    }
  }
}
