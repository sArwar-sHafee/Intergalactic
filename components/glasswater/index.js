import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'glasswater',
  name: 'Glasswater',
  shape: 'spiral',
  type: 'Spiral',
  profile: 'drift',
  distanceLy: 24_600_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
