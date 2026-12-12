import moon1 from './jupiter-moon-1.js';
import moon2 from './jupiter-moon-2.js';
import moon3 from './jupiter-moon-3.js';

export default {
  id: 'jupiter', name: 'Jupiter', shortName: 'Jupiter', kind: 'planet', orbitAround: [640, 0, 140], orbitRingR: 255,
  type: 'Gas Giant', color: '#fb923c',
  radius: 12.8, pos: [882, 0, 58], orbitDist: 35.0, tiltDeg: 3.1, rotSpeed: 0.0085, orbitalVelKms: 13.1, distFromEarthKm: 628900000,
  diameter: '142,984 km', distLabel: 'From Sun', distance: '778.5M km', temp: '-110 °C',
  gravLabel: 'Gravity', gravity: '23.1 m/s²', orbitLabel: 'Orbital Period', orbit: '4,331 days', moonsLabel: 'Moons • Day', moons: '115 • 9.9h',
  desc: 'The Solar System’s largest planet, banded by turbulent ammonia clouds, the Great Red Spot, and its bright Galilean natural moons.',
  satellites: [moon1, moon2, moon3]
};
