const source = 'https://science.nasa.gov/asset/hubble/black-hole-powered-jet-of-electrons-and-sub-atomic-particles-streams-from-center-of-galaxy-m87/';

export default {
  id: 'm87', name: 'Virgo A (M87)', catalog: 'Messier 87', distanceLabel: '≈55M ly',
  type: 'Giant elliptical galaxy', accent: '#e0bb87', fogColor: 0x06050e,
  spiralColors: ['#daaa6b', '#ffe1ad', '#997b70'],
  overviewColors: ['#e6ac65', '#ffe3ac', '#b39586'],
  nebulaA: ['rgba(239,181,113,0.13)', 'rgba(232,164,100,0.04)'],
  nebulaB: ['rgba(126,162,209,0.11)', 'rgba(110,133,188,0.04)'],
  systemCenter: [0, 0, 0],
  desc: 'A giant elliptical galaxy in the Virgo Cluster. A relativistic jet extends from the neighborhood of the central supermassive black hole.',
  destinations: [{
    id: 'm87-core', name: 'M87* and its jet', shortName: 'M87* Jet', kind: 'blackhole_gold',
    type: 'Supermassive black hole with a jet', color: '#7cc9ff', radius: 12, pos: [0, 0, 0], orbitDist: 120,
    tiltDeg: 19, rotSpeed: 0, orbitalVelKms: 0, distFromEarthKm: 5.2e20,
    diameter: 'Jet: thousands of light-years', distLabel: 'From Earth', distance: '≈55M ly',
    temp: 'Hot plasma', gravLabel: 'Black hole mass', gravity: '≈6.5 billion Suns',
    orbitLabel: 'Jet speed', orbit: 'Near light speed', moonsLabel: 'Evidence', moons: 'Multiwavelength imaging',
    source, jet: true,
    desc: 'A narrow stream of fast-moving plasma extends from the vicinity of the central black hole. The bright side shown here follows the prominent jet seen by Hubble.',
    scanNote: 'Circle the core to see the jet, then enter Free Fly to follow the bright knots. The scene compresses the sizes and distances.'
  }]
};
