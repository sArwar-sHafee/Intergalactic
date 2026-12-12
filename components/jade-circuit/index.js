import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'jade-circuit',
  name: 'II Zw 28',
  shape: 'ring',
  type: 'Ring',
  profile: 'tidal',
  distanceLy: 400_000_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
