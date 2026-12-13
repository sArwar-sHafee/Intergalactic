import { ALL_DESTINATIONS, GALAXIES } from '../components/index.js';
import { getDestinationDetails } from './destination-details.js';
import { renderGalaxyCard } from './galaxy-card.js';
import { shortTourStops } from './auto-tour-route.js';
import { getActiveDestinations, getGalaxyObjectCounts, webglAvailable } from './scene.js';
import { getCurrentGalaxy, getDestination, mobileCockpit, preferences, state } from './state.js';
import { setStreamText, streamText } from './text-stream.js';

const scannerSpeeds = { rocket: 11.2, light: 299792.458 };
const scannerCharacterInterval = 6;
const statusDisplayTime = 2000;
const destinationBar = document.getElementById('destination-bar');
const destinationDock = document.getElementById('destination-dock');
const flightStatus = document.getElementById('flight-status');
const flightNavigation = document.getElementById('free-flight-navigation');
const cosmicWebCard = document.getElementById('btn-map-cosmic-web');
const flightStatusBadge = document.getElementById('status-badge-text');
const galaxyCounts = document.getElementById('header-galaxy-count');
const statusTarget = document.getElementById('header-target-name');
const firstFlightGuide = document.getElementById('first-flight-guide');
let firstFlightEnded = false;
let displayedGalaxyId;
let displayedRegion;
let scannerBeforeWeb;
let displayedTargetId;
let flightStatusTimer;
let navigationTimer;
let destinationBarTimer;
let galaxyCountsTimer;
const webScan = {
  name: 'Cosmic Web', type: 'Schematic view', color: '#c084fc',
  desc: 'You reached the game’s flight limit. The universe does not end here. This view zooms out to reveal the cosmic web throughout space.',
  scanNote: 'Gravity draws matter into long filaments around vast, emptier regions called voids. Galaxy clusters gather where filaments meet. Our Milky Way belongs to this web too.',
  source: 'https://science.nasa.gov/universe/galaxies/large-scale-structures/'
};
let scannerTarget = null;
let displayedScannerTarget = null;
let cancelScannerStream;

export function bindFirstFlightGuide() {
  document.getElementById('btn-close-first-flight').addEventListener('click', () => {
    firstFlightEnded = true;
    firstFlightGuide.hidden = true;
  });
  updateFirstFlightGuide();
}

export function updateFirstFlightGuide() {
  if (firstFlightEnded) return;
  firstFlightEnded = state.autoTour || state.flightMode !== 'orbit' || state.currentTargetId !== 'earth';
  firstFlightGuide.hidden = firstFlightEnded;
}

function formatTravelTime(distance, speed) {
  if (!Number.isFinite(distance)) return 'Unmeasured';
  if (distance === 0) return 'Home Base';
  const seconds = distance / speed;
  if (seconds < 60) return `${seconds.toFixed(1)} sec`;
  if (seconds < 3600) return `${(seconds / 60).toFixed(1)} min`;
  if (seconds < 86400) return `${(seconds / 3600).toFixed(1)} hrs`;
  const days = seconds / 86400;
  if (days < 365.25) return `${days.toFixed(1)} days`;
  const years = days / 365.25;
  if (years < 1000) return `${years.toFixed(1)} yrs`;
  if (years < 1e6) return `${(years / 1e3).toFixed(1)}k yrs`;
  if (years < 1e9) return `${(years / 1e6).toFixed(1)}M yrs`;
  return `${(years / 1e9).toFixed(1)}B yrs`;
}

function highlightFlightStatus() {
  flightStatus.classList.remove('is-idle');
  clearTimeout(flightStatusTimer);
  flightStatusTimer = setTimeout(() => flightStatus.classList.add('is-idle'), statusDisplayTime);
}

export function revealFlightNavigation() {
  flightNavigation.classList.remove('is-idle');
  clearTimeout(navigationTimer);
  navigationTimer = setTimeout(() => flightNavigation.classList.add('is-idle'), statusDisplayTime);
}

export function updateNavigationReadout(id, text) {
  const readout = document.getElementById(id);
  if (readout.textContent === text) return;
  readout.textContent = text;
  revealFlightNavigation();
}

export function updateFlightNavigationVisibility() {
  const showNavigation = webglAvailable && state.flightMode === 'free' && preferences.showFreeFlyNavigation &&
    document.getElementById('btn-land').hidden && document.getElementById('btn-orbit-nearby').hidden;
  if (showNavigation && flightNavigation.hidden) revealFlightNavigation();
  flightNavigation.hidden = !showNavigation;
}

export function setFlightStatus(status) {
  if (flightStatusBadge.textContent === status && status !== 'IN ORBIT') return;
  flightStatusBadge.textContent = status;
  highlightFlightStatus();
}

export function revealGalaxyObjectCounts() {
  if (!displayedGalaxyId || !preferences.showGalaxyObjectCounts) return;
  galaxyCounts.hidden = false;
  clearTimeout(galaxyCountsTimer);
  galaxyCountsTimer = setTimeout(() => { galaxyCounts.hidden = true; }, statusDisplayTime);
}

export function updateGalaxyCountVisibility() {
  if (displayedGalaxyId && preferences.showGalaxyObjectCounts) {
    revealGalaxyObjectCounts();
    return;
  }
  clearTimeout(galaxyCountsTimer);
  galaxyCounts.hidden = true;
}

const galaxyCountLabels = [
  ['Star', 'star', 'stars'],
  ['Planet', 'planet', 'planets'],
  ['Natural satellite', 'moon', 'moons'],
  ['Asteroid belt', 'asteroid belt', 'asteroid belts'],
  ['Comet', 'comet', 'comets'],
  ['Nebula', 'nebula', 'nebulae'],
  ['Black hole', 'black hole', 'black holes'],
  ['Pulsar', 'pulsar', 'pulsars'],
  ['Magnetar', 'magnetar', 'magnetars'],
  ['Binary star system', 'binary system', 'binary systems']
];

export function updateGalaxyObjectCounts() {
  const counts = getGalaxyObjectCounts();
  const entries = [];
  for (const [category, singular, plural] of galaxyCountLabels) {
    const count = counts.get(category);
    if (!count) continue;
    const entry = document.createElement('li');
    const amount = document.createElement('span');
    amount.className = 'galaxy-count-value';
    amount.textContent = count.toLocaleString();
    entry.append(amount, ` ${count === 1 ? singular : plural}`);
    entries.push(entry);
  }
  galaxyCounts.replaceChildren(...entries);
}

export function updateGalaxyLocationUI(inGalaxy, nearCosmicWeb = false) {
  const galaxyId = inGalaxy ? state.currentGalaxyId : null;
  const region = nearCosmicWeb ? 'cosmic-web' : galaxyId;
  if (displayedRegion === region) return;
  displayedRegion = region;
  if (nearCosmicWeb) {
    scannerBeforeWeb = state.telemetryOpen;
    state.telemetryOpen = true;
    setScannerTarget(webScan);
  } else if (scannerBeforeWeb !== undefined) {
    state.telemetryOpen = scannerBeforeWeb;
    scannerBeforeWeb = undefined;
    if (scannerTarget === webScan) setScannerTarget(null);
    else updateTelemetryVisibility();
  }
  displayedGalaxyId = galaxyId;

  const heading = document.getElementById('header-galaxy-name');
  if (inGalaxy) {
    heading.textContent = getCurrentGalaxy().name;
    statusTarget.textContent = getDestination(state.currentTargetId).name;
    updateGalaxyObjectCounts();
  } else {
    heading.textContent = nearCosmicWeb ? 'Cosmic Web' : 'Intergalactic Space';
    statusTarget.textContent = nearCosmicWeb ? 'Outer flight boundary' : 'Deep-space transit';
  }
  updateGalaxyCountVisibility();
  highlightFlightStatus();
}

export function updateTargetUI(dest) {
  if (displayedTargetId !== dest.id || (displayedGalaxyId && statusTarget.textContent !== dest.name)) {
    displayedTargetId = dest.id;
    if (displayedGalaxyId) statusTarget.textContent = dest.name;
  }
  if (!state.isWarping && state.flightMode === 'orbit') {
    document.getElementById('header-speed').textContent = dest.orbitalVelKms > 0 ? `${dest.orbitalVelKms} km/s` : 'Orbital Hold';
  }
}

function renderScanner(dest) {
  const web = dest === webScan;
  document.getElementById('telemetry-panel').classList.toggle('scanner-backdrop', web || dest.id === 'sun');
  document.getElementById('stat-distance').closest('.grid').hidden = web;
  document.getElementById('travel-time-title').parentElement.hidden = web;
  const details = web ? { note: dest.scanNote, context: 'Illustrative positions and scale.', source: dest.source }
    : getDestinationDetails(dest, getCurrentGalaxy());
  document.getElementById('info-type').textContent = dest.type;
  document.getElementById('info-name').textContent = dest.name;
  const fields = {
    'info-desc': dest.desc,
    'info-notes': details.note,
    'info-context': web ? details.context : [details.context, 'Game view · sizes and distances are compressed.'].filter(Boolean).join(' '),
    'stat-diam-label': dest.diamLabel ?? (/\b(?:km|ly)\b/.test(dest.diameter) ? 'Size' : 'Feature'),
    'stat-diameter': dest.diameter,
    'stat-dist-label': dest.distLabel,
    'stat-distance': dest.distance,
    'stat-temp': dest.temp,
    'stat-grav-label': dest.gravLabel,
    'stat-gravity': dest.gravity,
    'stat-orbit-label': dest.orbitLabel,
    'stat-orbit': dest.orbit,
    'stat-moons-label': dest.moonsLabel,
    'stat-moons': dest.moons,
    'travel-time-rocket': formatTravelTime(dest.distFromEarthKm, scannerSpeeds.rocket),
    'travel-time-light': formatTravelTime(dest.distFromEarthKm, scannerSpeeds.light)
  };
  for (const [id, text] of Object.entries(fields)) {
    setStreamText(document.getElementById(id), text);
  }

  document.getElementById('info-dot').style.backgroundColor = dest.color;
  const source = document.getElementById('info-source');
  source.hidden = !details.source;
  if (details.source) source.href = details.source;
  else source.removeAttribute('href');
}

export function buildGalaxyQuickBar(onChooseGalaxy) {
  const bar = document.getElementById('galaxy-quick-bar');
  bar.innerHTML = '';
  GALAXIES.forEach((g) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    const isActive = g.id === state.currentGalaxyId;
    btn.className = `galaxy-chip glass-pill rounded-full px-3 py-1 text-[11px] font-medium flex items-center gap-1.5 shrink-0 cursor-pointer ${isActive ? 'active' : 'text-slate-300'}`;
    btn.innerHTML = `
      <span class="w-2 h-2 rounded-full shrink-0" style="background:${g.accent}; box-shadow: 0 0 8px ${g.accent};"></span>
      <span>${g.name}</span>
    `;
    btn.addEventListener('click', () => {
      stopAutoTour();
      onChooseGalaxy(g.id);
    });
    bar.appendChild(btn);
  });
  revealActiveGalaxyChip();
}

export function revealActiveGalaxyChip() {
  const bar = document.getElementById('galaxy-quick-bar');
  const active = bar.querySelector('.active');
  if (active) bar.scrollLeft = Math.max(0, active.offsetLeft - bar.offsetLeft - 12);
}

export function buildGalaxyModalGrid(onChooseGalaxy, query = '') {
  const grid = document.getElementById('galaxy-modal-grid');
  grid.innerHTML = '';
  grid.scrollTop = 0;
  const terms = query.trim().toLowerCase().split(/\s+/);
  const matches = GALAXIES.filter((galaxy) => {
    const text = `${galaxy.name} ${galaxy.type} ${galaxy.catalog} ${galaxy.physics.label}`.toLowerCase();
    return terms.every((term) => text.includes(term));
  });
  const showCosmicWeb = terms.every((term) => 'cosmic web observation point outer flight boundary'.includes(term));
  document.getElementById('galaxy-map-count').textContent = matches.length
    ? `${matches.length} of ${GALAXIES.length} galaxies`
    : showCosmicWeb ? '1 observation point' : 'No destinations match your search.';
  matches.forEach((g) => {
    const isCurrent = g.id === state.currentGalaxyId;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
      isCurrent
        ? 'bg-purple-500/15 border-purple-400/60 shadow-lg shadow-purple-500/10'
        : 'bg-slate-900/65 border-slate-700/50 hover:border-purple-400/40 hover:bg-slate-800/75'
    }`;
    renderGalaxyCard(card, g);
    card.addEventListener('click', () => {
      stopAutoTour();
      onChooseGalaxy(g.id);
    });
    grid.appendChild(card);
  });
  if (showCosmicWeb) grid.appendChild(cosmicWebCard);
}

export function getDockDestinations() {
  const destinations = getActiveDestinations();
  const ids = new Set(destinations.map(({ id }) => id));
  const children = new Map();
  const roots = [];
  for (const destination of destinations) {
    const { primaryId } = destination;
    if (!ids.has(primaryId)) {
      roots.push(destination);
      continue;
    }
    if (!children.has(primaryId)) children.set(primaryId, []);
    children.get(primaryId).push(destination);
  }

  function includeChildren(destination) {
    return [destination, ...(children.get(destination.id) ?? []).flatMap(includeChildren)];
  }
  return roots.flatMap(includeChildren);
}

export function buildDestinationDock(onChooseDestination) {
  destinationDock.innerHTML = '';
  const shortcuts = new Map(getCurrentGalaxy().destinations.slice(0, 9).map(({ id }, index) => [id, index + 1]));
  getDockDestinations().forEach((d) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.destId = d.id;
    btn.className = 'dest-btn';
    const shortcut = shortcuts.get(d.id);
    btn.title = `Warp to ${d.name}${shortcut ? ` (Key ${shortcut})` : ''}`;
    const dot = document.createElement('span');
    dot.className = 'dest-dot';
    dot.style.backgroundColor = d.color;
    dot.setAttribute('aria-hidden', 'true');
    const name = document.createElement('span');
    name.className = 'dest-name';
    name.textContent = d.shortName ?? d.name;
    btn.append(dot, name);
    btn.addEventListener('click', () => {
      stopAutoTour();
      onChooseDestination(d.id);
    });
    destinationDock.appendChild(btn);
  });
  updateDockUI();
}

function revealDestinationBar() {
  destinationBar.classList.remove('is-idle');
  clearTimeout(destinationBarTimer);
  destinationBarTimer = setTimeout(() => destinationBar.classList.add('is-idle'), statusDisplayTime);
}

export function bindDestinationBar() {
  destinationBar.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'touch') return;
    destinationBar.classList.add('is-hovered');
    revealDestinationBar();
  });
  destinationBar.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'touch') return;
    destinationBar.classList.remove('is-hovered');
    revealDestinationBar();
  });
  destinationBar.addEventListener('pointerdown', revealDestinationBar);
  destinationBar.addEventListener('pointerup', revealDestinationBar);
  destinationDock.addEventListener('scroll', revealDestinationBar);
}

export function updateDockUI() {
  revealDestinationBar();
  destinationDock.querySelectorAll('.dest-btn').forEach((btn) => {
    const active = btn.dataset.destId === state.currentTargetId;
    btn.classList.toggle('active', active);
    if (active) btn.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
  });
}

export function updateModeUI() {
  updateFirstFlightGuide();
  const orbitBtn = document.getElementById('btn-mode-orbit');
  const freeBtn = document.getElementById('btn-mode-free');
  const overviewBtn = document.getElementById('btn-galaxy-overview');
  const freePanel = document.getElementById('free-flight-panel');
  const reticle = document.getElementById('flight-reticle');

  const isOrbit = state.flightMode === 'orbit';
  const isFree = state.flightMode === 'free';
  const isOverview = state.flightMode === 'overview';

  orbitBtn.className = `px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer border ${
    isOrbit ? 'bg-sky-500/25 text-sky-200 border-sky-400/40' : 'text-slate-300 hover:text-white border-transparent'
  }`;
  freeBtn.className = `px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer border ${
    isFree ? 'bg-emerald-500/30 text-emerald-100 border-emerald-400/70 shadow-sm shadow-emerald-500/25' : 'text-emerald-300 hover:text-emerald-200 border-emerald-400/30 bg-emerald-500/10'
  }`;
  overviewBtn.className = `glass-pill rounded-xl px-2.5 sm:px-3 py-2 text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
    isOverview ? 'bg-sky-500/30 border-sky-400/70 text-white' : 'text-sky-200'
  }`;

  document.getElementById('flight-mode-buttons').hidden = !webglAvailable || mobileCockpit.matches || !preferences.showFlightModes;
  freePanel.hidden = !webglAvailable || !(mobileCockpit.matches ? preferences.showMobileController && (isOrbit || isFree || isOverview) : isFree && preferences.showFreeFlyHelm);
  updateFlightNavigationVisibility();
  reticle.classList.toggle('visible', isFree && preferences.showFlightReticle);
  document.getElementById('space-container').classList.toggle('free-flight', isFree);
}

export function updateTelemetryVisibility() {
  const panel = document.getElementById('telemetry-panel');
  const toggle = document.getElementById('btn-toggle-telemetry');
  const scannerOpen = state.hudVisible ? state.telemetryOpen
    : preferences.showCinematicScanner && state.cinematicTelemetryOpen;
  const destination = scannerOpen ? scannerTarget : null;
  panel.hidden = !destination;
  document.getElementById('btn-open-cinematic-scanner').hidden =
    state.hudVisible || !preferences.showCinematicScanner || !scannerTarget || scannerOpen;
  toggle.disabled = !scannerTarget;
  toggle.title = scannerTarget ? 'Toggle Cosmic Scanner' : 'Approach a charted object to use the Cosmic Scanner';
  toggle.setAttribute('aria-expanded', String(Boolean(destination)));
  if (destination === displayedScannerTarget) return;

  displayedScannerTarget = destination;
  cancelScannerStream?.();
  cancelScannerStream = undefined;
  if (destination) {
    document.getElementById('scanner-scroll').scrollTop = 0;
    renderScanner(destination);
    cancelScannerStream = streamText(panel, scannerCharacterInterval);
  }
}

export function setScannerTarget(destination) {
  if (!destination && displayedRegion === 'cosmic-web' && state.flightMode === 'free' && !state.isWarping) return;
  if (scannerTarget === destination) return;
  scannerTarget = destination;
  updateTelemetryVisibility();
}

export function getDisplayedScannerTarget() {
  return displayedScannerTarget === webScan ? null : displayedScannerTarget;
}

export function updatePassportUI(onChooseDestination) {
  const count = state.visitedIds.size;
  const total = ALL_DESTINATIONS.length;
  document.getElementById('passport-summary').textContent =
    `${count} of ${total} charted destinations explored · ${state.landedIds.size} landed · ${GALAXIES.length} galaxies`;
  const checkpoint = state.tourCheckpoint;
  const checkpointName = checkpoint?.phase === 'cosmic-web' ? 'Cosmic Web'
    : checkpoint?.destinationId ? getDestination(checkpoint.destinationId).name : '';
  document.getElementById('passport-tour-progress').textContent = checkpoint?.complete
    ? ['Auto Tour complete', checkpointName].filter(Boolean).join(' · ')
    : checkpoint ? `Auto Tour checkpoint · ${checkpointName}` : '';
  const shortCheckpoint = state.shortTourCheckpoint;
  const shortStop = shortTourStops.find(({ id }) => id === shortCheckpoint?.stopId);
  document.getElementById('passport-short-tour-progress').textContent = shortCheckpoint?.complete
    ? 'Short Tour complete · Cosmic Web'
    : shortStop ? `Short Tour checkpoint · ${shortStop.title}` : '';
  document.getElementById('passport-bar').style.width = `${(count / total) * 100}%`;

  const list = document.getElementById('passport-list');
  list.innerHTML = '';
  ALL_DESTINATIONS.forEach((d) => {
    const visited = state.visitedIds.has(d.id);
    const landed = state.landedIds.has(d.id);
    const item = document.createElement('button');
    item.type = 'button';
    item.className = `flex items-center justify-between px-3 py-2 rounded-xl border text-left text-xs transition-all cursor-pointer ${
      visited ? 'bg-sky-500/10 border-sky-400/30 text-white hover:bg-sky-500/20' : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:border-slate-600'
    }`;
    item.innerHTML = `
      <span class="flex flex-col min-w-0 pr-1">
        <span class="flex items-center gap-1.5 truncate">
          <span class="w-2 h-2 rounded-full shrink-0" style="background:${d.color}; opacity:${visited ? 1 : 0.35}"></span>
          <span class="truncate font-medium">${d.name}</span>
        </span>
        <span class="text-[9px] text-slate-500 pl-3.5 truncate">${d.galaxyName}</span>
      </span>
      ${landed ? '<span class="passport-landed">Landed</span>'
        : visited ? '<span class="text-emerald-400 shrink-0"><span aria-hidden="true">✓</span><span class="sr-only">Explored</span></span>'
          : '<span class="text-[10px] text-slate-600 shrink-0">Go</span>'}
    `;
    item.addEventListener('click', () => {
      document.getElementById('passport-modal').classList.add('hidden');
      stopAutoTour();
      onChooseDestination(d.id);
    });
    list.appendChild(item);
  });
}

export function showToast(message, tone) {
  const box = document.getElementById('toast-container');
  const el = document.createElement('div');
  const style = tone === 'amber' ? 'border-amber-400/50 text-amber-200'
    : tone === 'purple' ? 'border-purple-400/50 text-purple-100'
    : tone === 'emerald' ? 'border-emerald-400/50 text-emerald-100'
    : 'border-sky-400/40 text-sky-100';
  el.className = `glass-panel px-4 py-2 rounded-full text-xs font-medium ${style} transition-all duration-300 opacity-0 translate-y-2`;
  el.textContent = message;
  box.appendChild(el);
  requestAnimationFrame(() => el.classList.remove('opacity-0', 'translate-y-2'));
  setTimeout(() => {
    el.classList.add('opacity-0', '-translate-y-2');
    setTimeout(() => el.remove(), 350);
  }, 2800);
}

let tourOwnsFullscreen = false;

export function updateAutoTourControls() {
  const active = state.autoTour;
  document.body.classList.toggle('tour-active', active);
  document.querySelector('#settings-tour-toggle span').textContent = active ? 'Stop Auto Tour' : 'Auto Tour';
  const page = document.documentElement;
  if (active && !document.fullscreenElement && document.fullscreenEnabled && page.requestFullscreen) {
    page.requestFullscreen().then(() => {
      if (document.fullscreenElement !== page) return;
      if (state.autoTour) tourOwnsFullscreen = true;
      else document.exitFullscreen().catch(() => {});
    }).catch(() => {}); // The tour still fills the viewport without native fullscreen.
  } else if (!active && tourOwnsFullscreen) {
    tourOwnsFullscreen = false;
    if (document.fullscreenElement === page) document.exitFullscreen().catch(() => {});
  }
  document.getElementById('auto-tour-controls').hidden = !active;
}

export function stopAutoTour() {
  if (!state.autoTour) return;
  state.autoTour = false;
  document.getElementById('short-tour-exhibit').hidden = true;
  updateAutoTourControls();
}
