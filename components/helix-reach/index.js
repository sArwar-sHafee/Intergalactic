import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'helix-reach',
  name: 'Helix Reach',
  shape: 'spiral',
  type: 'Spiral',
  profile: 'eccentric',
  distanceLy: 11_000_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
