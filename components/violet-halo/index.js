import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'violet-halo',
  name: 'Violet Halo',
  shape: 'ring',
  type: 'Ring',
  profile: 'eccentric',
  distanceLy: 67_500_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
