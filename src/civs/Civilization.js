import { mulberry32 } from '../utils/noise.js';
import { makeNamer } from './names.js';
import { ERAS, ECONOMIES, GOVERNMENTS, RESOURCES, rollEvent } from './events.js';

let uid = 0;

/**
 * Una civilización: estado + tick anual. Módulo puro (sin three.js ni DOM);
 * determinista por semilla. El CivManager le añade refs a planetas.
 */
export class Civilization {
  constructor({ seed = 1, planetName = 'Planeta', planetType = 'earth', year = 1 }) {
    this.id = ++uid;
    this.rand = mulberry32(seed);
    this.namer = makeNamer(seed + 7);
    this.name = this.namer.species();
    this.language = this.namer.language();
    this.religion = this.namer.religion();
    this.capital = this.namer.capital();
    this.homeName = planetName;
    this.birthYear = Math.floor(year);
    this.era = 0;
    this.population = 5e3 + this.rand() * 2e4;
    this.military = 0;
    this.economy = 0;
    this.lifeMod = 0;
    this.government = this.pickGovernment();
    this.resources = this.pickResources(planetType);
    this.conflicts = [];
    this.colonyNames = [];
    this.alive = true;
    this.history = [];
    this.log(year, '⭒', `Surge vida inteligente en ${planetName}: los ${this.name}.`);
  }

  get lifeExpectancy() {
    return Math.max(15, Math.round(ERAS[this.era].life + this.lifeMod));
  }

  get economyLabel() {
    return ECONOMIES[this.era];
  }

  pickGovernment() {
    const band = GOVERNMENTS.find((b) => this.era <= b.max);
    return band.list[(this.rand() * band.list.length) | 0];
  }

  pickResources(type) {
    const pool = [...(RESOURCES[type] ?? RESOURCES.rocky)];
    const n = 2 + ((this.rand() * 2) | 0);
    const out = [];
    while (out.length < n && pool.length) {
      out.push(pool.splice((this.rand() * pool.length) | 0, 1)[0]);
    }
    return out;
  }

  log(year, icon, text) {
    const entry = { year: Math.floor(year), icon, text };
    this.history.push(entry);
    return entry;
  }

  /** Avanza un año. Devuelve las entradas de historia generadas. */
  tickYear(year) {
    if (!this.alive) return [];
    const out = [];
    const era = ERAS[this.era];

    // Crecimiento logístico hacia la capacidad de la era
    const g = 0.003 + this.era * 0.0015 + this.economy * 0.0004;
    this.population += this.population * g * (1 - this.population / era.cap);

    // Avance de era (duración media = era.dur años)
    if (this.era < ERAS.length - 1 && this.rand() < 1 / era.dur) {
      this.era++;
      const next = ERAS[this.era];
      this.military = Math.min(10, this.military + 0.6);
      this.economy = Math.min(10, this.economy + 0.5);
      this.lifeMod *= 0.5;
      if (this.rand() < 0.6) this.government = this.pickGovernment();
      out.push(this.log(year, '✦', `${next.advent} Comienza la era ${next.name} de los ${this.name}.`));
    }

    // Evento aleatorio (~1 cada 80 años)
    if (this.rand() < 0.012) {
      const e = rollEvent(this, year);
      if (e) out.push(e);
    }

    if (this.population < 500) {
      this.alive = false;
      out.push(this.log(year, '☠', `Los ${this.name} se extinguen.`));
    }
    return out;
  }
}
