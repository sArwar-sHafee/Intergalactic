import bin_a from './binary-star-a.js';
import bin_b from './binary-star-b.js';

export default {
  id: 'm51_binary', name: 'Tidal Binary Stars', shortName: 'Binary Stars', kind: 'binary', type: 'Binary Star System', color: '#38bdf8',
  radius: 12, pos: [520, 0, 210], orbitDist: 46, tiltDeg: 0, rotSpeed: 0.005, orbitalVelKms: 85.0, distFromEarthKm: 2.535e20,
  diameter: 'Twin Stars', distLabel: 'Galaxy', distance: '26.8M ly (M51)', temp: '14,000 / 5,800 °C',
  gravLabel: 'Pair', gravity: 'Blue + Gold Star', orbitLabel: 'Dynamics', orbit: 'Mutual Orbit', moonsLabel: 'Region', moons: 'Tidal Arm',
  desc: 'A radiant blue giant and warm golden star orbiting each other at the center of a Whirlpool spiral-arm planetary system.',
  stars: [bin_a, bin_b],
  angularSpeed: 0.38
};
