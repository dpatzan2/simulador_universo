
export const PRESETS = {
  'Sistema Solar': {
    description: 'Nuestro hogar: 8 planetas alrededor de una enana amarilla G2V.',
    star: {
      name: 'Sol',
      class: 'Enana amarilla · G2V',
      radius: '696 340 km',
      distance: '8,3 min luz (1 UA)',
      age: '4 600 M de años',
    },
    settings: {
      sunRadius: 14, sunActivity: 1, lightIntensity: 400, showBelt: true,
      bloomStrength: 0.9, bloomRadius: 0.6, bloomThreshold: 0.18, exposure: 1.0,
      sunHot: '#fff3c4', sunCool: '#ff5a00',
    },
    planets: [
      { name: 'Mercurio', type: 'rocky', color: '#9c8a7a', radius: 1.2, distance: 30, au: 0.387, orbitSpeed: 1.6, rotationSpeed: 0.05, eccentricity: 0.21 },
      { name: 'Venus', type: 'rocky', color: '#d9b380', radius: 2.2, distance: 44, au: 0.723, orbitSpeed: 1.17, rotationSpeed: 0.03, atmosphere: true, atmosphereColor: '#e8c878' },
      { name: 'Tierra', type: 'earth', color: '#3a7d44', radius: 2.3, distance: 60, au: 1.0, orbitSpeed: 1.0, rotationSpeed: 0.5, moons: 1, atmosphere: true, atmosphereColor: '#6fb7ff', tilt: 0.41 },
      { name: 'Marte', type: 'rocky', color: '#c1543c', radius: 1.6, distance: 80, au: 1.524, orbitSpeed: 0.81, rotationSpeed: 0.48, moons: 2, eccentricity: 0.09, tilt: 0.44 },
      { name: 'Júpiter', type: 'gas', color: '#c8a06a', radius: 8.5, distance: 165, au: 5.203, orbitSpeed: 0.44, rotationSpeed: 1.2, moons: 4, tilt: 0.05 },
      { name: 'Saturno', type: 'gas', color: '#d9c08a', radius: 7.2, distance: 215, au: 9.537, orbitSpeed: 0.33, rotationSpeed: 1.1, rings: true, ringColor: '#d9c8a4', moons: 5, tilt: 0.47 },
      { name: 'Urano', type: 'ice', color: '#9fe3e8', radius: 4.0, distance: 265, au: 19.19, orbitSpeed: 0.23, rotationSpeed: 0.7, rings: true, ringColor: '#bfeef2', moons: 3, tilt: 1.71 },
      { name: 'Neptuno', type: 'ice', color: '#3f5fd4', radius: 3.9, distance: 305, au: 30.07, orbitSpeed: 0.18, rotationSpeed: 0.75, moons: 2, atmosphere: true, atmosphereColor: '#6f8fff', tilt: 0.49 },
    ],
  },

  'TRAPPIST-1': {
    description: 'Enana roja ultrafría a 40 años luz con 7 planetas rocosos, 3 en zona habitable (descubierto 2016-2017).',
    star: {
      name: 'TRAPPIST-1',
      class: 'Enana roja ultrafría · M8V',
      radius: '84 180 km (0,12 R☉)',
      distance: '40,7 años luz',
      age: '7 600 M de años',
    },
    settings: {
      sunRadius: 6, sunActivity: 1.4, lightIntensity: 260, showBelt: false,
      bloomStrength: 1.15, bloomRadius: 0.65, bloomThreshold: 0.15, exposure: 1.0,
      sunHot: '#ffcf9e', sunCool: '#c2330e',
    },
    planets: [
      { name: 'TRAPPIST-1b', type: 'rocky', color: '#b5654a', radius: 1.7, distance: 26, au: 0.0115, orbitSpeed: 2.2, rotationSpeed: 0.1 },
      { name: 'TRAPPIST-1c', type: 'rocky', color: '#c07a52', radius: 1.7, distance: 32, au: 0.0158, orbitSpeed: 1.9, rotationSpeed: 0.1 },
      { name: 'TRAPPIST-1d', type: 'rocky', color: '#c9a06a', radius: 1.3, distance: 38, au: 0.0223, orbitSpeed: 1.6, rotationSpeed: 0.12 },
      { name: 'TRAPPIST-1e', type: 'earth', color: '#3f7d5a', radius: 1.5, distance: 45, au: 0.0293, orbitSpeed: 1.35, rotationSpeed: 0.15, atmosphere: true, atmosphereColor: '#7fc8a8' },
      { name: 'TRAPPIST-1f', type: 'earth', color: '#4a86a8', radius: 1.7, distance: 52, au: 0.0385, orbitSpeed: 1.15, rotationSpeed: 0.15, atmosphere: true, atmosphereColor: '#7fb8d9' },
      { name: 'TRAPPIST-1g', type: 'earth', color: '#5a7fa0', radius: 1.8, distance: 60, au: 0.0469, orbitSpeed: 1.0, rotationSpeed: 0.15, atmosphere: true, atmosphereColor: '#8faec8' },
      { name: 'TRAPPIST-1h', type: 'ice', color: '#9fd0e8', radius: 1.3, distance: 70, au: 0.0619, orbitSpeed: 0.85, rotationSpeed: 0.12 },
    ],
  },

  'Kepler-90': {
    description: 'Análogo del Sistema Solar a 2 545 años luz: 8 planetas, los exteriores gigantes (el 8º hallado con IA en 2017).',
    star: {
      name: 'Kepler-90',
      class: 'Tipo solar · G0V',
      radius: '835 600 km (1,2 R☉)',
      distance: '2 545 años luz',
      age: '2 000 M de años',
    },
    settings: {
      sunRadius: 13, sunActivity: 1, lightIntensity: 380, showBelt: false,
      bloomStrength: 0.95, bloomRadius: 0.6, bloomThreshold: 0.18, exposure: 1.0,
      sunHot: '#fff6d0', sunCool: '#ff8a1f',
    },
    planets: [
      { name: 'Kepler-90b', type: 'rocky', color: '#a88a6a', radius: 1.4, distance: 28, au: 0.074, orbitSpeed: 2.0, rotationSpeed: 0.2 },
      { name: 'Kepler-90c', type: 'rocky', color: '#b59a72', radius: 1.3, distance: 34, au: 0.089, orbitSpeed: 1.75, rotationSpeed: 0.2 },
      { name: 'Kepler-90i', type: 'rocky', color: '#c4856a', radius: 1.4, distance: 41, au: 0.107, orbitSpeed: 1.5, rotationSpeed: 0.2 },
      { name: 'Kepler-90d', type: 'ice', color: '#7fb8d9', radius: 2.7, distance: 50, au: 0.32, orbitSpeed: 1.3, rotationSpeed: 0.4 },
      { name: 'Kepler-90e', type: 'ice', color: '#8fc4d4', radius: 2.5, distance: 60, au: 0.42, orbitSpeed: 1.1, rotationSpeed: 0.4 },
      { name: 'Kepler-90f', type: 'ice', color: '#7fa8c8', radius: 2.7, distance: 72, au: 0.48, orbitSpeed: 0.95, rotationSpeed: 0.4 },
      { name: 'Kepler-90g', type: 'gas', color: '#c8a87a', radius: 6.5, distance: 100, au: 0.71, orbitSpeed: 0.7, rotationSpeed: 0.9, moons: 1 },
      { name: 'Kepler-90h', type: 'gas', color: '#d4b88a', radius: 8.0, distance: 165, au: 1.01, orbitSpeed: 0.45, rotationSpeed: 1.0, moons: 2 },
    ],
  },

  'Próxima Centauri': {
    description: 'La estrella más cercana al Sol (4,2 años luz), enana roja con al menos 3 planetas (Próxima b, 2016).',
    star: {
      name: 'Próxima Centauri',
      class: 'Enana roja · M5.5Ve',
      radius: '107 200 km (0,15 R☉)',
      distance: '4,25 años luz',
      age: '4 850 M de años',
    },
    settings: {
      sunRadius: 5, sunActivity: 1.8, lightIntensity: 220, showBelt: false,
      bloomStrength: 1.2, bloomRadius: 0.7, bloomThreshold: 0.14, exposure: 1.0,
      sunHot: '#ff9c6a', sunCool: '#a82408',
    },
    planets: [
      { name: 'Próxima d', type: 'rocky', color: '#a8765a', radius: 1.1, distance: 24, au: 0.029, orbitSpeed: 2.4, rotationSpeed: 0.1 },
      { name: 'Próxima b', type: 'earth', color: '#4a7a5a', radius: 1.6, distance: 34, au: 0.0485, orbitSpeed: 1.8, rotationSpeed: 0.12, atmosphere: true, atmosphereColor: '#7fb89a' },
      { name: 'Próxima c', type: 'ice', color: '#7f9fd0', radius: 2.8, distance: 190, au: 1.49, orbitSpeed: 0.25, rotationSpeed: 0.5, rings: true, ringColor: '#a8c4e8', moons: 1 },
    ],
  },

  'HR 8799': {
    description: 'Estrella joven a 133 años luz: primer sistema multiplanetario fotografiado directamente (2008), 4 supergigantes gaseosos y discos de escombros.',
    star: {
      name: 'HR 8799',
      class: 'Estrella joven · F0V (γ Doradus)',
      radius: '925 100 km (1,34 R☉)',
      distance: '133 años luz',
      age: '30-60 M de años',
    },
    settings: {
      sunRadius: 16, sunActivity: 0.8, lightIntensity: 520, showBelt: true,
      bloomStrength: 1.2, bloomRadius: 0.65, bloomThreshold: 0.16, exposure: 1.0,
      sunHot: '#ffffff', sunCool: '#9ab8ff',
    },
    planets: [
      { name: 'HR 8799 e', type: 'gas', color: '#c89a6a', radius: 6.8, distance: 90, au: 16.4, orbitSpeed: 0.5, rotationSpeed: 1.0, moons: 1 },
      { name: 'HR 8799 d', type: 'gas', color: '#b87a5a', radius: 7.2, distance: 165, au: 26.7, orbitSpeed: 0.38, rotationSpeed: 1.0, moons: 1 },
      { name: 'HR 8799 c', type: 'gas', color: '#a8927a', radius: 7.5, distance: 230, au: 42.9, orbitSpeed: 0.28, rotationSpeed: 0.9, moons: 2 },
      { name: 'HR 8799 b', type: 'gas', color: '#8aa0b8', radius: 6.5, distance: 300, au: 68, orbitSpeed: 0.2, rotationSpeed: 0.85, moons: 1 },
    ],
  },
};

const NAME_PARTS_A = ['Ze', 'Ka', 'Or', 'Ve', 'Tha', 'Lu', 'My', 'Xan', 'Qua', 'Eri', 'No', 'Cal'];
const NAME_PARTS_B = ['lon', 'ria', 'dus', 'mir', 'thos', 'nia', 'rax', 'vel', 'dor', 'phis'];

export function randomPlanetConfig(existingCount) {
  const types = ['rocky', 'earth', 'gas', 'ice', 'lava'];
  const type = types[(Math.random() * types.length) | 0];
  const name =
    NAME_PARTS_A[(Math.random() * NAME_PARTS_A.length) | 0] +
    NAME_PARTS_B[(Math.random() * NAME_PARTS_B.length) | 0];

  return {
    name,
    type,
    color: `#${new Array(3)
      .fill(0)
      .map(() => Math.floor(80 + Math.random() * 175).toString(16).padStart(2, '0'))
      .join('')}`,
    radius: type === 'gas' ? 5 + Math.random() * 4 : 1.5 + Math.random() * 3,
    distance: 40 + existingCount * 34 + Math.random() * 24,
    get au() {
      return this.distance / 60; // equivalencia artística: 60 unidades ≈ 1 UA
    },
    orbitSpeed: 0.1 + Math.random() * 1.2,
    rotationSpeed: 0.2 + Math.random() * 0.9,
    eccentricity: Math.random() * 0.18,
    tilt: (Math.random() - 0.5) * 0.8,
    inclination: (Math.random() - 0.5) * 0.18,
    rings: Math.random() < 0.35,
    ringColor: '#cbb89a',
    moons: (Math.random() * 4) | 0,
    atmosphere: Math.random() < 0.5,
    atmosphereColor: '#6fb7ff',
    seed: (Math.random() * 1e6) | 0,
  };
}
