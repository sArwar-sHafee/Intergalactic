import moon1 from './neptune-moon-1.js';

export default {
  id: 'neptune', name: 'Neptune', shortName: 'Neptune', kind: 'planet', orbitAround: [640, 0, 140], orbitRingR: 480,
  type: 'Ice Giant', color: '#3b82f6',
  radius: 7.2, pos: [995, 0, -180], orbitDist: 22.0, tiltDeg: 28.3, rotSpeed: 0.006, orbitalVelKms: 5.4, distFromEarthKm: 4365400000,
  diameter: '49,528 km', distLabel: 'From Sun', distance: '4,515.0M km', temp: '-200 °C',
  gravLabel: 'Gravity', gravity: '11.0 m/s²', orbitLabel: 'Orbital Period', orbit: '59,800 days', moonsLabel: 'Moons • Day', moons: '16 • 16.1h',
  desc: 'The outermost major planet — a deep azure world swept by supersonic methane winds and orbited by its icy moon Triton.',
  satellites: [moon1]
};
