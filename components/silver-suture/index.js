import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'silver-suture',
  name: 'Silver Suture',
  shape: 'lenticular',
  type: 'Bulge and disk',
  profile: 'inclined',
  distanceLy: 32_400_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
