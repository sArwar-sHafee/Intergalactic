const geology = {
  rock: {
    title: 'Rocky highlands', sky: '#171621', haze: '#867064', land: '#4e413d', light: '#b4a292',
    relief: 14, grain: 0.024, atmosphere: 0.15
  },
  basalt: {
    title: 'Basalt plains', sky: '#070b19', haze: '#72758a', land: '#373744', light: '#9294a1',
    relief: 11, grain: 0.022, craters: 20
  },
  'dark-rock': {
    title: 'Impact highlands', sky: '#080a13', haze: '#5b5663', land: '#29252e', light: '#746b71',
    relief: 20, grain: 0.025, craters: 15
  },
  dust: {
    title: 'Dust basin', sky: '#80596a', haze: '#ecb290', land: '#754332', light: '#da9260',
    relief: 18, grain: 0.021, atmosphere: 0.65, dunes: 0.36
  },
  ice: {
    title: 'Glacial rift', materials: 'ice', sky: '#26375b', haze: '#b8e5f3', land: '#275068', light: '#b0e8ed',
    relief: 22, grain: 0.027, atmosphere: 0.22, ridges: true
  },
  'ice-rock': {
    title: 'Frozen escarpment', materials: 'ice', sky: '#080e21', haze: '#809cbb', land: '#434b64', light: '#aec6da',
    relief: 18, grain: 0.024, ridges: true, craters: 8
  },
  sulfur: {
    title: 'Sulfur flats', materials: 'lava', sky: '#1b1025', haze: '#9e683d', land: '#77602d', light: '#e0c777',
    relief: 13, grain: 0.023, atmosphere: 0.12, craters: 5
  },
  haze: {
    title: 'Hydrocarbon dunes', sky: '#64382a', haze: '#efaa59', land: '#6e4536', light: '#d59755',
    relief: 9, grain: 0.032, atmosphere: 0.94, dunes: 0.75
  },
  lava: {
    title: 'Lava fields', materials: 'lava', sky: '#3e1b2b', haze: '#e6744a', land: '#302032', light: '#79545a',
    relief: 25, grain: 0.025, atmosphere: 0.46, ridges: true
  },
  ocean: {
    title: 'Open ocean', materials: 'water', sky: '#174f8a', haze: '#b5eaf2', land: '#063349', light: '#34a1af',
    relief: 0.55, grain: 0.1, atmosphere: 0.82
  },
  clouds: {
    title: 'Upper cloud deck', materials: 'clouds', sky: '#392d50', haze: '#d2ae95',
    land: '#8d5833', light: '#f7d6aa', relief: 11, grain: 0.01, atmosphere: 0.9
  },
  photosphere: {
    title: 'Photosphere', materials: 'plasma', sky: '#200b16', haze: '#ec6832', land: '#971934', light: '#ffd26d',
    relief: 1.4, grain: 0.045, atmosphere: 0.28
  },
  pulsar: {
    title: 'Neutron-star crust', materials: 'ice', sky: '#0d0e31', haze: '#6830a1', land: '#170c32', light: '#75dafa',
    relief: 16, grain: 0.036, ridges: true
  },
  comet: {
    title: 'Comet nucleus', materials: 'ice', sky: '#071027', haze: '#5387ab', land: '#2d3546', light: '#8ab8cf',
    relief: 23, grain: 0.029, ridges: true, craters: 11
  },
  asteroids: {
    title: 'Asteroid regolith', sky: '#0a0818', haze: '#8b788c', land: '#4a383e', light: '#b19789',
    relief: 13, grain: 0.03, craters: 26
  }
};

const destinations = {
  earth: ['rock', {
    title: 'Alpine coast at dusk', sky: '#777ac6', haze: '#c6a8c6', land: '#294858', light: '#759c72', relief: 29,
    atmosphere: 0.72, waterline: -3, vegetation: true, ridges: true,
    coastalPalette: { water: ['#1653ac', '#55b7f4'], sun: [-0.20, 0.24, -1] }
  }],
  sun: ['photosphere', {
    title: 'Granulated photosphere', sky: '#120608', haze: '#f98c36', land: '#7d230b', light: '#fff0b7',
    relief: 0.42, grain: 0.032, atmosphere: 0.24, plasmaPattern: 'solar'
  }],
  'proxima-centauri': ['photosphere', {
    title: 'Flare-active photosphere', sky: '#180711', haze: '#e54b32', land: '#68212b', light: '#ffab72',
    relief: 0.8, atmosphere: 0.25, plasmaPattern: 'flare'
  }],
  'trappist-1': ['photosphere', {
    title: 'Cool photosphere', sky: '#14081e', haze: '#a92c61', land: '#4a132f', light: '#ff794d',
    relief: 0.7, grain: 0.06, atmosphere: 0.2, plasmaPattern: 'flare'
  }],
  '51-pegasi': ['photosphere', {
    title: 'Quiet photosphere', sky: '#161021', haze: '#eb9955', land: '#803819', light: '#ffe6a3',
    relief: 0.68, atmosphere: 0.19, plasmaPattern: 'quiet'
  }],
  mercury: ['basalt', {
    title: 'Cratered plains', haze: '#bca99a', land: '#4e4543', light: '#b6a392', craters: 29, relief: 16
  }],
  venus: ['haze', {
    title: 'Volcanic plains', sky: '#765139', haze: '#ffd691', land: '#463330', light: '#b58160', relief: 12, dunes: 0
  }],
  mars: ['dust', {
    title: 'Rust-red canyon', sky: '#995d53', haze: '#efaa78', land: '#773723', light: '#e29359',
    relief: 24, ridges: true, dunes: 0.26
  }],
  jupiter: ['clouds', { title: 'Storm belts', sky: '#4b2934', haze: '#f0ba9e', land: '#8a3e3c', light: '#f1ceab', storm: true }],
  saturn: ['clouds', { title: 'Cloud deck beneath the rings', sky: '#5b4951', haze: '#f3d2a1', land: '#96734f', light: '#f9e0a8', relief: 7 }],
  uranus: ['clouds', { title: 'Pale cyan cloud deck', sky: '#255371', haze: '#99d6d9', land: '#3d859a', light: '#bfe4d7', relief: 7 }],
  neptune: ['clouds', { title: 'Simulated diamond rain', diamondRain: true, sky: '#24285c', haze: '#8b99ed', land: '#303e8d', light: '#728bed', storm: true }],
  'kepler-16b': ['clouds', {
    title: 'Cloud deck beneath two suns', sky: '#302747', haze: '#97798b', land: '#655775', light: '#f4bf95',
    binarySunlight: true
  }],
  'earth-satellite-1': ['basalt', { title: 'Lunar mare', land: '#393840', light: '#b8b5b3', craters: 25 }],
  'mars-satellite-1': ['dark-rock', { title: 'Impact rim', land: '#44343a', light: '#a28881', craters: 25 }],
  'mars-satellite-2': ['dust', { title: 'Dust-covered regolith', sky: '#0b0b18', land: '#57423d', light: '#a99682', atmosphere: 0, relief: 7, craters: 7, dunes: 0 }],
  'jupiter-satellite-2': ['ice', { title: 'Fractured ice plains', sky: '#091225', land: '#785e5c', light: '#cadddd', atmosphere: 0, relief: 12 }],
  'jupiter-satellite-3': ['basalt', { title: 'Grooved highlands', land: '#494050', light: '#b5a5ac', relief: 19, ridges: true }],
  'saturn-satellite-1': ['ice', { title: 'Polar ice fractures', sky: '#071421', land: '#547d93', light: '#d6f1f2', atmosphere: 0, relief: 16 }],
  'neptune-satellite-1': ['ice-rock', { title: 'Frozen plains', land: '#564c72', light: '#d4bacb', relief: 10 }],
  'proxima-centauri-b': ['basalt', { title: 'Rocky terminator', sky: '#271524', haze: '#a75843', land: '#4c3036', light: '#bd9177' }],
  'trappist-1-b': ['dark-rock', { title: 'Dark volcanic highlands', haze: '#b76a58', land: '#422e39', light: '#9f766a', ridges: true }],
  'trappist-1-e': ['basalt', { title: 'Weathered basalt basin', haze: '#8b776a', land: '#413f3f', light: '#aaa58c', relief: 14 }],
  '51-pegasi-b': ['clouds', { title: 'Hot Jupiter cloud deck', sky: '#58394b', haze: '#d7a083', land: '#744a52', light: '#deb29a' }]
};

const profilesByKind = {
  planet: 'rock', moon: 'rock', comet: 'comet', asteroids: 'asteroids',
  exoplanet_ice: 'ice', exoplanet_lava: 'lava', exoplanet_ocean: 'ocean', exoplanet_emerald: 'clouds',
  star: 'photosphere', star_blue: 'photosphere', star_red: 'photosphere', pulsar: 'pulsar'
};
const photospheres = {
  star_blue: { sky: '#10142f', haze: '#7097f3', land: '#354899', light: '#d8f3ff', plasmaPattern: 'blue' },
  star_red: { sky: '#250817', haze: '#ea4640', land: '#75132c', light: '#ff9962', relief: 3.5, plasmaPattern: 'giant' }
};
const modeledSurfaceGravity = {
  asteroids: 0.08, comet: 0.02, clouds: 18, ice: 5, lava: 9, ocean: 8, photosphere: 80, pulsar: 200
};

export function getSurfaceProfile(destination) {
  const preset = destinations[destination.id];
  const surface = destination.surface === 'fractured-ice' ? 'ice' : destination.surface;
  const kind = preset?.[0] ?? (Object.hasOwn(geology, surface) ? surface : profilesByKind[destination.kind]);
  const base = geology[kind];
  if (!base) return null;

  const atmosphere = kind === 'clouds';
  const stellar = kind === 'photosphere' || kind === 'pulsar';
  const catalogGravity = /(\d+(?:\.\d+)?)\s+m\/s²/.exec(destination.gravity ?? '');
  const gravity = catalogGravity ? Number(catalogGravity[1])
    : destination.kind === 'moon' ? 1.1 : modeledSurfaceGravity[kind] ?? 7;
  const action = stellar ? 'Simulate descent' : atmosphere ? 'Descend to clouds'
    : kind === 'asteroids' ? 'Land on an asteroid' : kind === 'ocean' ? 'Land on ocean' : 'Land on surface';

  return {
    ...base,
    ...(kind === 'photosphere' ? photospheres[destination.kind] : undefined),
    ...(atmosphere && !preset ? { sky: '#23354b', land: '#2c6265', light: '#9de4c0', haze: '#a6e3ca' } : undefined),
    ...(preset?.[1]),
    geology: kind,
    gravity,
    action,
    mode: stellar ? 'Simulated descent' : atmosphere ? 'Atmospheric descent' : 'Surface view',
    airborne: atmosphere || stellar,
    comet: kind === 'comet',
    belt: kind === 'asteroids',
    pulsar: kind === 'pulsar'
  };
}
