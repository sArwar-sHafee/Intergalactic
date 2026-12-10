import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'black-kelp',
  name: 'Black Kelp',
  shape: 'irregular',
  type: 'Irregular',
  profile: 'compact',
  distanceLy: 108_500_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
