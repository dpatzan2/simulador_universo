// Autochequeo de la simulación de civilizaciones: `node src/civs/selfcheck.js`
import assert from 'node:assert';
import { Civilization } from './Civilization.js';
import { ERAS } from './events.js';

let reachedSpace = 0;
let extinct = 0;

for (let seed = 1; seed <= 30; seed++) {
  const civ = new Civilization({ seed, planetName: 'Test', planetType: 'earth', year: 1 });
  for (let y = 2; y <= 40000 && civ.alive; y++) civ.tickYear(y);

  assert(Number.isFinite(civ.population) && civ.population >= 0, `población inválida (seed ${seed})`);
  assert(civ.era >= 0 && civ.era < ERAS.length, `era fuera de rango (seed ${seed})`);
  assert(civ.history.length >= 2, `historia vacía (seed ${seed})`);
  assert(
    civ.history.every((e) => Number.isFinite(e.year) && e.text && e.icon),
    `entrada de historia rota (seed ${seed})`
  );
  assert(civ.lifeExpectancy >= 15, `esperanza de vida inválida (seed ${seed})`);
  if (civ.era >= 9) reachedSpace++;
  if (!civ.alive) extinct++;
}

assert(reachedSpace > 0, 'ninguna civilización llegó a la era espacial en 40 000 años');
console.log(`OK — ${reachedSpace}/30 llegaron a la era espacial, ${extinct}/30 se extinguieron`);
