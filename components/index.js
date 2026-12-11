import milky_way from './milky-way/index.js';
import andromeda from './andromeda/index.js';
import whirlpool from './whirlpool/index.js';
import sombrero from './sombrero/index.js';
import m87 from './m87/index.js';
import { expandedRoster } from './expanded-roster.js';
import { createPhysics } from './physics-profiles.js';

const originalRoster = [
  { ...milky_way, shape: 'barred', physics: createPhysics('standard', milky_way.id) },
  { ...andromeda, shape: 'spiral', overviewColors: ['#96b3ee', '#e5bb84', '#b5adcd'], physics: createPhysics('eccentric', andromeda.id) },
  { ...whirlpool, shape: 'pair', overviewColors: ['#6ba3ff', '#f1d0a0', '#7381c4'], emissionColor: '#f25c85', physics: createPhysics('tidal', whirlpool.id) },
  { ...sombrero, shape: 'lenticular', overviewColors: ['#cc9376', '#ffe1ac', '#a5755d'], physics: createPhysics('compact', sombrero.id) }
];
export const GALAXIES = [...originalRoster, ...expandedRoster,
  { ...m87, shape: 'elliptical', physics: createPhysics('standard', m87.id) }
];

export const ALL_DESTINATIONS = GALAXIES.flatMap((galaxy) =>
  galaxy.destinations.map((destination) => {
    destination.galaxyId = galaxy.id;
    destination.galaxyName = galaxy.name;
    return destination;
  })
);
