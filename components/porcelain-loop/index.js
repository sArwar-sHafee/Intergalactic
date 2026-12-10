import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'porcelain-loop',
  name: 'Porcelain Loop',
  shape: 'ring',
  type: 'Ring',
  profile: 'standard',
  distanceLy: 71_500_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
