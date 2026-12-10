import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'scattered-pearl',
  name: 'Scattered Pearl',
  shape: 'irregular',
  type: 'Irregular',
  profile: 'eccentric',
  distanceLy: 110_400_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
