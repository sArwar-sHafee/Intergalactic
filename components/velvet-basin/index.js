import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'velvet-basin',
  name: 'M49',
  shape: 'elliptical',
  type: 'Elliptical',
  profile: 'drift',
  distanceLy: 56_000_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
