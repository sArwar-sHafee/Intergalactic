import milky_way from './milky-way/index.js';
import andromeda from './andromeda/index.js';
import whirlpool from './whirlpool/index.js';
import sombrero from './sombrero/index.js';
import { expandedRoster } from './expanded-roster.js';
import { createPhysics } from './physics-profiles.js';

const originalRoster = [
  { ...milky_way, shape: 'barred', physics: createPhysics('standard', milky_way.id) },
  { ...andromeda, shape: 'spiral', physics: createPhysics('eccentric', andromeda.id) },
  { ...whirlpool, shape: 'pair', physics: createPhysics('tidal', whirlpool.id) },
  { ...sombrero, shape: 'lenticular', physics: createPhysics('compact', sombrero.id) }
];
export const GALAXIES = [...originalRoster, ...expandedRoster];

export const ALL_DESTINATIONS = GALAXIES.flatMap((galaxy) =>
  galaxy.destinations.map((destination) => {
    destination.galaxyId = galaxy.id;
    destination.galaxyName = galaxy.name;
    return destination;
  })
);
