const archive = 'https://exoplanetarchive.ipac.caltech.edu/overview/';
const planetCatalog = 'https://science.nasa.gov/exoplanet-catalog/';

export const observedSystems = [
  {
    position: [1290, -247, 361],
    inclination: 0.38,
    lightYears: 4.24,
    star: {
      id: 'proxima-centauri', name: 'Proxima Centauri', kind: 'star_red', color: '#f87171', radius: 6,
      type: 'Red dwarf star', diameter: '≈0.15 × Sun', temp: '≈3,050 K',
      desc: 'Proxima Centauri is the nearest star to the Sun and a member of the Alpha Centauri system. It is a faint red dwarf that produces powerful flares.',
      source: `${archive}Proxima%20Centauri%20b`
    },
    planets: [
      {
        id: 'proxima-centauri-b', name: 'Proxima Centauri b', kind: 'planet', color: '#a58a76',
        surface: 'basalt', radius: 2.7, sceneOrbitRadius: 27, phase: 0.8, sceneOrbitSpeed: 0.10,
        type: 'Super-Earth', diameter: '≈1.02 × Earth (estimate)', orbitRadius: '0.049 AU', period: '11.2 days',
        desc: 'Astronomers announced Proxima Centauri b in 2016 after detecting the motion it causes in its host star. Its surface and any atmosphere are still uncertain.',
        source: `${planetCatalog}proxima-centauri-b/`
      }
    ]
  },
  {
    position: [-80, 216, 608],
    inclination: -0.58,
    lightYears: 40,
    star: {
      id: 'trappist-1', name: 'TRAPPIST-1', kind: 'star_red', color: '#fb923c', radius: 5.5,
      type: 'Ultracool red dwarf star', diameter: '≈0.12 × Sun',
      desc: 'Seven known rocky planets orbit this ultracool red dwarf. The planets periodically block a small fraction of its light as they pass in front of it from Earth’s perspective.',
      source: `${archive}TRAPPIST-1`
    },
    planets: [
      {
        id: 'trappist-1-b', name: 'TRAPPIST-1 b', kind: 'planet', color: '#ac856d',
        surface: 'dark-rock', radius: 2.9, sceneOrbitRadius: 25, phase: 1.2, sceneOrbitSpeed: 0.18,
        type: 'Rocky exoplanet', diameter: '≈1.12 × Earth', orbitRadius: '0.0115 AU', period: '1.5 days',
        desc: 'TRAPPIST-1 b is the innermost known planet in the system. It completes a year in about a day and a half as it circles close to the star.',
        source: `${planetCatalog}trappist-1-b/`
      },
      {
        id: 'trappist-1-e', name: 'TRAPPIST-1 e', kind: 'planet', color: '#9d9a87',
        surface: 'basalt', radius: 2.5, sceneOrbitRadius: 51, phase: -0.9, sceneOrbitSpeed: 0.09,
        type: 'Rocky exoplanet', diameter: '≈0.92 × Earth', orbitRadius: '0.0293 AU', period: '6.1 days',
        desc: 'TRAPPIST-1 e is the fourth planet from the star and lies in its habitable zone. Its surface conditions and the presence of liquid water remain unknown.',
        source: `${planetCatalog}trappist-1-e/`
      }
    ]
  },
  {
    position: [854, 248, -828],
    inclination: 0.69,
    lightYears: 50.4,
    star: {
      id: '51-pegasi', name: '51 Pegasi', kind: 'star', color: '#fde68a', radius: 10.2,
      type: 'Sun-like star', diameter: '≈1.29 × Sun', temp: '≈5,773 K',
      desc: '51 Pegasi, also called Helvetios, is a Sun-like star in Pegasus. Its slight wobble helped astronomers identify a close-orbiting giant planet in 1995.',
      source: `${archive}51%20pegasi`
    },
    planets: [
      {
        id: '51-pegasi-b', name: '51 Pegasi b', kind: 'exoplanet_emerald', color: '#bfa381',
        surface: 'gas', radius: 5.5, sceneOrbitRadius: 31, phase: -2, sceneOrbitSpeed: 0.13,
        type: 'Hot Jupiter', diameter: '≈1.26 × Jupiter (estimate)', orbitRadius: '0.052 AU', period: '4.2 days',
        desc: '51 Pegasi b, also called Dimidium, was the first planet confirmed around a Sun-like star. It is a gas giant with an orbit far closer to its star than Mercury is to the Sun.',
        source: `${planetCatalog}51-pegasi-b/`
      }
    ]
  }
];
