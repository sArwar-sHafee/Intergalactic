import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'sundered-twins',
  name: 'Mice Galaxies',
  shape: 'pair',
  type: 'Interacting pair',
  profile: 'tidal',
  distanceLy: 290_000_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
