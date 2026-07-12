# Universo 3D

Universo interactivo en 3D construido con [Three.js](https://threejs.org/) y Vite. Sistemas estelares reales, completamente procedurales, animados y personalizables en tiempo real.

## Ejecutar

```bash
npm install
npm run dev
```

Abre `http://localhost:5173`.

## Características

- **Sol con shaders GLSL**: superficie de plasma animada con ruido simplex, manchas solares, limbo brillante, corona pulsante y halo.
- **Planetas procedurales**: texturas generadas al vuelo (5 tipos: rocoso, habitable, gigante gaseoso, helado y volcánico), nubes animadas, atmósferas con efecto Fresnel, anillos y lunas orbitando.
- **Entorno espacial**: 12 000+ estrellas con parpadeo, nebulosas de colores, cinturón de 1 400 asteroides instanciados y un cometa con cola de partículas que acelera en el perihelio (2ª ley de Kepler).
- **Animaciones**: órbitas elípticas con excentricidad e inclinación, rotación axial, modo cinemático que recorre los planetas automáticamente.
- **Interacción**: clic en un planeta para enfocarlo y seguirlo con la cámara; tarjeta con sus datos; arrastra para orbitar, rueda para acercar.
- **Civilizaciones procedurales**: los planetas habitables pueden generar vida inteligente que evoluciona en vivo por 11 eras (del fuego a la interplanetaria) con nombre, idioma, gobierno, religión, población y eventos aleatorios (guerras, pandemias, colapsos, edades de oro). Enciclopedia y línea temporal en la tarjeta del planeta, feed de eventos en pantalla, luces de ciudad nocturnas desde la era industrial, satélites y colonización de otros planetas desde la era espacial, y contacto/guerra entre civilizaciones. Autochequeo: `node src/civs/selfcheck.js`.

## Sistemas estelares incluidos

Todos basados en sistemas reales:

| Sistema | Descripción |
| --- | --- |
| Sistema Solar | Nuestros 8 planetas, con la Luna, las lunas de Marte, los anillos de Saturno, la inclinación extrema de Urano y el cinturón de asteroides. |
| TRAPPIST-1 | Enana roja ultrafría a 40 años luz con 7 planetas rocosos, 3 de ellos en zona habitable (2016-2017). |
| Kepler-90 | Análogo del Sistema Solar a 2 545 años luz con 8 planetas; el octavo se descubrió con IA en 2017. |
| Próxima Centauri | La estrella más cercana al Sol (4,2 años luz), enana roja con al menos 3 planetas. |
| HR 8799 | Primer sistema multiplanetario fotografiado directamente (2008): 4 supergigantes gaseosos y discos de escombros. |

## Personalización (panel lateral)

- Velocidad del tiempo, pausa, órbitas, etiquetas, cinturón, cometa y nebulosas.
- Bloom, exposición, parpadeo y cantidad de estrellas.
- Tamaño, colores, actividad e intensidad de la estrella.
- Editor de planetas: nombre, tipo, color, radio, distancia, velocidades, excentricidad, inclinación, anillos, lunas, atmósfera y regeneración de superficie.
- Añadir planetas aleatorios o eliminarlos.
- Captura de pantalla en PNG.

## Estructura

```
src/
├── main.js              # Escena, postprocesado, cámara, bucle de animación
├── universe/
│   ├── Sun.js           # Sol con shader de plasma
│   ├── Planet.js        # Planetas, lunas, anillos, atmósferas
│   ├── Starfield.js     # Campo de estrellas con shader de parpadeo
│   ├── Nebula.js        # Nebulosas de fondo
│   ├── AsteroidBelt.js  # Cinturón instanciado
│   └── Comet.js         # Cometa con cola de partículas
├── civs/
│   ├── Civilization.js  # Estado y tick anual de una civilización
│   ├── CivManager.js    # Nacimientos, colonización, contacto entre civs
│   ├── events.js        # Eras, gobiernos y tabla de eventos aleatorios
│   ├── names.js         # Generador silábico de nombres
│   └── selfcheck.js     # Autochequeo headless (node)
├── utils/
│   ├── noise.js         # Ruido de valor 3D + fBm + ridged
│   └── textures.js      # Generación procedural de texturas en canvas
├── data/presets.js      # Sistemas estelares reales y generador aleatorio
└── ui/panel.js          # Panel de personalización (lil-gui)
```
