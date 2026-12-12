const lightYearKm = 9.46073047258e12;
const keplerCenter = [-1090, 112, -390];
const cancriCenter = [-860, -160, 525];
const keplerSource = 'https://science.nasa.gov/exoplanets/other-stars-other-worlds/kepler-16-b-almost-a-real-life-tatooine/';
const cancriSource = 'https://science.nasa.gov/missions/webb/nasas-webb-hints-at-possible-atmosphere-surrounding-rocky-exoplanet/';
const common = { gravLabel: 'Gravity', gravity: 'Unmeasured', distLabel: 'From Earth', moonsLabel: 'Evidence', tiltDeg: 0 };

const keplerBinary = {
  ...common, id: 'kepler-16', name: 'Kepler-16', shortName: 'Kepler-16', kind: 'binary',
  type: 'Binary star system', color: '#fbbf77', radius: 20, pos: keplerCenter, orbitDist: 85,
  rotSpeed: 0, orbitalVelKms: 0, distFromEarthKm: 245 * lightYearKm, distance: '≈245 ly',
  diameter: 'Two stars', temp: 'Orange and red dwarfs', orbitLabel: 'Binary period', orbit: '≈41 days',
  moons: 'Eclipses', source: keplerSource,
  desc: 'An orange dwarf and a smaller red dwarf orbit a shared center of mass. Kepler measured dips in brightness as the stars and the planet passed in front of one another.',
  scanNote: 'The orange star follows the tighter path. The visual model compresses distances and speeds up the orbits.',
  angularSpeed: 2 * Math.PI / (24 * 41),
  stars: [
    {
      id: 'kepler-16-a', kind: 'star', type: 'Orange dwarf', color: '#ffd290', radius: 8.5, offset: -5.8,
      widthSegments: 38, heightSegments: 28, glowSize: 36,
      glowColors: ['rgba(255,237,197,0.92)', 'rgba(255,176,91,0.52)', 'rgba(0,0,0,0)']
    },
    {
      id: 'kepler-16-b-star', kind: 'star_red', type: 'Red dwarf', color: '#ff8062', radius: 3.3, offset: 20.2,
      widthSegments: 30, heightSegments: 22, glowSize: 16,
      glowColors: ['rgba(255,202,162,0.92)', 'rgba(236,94,65,0.48)', 'rgba(0,0,0,0)']
    }
  ]
};

const keplerPlanet = {
  ...common, id: 'kepler-16b', name: 'Kepler-16 b', shortName: 'Kepler-16 b', kind: 'exoplanet_emerald',
  type: 'Circumbinary gas giant', color: '#acb1aa', surface: 'gas', radius: 6.3,
  pos: [keplerCenter[0] - 60, keplerCenter[1], keplerCenter[2] - 55], orbitDist: 65, orbitBearing: -0.24,
  orbitAround: keplerCenter, orbitRingR: 82, rotSpeed: 0.006, orbitalVelKms: 33, periodDays: 228.8,
  distFromEarthKm: 245 * lightYearKm, distance: '≈245 ly', diameter: '≈0.75 × Jupiter', temp: 'Cold gas giant',
  orbitLabel: 'Orbital period', orbit: '228.8 days', moons: 'Transit', source: keplerSource,
  desc: 'This Saturn-sized gas giant orbits both stars. From the cloud tops, the larger star would look brighter while its smaller companion would appear redder.',
  scanNote: 'Rotate the view around the planet to bring both suns into frame. The cloud bands and colors are artistic.'
};

const cancriStar = {
  ...common, id: '55-cancri', name: '55 Cancri A', shortName: '55 Cancri A', kind: 'star',
  type: 'Sun-like star', color: '#ffda91', radius: 13, pos: cancriCenter, orbitDist: 44, rotSpeed: 0.004,
  orbitalVelKms: 0, distFromEarthKm: 41 * lightYearKm, distance: '≈41 ly', diameter: 'Sun-sized',
  temp: 'Cooler than the Sun', orbitLabel: 'System', orbit: '55 Cancri', moons: 'Observed', source: cancriSource,
  desc: 'The star that 55 Cancri e circles in less than an Earth day.'
};

const cancriPlanet = {
  ...common, id: '55-cancri-e', name: '55 Cancri e', shortName: '55 Cancri e', kind: 'exoplanet_lava',
  type: 'Rocky super-Earth', color: '#fb784a', radius: 4.9,
  pos: [cancriCenter[0] + 34, cancriCenter[1], cancriCenter[2]], orbitDist: 18,
  orbitAround: cancriCenter, orbitRingR: 34, rotSpeed: 0.004, orbitalVelKms: 228, periodDays: 0.736547,
  distFromEarthKm: 41 * lightYearKm, distance: '≈41 ly', diameter: '≈1.9 × Earth', temp: 'Dayside ≈1,540 °C',
  orbitLabel: 'Orbital period', orbit: '≈18 hours', moons: 'Infrared spectrum', source: cancriSource,
  desc: 'This rocky world orbits extremely close to its star. Webb’s infrared measurements suggest an atmosphere, and researchers think a magma ocean may cover the surface.',
  scanNote: 'The lava channels and the view on descent are an artist’s reconstruction of possible conditions.'
};

const magnetar = {
  ...common, id: 'sgr-1935', name: 'SGR 1935+2154', shortName: 'Magnetar', kind: 'magnetar',
  type: 'Magnetar', color: '#c0adff', radius: 4, pos: [940, 295, 720], orbitDist: 42, tiltDeg: 25, rotSpeed: 0.016,
  orbitalVelKms: 0, distFromEarthKm: 30_000 * lightYearKm, distance: '≈30,000 ly', diameter: 'Neutron star',
  temp: 'X-ray source', orbitLabel: 'Spin period', orbit: '≈3.25 seconds', moons: 'X-ray and radio bursts',
  source: 'https://www.nasa.gov/missions/nustar/nasa-telescopes-find-new-clues-about-mysterious-deep-space-signals/',
  desc: 'A magnetar is a neutron star with an exceptionally strong magnetic field. This one produced a fast radio burst detected from within the Milky Way.',
  scanNote: 'The field lines illustrate a magnetic dipole. The bright burst in the tour is a visualization of detected signals.'
};

const crab = {
  ...common, id: 'crab-nebula', name: 'Crab Nebula', shortName: 'Crab Nebula', kind: 'nebula',
  type: 'Supernova remnant', color: '#ed9467', radius: 25, pos: [-580, 260, -880], orbitDist: 95,
  rotSpeed: 0, orbitalVelKms: 0, distFromEarthKm: 6500 * lightYearKm, distance: '≈6,500 ly',
  diameter: '≈6 ly', temp: 'Glowing gas', orbitLabel: 'Explosion seen', orbit: '1054 CE', moons: 'Historical records and imagery',
  source: 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-1/',
  desc: 'The Crab Nebula is the expanding debris of the supernova observed in 1054. Its rapidly spinning pulsar powers a bright inner nebula.',
  scanNote: 'Explore the modeled shell of filaments. The tour includes a compressed reconstruction of its expansion.'
};

export const scienceDestinations = [keplerBinary, keplerPlanet, cancriStar, cancriPlanet, magnetar, crab];
