import moon1 from './m31-ocean-moon-1.js';
import moon2 from './m31-ocean-moon-2.js';

export default {
  id: 'm31_ocean', name: 'Mirach-IV', shortName: 'Mirach-IV', kind: 'exoplanet_ocean', orbitAround: [560, 0, -180], orbitRingR: 115,
  type: 'Ringed Ocean Exoplanet', color: '#2dd4bf',
  radius: 7.0, pos: [655, 0, -115], orbitDist: 23, tiltDeg: 21, rotSpeed: 0.005, orbitalVelKms: 26.4, distFromEarthKm: 2.365e19,
  diameter: '16,400 km', distLabel: 'Galaxy', distance: '2.5M ly (M31)', temp: '24 °C',
  gravLabel: 'Surface', gravity: 'Global Ocean', orbitLabel: 'Ring System', orbit: 'Icy Band', moonsLabel: 'Natural Moons', moons: '2 Moons',
  desc: 'A deep-teal oceanic exoplanet framed by delicate ice rings and orbited by two natural moons.',
  satellites: [moon1, moon2],
  cloudLayer: true,
  rings: { style: 'uranus', innerRadiusMultiplier: 1.38, outerRadiusMultiplier: 1.98 }
};
