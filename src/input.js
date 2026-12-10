import { audioEngine } from './audio.js';
import { aimAtGalaxy, centerFlightAim, enterFreeFlight, enterGalaxyOverview, enterOrbitMode, jumpToGalaxy, setFlightAim, warpToDestination } from './flight.js';
import {
  buildGalaxyModalGrid, showToast, stopAutoTour, updateModeUI,
  updatePassportUI, updateTelemetryUI, updateTelemetryVisibility
} from './interface.js';
import { camera, container, getOverviewDistance, renderer, webglAvailable } from './scene.js';
import { getCurrentGalaxy, getDestination, saveVisited, state } from './state.js';

export function bindEvents() {
  const overviewZoomLimit = () => Math.min(19200, getOverviewDistance() * 1.4);
  document.getElementById('btn-mode-orbit').addEventListener('click', enterOrbitMode);
  document.getElementById('btn-mode-free').addEventListener('click', enterFreeFlight);
  document.getElementById('btn-galaxy-overview').addEventListener('click', () => {
    if (state.flightMode === 'overview') enterOrbitMode();
    else enterGalaxyOverview();
  });
  document.getElementById('btn-free-fly-cta').addEventListener('click', () => {
    if (state.flightMode === 'free') enterOrbitMode();
    else enterFreeFlight();
  });

  const gModal = document.getElementById('galaxy-modal');
  const galaxySearch = document.getElementById('galaxy-search');
  const setCourse = document.getElementById('galaxy-map-course');
  document.getElementById('galaxy-course-option').classList.toggle('hidden', !webglAvailable);
  document.getElementById('btn-aim-galaxy').classList.toggle('hidden', !webglAvailable);
  const closeGalaxyMap = () => {
    gModal.classList.add('hidden');
    document.getElementById('btn-galaxy-map').focus();
  };
  const chooseGalaxy = (id) => {
    closeGalaxyMap();
    if (setCourse.checked) aimAtGalaxy(id);
    else jumpToGalaxy(id);
  };
  document.getElementById('btn-galaxy-map').addEventListener('click', () => {
    galaxySearch.value = '';
    setCourse.checked = false;
    buildGalaxyModalGrid(chooseGalaxy);
    gModal.classList.remove('hidden');
    galaxySearch.focus();
    audioEngine.playClick();
  });
  galaxySearch.addEventListener('input', () => buildGalaxyModalGrid(chooseGalaxy, galaxySearch.value));
  document.getElementById('btn-close-galaxy-modal').addEventListener('click', closeGalaxyMap);
  document.getElementById('btn-done-galaxy-modal').addEventListener('click', closeGalaxyMap);
  gModal.addEventListener('click', (e) => { if (e.target === gModal) closeGalaxyMap(); });
  gModal.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeGalaxyMap(); });

  document.getElementById('btn-prev-dest').addEventListener('click', () => {
    stopAutoTour();
    const list = getCurrentGalaxy().destinations;
    const idx = list.findIndex((d) => d.id === state.currentTargetId);
    warpToDestination(list[(idx - 1 + list.length) % list.length].id);
  });
  document.getElementById('btn-next-dest').addEventListener('click', () => {
    stopAutoTour();
    const list = getCurrentGalaxy().destinations;
    const idx = list.findIndex((d) => d.id === state.currentTargetId);
    warpToDestination(list[(idx + 1) % list.length].id);
  });

  document.getElementById('btn-audio').addEventListener('click', () => {
    state.audioEnabled = !state.audioEnabled;
    audioEngine.setEnabled(state.audioEnabled);
    document.getElementById('btn-audio').setAttribute('aria-pressed', String(state.audioEnabled));
    document.getElementById('icon-audio-off').classList.toggle('hidden', state.audioEnabled);
    document.getElementById('icon-audio-on').classList.toggle('hidden', !state.audioEnabled);
    if (state.audioEnabled) audioEngine.playClick();
  });

  document.getElementById('btn-toggle-telemetry').addEventListener('click', () => {
    state.telemetryOpen = !state.telemetryOpen;
    updateTelemetryVisibility();
    audioEngine.playClick();
  });
  document.getElementById('btn-close-telemetry').addEventListener('click', () => {
    state.telemetryOpen = false;
    updateTelemetryVisibility();
  });

  function toggleHud(visible) {
    state.hudVisible = visible;
    document.getElementById('hud-root').classList.toggle('hud-hidden', !visible);
    document.getElementById('btn-restore-hud').classList.toggle('hidden', visible);
  }
  document.getElementById('btn-hide-hud').addEventListener('click', () => toggleHud(false));
  document.getElementById('btn-restore-hud').addEventListener('click', () => toggleHud(true));

  const modal = document.getElementById('passport-modal');
  document.getElementById('btn-passport').addEventListener('click', () => {
    updatePassportUI(warpToDestination);
    modal.classList.remove('hidden');
    audioEngine.playClick();
  });
  document.getElementById('btn-close-passport').addEventListener('click', () => modal.classList.add('hidden'));
  document.getElementById('btn-done-passport').addEventListener('click', () => modal.classList.add('hidden'));
  document.getElementById('btn-reset-passport').addEventListener('click', () => {
    state.visitedIds = new Set([state.currentTargetId]);
    saveVisited();
    updatePassportUI(warpToDestination);
    showToast('Exploration log reset.', 'sky');
  });
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.add('hidden'); });

  const slider = document.getElementById('warp-speed-slider');
  slider.addEventListener('input', () => {
    state.warpSpeedMultiplier = parseFloat(slider.value);
    document.getElementById('warp-speed-readout').textContent = `${state.warpSpeedMultiplier.toFixed(2)}x`;
  });

  document.querySelectorAll('.prop-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.propulsion = btn.dataset.propulsion;
      document.querySelectorAll('.prop-btn').forEach((b) => {
        const active = b.dataset.propulsion === state.propulsion;
        b.className = `prop-btn px-2 py-1 rounded-lg text-[10px] font-medium border transition-all cursor-pointer ${
          active ? 'bg-sky-500/25 border-sky-400/50 text-sky-200' : 'border-slate-700/60 text-slate-400 hover:text-white'
        }`;
      });
      updateTelemetryUI(getDestination(state.currentTargetId));
      audioEngine.playClick();
    });
  });

  document.getElementById('btn-zoom-in').addEventListener('click', () => {
    if (state.flightMode === 'overview') {
      state.overviewDist = Math.max(400, state.overviewDist * 0.8);
      return;
    }
    const d = getDestination(state.currentTargetId);
    state.targetOrbitDist = Math.max(d.radius * 1.4, state.targetOrbitDist * 0.8);
    state.lastInteractionTime = Date.now();
  });
  document.getElementById('btn-zoom-out').addEventListener('click', () => {
    if (state.flightMode === 'overview') {
      state.overviewDist = Math.min(overviewZoomLimit(), state.overviewDist * 1.25);
      return;
    }
    const d = getDestination(state.currentTargetId);
    state.targetOrbitDist = Math.min(d.orbitDist * 3.5, state.targetOrbitDist * 1.25);
    state.lastInteractionTime = Date.now();
  });
  document.getElementById('btn-reset-view').addEventListener('click', () => {
    const d = getDestination(state.currentTargetId);
    state.orbitYaw = 0.65;
    state.orbitPitch = 0.22;
    state.orbitTilt = 0;
    state.targetOrbitDist = d.orbitDist;
    if (state.flightMode !== 'orbit') enterOrbitMode();
  });

  document.getElementById('btn-tour-toggle').addEventListener('click', () => {
    if (state.autoTour) {
      stopAutoTour();
    } else {
      state.autoTour = true;
      state.autoTourTimer = 4.2;
      state.flightMode = 'orbit';
      updateModeUI();
      document.getElementById('icon-tour-play').classList.add('hidden');
      document.getElementById('icon-tour-pause').classList.remove('hidden');
      document.getElementById('tour-btn-label').textContent = 'Pause Tour';
      showToast(`Autopilot Tour engaged in ${getCurrentGalaxy().name}.`, 'sky');
    }
    audioEngine.playClick();
  });

  document.getElementById('btn-lock-nearest').addEventListener('click', () => {
    warpToDestination(state.nearestBodyId);
  });
  document.getElementById('btn-aim-galaxy').addEventListener('click', () => aimAtGalaxy());

  document.querySelectorAll('.thrust-btn').forEach((btn) => {
    const dir = btn.dataset.thrust;
    const setDir = (val) => { state.touchThrust[dir] = val; };
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); setDir(true); });
    btn.addEventListener('pointerup', () => setDir(false));
    btn.addEventListener('pointerleave', () => setDir(false));
    btn.addEventListener('pointercancel', () => setDir(false));
  });

  const boostBtn = document.getElementById('btn-boost-hold');
  boostBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); state.touchThrust.boost = true; });
  boostBtn.addEventListener('pointerup', () => { state.touchThrust.boost = false; });
  boostBtn.addEventListener('pointerleave', () => { state.touchThrust.boost = false; });
  boostBtn.addEventListener('pointercancel', () => { state.touchThrust.boost = false; });

  function recordPointer(e) {
    state.lastPointerX = e.clientX;
    state.lastPointerY = e.clientY;
  }

  container.addEventListener('pointerenter', recordPointer);
  container.addEventListener('pointerdown', (e) => {
    state.isDragging = true;
    if (state.flightMode === 'free') centerFlightAim();
    recordPointer(e);
    state.lastInteractionTime = Date.now();
    container.setPointerCapture(e.pointerId);
  });

  container.addEventListener('pointermove', (e) => {
    const dx = e.clientX - state.lastPointerX;
    const dy = e.clientY - state.lastPointerY;
    recordPointer(e);
    if (!state.isDragging) {
      if (e.pointerType === 'mouse' && state.flightMode === 'free' && webglAvailable) {
        const rect = container.getBoundingClientRect();
        const x = 2 * (e.clientX - rect.left) / rect.width - 1;
        const y = 1 - 2 * (e.clientY - rect.top) / rect.height;
        setFlightAim(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)));
        container.classList.add('flight-mouse-aim');
      }
      return;
    }
    state.lastInteractionTime = Date.now();

    if (state.flightMode === 'orbit') {
      state.orbitYaw -= dx * 0.0055;
      state.orbitPitch = Math.max(-1.25, Math.min(1.25, state.orbitPitch + dy * 0.0055));
    } else if (state.flightMode === 'overview') {
      state.overviewYaw -= dx * 0.005;
      state.overviewPitch = Math.max(0.15, Math.min(1.48, state.overviewPitch + dy * 0.005));
    } else {
      const cos = Math.cos(state.freeRoll);
      const sin = Math.sin(state.freeRoll);
      state.freeYaw -= (dx * cos + dy * sin) * 0.0038;
      state.freePitch = Math.max(-1.35, Math.min(1.35, state.freePitch - (dy * cos - dx * sin) * 0.0038));
    }
  });

  const endDrag = () => { state.isDragging = false; };
  container.addEventListener('pointerup', endDrag);
  container.addEventListener('pointercancel', endDrag);
  container.addEventListener('lostpointercapture', endDrag);
  container.addEventListener('pointerleave', () => container.classList.remove('flight-mouse-aim'));

  container.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 1.12 : 0.89;
    if (state.flightMode === 'overview') {
      state.overviewDist = Math.max(350, Math.min(overviewZoomLimit(), state.overviewDist * factor));
      return;
    }
    if (state.flightMode !== 'orbit') return;
    const d = getDestination(state.currentTargetId);
    state.targetOrbitDist = Math.max(d.radius * 1.4, Math.min(d.orbitDist * 3.5, state.targetOrbitDist * factor));
    state.lastInteractionTime = Date.now();
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (!gModal.classList.contains('hidden') || e.target === galaxySearch || e.key === 'Escape') return;
    state.keys[e.code] = true;

    if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code) && state.flightMode !== 'free' && !state.isWarping) {
      enterFreeFlight();
    }

    if (e.code === 'KeyH') {
      toggleHud(!state.hudVisible);
    } else if (e.code === 'KeyG' && state.flightMode === 'free' && !e.repeat) {
      aimAtGalaxy();
    } else if (e.code === 'BracketRight') {
      stopAutoTour();
      const list = getCurrentGalaxy().destinations;
      const idx = list.findIndex((d) => d.id === state.currentTargetId);
      warpToDestination(list[(idx + 1) % list.length].id);
    } else if (e.code === 'BracketLeft') {
      stopAutoTour();
      const list = getCurrentGalaxy().destinations;
      const idx = list.findIndex((d) => d.id === state.currentTargetId);
      warpToDestination(list[(idx - 1 + list.length) % list.length].id);
    } else if (e.key >= '1' && e.key <= '9') {
      const list = getCurrentGalaxy().destinations;
      const target = list[parseInt(e.key, 10) - 1];
      if (target) {
        stopAutoTour();
        warpToDestination(target.id);
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    state.keys[e.code] = false;
  });
  window.addEventListener('blur', () => {
    state.keys = {};
    state.isDragging = false;
    container.classList.remove('flight-mouse-aim');
  });

  window.addEventListener('resize', () => {
    if (!camera || !renderer) return;
    camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  });
}
