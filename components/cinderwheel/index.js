import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'cinderwheel',
  name: 'Cinderwheel',
  shape: 'spiral',
  type: 'Spiral',
  profile: 'rapid',
  distanceLy: 5_100_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
