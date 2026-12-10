import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'ash-meridian',
  name: 'Ash Meridian',
  shape: 'lenticular',
  type: 'Bulge and disk',
  profile: 'eccentric',
  distanceLy: 46_100_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
