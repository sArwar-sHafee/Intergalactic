import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'lantern-crossing',
  name: 'M91',
  shape: 'barred',
  type: 'Barred spiral',
  profile: 'tidal',
  distanceLy: 63_000_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
