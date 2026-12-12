import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'porcelain-loop',
  name: 'Lindsay–Shapley Ring (AM 0644-741)',
  shape: 'ring',
  type: 'Ring',
  profile: 'standard',
  distanceLy: 300_000_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
