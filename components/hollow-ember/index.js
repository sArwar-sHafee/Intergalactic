import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'hollow-ember',
  name: 'M89',
  shape: 'elliptical',
  type: 'Elliptical',
  profile: 'eccentric',
  distanceLy: 50_000_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
