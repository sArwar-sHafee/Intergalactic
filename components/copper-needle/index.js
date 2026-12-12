import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'copper-needle',
  name: 'NGC 2787',
  shape: 'lenticular',
  type: 'Bulge and disk',
  profile: 'rapid',
  distanceLy: 24_000_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
