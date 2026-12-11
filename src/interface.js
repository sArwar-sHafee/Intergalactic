import { ALL_DESTINATIONS, GALAXIES } from '../components/index.js';
import { getDestinationDetails } from './destination-details.js';
import { renderGalaxyCard } from './galaxy-card.js';
import { getGalaxyObjectCounts, webglAvailable } from './scene.js';
import { getCurrentGalaxy, getDestination, getObservedDestinations, mobileCockpit, preferences, state } from './state.js';
import { setStreamText, streamText } from './text-stream.js';

const scannerSpeeds = { rocket: 11.2, light: 299792.458 };
const scannerCharacterInterval = 6;
const statusDisplayTime = 2000;
const flightStatus = document.getElementById('flight-status');
const flightStatusBadge = document.getElementById('status-badge-text');
const galaxyCounts = document.getElementById('header-galaxy-count');
const statusTarget = document.getElementById('header-target-name');
const firstFlightGuide = document.getElementById('first-flight-guide');
let firstFlightEnded = false;
let displayedGalaxyId;
let displayedRegion;
let displayedTargetId;
let flightStatusTimer;
let galaxyCountsTimer;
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
  firstFlightEnded = state.flightMode !== 'orbit' || state.currentTargetId !== 'earth';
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
  if (displayedTargetId !== dest.id) {
    displayedTargetId = dest.id;
    if (displayedGalaxyId) statusTarget.textContent = dest.name;
  }
  if (!state.isWarping && state.flightMode === 'orbit') {
    document.getElementById('header-speed').textContent = dest.orbitalVelKms > 0 ? `${dest.orbitalVelKms} km/s` : 'Orbital Hold';
  }
}

function renderScanner(dest) {
  const details = getDestinationDetails(dest, getCurrentGalaxy());
  document.getElementById('info-type').textContent = dest.type;
  document.getElementById('info-name').textContent = dest.name;
  const fields = {
    'info-desc': dest.desc,
    'info-notes': details.note,
    'info-context': details.context,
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
  document.getElementById('galaxy-map-count').textContent = matches.length
    ? `${matches.length} of ${GALAXIES.length} galaxies`
    : 'No galaxies match your search.';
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
}

export function buildDestinationDock(onChooseDestination) {
  const dock = document.getElementById('destination-dock');
  dock.innerHTML = '';
  const list = [...getCurrentGalaxy().destinations, ...getObservedDestinations()];
  list.forEach((d, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.destId = d.id;
    btn.className = 'dest-btn glass-pill rounded-xl px-2.5 sm:px-3 py-1.5 sm:py-2 flex items-center gap-2 shrink-0 text-xs font-medium text-slate-300 cursor-pointer';
    btn.title = `Warp to ${d.name}${idx < 9 ? ` (Key ${idx + 1})` : ''}`;
    btn.innerHTML = `
      <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${d.color}; box-shadow: 0 0 8px ${d.color}88;"></span>
      <span>${d.shortName ?? d.name}</span>
    `;
    btn.addEventListener('click', () => {
      stopAutoTour();
      onChooseDestination(d.id);
    });
    dock.appendChild(btn);
  });
  updateDockUI();
}

export function updateDockUI() {
  document.querySelectorAll('.dest-btn').forEach((btn) => {
    const active = btn.dataset.destId === state.currentTargetId;
    btn.classList.toggle('active', active);
    if (active) btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  });
}

export function updateModeUI() {
  updateFirstFlightGuide();
  const orbitBtn = document.getElementById('btn-mode-orbit');
  const freeBtn = document.getElementById('btn-mode-free');
  const overviewBtn = document.getElementById('btn-galaxy-overview');
  const freePanel = document.getElementById('free-flight-panel');
  const reticle = document.getElementById('flight-reticle');
  const modeSwitch = document.getElementById('settings-flight-mode');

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

  document.getElementById('flight-mode-buttons').hidden = !webglAvailable || !(mobileCockpit.matches || preferences.showFlightModes);
  freePanel.hidden = !isFree || !webglAvailable || !(mobileCockpit.matches || preferences.showFreeFlyHelm);
  reticle.classList.toggle('visible', isFree && preferences.showFlightReticle);
  document.getElementById('space-container').classList.toggle('free-flight', isFree);
  modeSwitch.checked = isFree;
  document.getElementById('settings-current-mode').textContent = isFree ? 'Free Fly' : isOverview ? 'Galaxy View' : 'Orbit';
}

export function updateTelemetryVisibility() {
  const panel = document.getElementById('telemetry-panel');
  const toggle = document.getElementById('btn-toggle-telemetry');
  const scannerOpen = state.hudVisible ? state.telemetryOpen
    : preferences.showCinematicScanner && state.cinematicTelemetryOpen;
  const destination = scannerOpen ? scannerTarget : null;
  panel.hidden = !destination;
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
  if (scannerTarget === destination) return;
  scannerTarget = destination;
  updateTelemetryVisibility();
}

export function getDisplayedScannerTarget() {
  return displayedScannerTarget;
}

export function updatePassportUI(onChooseDestination) {
  const count = state.visitedIds.size;
  const total = ALL_DESTINATIONS.length;
  document.getElementById('passport-summary').textContent = `Visit ${total} charted destinations across ${GALAXIES.length} galaxies.`;
  document.getElementById('passport-counter').textContent = `${count} / ${total} Explored`;
  document.getElementById('passport-bar').style.width = `${(count / total) * 100}%`;

  const list = document.getElementById('passport-list');
  list.innerHTML = '';
  ALL_DESTINATIONS.forEach((d) => {
    const visited = state.visitedIds.has(d.id);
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
      <span class="text-[10px] font-semibold shrink-0 ${visited ? 'text-emerald-400' : 'text-slate-600'}">${visited ? '✓' : 'Go'}</span>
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

export function stopAutoTour() {
  state.autoTour = false;
  state.autoTourTimer = 0;
  document.getElementById('icon-tour-play').classList.remove('hidden');
  document.getElementById('icon-tour-pause').classList.add('hidden');
  document.getElementById('tour-btn-label').textContent = 'Auto Tour';
}
