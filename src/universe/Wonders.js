import * as THREE from 'three';
import { BlackHole } from './BlackHole.js';
import { Sun } from './Sun.js';
import { mulberry32 } from '../utils/noise.js';
import { createNebulaTexture, createGlowTexture, createStarTexture } from '../utils/textures.js';

/**
 * Catálogo de objetos famosos del universo real, visitables desde el panel.
 * Cada maravilla define cómo construirse, su distancia de cámara y su ficha de datos.
 */
const CATALOG = {
  'Sagitario A*': {
    camDist: 120,
    info: {
      type: 'Agujero negro supermasivo',
      rows: [
        ['Masa', '4,15 millones M☉'],
        ['Distancia', '26 670 años luz'],
        ['Ubicación', 'Centro de la Vía Láctea'],
        ['Hito', 'Nobel de Física 2020 · foto EHT 2022'],
      ],
    },
    build() {
      const bh = new BlackHole({
        radius: 9,
        diskOuter: 5,
        tilt: 0.3,
        colorHot: '#fff3dc',
        colorMid: '#ffa83d',
        colorEdge: '#86260a',
        beaming: 0.7,
        diskSpeed: 0.6,
      });
      return { group: bh.group, update: (dt, t) => bh.update(dt, t) };
    },
  },

  'M87*': {
    camDist: 170,
    info: {
      type: 'Agujero negro supermasivo con jet',
      rows: [
        ['Masa', '6 500 millones M☉'],
        ['Distancia', '55 millones de años luz'],
        ['Hito', 'Primera imagen de un agujero negro (EHT, 2019)'],
        ['Jet relativista', '~5 000 años luz de longitud'],
      ],
    },
    build() {
      const bh = new BlackHole({
        radius: 12,
        diskOuter: 4.4,
        tilt: 0.55,
        colorHot: '#fff1d0',
        colorMid: '#ff9220',
        colorEdge: '#6e1e04',
        beaming: 0.85,
        diskSpeed: 0.45,
        jets: true,
        jetColor: '#a8c8ff',
        jetLength: 16,
      });
      return { group: bh.group, update: (dt, t) => bh.update(dt, t) };
    },
  },

  'TON 618': {
    camDist: 260,
    info: {
      type: 'Cuásar ultramasivo',
      rows: [
        ['Masa', '~66 000 millones M☉'],
        ['Distancia', '18 800 millones de años luz'],
        ['Luminosidad', '140 billones de soles'],
        ['Récord', 'Uno de los agujeros negros más masivos conocidos'],
      ],
    },
    build() {
      const bh = new BlackHole({
        radius: 20,
        diskOuter: 6,
        tilt: 0.42,
        colorHot: '#ffffff',
        colorMid: '#7fb8ff',
        colorEdge: '#1a2a8a',
        beaming: 0.9,
        brightness: 1.5,
        diskSpeed: 0.35,
        jets: true,
        jetColor: '#cfe4ff',
        jetLength: 22,
      });
      return { group: bh.group, update: (dt, t) => bh.update(dt, t) };
    },
  },

  'Cygnus X-1': {
    camDist: 150,
    info: {
      type: 'Binaria de rayos X · agujero negro estelar',
      rows: [
        ['Masa', '21 M☉ + supergigante azul'],
        ['Distancia', '7 200 años luz'],
        ['Hito', 'Primer agujero negro confirmado (1971)'],
        ['Anécdota', 'Apuesta Hawking-Thorne (Hawking perdió)'],
      ],
    },
    build() {
      const bh = new BlackHole({
        radius: 5,
        diskOuter: 6,
        tilt: 0.25,
        colorHot: '#f0f6ff',
        colorMid: '#7fa8ff',
        colorEdge: '#23206e',
        beaming: 0.65,
        diskSpeed: 0.8,
      });
      bh.addCompanion({ distance: 70, radius: 16, color: '#cfe2ff' });
      return { group: bh.group, update: (dt, t) => bh.update(dt, t) };
    },
  },

  'Pilares de la Creación': {
    camDist: 220,
    info: {
      type: 'Nebulosa del Águila (M16) · vivero estelar',
      rows: [
        ['Tamaño', 'Columnas de 4-5 años luz'],
        ['Distancia', '7 000 años luz'],
        ['Hito', 'Foto icónica del Hubble (1995) y JWST (2022)'],
        ['Contenido', 'Estrellas naciendo en gas y polvo'],
      ],
    },
    build() {
      const group = new THREE.Group();
      const rand = mulberry32(2016);
      const pillars = [
        { x: -45, h: 110, w: 30 },
        { x: 5, h: 85, w: 24 },
        { x: 45, h: 62, w: 20 },
      ];

      for (const [pi, p] of pillars.entries()) {
        const segments = 9;
        for (let i = 0; i < segments; i++) {
          const f = i / (segments - 1);
          const hue = 0.08 + rand() * 0.04; // tonos pardos/dorados
          const sprite = new THREE.Sprite(
            new THREE.SpriteMaterial({
              map: createNebulaTexture(hue, 100 + pi * 31 + i * 7),
              transparent: true,
              opacity: 0.5 + rand() * 0.25,
              depthWrite: false,
              rotation: rand() * Math.PI,
            })
          );
          const width = p.w * (1.15 - f * 0.45);
          sprite.position.set(
            p.x + (rand() - 0.5) * 8,
            -40 + f * p.h,
            (rand() - 0.5) * 14
          );
          sprite.scale.set(width * 2.0, width * 2.6, 1);
          group.add(sprite);
        }
        // Estrellas jóvenes brillantes en las puntas
        const tip = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: createGlowTexture('rgba(200,225,255,1)', 'rgba(60,110,255,0)', 128),
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        tip.position.set(p.x, -40 + p.h + 6, 0);
        tip.scale.setScalar(14 + rand() * 8);
        group.add(tip);
      }

      // Resplandor verdoso de fondo (emisión de oxígeno, como en la foto del Hubble)
      const back = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: createNebulaTexture(0.38, 555),
          transparent: true,
          opacity: 0.3,
          depthWrite: false,
        })
      );
      back.position.set(0, 15, -70);
      back.scale.set(380, 300, 1);
      group.add(back);

      // Estrellas dispersas recién nacidas
      for (let i = 0; i < 22; i++) {
        const s = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: createStarTexture(32),
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            opacity: 0.8,
          })
        );
        s.position.set((rand() - 0.5) * 220, (rand() - 0.5) * 160, (rand() - 0.5) * 80);
        s.scale.setScalar(2 + rand() * 5);
        group.add(s);
      }

      return { group, update: () => {} };
    },
  },

  'Nebulosa del Cangrejo': {
    camDist: 190,
    info: {
      type: 'Remanente de supernova (M1) con púlsar',
      rows: [
        ['Origen', 'Supernova vista el año 1054'],
        ['Distancia', '6 500 años luz'],
        ['Púlsar', 'Gira 30 veces por segundo'],
        ['Expansión', '1 500 km/s'],
      ],
    },
    build() {
      const group = new THREE.Group();
      const rand = mulberry32(1054);

      // Cáscara de filamentos en expansión (naranjas y rojizos)
      for (let i = 0; i < 26; i++) {
        const hue = rand() < 0.6 ? 0.03 + rand() * 0.05 : 0.45 + rand() * 0.1;
        const sprite = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: createNebulaTexture(hue, 300 + i * 13),
            transparent: true,
            opacity: 0.3 + rand() * 0.3,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            rotation: rand() * Math.PI,
          })
        );
        const theta = rand() * Math.PI * 2;
        const phi = Math.acos(2 * rand() - 1);
        const r = 30 + rand() * 28;
        sprite.position.set(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.cos(phi) * 0.8,
          r * Math.sin(phi) * Math.sin(theta)
        );
        sprite.scale.setScalar(45 + rand() * 50);
        group.add(sprite);
        sprite.userData.dir = sprite.position.clone().normalize();
      }

      // Púlsar central
      const pulsar = new THREE.Mesh(
        new THREE.SphereGeometry(1.4, 24, 24),
        new THREE.MeshBasicMaterial({ color: 0xeaf2ff })
      );
      const pulse = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: createGlowTexture('rgba(200,225,255,1)', 'rgba(80,140,255,0)', 128),
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      pulse.scale.setScalar(16);
      group.add(pulsar, pulse);

      // Haces de radiación tipo faro
      const beams = new THREE.Group();
      for (const dir of [1, -1]) {
        const beam = new THREE.Mesh(
          new THREE.ConeGeometry(4.5, 90, 16, 1, true),
          new THREE.MeshBasicMaterial({
            color: 0x9fc8ff,
            transparent: true,
            opacity: 0.16,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
          })
        );
        beam.position.y = dir * 46;
        if (dir === 1) beam.rotation.x = Math.PI;
        beams.add(beam);
      }
      beams.rotation.z = 0.5;
      group.add(beams);

      return {
        group,
        update: (dt, t) => {
          beams.rotation.y = t * 7;
          pulse.scale.setScalar(13 + Math.sin(t * 18) * 4);
          pulse.material.opacity = 0.7 + Math.sin(t * 18) * 0.3;
          // Expansión lenta y continua de los filamentos
          group.children.forEach((c) => {
            if (c.userData.dir) c.position.addScaledVector(c.userData.dir, dt * 0.4);
          });
        },
      };
    },
  },

  'Betelgeuse': {
    camDist: 240,
    info: {
      type: 'Supergigante roja (α Orionis)',
      rows: [
        ['Radio', '~764 R☉ (llegaría hasta Júpiter)'],
        ['Distancia', '548 años luz'],
        ['Edad', '~10 M de años, cerca del final'],
        ['Destino', 'Explotará como supernova "pronto"'],
      ],
    },
    build() {
      const star = new Sun({ radius: 52 });
      star.setColors('#ffc89a', '#b3210a');
      star.setActivity(1.6);
      star.light.intensity = 600;
      return { group: star.group, update: (dt, t) => star.update(t) };
    },
  },
};

export const WONDER_NAMES = Object.keys(CATALOG);

export class WonderManager {
  constructor(scene) {
    this.scene = scene;
    this.built = new Map();
    this.active = null;
  }

  show(name) {
    this.hide();
    if (!this.built.has(name)) {
      this.built.set(name, CATALOG[name].build());
    }
    const wonder = this.built.get(name);
    this.scene.add(wonder.group);
    this.active = { name, ...wonder };
    return CATALOG[name];
  }

  hide() {
    if (this.active) {
      this.scene.remove(this.active.group);
      this.active = null;
    }
  }

  getMeta(name) {
    return CATALOG[name];
  }

  update(dt, t) {
    this.active?.update(dt, t);
  }
}
