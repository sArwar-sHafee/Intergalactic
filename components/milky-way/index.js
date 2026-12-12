import sun from './sun.js';
import mercury from './mercury.js';
import venus from './venus.js';
import earth from './earth.js';
import mars from './mars.js';
import asteroid_belt from './asteroid-belt.js';
import jupiter from './jupiter.js';
import saturn from './saturn.js';
import uranus from './uranus.js';
import neptune from './neptune.js';
import halley_comet from './halley-comet.js';
import sgr_a from './sgr-a.js';
import { observedSystems } from './observed-systems.js';
import { scienceDestinations } from './science-destinations.js';

const solarSpacing = 2;
const moonSpacing = 1.5;
// Keep Neptune's expanded orbit clear of the galactic core.
const solarCenter = [1170, 0, 255];

function spaceSolarDestination(destination) {
  return {
    ...destination,
    pos: destination.pos.map((coordinate, axis) =>
      solarCenter[axis] + (coordinate - sun.pos[axis]) * solarSpacing),
    ...(destination.orbitAround && {
      orbitAround: solarCenter,
      orbitRingR: destination.orbitRingR * solarSpacing
    }),
    ...(destination.satellites && {
      satellites: destination.satellites.map((moon) => ({
        ...moon,
        orbitRadiusMultiplier: moon.orbitRadiusMultiplier * moonSpacing,
        orbitHeight: moon.orbitHeight * moonSpacing
      }))
    })
  };
}

const solarDestinations = [
  sun, mercury, venus, earth, mars, asteroid_belt, jupiter, saturn, uranus, neptune, halley_comet
].map(spaceSolarDestination);

export default {
  id: 'milky_way',
  name: 'Milky Way',
  catalog: 'Home Galaxy',
  distanceLabel: 'Home',
  type: 'Barred Spiral Galaxy',
  accent: '#38bdf8',
  fogColor: 0x02040c,
  armCount: 4,
  spiralColors: ['#38bdf8', '#fde68a', '#818cf8'],
  overviewColors: ['#8daee8', '#f1c68d', '#877cbb'],
  emissionColor: '#ef6583',
  nebulaA: ['rgba(99,102,241,0.16)', 'rgba(56,189,248,0.06)'],
  nebulaB: ['rgba(249,115,22,0.13)', 'rgba(168,85,247,0.05)'],
  systemCenter: solarCenter,
  desc: 'Our home barred spiral galaxy — Sagittarius A* anchors the galactic core, while our Solar System and dozens of other planetary systems orbit within the spiral arms.',
  observedSystems,
  destinations: [
    ...solarDestinations,
    sgr_a,
    ...scienceDestinations
  ]
};
