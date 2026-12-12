import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

const galaxy = createFictionalGalaxy({
  id: 'helix-reach',
  name: 'Phantom Galaxy (M74)',
  shape: 'spiral',
  type: 'Spiral',
  profile: 'eccentric',
  distanceLy: 32_000_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});

export default galaxy;
