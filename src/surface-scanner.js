import { getDestinationDetails } from './destination-details.js';
import { preferences, state } from './state.js';
import { setStreamText, streamText } from './text-stream.js';

const geologyReadings = {
  rock: ['Exposed rock', 'Low haze', 'Compare the layered slopes with the loose boulders scattered across the lower ground.'],
  basalt: ['Basalt and regolith', 'Dark sky', 'Look for raised impact rims around the broad plains and loose rock along their edges.'],
  'dark-rock': ['Dark rock and rubble', 'Dark sky', 'Low-angle light brings out the rims of impact hollows and the uneven ground between them.'],
  dust: ['Loose dust and rock', 'Dust haze', 'Look for drifts and ridges where the terrain falls away. Shadows pick out the layers along the steeper faces.'],
  ice: ['Fractured ice', 'Pale sky', 'Dark seams trace the breaks in the ice. Look across the slopes to see where those seams meet raised ridges.'],
  'ice-rock': ['Ice and exposed rock', 'Dark sky', 'Pale ice sits beside darker, rougher ground. Look for broken escarpments and shallow impact scars.'],
  sulfur: ['Sulfur-rich flats', 'Faint haze', 'Yellow-brown flats surround hot channels. Their glow makes the darker banks easier to trace.'],
  haze: ['Dust and broken rock', 'Dense amber haze', 'The ground is easiest to read close by. Follow the shapes of the nearer ridges, then watch how they fade into the haze.'],
  lava: ['Volcanic crust and lava', 'Warm haze', 'Look for glowing channels winding between darker slabs of crust. The ridges rise above the brightest flows.'],
  ocean: ['Liquid water', 'Clear horizon with haze', 'Watch the waves from different angles. Reflections become stronger toward the horizon, where the sea starts to take on the color of the sky.'],
  clouds: ['Upper cloud layers', 'Layered haze', 'The cloud tops drift in broad bands. Look for smaller waves and eddies between the brighter layers.'],
  photosphere: ['Glowing plasma', 'Luminous haze', 'Bright cells and filaments move across the visible layer. Darker patches break up the glow.'],
  pulsar: ['Modeled compact crust', 'Dark sky with a visible beam', 'Look up for the beam crossing the sky, then down to compare ridges and bright fractures in the modeled crust.'],
  comet: ['Icy dust and rock', 'Dark sky with a visible tail', 'Steep, broken ridges cut across the nucleus. Look up from the ridgeline to follow the blue tail.'],
  asteroids: ['Loose regolith and rock', 'Dark sky', 'Crater rims and loose fragments mark this representative asteroid. Larger rocks are visible above the horizon.']
};

const siteReadings = {
  earth: ['Alpine rock, forest and water', 'Peach and lavender dusk', 'Follow the blue inlet past groves of gold, coral and teal trees. The higher peaks catch the last warm light.'],
  sun: ['Granulated plasma', 'Glowing arc above the horizon', 'Bright convection cells are separated by dark lanes. Look for sunspots with a dark center and a lighter, streaked rim.'],
  'proxima-centauri': ['Mottled plasma', 'Bright arcs above the horizon', 'Bright patches break up the red photosphere. Look toward the horizon for a simulated magnetic loop.'],
  'trappist-1': ['Mottled plasma', 'Warm glow above the horizon', 'Small cells and bright active patches mark the darker photosphere. A modeled loop rises above the horizon.'],
  '51-pegasi': ['Fine-grained plasma', 'Faint golden glow', 'Small bright cells merge into a more even sheet of light toward the horizon.'],
  mercury: ['Cratered rock and regolith', 'Dark, airless-looking sky', 'Direct sunlight picks out overlapping impact rims. Turn across the plains to compare the bright crater walls with the dark floors.'],
  venus: ['Volcanic rock', 'Dense yellow haze', 'Low volcanic ridges stretch into the amber haze. The nearer slopes hold their color while distant features fade into the clouds.'],
  mars: ['Red dust and layered rock', 'Rust-colored haze', 'Look across the canyon for bands exposed in the red slopes. Finer dust softens the lower terrain, while the higher ridges cast sharper shadows.'],
  jupiter: ['Banded cloud tops', 'Dense cloud layers', 'Bright cloud belts run alongside darker bands. Look for a broad swirl where the bands bend around the storm.'],
  saturn: ['Upper cloud layers', 'Golden haze beneath the rings', 'Follow the parallel ring bands above the horizon. Below them, brighter layers of cloud pass over the darker cloud deck.'],
  uranus: ['Pale cyan cloud tops', 'Blue-green haze', 'Faint streaks mark the cloud deck. Look for the narrow rings above the horizon where they cross the paler sky.'],
  neptune: ['Deep blue cloud bands', 'Blue haze', 'Look for the darker storm pattern where the blue cloud bands curve and break.'],
  'kepler-16b': ['Upper cloud layers', 'Two suns above the horizon', 'The larger orange star appears brighter than its smaller red companion. This descent shows a modeled sky above a gas giant’s cloud tops.'],
  'earth-satellite-1': ['Basalt and loose regolith', 'Dark, airless-looking sky', 'The low light brings out craters across the lunar mare. Look up to find Earth above the ridgeline.'],
  'mars-satellite-1': ['Dark rock and crater rubble', 'Dark sky', 'The raised impact rim drops into a broad hollow. Look for the sharper scars along its edge and Mars above the horizon.'],
  'mars-satellite-2': ['Dust-covered regolith', 'Dark sky', 'Loose dust softens the edges of the shallower craters. Compare their rounded outlines with the scattered rocks in the foreground.'],
  'jupiter-satellite-2': ['Water ice and dark fractures', 'Dark sky', 'Thin, dark seams intersect across the pale ice. Jupiter’s bands are visible beyond the ridges.'],
  'jupiter-satellite-3': ['Grooved ice and darker terrain', 'Dark sky', 'Long grooves cross the higher ground. Look for impact rims where the grooved terrain gives way to older-looking plains.'],
  'saturn-satellite-1': ['Bright ice and faults', 'Dark sky', 'Look for narrow faults running between pale ridges. Saturn and its rings sit above the icy terrain.'],
  'saturn-satellite-2': ['Hydrocarbon dunes', 'Dense orange haze', 'Low ridges mark the dunes. Amber haze softens the horizon as the ground falls away.'],
  'uranus-satellite-1': ['Ice and fractured rock', 'Dark sky', 'Look for steep breaks between the higher ground and the darker hollows beyond.'],
  'neptune-satellite-1': ['Frozen plains and ice', 'Dark sky', 'Dark rock interrupts the frozen plains. Look across the shallower depressions to spot the brighter ridges.']
};

const dock = document.getElementById('surface-scan-dock');
const panel = document.getElementById('surface-scanner');
const openButton = document.getElementById('btn-open-surface-scanner');
const toggleButton = document.getElementById('btn-surface-scanner-toggle');
const closeButton = document.getElementById('btn-close-surface-scanner');
let cancelScan;
let scanReady = false;

function setOpen(open, moveFocus = false) {
  panel.hidden = !open;
  openButton.hidden = open;
  openButton.setAttribute('aria-expanded', String(open));
  toggleButton.setAttribute('aria-expanded', String(open));
  if (moveFocus) (open ? closeButton : openButton).focus();
}

export function bindSurfaceScanner() {
  toggleButton.addEventListener('click', () => setOpen(panel.hidden));
  openButton.addEventListener('click', () => setOpen(true, true));
  closeButton.addEventListener('click', () => setOpen(false, true));
}

export function updateSurfaceScannerVisibility() {
  toggleButton.disabled = !scanReady;
  dock.hidden = !scanReady || (!state.hudVisible && !preferences.showCinematicScanner);
}

export function showSurfaceScanner(destination, profile, parent, galaxy) {
  const [medium, sky, observations] = siteReadings[destination.id] ?? geologyReadings[profile.geology];
  const readings = [
    [profile.airborne ? 'Layer' : 'Terrain', medium],
    ['Sky in this view', sky]
  ];
  if (parent) readings.push(['Parent body', parent.name]);
  if (/\d/.test(destination.temp ?? '')) readings.push(['Catalog temperature', destination.temp]);
  if (destination.gravLabel === 'Gravity' && /\d/.test(destination.gravity ?? '')) {
    readings.push(['Catalog gravity', destination.gravity]);
  }

  const entries = readings.map(([label, value]) => {
    const entry = document.createElement('div');
    const term = document.createElement('dt');
    const reading = document.createElement('dd');
    term.textContent = label;
    reading.textContent = value;
    entry.append(term, reading);
    return entry;
  });
  document.getElementById('surface-readings').replaceChildren(...entries);
  setStreamText(document.getElementById('surface-observations'), observations);
  setStreamText(document.getElementById('surface-background'), destination.desc);

  const source = document.getElementById('surface-source');
  const details = getDestinationDetails(destination, galaxy);
  source.hidden = !details.source;
  if (details.source) source.href = details.source;
  else source.removeAttribute('href');

  dock.classList.toggle('surface-scan-below-suns', Boolean(profile.binarySunlight));
  scanReady = true;
  updateSurfaceScannerVisibility();
  setOpen(true);
  document.getElementById('surface-scanner-scroll').scrollTop = 0;
  cancelScan = streamText(panel, 6);
}

export function hideSurfaceScanner() {
  cancelScan?.();
  cancelScan = undefined;
  scanReady = false;
  updateSurfaceScannerVisibility();
  setOpen(false);
}
