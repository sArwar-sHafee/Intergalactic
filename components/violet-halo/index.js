import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'violet-halo',
  name: 'Cartwheel Galaxy',
  shape: 'ring',
  type: 'Ring',
  profile: 'eccentric',
  distanceLy: 500_000_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
