import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'mothwing-cloud',
  name: 'Mothwing Cloud',
  shape: 'irregular',
  type: 'Irregular',
  profile: 'inclined',
  distanceLy: 96_700_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
