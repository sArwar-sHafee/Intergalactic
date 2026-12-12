const voyager = 'https://science.nasa.gov/mission/voyager/fact-sheet/';
const martianMoons = 'https://science.nasa.gov/mars/moons/facts/';
// Approximate surface gravity from the GM and mean radius in https://ssd.jpl.nasa.gov/sats/phys_par/.
const observedMoons = {
  earth: [
    { name: 'Moon', surface: 'basalt', diameter: '3,474 km', distance: '384,400 km', earthDistance: 384400, gravity: 1.62,
      desc: 'Dark basalt plains and bright, cratered highlands mark Earth’s only permanent natural satellite.',
      source: 'https://science.nasa.gov/earth/facts/' }
  ],
  mars: [
    { name: 'Phobos', surface: 'dark-rock', irregular: true, diameter: '≈22 km', distance: '≈9,400 km', gravity: 0.0058,
      desc: 'The inner Martian moon has an irregular shape and a large impact scar called Stickney.', source: martianMoons },
    { name: 'Deimos', surface: 'dust', irregular: true, diameter: '≈12 km', distance: '≈23,500 km', gravity: 0.0025,
      desc: 'The smaller, outer Martian moon has a smoother appearance where loose dust has filled its older craters.', source: martianMoons }
  ],
  jupiter: [
    { name: 'Io', surface: 'sulfur', radiusScale: 1.12, diameter: '≈3,630 km', distance: '≈422,000 km', gravity: 1.8,
      desc: 'Volcanic activity paints Io in patches of sulfur-rich material. Tidal forces from Jupiter and nearby moons heat its interior.',
      source: 'https://science.nasa.gov/jupiter/jupiter-moons/io/facts/' },
    { name: 'Europa', surface: 'fractured-ice', radiusScale: 0.72, diameter: '≈3,120 km', distance: '≈671,000 km', gravity: 1.31,
      desc: 'Dark fractures cross Europa’s icy crust. Evidence points to a deep ocean beneath the surface.',
      source: 'https://science.nasa.gov/jupiter/jupiter-facts/' },
    { name: 'Ganymede', surface: 'basalt', radiusScale: 1.45, diameter: '≈5,260 km', distance: '≈1,070,000 km', gravity: 1.43,
      desc: 'The Solar System’s largest moon has a mix of bright grooved terrain and darker, heavily cratered regions.', source: voyager }
  ],
  saturn: [
    { name: 'Enceladus', surface: 'fractured-ice', radiusScale: 0.64, diameter: '≈500 km', distance: '≈238,000 km', gravity: 0.113,
      desc: 'A bright icy surface is broken by faults and valleys. Enceladus is one of Saturn’s ocean moons.',
      source: 'https://science.nasa.gov/solar-system/moons/facts/' },
    { name: 'Titan', surface: 'haze', diameter: '≈5,150 km', distance: '≈1,222,000 km', temperature: '≈−179 °C', gravity: 1.35,
      desc: 'A thick nitrogen-rich atmosphere gives Titan its orange haze. Methane participates in weather and surface chemistry.', source: voyager }
  ],
  uranus: [
    { name: 'Titania', surface: 'ice-rock', diameter: '≈1,580 km', distance: '≈436,000 km', gravity: 0.365,
      desc: 'Large faults and canyons cut across the icy and rocky surface of Uranus’s largest moon.', source: voyager }
  ],
  neptune: [
    { name: 'Triton', surface: 'ice-rock', diameter: '≈2,700 km', distance: '≈355,000 km', gravity: 0.781,
      desc: 'Triton orbits opposite to Neptune’s rotation. Voyager 2 observed plumes above its cold surface.',
      source: 'https://science.nasa.gov/neptune/neptune-facts/' }
  ]
};

export function createLocalDestination(galaxy, body) {
  return {
    galaxyId: galaxy.id,
    galaxyName: galaxy.name,
    charted: false,
    diameter: `${(2 * body.radius).toFixed(1)} scene units`,
    diamLabel: 'Model diameter',
    temp: 'Unmeasured',
    gravLabel: 'Gravity',
    gravity: 'Unmeasured',
    orbitalVelKms: 0,
    ...body
  };
}

export function createMoonDestination(galaxy, parent, moon, index) {
  const known = observedMoons[parent.id]?.[index];
  const radius = moon.radius * (known?.radiusScale ?? 1);
  const id = `${parent.id}-satellite-${index + 1}`;
  const name = moon.name ?? known?.name ?? `${parent.name} ${['I', 'II', 'III', 'IV', 'V'][index] ?? index + 1}`;
  return createLocalDestination(galaxy, {
    id,
    name,
    kind: 'moon',
    type: parent.fictional ? 'Fictional satellite' : 'Natural satellite',
    primaryId: parent.id,
    color: '#cbd5e1',
    radius,
    orbitDist: Math.max(3, radius * 3.3),
    distLabel: `From ${parent.name}`,
    distance: known?.distance ?? `${(parent.radius * moon.orbitRadiusMultiplier).toFixed(1)} scene units`,
    distFromEarthKm: known?.earthDistance ?? parent.distFromEarthKm,
    temp: known?.temperature ?? 'Unmeasured',
    orbitLabel: 'Primary',
    orbit: parent.name,
    moonsLabel: 'Catalog',
    moons: known ? 'Solar System' : 'Simulated',
    surface: known?.surface ?? (index % 2 === 0 ? 'ice-rock' : 'dust'),
    irregular: known?.irregular ?? false,
    desc: known?.desc ?? `A modeled moon orbiting ${parent.name}. Its surface is visible separately from the parent world as the moon moves around it.`,
    scanNote: known ? 'The scene compresses the sizes and distances in this moon’s orbit. Its position changes as the simulation runs.'
      : 'The display uses a scaled orbit. Visit the illuminated side to see the surface texture, then circle toward the shadow to trace its edge.',
    source: known?.source,
    ...(known ? { diameter: known.diameter, diamLabel: 'Approx. diameter', gravity: `≈${known.gravity} m/s²` } : {})
  });
}

export function createBinaryComponent(galaxy, system, star, index) {
  const name = `${system.shortName} ${index === 0 ? 'A' : 'B'}`;
  const type = star.type ?? (index === 0 ? 'Blue star' : 'Golden star');
  return createLocalDestination(galaxy, {
    id: `${system.id}-component-${index + 1}`,
    name,
    kind: star.kind,
    type: system.fictional ? `Fictional · ${type}` : type,
    primaryId: system.id,
    color: star.color ?? (index === 0 ? '#93c5fd' : '#fbbf24'),
    radius: star.radius,
    orbitDist: star.radius * 2.8,
    distLabel: system.distLabel,
    distance: system.distance,
    distFromEarthKm: system.distFromEarthKm,
    orbitLabel: 'System',
    orbit: system.name,
    moonsLabel: 'Component',
    moons: index === 0 ? 'A' : 'B',
    source: system.source,
    desc: `${name} is the ${type.toLowerCase()} in the ${system.name} pair. Both stars circle a common center.`
  });
}
