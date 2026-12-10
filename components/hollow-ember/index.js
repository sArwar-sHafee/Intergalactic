import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'hollow-ember',
  name: 'Hollow Ember',
  shape: 'elliptical',
  type: 'Elliptical',
  profile: 'eccentric',
  distanceLy: 53_800_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
