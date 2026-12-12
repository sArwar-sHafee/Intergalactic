import moon from './moon.js';

export default {
  id: 'earth', name: 'Earth', shortName: 'Earth', kind: 'planet', orbitAround: [640, 0, 140], orbitRingR: 112,
  type: 'Terrestrial Planet', color: '#38bdf8',
  radius: 5.6, pos: [732, 0, 204], orbitDist: 16.5, tiltDeg: 23.4, rotSpeed: 0.0042, orbitalVelKms: 29.8, distFromEarthKm: 0,
  diameter: '12,756 km', distLabel: 'From Sun', distance: '149.6M km', temp: '15 °C',
  gravLabel: 'Gravity', gravity: '9.8 m/s²', orbitLabel: 'Orbital Period', orbit: '365.2 days', moonsLabel: 'Moons • Day', moons: '1 • 24.0h',
  desc: 'Our home world inside a Milky Way spiral arm — a living ocean planet with drifting clouds and its natural satellite, the Moon.',
  satellites: [moon],
  cloudLayer: true,
  surfaceRoughness: 0.55
};
