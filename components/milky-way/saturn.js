import moon1 from './saturn-moon-1.js';
import moon2 from './saturn-moon-2.js';

export default {
  id: 'saturn', name: 'Saturn', shortName: 'Saturn', kind: 'planet', orbitAround: [640, 0, 140], orbitRingR: 335,
  type: 'Gas Giant', color: '#fde047',
  radius: 10.8, pos: [790, 0, 440], orbitDist: 34.0, tiltDeg: 26.7, rotSpeed: 0.0075, orbitalVelKms: 9.7, distFromEarthKm: 1282400000,
  diameter: '120,536 km', distLabel: 'From Sun', distance: '1,432.0M km', temp: '-140 °C',
  gravLabel: 'Gravity', gravity: '9.0 m/s²', orbitLabel: 'Orbital Period', orbit: '10,747 days', moonsLabel: 'Moons • Day', moons: '274 • 10.7h',
  desc: 'Adorned with an expansive system of icy rings and 274 natural moons including Titan and Enceladus.',
  satellites: [moon1, moon2],
  rings: { style: 'saturn', innerRadiusMultiplier: 1.28, outerRadiusMultiplier: 2.38 }
};
