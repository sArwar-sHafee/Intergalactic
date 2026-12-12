import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'quiet-rampart',
  name: 'NGC 1023',
  shape: 'lenticular',
  type: 'Bulge and disk',
  profile: 'drift',
  distanceLy: 34_000_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
