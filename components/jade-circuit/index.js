import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'jade-circuit',
  name: 'Jade Circuit',
  shape: 'ring',
  type: 'Ring',
  profile: 'tidal',
  distanceLy: 75_300_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
