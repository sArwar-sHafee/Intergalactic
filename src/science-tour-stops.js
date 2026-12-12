export const scienceStops = [
  {
    id: 'earth', title: 'Earth', region: 'Solar System', status: 'Observed', destination: 'earth',
    text: 'Start at home. From orbit, watch the boundary between day and night move across the oceans and continents.',
    source: 'https://science.nasa.gov/earth/'
  },
  {
    id: 'saturn', title: 'Saturn’s rings', region: 'Solar System', status: 'Observed', destination: 'saturn',
    text: 'Circle the planet and tilt your view toward the ring plane. The broad rings nearly disappear when you see them edge-on.',
    source: 'https://science.nasa.gov/saturn/facts/'
  },
  {
    id: 'neptune', title: 'Diamond rain', region: 'Solar System', status: 'Inferred · laboratory evidence', destination: 'neptune', view: 'diamonds',
    text: 'High-pressure experiments suggest diamonds could form and sink within ice giants such as Neptune. This cutaway shows one possible interior and animates the proposed rain.',
    source: 'https://www6.slac.stanford.edu/news/2024-01-08-diamond-rain-icy-planets-offers-clues-magnetic-field-mysteries'
  },
  {
    id: 'trappist', title: 'TRAPPIST-1 e', region: 'Milky Way', status: 'Observed · surface modeled', destination: 'trappist-1-e',
    text: 'A rocky world around a small, cool star. Its orbit places it in the habitable zone, where the right atmosphere could allow surface water. The appearance on approach is an artist’s impression.',
    source: 'https://science.nasa.gov/exoplanet-catalog/trappist-1-e/'
  },
  {
    id: 'kepler', title: 'A planet with two suns', region: 'Milky Way', status: 'Observed · appearance modeled', destination: 'kepler-16b',
    text: 'Kepler-16 b is a Saturn-sized gas giant that circles a pair of stars. Fly past the planet to see the orange primary and smaller red dwarf orbit their shared center.',
    source: 'https://science.nasa.gov/exoplanets/other-stars-other-worlds/kepler-16-b-almost-a-real-life-tatooine/'
  },
  {
    id: 'cancri', title: 'Lava world', region: 'Milky Way', status: 'Observed planet · magma inferred', destination: '55-cancri-e',
    text: '55 Cancri e completes an orbit in about 18 hours. Webb’s infrared data suggest an atmosphere. The descent depicts a possible magma ocean under that atmosphere.',
    source: 'https://science.nasa.gov/missions/webb/nasas-webb-hints-at-possible-atmosphere-surrounding-rocky-exoplanet/'
  },
  {
    id: 'magnetar', title: 'Magnetar', region: 'Milky Way', status: 'Observed · field illustrated', destination: 'sgr-1935', view: 'magnetar',
    text: 'SGR 1935+2154 is a neutron star with a powerful magnetic field. It produced a fast radio burst detected in our galaxy. Turn the field lines on or off and replay a stylized burst.',
    source: 'https://www.nasa.gov/missions/nustar/nasa-telescopes-find-new-clues-about-mysterious-deep-space-signals/'
  },
  {
    id: 'crab', title: 'A star explodes', region: 'Milky Way', status: 'Observed · explosion reconstructed', destination: 'crab-nebula', view: 'supernova',
    text: 'The supernova seen in 1054 left behind the Crab Nebula and a pulsar. Replay the explosion and expanding debris, then visit the modeled remnant in flight.',
    source: 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-1/'
  },
  {
    id: 'andromeda', title: 'Andromeda', region: 'Local Group', status: 'Observed · scale modeled', galaxy: 'andromeda',
    text: 'Look across the Local Group at a neighboring spiral galaxy and compare its broad disk with the Milky Way’s bar and arms.',
    source: 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-31/'
  },
  {
    id: 'whirlpool', title: 'Whirlpool', region: 'Nearby galaxies', status: 'Observed · colors interpreted', galaxy: 'whirlpool',
    text: 'Follow the spiral arms toward the companion galaxy. Young stars light up the arms in blue, while glowing gas marks some star-forming regions.',
    source: 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-51/'
  },
  {
    id: 'sombrero', title: 'Sombrero', region: 'Nearby galaxies', status: 'Observed · colors interpreted', galaxy: 'sombrero',
    text: 'Rotate the galaxy toward edge-on to see the dark dust lane cut across its bright central bulge.',
    source: 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-104/'
  },
  {
    id: 'm87', title: 'A black hole with a jet', region: 'Virgo Cluster', status: 'Observed · scale modeled', galaxy: 'm87', destination: 'm87-core',
    text: 'Visit the center of the giant elliptical galaxy M87. The blue jet carries plasma away from the region around its supermassive black hole at nearly the speed of light.',
    source: 'https://science.nasa.gov/asset/hubble/black-hole-powered-jet-of-electrons-and-sub-atomic-particles-streams-from-center-of-galaxy-m87/'
  },
  {
    id: 'gw150914', title: 'Two black holes merge', region: 'Distant universe', status: 'Gravitational-wave detection', view: 'merger',
    text: 'The orbits tighten and accelerate before the two black holes merge. LIGO detected the resulting gravitational waves in 2015. The replay illustrates the inferred motion and uses a schematic wave trace.',
    source: 'https://www.ligo.caltech.edu/page/press-release-gw150914'
  },
  {
    id: 'cluster', title: 'A galaxy cluster', region: 'Large-scale universe', status: 'Schematic illustration', view: 'cluster',
    text: 'See a cluster of galaxies up close before widening the view to the filaments and voids of the cosmic web.',
    source: 'https://science.nasa.gov/universe/galaxies/large-scale-structures/'
  },
  {
    id: 'web', title: 'The cosmic web', region: 'Observable universe', status: 'Observed structure · schematic map', view: 'web',
    text: 'Zoom from galaxy groups out to a wider view of clusters, filaments, and voids. This schematic uses simulated positions to illustrate the large-scale pattern astronomers map in galaxy surveys.',
    source: 'https://science.nasa.gov/universe/galaxies/large-scale-structures/'
  },
  {
    id: 'string', title: 'Cosmic string', region: 'Tour finale', status: 'Hypothetical', view: 'string',
    text: 'Toggle a predicted lensing effect. Pairs of galaxy images appear on opposite sides of the proposed string. The dashed line marks the simulated string’s location. Cosmic strings remain unconfirmed.',
    source: 'https://ligo.org/science-summaries/o3cosmicstrings/',
    lensSource: 'https://journals.aps.org/prl/abstract/10.1103/PhysRevLett.79.1968'
  }
];
