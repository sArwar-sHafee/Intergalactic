import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'aster-vale',
  name: 'Triangulum (M33)',
  shape: 'spiral',
  type: 'Spiral',
  profile: 'drift',
  distanceLy: 2_700_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
