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
// Rounded orbital and spin periods (days), eccentricity, inclination (degrees),
// and satellite periods in catalog order. Negative satellite periods are retrograde.
// https://ssd.jpl.nasa.gov/planets/approx_pos.html and /sats/elem/
const elements = {
  mercury: [87.969, 58.646, .2056, 7],
  venus: [224.701, 243.018, .0068, 3.39],
  earth: [365.256, .99727, .0167, 0, [27.322]],
  mars: [686.98, 1.02596, .0934, 1.85, [.31891, 1.26244]],
  asteroid_belt: [1680, null, 0, 0],
  jupiter: [4332.59, .41354, .0484, 1.3, [1.769, 3.551, 7.155]],
  saturn: [10759, .444, .0539, 2.49, [1.37, 15.945]],
  uranus: [30687, .71833, .0473, .77, [8.706]],
  neptune: [60190, .67125, .0086, 1.77, [-5.877]]
};
const moonSpacing = 1.5;
// Keep the space between systems independent of local navigation distances.
// Shift the whole system by Earth’s former starting position relative to Sagittarius A*.
const solarCenter = [4086.23, 0, 640.831];

function spaceSolarDestination(destination) {
  const [periodDays, spinDays, eccentricity, inclinationDeg, moons] = elements[destination.id] ?? [];
  return {
    ...destination,
    pos: destination.pos.map((coordinate, axis) =>
      solarCenter[axis] + (coordinate - sun.pos[axis]) * solarSpacing),
    ...(destination.orbitAround && {
      orbitAround: solarCenter,
      orbitRingR: destination.orbitRingR * solarSpacing, periodDays, spinDays, eccentricity, inclinationDeg,
      ...(spinDays && { orbit: periodDays.toLocaleString('en-US', {maximumFractionDigits: 1}) + ' days' })
    }),
    ...(destination.satellites && {
      satellites: destination.satellites.map((moon, index) => ({
        periodDays: moons[index],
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
