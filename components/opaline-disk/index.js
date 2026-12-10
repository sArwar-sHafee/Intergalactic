import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'opaline-disk',
  name: 'Opaline Disk',
  shape: 'lenticular',
  type: 'Bulge and disk',
  profile: 'standard',
  distanceLy: 44_200_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
