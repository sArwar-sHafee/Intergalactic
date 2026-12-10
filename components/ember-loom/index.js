import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'ember-loom',
  name: 'Ember Loom',
  shape: 'barred',
  type: 'Barred spiral',
  profile: 'compact',
  distanceLy: 18_700_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
