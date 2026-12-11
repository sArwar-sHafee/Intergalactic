const objectCategories = {
  planet: 'Planet',
  moon: 'Natural satellite',
  asteroids: 'Asteroid belt',
  comet: 'Comet',
  nebula: 'Nebula',
  pulsar: 'Pulsar',
  magnetar: 'Magnetar',
  binary: 'Binary star system'
};

export function getObjectCategory(kind) {
  if (kind.startsWith('exoplanet')) return 'Planet';
  if (kind.startsWith('star')) return 'Star';
  if (kind.startsWith('blackhole')) return 'Black hole';
  return objectCategories[kind];
}

const observedNotes = {
  sun: {
    text: 'The photosphere is the layer that gives us most of the Sun’s visible light. Sunspots mark cooler regions where magnetic fields emerge. Farther out, hot gas from the corona escapes in a flow called the solar wind.',
    source: 'https://science.nasa.gov/sun/facts/'
  },
  mercury: {
    text: 'The Caloris impact basin is about 1,550 km across. Mercury has a sparse exosphere, so its surface loses heat quickly after sunset. A complete sunrise-to-sunrise cycle lasts about 176 Earth days.',
    source: 'https://science.nasa.gov/mercury/facts/'
  },
  venus: {
    text: 'Carbon dioxide in the dense atmosphere traps heat, making Venus the hottest planet in the Solar System. Sulfuric acid clouds hide a terrain of volcanoes and mountains. The planet also spins in the opposite direction from most planets.',
    source: 'https://science.nasa.gov/venus/venus-facts/'
  },
  earth: {
    text: 'Earth’s global ocean covers about 71% of the surface. Moving tectonic plates reshape the crust, and the tilt of the planet’s axis shifts the angle of sunlight during the year, creating seasons in each hemisphere.',
    source: 'https://science.nasa.gov/earth/facts/'
  },
  mars: {
    text: 'Olympus Mons rises above the surrounding plains, while Valles Marineris cuts a canyon system across the surface. Ancient valleys and lakebeds preserve evidence of flowing water. Much of the water that remains close to the surface is frozen.',
    source: 'https://science.nasa.gov/mars/facts/'
  },
  asteroid_belt: {
    text: 'Much of the belt is material left over from the early Solar System that never formed a planet. Ceres, its largest member, is a dwarf planet. The belt lies between Mars and Jupiter.',
    source: 'https://science.nasa.gov/solar-system/planets/'
  },
  jupiter: {
    text: 'Eastward and westward jets create the alternating cloud bands. The Great Red Spot is a long-lived storm. On Europa, surface ice covers an ocean that is a target of research into whether the moon could support life.',
    source: 'https://science.nasa.gov/jupiter/jupiter-facts/'
  },
  saturn: {
    text: 'Billions of pieces of ice and rock form Saturn’s rings. The Cassini Division separates the bright A and B rings. Beyond the rings, Saturn’s largest moon Titan is wrapped in a dense haze.',
    source: 'https://science.nasa.gov/saturn/facts/'
  },
  uranus: {
    text: 'Uranus’s rotational axis is tilted by about 98 degrees, putting each pole through long periods of daylight and darkness. Most of the interior above the rocky core is a dense mixture containing water, methane, and ammonia.',
    source: 'https://science.nasa.gov/uranus/facts/'
  },
  neptune: {
    text: 'Astronomers predicted Neptune’s location from irregularities in Uranus’s orbit. Neptune’s atmosphere has supersonic winds, and Voyager 2 observed geysers on Triton, a large moon that orbits against the planet’s spin.',
    source: 'https://science.nasa.gov/neptune/neptune-facts/'
  },
  halley_comet: {
    text: 'This model is inspired by 1P/Halley, whose nucleus was photographed by the Giotto spacecraft in 1986. The real comet’s debris supplies two annual meteor showers, the Eta Aquarids and the Orionids.',
    source: 'https://science.nasa.gov/solar-system/comets/1p-halley/'
  },
  sgr_a: {
    text: 'Stellar orbits around Sagittarius A* trace the gravity of the supermassive black hole. Infrared telescopes can see many of those stars through dust that hides the center of the Milky Way at visible wavelengths.',
    source: 'https://science.nasa.gov/missions/hubble/hubble-watched-a-pulsating-stellar-relic/'
  }
};

const sceneNotes = {
  star: 'Look for the contrast between the bright disk and the glow around it. The surrounding orbit tracks trace paths in the featured system.',
  star_blue: 'The model emphasizes blue-white light and a much wider, fainter halo. Compare the star’s visible edge with the colored glow beyond it.',
  star_red: 'The orange disk is surrounded by a wide glow. From a nearby world, compare the bright side lit by the star with the side facing away from it.',
  exoplanet_ocean: 'As the planet rotates, cloud patterns move across the blue surface. The thin glow at the edge is the model’s atmosphere seen from the side.',
  exoplanet_ice: 'Bright fractures cross darker stretches of the frozen surface. Watch how the cracks come into view as the planet rotates.',
  exoplanet_lava: 'Bright volcanic channels cut through the darker crust. The glowing texture gives you a fixed feature to follow as you circle the planet.',
  exoplanet_emerald: 'The cloud bands follow the giant planet’s equator. A side view shows the tilt of its rings and how narrow the ring plane is.',
  asteroids: 'Each modeled fragment has its own orbital motion and spin. At close range, the field resolves into scattered rocks instead of a solid band.',
  comet: 'The irregular nucleus is much smaller than the surrounding coma. Watch the particles spread out behind it as they move away from the brightest part of the comet.',
  nebula: 'The scene layers glowing patches of gas at different depths. Flying sideways reveals the spacing between nearby clouds and the stars embedded in them.',
  pulsar: 'The beams sweep across space as the model rotates. A pulsar brightens periodically for an observer when a beam crosses their line of sight.',
  binary: 'Two stars circle a shared center. Watching them from different angles reveals how an orbit can look wider face-on and narrower when seen edge-on.',
  blackhole: 'The bright disk depicts material outside the black hole. A change of viewpoint reveals the tilt of the disk relative to the dark center.'
};

export function getDestinationDetails(destination, galaxy) {
  if (destination.observed) {
    return {
      note: destination.scanNote,
      context: `Observed object in ${galaxy.name}.`,
      source: destination.source
    };
  }
  if (destination.charted === false) {
    const category = destination.source
      ? (destination.kind === 'moon' ? 'Recorded satellite' : 'Observed object')
      : 'Simulated discovery';
    return {
      note: destination.scanNote ?? sceneNotes[destination.kind],
      context: `${category} in ${galaxy.name}.`,
      source: destination.source
    };
  }
  if (destination.source) {
    return {
      note: destination.scanNote ?? sceneNotes[destination.kind],
      context: `Observed object in ${galaxy.name}. Appearance and scale are modeled.`,
      source: destination.source
    };
  }
  const observed = observedNotes[destination.id];
  const sceneKind = destination.kind.startsWith('blackhole') ? 'blackhole' : destination.kind;
  const primary = destination.orbitAround && galaxy.destinations.find((other) =>
    other !== destination && other.pos.every((coordinate, axis) => coordinate === destination.orbitAround[axis])
  );
  const location = galaxy.catalog === 'Fictional'
    ? `Fictional destination in ${galaxy.name}.`
    : `${observed && destination.id !== 'halley_comet' ? 'Charted in' : 'Modeled in'} ${galaxy.name}.`;
  const orbit = primary ? `The plotted orbit is centered on ${primary.name}.` : '';
  const moons = destination.satellites?.length ?? 0;
  const companions = moons ? `The scene shows ${moons === 1 ? 'one orbiting moon' : `${moons} orbiting moons`}.` : '';
  return {
    note: observed?.text ?? sceneNotes[sceneKind],
    context: [location, orbit, companions].filter(Boolean).join(' '),
    source: observed?.source
  };
}
