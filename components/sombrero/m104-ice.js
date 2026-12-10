import moon1 from './m104-ice-moon-1.js';

export default {
  id: 'm104_ice', name: 'Cryo-Diamond World', shortName: 'Ice World', kind: 'exoplanet_ice', orbitAround: [590, 0, -120], orbitRingR: 240,
  type: 'Crystalline Ice Exoplanet', color: '#bae6fd',
  radius: 7.0, pos: [795, 0, -245], orbitDist: 22, tiltDeg: 30, rotSpeed: 0.0055, orbitalVelKms: 11.2, distFromEarthKm: 2.649e20,
  diameter: '15,900 km', distLabel: 'Galaxy', distance: '28M ly (M104)', temp: '-230 °C',
  gravLabel: 'Crust', gravity: 'Glacial Nitrogen', orbitLabel: 'Atmosphere', orbit: 'Thin Haze', moonsLabel: 'Natural Moons', moons: '1 Glacial Moon',
  desc: 'A shimmering frozen exoplanet wrapped in reflective nitrogen ice plains and orbited by a glacial moon.',
  satellites: [moon1]
};
