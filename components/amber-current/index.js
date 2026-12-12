import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'amber-current',
  name: 'Black Eye (M64)',
  shape: 'spiral',
  type: 'Spiral',
  profile: 'eccentric',
  distanceLy: 17_000_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
