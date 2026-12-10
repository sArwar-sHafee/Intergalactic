import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'ivory-drift',
  name: 'Ivory Drift',
  shape: 'elliptical',
  type: 'Elliptical',
  profile: 'drift',
  distanceLy: 61_600_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
