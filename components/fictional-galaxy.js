import { catalogSeed, createPhysics } from './physics-profiles.js';

const LIGHT_YEAR_KM = 9.46073047258e12;

const PALETTES = [
  ['#60a5fa', '#e0f2fe', '#a78bfa'],
  ['#fb923c', '#fef3c7', '#fb7185'],
  ['#34d399', '#ccfbf1', '#60a5fa'],
  ['#c084fc', '#f5d0fe', '#818cf8'],
  ['#f472b6', '#fef3c7', '#c084fc'],
  ['#38bdf8', '#dbeafe', '#67e8f9'],
  ['#eab308', '#fef9c3', '#f97316']
];

const BODIES = {
  star: ['Yellow dwarf star', '#fbbf24', 13, 'A warm main-sequence star lights the featured system.'],
  star_blue: ['Blue star', '#93c5fd', 16, 'A hot blue star illuminates the two charted worlds.'],
  star_red: ['Red giant', '#fb923c', 19, 'A red giant casts an amber glow over its system.'],
  exoplanet_ocean: ['Ocean world', '#38bdf8', 6.4, 'Cloud bands move across a planet covered in deep water.'],
  exoplanet_emerald: ['Ringed gas giant', '#34d399', 10.5, 'A ringed giant with layers of turbulent green clouds.'],
  exoplanet_ice: ['Ice world', '#a5f3fc', 6.8, 'Bright fractures cut across a frozen surface.'],
  exoplanet_lava: ['Volcanic world', '#fb7185', 7.2, 'Molten channels break through a fractured volcanic crust.'],
  asteroids: ['Debris belt', '#a8a29e', 10, 'Individual rocks tumble as they travel through the debris field.'],
  comet: ['Comet', '#7dd3fc', 2.2, 'Dust streams away from the rotating nucleus in a blue tail.'],
  pulsar: ['Pulsar', '#67e8f9', 5.5, 'A compact remnant sweeps twin beams through space.'],
  nebula: ['Emission nebula', '#e879f9', 13, 'Young stars illuminate a volume of luminous gas.'],
  blackhole: ['Compact core', '#f97316', 14, 'A rotating accretion disk marks the compact galactic core.']
};

function completeBody(component, galaxy, index) {
  const [type, color, size, desc] = BODIES[component.kind];
  const seed = catalogSeed(component.id);
  const radius = size * (0.84 + (seed % 31) / 100);
  const [x, y, z] = galaxy.systemCenter;
  const orbitRadius = component.orbitRadius;
  const angle = (seed % 360) * Math.PI / 180;
  let pos = galaxy.systemCenter;
  if (orbitRadius) pos = [x + Math.cos(angle) * orbitRadius, y, z + Math.sin(angle) * orbitRadius];
  if (!orbitRadius && index > 0) pos = component.kind === 'blackhole' ? [0, 0, 0]
    : [Math.cos(angle) * 440, 75 + (seed % 130), Math.sin(angle) * 440];

  const isPlanet = component.kind.startsWith('exoplanet');
  const isStar = component.kind.startsWith('star');
  const satellites = isPlanet && seed % 3 !== 0 ? [{
    radius: 0.8 + (seed % 40) / 100, orbitRadiusMultiplier: 2.6, orbitHeight: 0.4,
    initialAngle: angle, angularSpeed: 0.32
  }] : [];
  const diameters = { exoplanet_ocean: 13200, exoplanet_emerald: 104000, exoplanet_ice: 12800, exoplanet_lava: 14800 };
  const diameterKm = diameters[component.kind] ?? (isStar ? 1250000 : 35);
  return {
    ...component, type, color, radius, pos, desc,
    orbitAround: orbitRadius ? galaxy.systemCenter : undefined,
    orbitRingR: orbitRadius,
    orbitDist: Math.max(15, radius * 3.4),
    tiltDeg: 9 + seed % 35,
    rotSpeed: 0.002 + (seed % 30) / 9000,
    orbitalVelKms: orbitRadius ? Math.round(410 / Math.sqrt(orbitRadius)) : 0,
    distFromEarthKm: galaxy.distanceLy * LIGHT_YEAR_KM,
    diameter: isStar || isPlanet ? `${Math.round(diameterKm * radius / size).toLocaleString('en-US')} km` : type,
    distLabel: 'Galaxy distance', distance: galaxy.distanceLabel,
    temp: isStar ? 'Radiant' : isPlanet ? 'Varies by latitude' : 'Estimated',
    gravLabel: 'Physics', gravity: galaxy.physics.label,
    orbitLabel: 'Orbit', orbit: orbitRadius ? 'Bound to primary' : 'Local landmark',
    moonsLabel: isPlanet ? 'Moons' : 'Catalog', moons: isPlanet ? String(satellites.length) : 'Fictional',
    satellites,
    cloudLayer: component.kind === 'exoplanet_ocean',
    rings: component.kind === 'exoplanet_emerald' ? {
      innerRadiusMultiplier: 1.42, outerRadiusMultiplier: 2.15, style: 'emerald'
    } : undefined
  };
}

export function createFictionalGalaxy({ id, name, shape, type, profile, distanceLy, bodies }) {
  const seed = catalogSeed(id);
  const [arm, core, halo] = PALETTES[seed % PALETTES.length];
  const angle = (seed % 360) * Math.PI / 180;
  const galaxy = {
    id, name, type, shape, distanceLy,
    catalog: 'Fictional',
    distanceLabel: `${Number((distanceLy / 1e6).toFixed(1))}M ly`,
    physics: createPhysics(profile, id),
    accent: arm,
    fogColor: 0x050513,
    armCount: 2 + seed % 4,
    spiralColors: [arm, core, halo],
    nebulaA: [`${arm}36`, `${halo}13`],
    nebulaB: [`${halo}33`, `${core}10`],
    systemCenter: [Math.cos(angle) * 530, 0, Math.sin(angle) * 530],
    desc: `Fictional ${type.toLowerCase()} with ${bodies[1].name}, ${bodies[2].name}, and ${bodies[3].name} charted for exploration.`
  };
  galaxy.destinations = bodies.map((body, index) => completeBody(body, galaxy, index));
  return galaxy;
}
