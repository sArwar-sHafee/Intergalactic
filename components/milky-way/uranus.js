import moon1 from './uranus-moon-1.js';

export default {
  id: 'uranus', name: 'Uranus', shortName: 'Uranus', kind: 'planet', orbitAround: [640, 0, 140], orbitRingR: 410,
  type: 'Ice Giant', color: '#67e8f9',
  radius: 7.4, pos: [285, 0, 345], orbitDist: 23.0, tiltDeg: 97.8, rotSpeed: -0.0055, orbitalVelKms: 6.8, distFromEarthKm: 2717400000,
  diameter: '51,118 km', distLabel: 'From Sun', distance: '2,867.0M km', temp: '-195 °C',
  gravLabel: 'Gravity', gravity: '8.7 m/s²', orbitLabel: 'Orbital Period', orbit: '30,589 days', moonsLabel: 'Moons • Day', moons: '28 • 17.2h',
  desc: 'A frigid cyan ice giant tilted 97.8° onto its side, rolling around the Sun with delicate rings and 28 natural moons.',
  satellites: [moon1],
  rings: { style: 'uranus', innerRadiusMultiplier: 1.38, outerRadiusMultiplier: 1.98 }
};
