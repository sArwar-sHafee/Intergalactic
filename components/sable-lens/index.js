import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'sable-lens',
  name: 'Sable Lens',
  shape: 'lenticular',
  type: 'Bulge and disk',
  profile: 'compact',
  distanceLy: 36_500_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
