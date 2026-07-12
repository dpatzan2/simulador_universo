import { mulberry32 } from '../utils/noise.js';

const SYL = [
  'ka', 'ra', 'ne', 'vi', 'ta', 'lor', 'an', 'zu', 'mi', 'xe', 'dra', 'on',
  'ith', 'ur', 'bel', 'sha', 'qi', 'ven', 'os', 'ul', 'ar', 'el', 'ion', 'ny',
  'tor', 'ess', 'ha', 'ri', 'val', 'or', 'ke', 'ish',
];

const cap = (s) => s[0].toUpperCase() + s.slice(1);

/** Generador determinista de nombres para una civilización. */
export function makeNamer(seed) {
  const rand = mulberry32(seed);
  const pick = (a) => a[(rand() * a.length) | 0];
  const word = (n = 2) => {
    let w = '';
    for (let i = 0; i < n; i++) w += pick(SYL);
    return cap(w);
  };
  return {
    word,
    species: () => word(2) + pick(['ns', 'ri', 'ari', 'itas', 'os', 'ex', 'ianos', 'ues']),
    language: () => word(2) + pick(['iano', 'ish', 'vek', 'uro', 'ki']),
    religion: () =>
      pick(['Culto', 'Orden', 'Fe', 'Templo', 'Camino']) +
      ' ' +
      pick(['Solar', 'Lunar', 'del Vacío', 'de la Llama', 'Estelar', 'del Ciclo', 'de los Ancestros', 'de las Mareas']),
    capital: () => word(2) + pick([' Prime', 'polis', ' Nova', 'grad', 'ion', 'a']),
    war: () =>
      'Guerra de ' +
      pick(['los Tres Soles', 'las Cenizas', 'los Cien Años', 'las Mareas', 'la Aurora', 'los Dos Tronos', 'la Sal', 'las Estrellas Rotas']),
  };
}
