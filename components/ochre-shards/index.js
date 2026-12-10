import { createFictionalGalaxy } from '../fictional-galaxy.js';
import primary from './primary.js';
import innerWorld from './inner-world.js';
import outerWorld from './outer-world.js';
import landmark from './landmark.js';

export default createFictionalGalaxy({
  id: 'ochre-shards',
  name: 'Ochre Shards',
  shape: 'irregular',
  type: 'Irregular',
  profile: 'tidal',
  distanceLy: 106_700_000,
  bodies: [primary, innerWorld, outerWorld, landmark]
});
