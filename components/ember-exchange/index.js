import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'ember-exchange',
  name: 'Butterfly Galaxies (NGC 4567 and 4568)',
  shape: 'pair',
  type: 'Interacting pair',
  profile: 'rapid',
  distanceLy: 60_000_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
