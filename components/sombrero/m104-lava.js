import moon1 from './m104-lava-moon-1.js';

export default {
  id: 'm104_lava', name: 'Obsidian-IV', shortName: 'Lava World', kind: 'exoplanet_lava', orbitAround: [590, 0, -120], orbitRingR: 98,
  type: 'Volcanic Lava Exoplanet', color: '#f97316',
  radius: 6.4, pos: [675, 0, -70], orbitDist: 20, tiltDeg: 14, rotSpeed: 0.0045, orbitalVelKms: 38.2, distFromEarthKm: 2.649e20,
  diameter: '14,200 km', distLabel: 'Galaxy', distance: '28M ly (M104)', temp: '1,180 °C',
  gravLabel: 'Surface', gravity: 'Magma Fissures', orbitLabel: 'Moons', orbit: '1 Scorched Moon', moonsLabel: 'Volcanism', moons: 'Extreme',
  desc: 'A dark volcanic exoplanet crisscrossed by molten magma rivers, orbited by a single scorched natural moon.',
  satellites: [moon1]
};
