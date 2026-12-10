import { ALL_DESTINATIONS, GALAXIES } from '../components/index.js';
import { getCurrentGalaxy, state } from './state.js';

function formatTravelTime(dest, propulsion) {
  if (dest.id === 'earth') return { speed: '0 km (Origin)', time: 'Home Base' };
  let speedKms = 299792.458, speedLabel = '299,792 km/s';
  if (propulsion === 'rocket') { speedKms = 11.2; speedLabel = '11.2 km/s (Escape Vel.)'; }
  else if (propulsion === 'warp') { speedKms = 299792.458 * 1000; speedLabel = '1,000× Light Speed'; }

  const seconds = dest.distFromEarthKm / speedKms;
  if (seconds < 60) return { speed: speedLabel, time: `${seconds.toFixed(1)} sec` };
  if (seconds < 3600) return { speed: speedLabel, time: `${(seconds / 60).toFixed(1)} min` };
  if (seconds < 86400) return { speed: speedLabel, time: `${(seconds / 3600).toFixed(1)} hrs` };
  const days = seconds / 86400;
  if (days < 365.25) return { speed: speedLabel, time: `${days.toFixed(1)} days` };
  const years = days / 365.25;
  if (years < 1000) return { speed: speedLabel, time: `${years.toFixed(1)} yrs` };
  if (years < 1e6) return { speed: speedLabel, time: `${(years / 1000).toFixed(1)}k yrs` };
  if (years < 1e9) return { speed: speedLabel, time: `${(years / 1e6).toFixed(1)}M yrs` };
  return { speed: speedLabel, time: `${(years / 1e9).toFixed(1)}B yrs` };
}

export function updateTelemetryUI(dest) {
  const galaxy = getCurrentGalaxy();
  document.getElementById('header-galaxy-name').textContent = galaxy.name;
  document.getElementById('header-target-name').textContent = dest.name;
  if (!state.isWarping && state.flightMode === 'orbit') {
    document.getElementById('header-speed').textContent = dest.orbitalVelKms > 0 ? `${dest.orbitalVelKms} km/s` : 'Orbital Hold';
  }

  document.getElementById('info-dot').style.backgroundColor = dest.color;
  document.getElementById('info-type').textContent = dest.type;
  document.getElementById('info-name').textContent = dest.name;
  document.getElementById('info-desc').textContent = dest.desc;

  document.getElementById('stat-diameter').textContent = dest.diameter;
  document.getElementById('stat-dist-label').textContent = dest.distLabel;
  document.getElementById('stat-distance').textContent = dest.distance;
  document.getElementById('stat-temp').textContent = dest.temp;
  document.getElementById('stat-grav-label').textContent = dest.gravLabel;
  document.getElementById('stat-gravity').textContent = dest.gravity;
  document.getElementById('stat-orbit-label').textContent = dest.orbitLabel;
  document.getElementById('stat-orbit').textContent = dest.orbit;
  document.getElementById('stat-moons-label').textContent = dest.moonsLabel;
  document.getElementById('stat-moons').textContent = dest.moons;

  const travel = formatTravelTime(dest, state.propulsion);
  document.getElementById('travel-speed-label').textContent = travel.speed;
  document.getElementById('travel-time-value').textContent = travel.time;
}

export function buildGalaxyQuickBar(onChooseGalaxy) {
  const bar = document.getElementById('galaxy-quick-bar');
  document.getElementById('galaxy-count').textContent = GALAXIES.length;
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
    card.innerHTML = `
      <div class="flex items-center justify-between mb-1">
        <span class="flex items-center gap-2 text-sm font-bold text-white">
          <span class="w-2.5 h-2.5 rounded-full" style="background:${g.accent}; box-shadow:0 0 10px ${g.accent}"></span>
          ${g.name}
        </span>
        <span class="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">${g.distanceLabel}</span>
      </div>
      <div class="text-[10px] uppercase tracking-wider text-purple-300 font-semibold mb-1.5">${g.type} • ${g.destinations.length} charted</div>
      <p class="text-xs mb-1 text-sky-200">${g.physics.label} physics</p>
      <p class="text-[11px] text-slate-400 leading-relaxed">${g.desc}</p>
    `;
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
  const list = getCurrentGalaxy().destinations;
  list.forEach((d, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.destId = d.id;
    btn.className = 'dest-btn glass-pill rounded-xl px-2.5 sm:px-3 py-1.5 sm:py-2 flex items-center gap-2 shrink-0 text-xs font-medium text-slate-300 cursor-pointer';
    btn.title = `Warp to ${d.name}${idx < 9 ? ` (Key ${idx + 1})` : ''}`;
    btn.innerHTML = `
      <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${d.color}; box-shadow: 0 0 8px ${d.color}88;"></span>
      <span>${d.shortName}</span>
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
  const orbitBtn = document.getElementById('btn-mode-orbit');
  const freeBtn = document.getElementById('btn-mode-free');
  const overviewBtn = document.getElementById('btn-galaxy-overview');
  const freeCta = document.getElementById('btn-free-fly-cta');
  const freeCtaLabel = document.getElementById('free-fly-cta-label');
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

  freeCtaLabel.textContent = isFree ? 'Return to Orbit' : 'Move Freely';
  freeCta.className = `glass-pill rounded-full px-3.5 py-1.5 text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer ${
    !isFree
      ? 'text-emerald-200 border-emerald-400/40 bg-emerald-500/15 hover:bg-emerald-500/25'
      : 'text-sky-200 border-sky-400/50 bg-sky-500/20 hover:bg-sky-500/30'
  }`;

  freePanel.classList.toggle('hidden', !isFree);
  reticle.classList.toggle('visible', isFree);
}

export function updateTelemetryVisibility() {
  document.getElementById('telemetry-panel').classList.toggle('hidden', !state.telemetryOpen);
}

export function updatePassportUI(onChooseDestination) {
  const count = state.visitedIds.size;
  const total = ALL_DESTINATIONS.length;
  document.getElementById('passport-summary').textContent = `Visit ${total} charted destinations across ${GALAXIES.length} galaxies, or explore unnamed systems in Free Fly.`;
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
