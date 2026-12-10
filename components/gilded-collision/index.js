import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'gilded-collision',
  name: 'Gilded Collision',
  shape: 'pair',
  type: 'Interacting pair',
  profile: 'compact',
  distanceLy: 93_000_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
