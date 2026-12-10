import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'blue-hour-pair',
  name: 'Blue Hour Pair',
  shape: 'pair',
  type: 'Interacting pair',
  profile: 'inclined',
  distanceLy: 88_900_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
