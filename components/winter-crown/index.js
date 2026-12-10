import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'winter-crown',
  name: 'Winter Crown',
  shape: 'ring',
  type: 'Ring',
  profile: 'inclined',
  distanceLy: 65_600_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
