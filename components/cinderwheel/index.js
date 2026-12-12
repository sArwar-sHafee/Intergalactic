import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'cinderwheel',
  name: 'Pinwheel (M101)',
  shape: 'spiral',
  type: 'Spiral',
  profile: 'rapid',
  distanceLy: 21_000_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
