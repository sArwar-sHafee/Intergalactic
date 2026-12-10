import moon1 from './m51-emerald-moon-1.js';
import moon2 from './m51-emerald-moon-2.js';

export default {
  id: 'm51_emerald', name: 'Verdant Prime', shortName: 'Gas Giant', kind: 'exoplanet_emerald', orbitAround: [520, 0, 210], orbitRingR: 135,
  type: 'Ringed Super-Jupiter', color: '#10b981',
  radius: 11.5, pos: [635, 0, 280], orbitDist: 34, tiltDeg: 24, rotSpeed: 0.007, orbitalVelKms: 14.5, distFromEarthKm: 2.535e20,
  diameter: '168,000 km', distLabel: 'Galaxy', distance: '26.8M ly (M51)', temp: '-130 °C',
  gravLabel: 'Atmosphere', gravity: 'Emerald Methane', orbitLabel: 'Rings', orbit: 'Ice Ring', moonsLabel: 'Natural Moons', moons: '2 Moons',
  desc: 'A colossal emerald-teal gas giant banded by sweeping storm belts, icy rings, and two natural moons.',
  satellites: [moon1, moon2],
  rings: { style: 'emerald', innerRadiusMultiplier: 1.38, outerRadiusMultiplier: 1.98 }
};
