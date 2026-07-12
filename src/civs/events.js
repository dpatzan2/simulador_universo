// Datos estáticos y eventos aleatorios de la simulación de civilizaciones.
// Módulo puro (sin three.js ni DOM) para poder testearlo en node.

export const ERAS = [
  { name: 'Primitiva', dur: 2800, cap: 1e5, life: 26, advent: '' },
  { name: 'del Fuego', dur: 2400, cap: 4e5, life: 28, advent: 'Descubren el fuego.' },
  { name: 'Agrícola', dur: 1800, cap: 5e6, life: 30, advent: 'Desarrollan la agricultura.' },
  { name: 'Antigua', dur: 1200, cap: 6e7, life: 34, advent: 'Inventan la escritura; nacen las primeras ciudades.' },
  { name: 'Medieval', dur: 700, cap: 3e8, life: 36, advent: 'Se forjan grandes reinos e imperios.' },
  { name: 'de la Pólvora', dur: 400, cap: 7e8, life: 40, advent: 'Inventan la pólvora y la imprenta.' },
  { name: 'Industrial', dur: 180, cap: 2e9, life: 52, advent: 'Revolución industrial: humo y máquinas de vapor.' },
  { name: 'Atómica', dur: 90, cap: 6e9, life: 66, advent: 'Liberan la energía del átomo.' },
  { name: 'de la Información', dur: 80, cap: 1e10, life: 76, advent: 'Redes globales conectan todo el planeta.' },
  { name: 'Espacial', dur: 150, cap: 1.4e10, life: 86, advent: 'Alcanzan la órbita: comienza la era espacial.' },
  { name: 'Interplanetaria', dur: Infinity, cap: 4e10, life: 100, advent: 'Dominan el viaje interplanetario.' },
];

export const ECONOMIES = [
  'Caza y recolección', 'Caza y recolección', 'Agraria', 'Agraria y comercio',
  'Mercantil', 'Mercantil', 'Industrial', 'Industrial global', 'Digital',
  'Orbital', 'Post-escasez',
];

export const GOVERNMENTS = [
  { max: 2, list: ['Tribus nómadas', 'Consejo de clanes', 'Jefatura'] },
  { max: 5, list: ['Monarquía', 'Imperio', 'Teocracia', 'Ciudades-estado'] },
  { max: 8, list: ['República', 'Democracia', 'Dictadura', 'Tecnocracia'] },
  { max: 10, list: ['Federación planetaria', 'Consejo estelar', 'Mente colectiva', 'IA gobernante'] },
];

export const RESOURCES = {
  rocky: ['Hierro', 'Titanio', 'Silicio', 'Cobre', 'Tierras raras'],
  earth: ['Agua', 'Biomasa', 'Hierro', 'Tierras raras', 'Uranio'],
  ice: ['Agua', 'Helio-3', 'Metano', 'Deuterio'],
  lava: ['Azufre', 'Titanio', 'Obsidiana', 'Metales raros'],
  gas: ['Helio-3', 'Hidrógeno'],
};

const DISCOVERIES = [
  [],
  ['las herramientas de piedra pulida', 'el arte rupestre'],
  ['la rueda', 'la cerámica', 'la metalurgia del bronce'],
  ['las matemáticas', 'la navegación', 'el calendario'],
  ['la brújula', 'el acero', 'la arquitectura monumental'],
  ['el telescopio', 'la medicina moderna'],
  ['la electricidad', 'el ferrocarril', 'la vacuna'],
  ['el vuelo', 'el radar', 'la penicilina'],
  ['internet', 'la ingeniería genética', 'la inteligencia artificial'],
  ['la fusión nuclear', 'los motores de plasma'],
  ['los ascensores espaciales', 'la criogenia'],
];

const DISASTERS = [
  'Un terremoto devastador', 'Una erupción volcánica', 'Una gran inundación',
  'Una sequía de décadas', 'Un megahuracán',
];

/**
 * Sorteo ponderado de un evento aleatorio para `civ` en el año `year`.
 * Aplica sus efectos y devuelve la entrada de historia, o null si no hay candidatos.
 */
export function rollEvent(civ, year) {
  const r = civ.rand;
  const era = civ.era;
  const pick = (a) => a[(r() * a.length) | 0];
  const events = [];
  const add = (w, fn) => events.push({ w, fn });

  if (DISCOVERIES[era].length) {
    add(30, () => {
      civ.economy = Math.min(10, civ.economy + 0.2);
      return civ.log(year, '✧', `Los ${civ.name} descubren ${pick(DISCOVERIES[era])}.`);
    });
  }
  if (era >= 1) {
    add(12, () => {
      const k = 0.1 + r() * 0.25;
      civ.population *= 1 - k;
      civ.lifeMod -= 2;
      return civ.log(year, '☣', `Una pandemia mata al ${Math.round(k * 100)} % de la población.`);
    });
  }
  add(12, () => {
    const k = 0.03 + r() * 0.1;
    civ.population *= 1 - k;
    return civ.log(year, '⌁', `${pick(DISASTERS)} sacude ${civ.homeName}.`);
  });
  if (era >= 2) {
    add(12, () => {
      civ.economy = Math.min(10, civ.economy + 1);
      return civ.log(year, '❁', 'Edad de oro: florecen las artes y el comercio.');
    });
    add(10, () => {
      const k = 0.05 + r() * 0.1;
      civ.population *= 1 - k;
      civ.military = Math.min(10, civ.military + 0.4);
      return civ.log(year, '⚔', 'Estalla una guerra civil.');
    });
    add(6, () => {
      civ.religion = civ.namer.religion();
      return civ.log(year, '☽', `Nace una nueva fe: ${civ.religion}.`);
    });
  }
  if (era >= 3) {
    add(8, () => {
      civ.government = civ.pickGovernment();
      return civ.log(year, '♜', `Revolución: ${civ.government} toma el poder.`);
    });
    add(3, () => {
      civ.era = Math.max(0, civ.era - 1);
      civ.population *= 0.7;
      return civ.log(year, '▼', 'Colapso: una edad oscura hace retroceder la civilización.');
    });
  }
  if (era >= 4) {
    add(8, () => {
      const k = 0.08 + r() * 0.17;
      civ.population *= 1 - k;
      civ.military = Math.min(10, civ.military + 1);
      const w = civ.namer.war();
      civ.conflicts.push(w);
      return civ.log(year, '⚔', `${w}: muere el ${Math.round(k * 100)} % de la población.`);
    });
  }
  if (era >= 7 && era <= 9) {
    add(1.5, () => {
      const k = 0.55 + r() * 0.4;
      civ.population *= 1 - k;
      civ.era = Math.max(0, civ.era - 2);
      civ.military = Math.max(0, civ.military - 2);
      return civ.log(year, '☢', 'Guerra nuclear: la civilización queda devastada.');
    });
  }
  add(0.3, () => {
    civ.population *= 0.02;
    return civ.log(year, '☄', `Un asteroide masivo impacta ${civ.homeName}.`);
  });

  const total = events.reduce((s, e) => s + e.w, 0);
  let t = r() * total;
  for (const e of events) {
    t -= e.w;
    if (t <= 0) return e.fn();
  }
  return null;
}
