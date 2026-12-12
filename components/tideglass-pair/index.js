import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'tideglass-pair',
  name: 'Antennae Galaxies',
  shape: 'pair',
  type: 'Interacting pair',
  profile: 'tidal',
  distanceLy: 65_000_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
