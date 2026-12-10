import moon1 from './mars-moon-1.js';
import moon2 from './mars-moon-2.js';

export default {
  id: 'mars', name: 'Mars', shortName: 'Mars', kind: 'planet', orbitAround: [640, 0, 140], orbitRingR: 155,
  type: 'Terrestrial Planet', color: '#ef4444',
  radius: 4.1, pos: [505, 0, 62], orbitDist: 13.0, tiltDeg: 25.2, rotSpeed: 0.004, orbitalVelKms: 24.1, distFromEarthKm: 78400000,
  diameter: '6,792 km', distLabel: 'From Sun', distance: '228.0M km', temp: '-65 °C',
  gravLabel: 'Gravity', gravity: '3.7 m/s²', orbitLabel: 'Orbital Period', orbit: '687.0 days', moonsLabel: 'Moons • Day', moons: '2 • 24.7h',
  desc: 'The Red Planet — a cold iron-oxide desert world with polar ice caps and two small natural moons, Phobos and Deimos.',
  satellites: [moon1, moon2]
};
