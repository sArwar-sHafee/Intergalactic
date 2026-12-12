import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'silver-suture',
  name: 'Spindle (NGC 5866)',
  shape: 'lenticular',
  type: 'Bulge and disk',
  profile: 'inclined',
  distanceLy: 44_000_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
