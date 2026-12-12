import { audioEngine } from './audio.js';
import {
  aimAtGalaxy, centerFlightAim, enterFreeFlight, enterGalaxyOverview, enterOrbitMode, jumpToGalaxy,
  jumpOnSurface, landOnDestination, lookAroundSurface, orbitScannedDestination, recenterSpaceView, returnToOrbit, setFlightAim,
  startAutoTour, updateSurfaceHudVisibility, warpToDestination
} from './flight.js';
import {
  bindDestinationBar, buildGalaxyModalGrid, getDisplayedScannerTarget, getDockDestinations, revealGalaxyObjectCounts, showToast, stopAutoTour,
  updatePassportUI, updateTelemetryVisibility
} from './interface.js';
import { camera, container, getOverviewDistance, pickSkyTarget, resizeSceneViewport, webglAvailable } from './scene.js';
import { bindScienceTour } from './science-tour.js';
import { bindSettings } from './settings.js';
import { getCurrentGalaxy, getDestination, mobileCockpit, preferences, saveTourLog, saveVisited, state } from './state.js';
import { bindSurfaceScanner } from './surface-scanner.js';

const surfaceMovementKeys = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'KeyZ', 'KeyX', 'KeyQ', 'KeyE', 'ShiftLeft', 'ShiftRight'
]);

export function bindEvents() {
  const overviewZoomLimit = () => Math.min(19200, getOverviewDistance() * 1.4);
  const skyTouches = new Map();
  let lastSkyTap;
  let firstSkyClick;
  const flightStatus = document.getElementById('flight-status');
  for (const card of [flightStatus, document.getElementById('surface-info')]) {
    card.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') card.classList.add('is-hovered');
    });
    card.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'mouse') card.classList.remove('is-hovered');
    });
  }
  flightStatus.addEventListener('pointerenter', revealGalaxyObjectCounts);
  flightStatus.addEventListener('focus', revealGalaxyObjectCounts);
  bindDestinationBar();
  document.getElementById('btn-land').addEventListener('click', landOnDestination);
  document.getElementById('btn-takeoff').addEventListener('click', returnToOrbit);
  document.getElementById('btn-touch-jump').addEventListener('click', () => {
    stopAutoTour();
    jumpOnSurface();
  });
  bindSurfaceScanner();
  document.querySelectorAll('[data-surface-key]').forEach((button) => {
    const key = button.dataset.surfaceKey;
    const release = () => { state.surfaceKeys[key] = false; };
    button.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      stopAutoTour();
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      state.surfaceKeys[key] = true;
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) {
      button.addEventListener(event, release);
    }
    button.addEventListener('keydown', (e) => {
      if (e.code !== 'Enter') return;
      stopAutoTour();
      e.preventDefault();
      state.surfaceKeys[key] = true;
    });
    button.addEventListener('keyup', (e) => { if (e.code === 'Enter') release(); });
  });
  document.getElementById('btn-mode-orbit').addEventListener('click', enterOrbitMode);
  document.getElementById('btn-mode-free').addEventListener('click', () => enterFreeFlight());
  document.getElementById('btn-galaxy-overview').addEventListener('click', () => {
    if (state.flightMode === 'overview') enterOrbitMode();
    else enterGalaxyOverview();
  });

  const gModal = document.getElementById('galaxy-modal');
  const galaxySearch = document.getElementById('galaxy-search');
  document.getElementById('btn-aim-galaxy').classList.toggle('hidden', !webglAvailable);
  let galaxyMapOpener;
  const closeGalaxyMap = () => {
    gModal.classList.add('hidden');
    galaxyMapOpener.focus();
  };
  const chooseGalaxy = (id) => {
    closeGalaxyMap();
    jumpToGalaxy(id, undefined, { boost: true });
  };
  const openGalaxyMap = () => {
    galaxyMapOpener = document.activeElement === document.body
      ? document.getElementById('btn-settings')
      : document.activeElement;
    state.keys = {};
    galaxySearch.value = '';
    buildGalaxyModalGrid(chooseGalaxy);
    gModal.classList.remove('hidden');
    galaxySearch.focus();
    audioEngine.playClick();
  };
  galaxySearch.addEventListener('input', () => buildGalaxyModalGrid(chooseGalaxy, galaxySearch.value));
  document.getElementById('btn-galaxy-map').addEventListener('click', openGalaxyMap);
  document.getElementById('btn-close-galaxy-modal').addEventListener('click', closeGalaxyMap);
  document.getElementById('btn-done-galaxy-modal').addEventListener('click', closeGalaxyMap);
  gModal.addEventListener('click', (e) => { if (e.target === gModal) closeGalaxyMap(); });
  gModal.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeGalaxyMap(); });

  function stepDestination(direction) {
    stopAutoTour();
    const list = getDockDestinations();
    const index = list.findIndex(({ id }) => id === state.currentTargetId);
    const next = index < 0 ? (direction > 0 ? 0 : list.length - 1) : (index + direction + list.length) % list.length;
    warpToDestination(list[next].id);
  }

  document.getElementById('btn-toggle-telemetry').addEventListener('click', () => {
    state.telemetryOpen = !state.telemetryOpen;
    updateTelemetryVisibility();
    audioEngine.playClick();
  });
  const cinematicScannerButton = document.getElementById('btn-open-cinematic-scanner');
  const closeScannerButton = document.getElementById('btn-close-telemetry');
  cinematicScannerButton.addEventListener('click', () => {
    state.cinematicTelemetryOpen = true;
    updateTelemetryVisibility();
    closeScannerButton.focus();
  });
  closeScannerButton.addEventListener('click', () => {
    if (state.hudVisible) state.telemetryOpen = false;
    else state.cinematicTelemetryOpen = false;
    updateTelemetryVisibility();
    (state.hudVisible ? document.getElementById('btn-toggle-telemetry') : cinematicScannerButton).focus();
  });

  const hud = document.getElementById('hud-root');
  const normalHudLayers = hud.querySelectorAll('.hud-fade');
  const cinematicActions = document.getElementById('cinematic-actions');
  const cinematicButton = document.getElementById('btn-hide-hud');
  const restoreButton = document.getElementById('btn-restore-hud');
  const surfaceCinematicButton = document.getElementById('btn-surface-cinematic');
  const surfaceRestoreButton = document.getElementById('btn-restore-surface-hud');
  const page = document.documentElement;
  let cinematicOwnsFullscreen = false;
  let landscapeLocked = false;

  async function requestLandscape() {
    if (!mobileCockpit.matches || !screen.orientation?.lock) return;
    try {
      await screen.orientation.lock('landscape');
      landscapeLocked = true;
      if (!document.fullscreenElement) {
        screen.orientation.unlock?.();
        landscapeLocked = false;
      }
    } catch {}
  }

  function exitCinematicFullscreen() {
    if (!cinematicOwnsFullscreen || document.fullscreenElement !== page) return;
    cinematicOwnsFullscreen = false;
    document.exitFullscreen().catch(() => {});
  }

  function syncCinematicControls() {
    normalHudLayers.forEach((layer) => {
      layer.inert = !state.hudVisible && !(mobileCockpit.matches && layer.id === 'free-flight-panel');
    });
    updateSurfaceHudVisibility();
  }

  mobileCockpit.addEventListener('change', syncCinematicControls);

  function toggleHud(visible) {
    const previouslyFocused = document.activeElement;
    state.hudVisible = visible;
    hud.classList.toggle('hud-hidden', !visible);
    syncCinematicControls();
    cinematicActions.hidden = visible;
    if (!visible) state.cinematicTelemetryOpen = true;
    updateTelemetryVisibility();

    if (visible) {
      if (previouslyFocused === restoreButton || previouslyFocused === cinematicScannerButton) cinematicButton.focus();
      if (previouslyFocused === surfaceRestoreButton) surfaceCinematicButton.focus();
      exitCinematicFullscreen();
    } else {
      if (previouslyFocused?.closest('.hud-fade')) restoreButton.focus();
      if (previouslyFocused?.closest('#surface-cockpit-actions')) surfaceRestoreButton.focus();
      if ((mobileCockpit.matches || preferences.cinematicFullscreen) && document.fullscreenEnabled && page.requestFullscreen
        && !document.fullscreenElement && !cinematicOwnsFullscreen) {
        cinematicOwnsFullscreen = true;
        page.requestFullscreen().then(() => {
          if (state.hudVisible) exitCinematicFullscreen();
          else if (document.fullscreenElement) void requestLandscape();
        }).catch(() => { cinematicOwnsFullscreen = false; });
      }
    }
  }
  cinematicButton.addEventListener('click', () => toggleHud(false));
  surfaceCinematicButton.addEventListener('click', () => toggleHud(false));
  restoreButton.addEventListener('click', () => toggleHud(true));
  surfaceRestoreButton.addEventListener('click', () => toggleHud(true));
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && landscapeLocked) {
      screen.orientation.unlock?.();
      landscapeLocked = false;
    }
    if (!cinematicOwnsFullscreen || document.fullscreenElement) return;
    cinematicOwnsFullscreen = false;
    toggleHud(true);
  });

  const passport = document.getElementById('passport-modal');
  const closePassportButton = document.getElementById('btn-close-passport');
  let passportOpener;
  const openPassport = () => {
    passportOpener = document.activeElement;
    state.keys = {};
    updatePassportUI(warpToDestination);
    passport.classList.remove('hidden');
    closePassportButton.focus();
    audioEngine.playClick();
  };
  const closePassport = () => {
    passport.classList.add('hidden');
    passportOpener?.focus();
  };
  document.getElementById('btn-passport').addEventListener('click', openPassport);
  closePassportButton.addEventListener('click', closePassport);
  document.getElementById('btn-done-passport').addEventListener('click', closePassport);
  document.getElementById('btn-reset-passport').addEventListener('click', () => {
    stopAutoTour();
    const target = getDestination(state.currentTargetId);
    state.visitedIds = new Set([target.charted === false ? 'earth' : target.id]);
    state.landedIds.clear();
    state.tourCheckpoint = null;
    saveVisited();
    saveTourLog();
    updatePassportUI(warpToDestination);
    showToast('Exploration log reset.', 'sky');
  });
  passport.addEventListener('click', (e) => { if (e.target === passport) closePassport(); });
  passport.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePassport(); });
  const stopTourButton = document.getElementById('btn-stop-auto-tour');
  const toggleAutoTour = () => {
    if (state.autoTour) {
      stopAutoTour();
      return;
    }
    audioEngine.playClick();
    if (startAutoTour()) stopTourButton.focus();
  };
  stopTourButton.addEventListener('click', () => {
    stopAutoTour();
    const id = state.flightMode === 'surface'
      ? (state.hudVisible ? 'btn-surface-settings' : 'btn-restore-surface-hud')
      : (state.hudVisible ? 'btn-settings' : 'btn-restore-hud');
    document.getElementById(id).focus();
  });
  const settingsDialog = bindSettings();
  const scienceTour = bindScienceTour();
  const requestedPanel = new URLSearchParams(location.search).get('open');
  if (requestedPanel === 'galaxies' || requestedPanel === 'log') {
    history.replaceState(null, '', location.pathname + location.hash);
    if (requestedPanel === 'galaxies') openGalaxyMap();
    else openPassport();
  }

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
    state.orbitRoll = 0;
    state.targetOrbitDist = d.orbitDist;
    if (state.flightMode !== 'orbit') enterOrbitMode();
  });

  document.getElementById('btn-tour-toggle').addEventListener('click', toggleAutoTour);

  document.getElementById('btn-lock-nearest').addEventListener('click', () => {
    warpToDestination(state.nearestBodyId);
  });
  document.getElementById('btn-aim-galaxy').addEventListener('click', () => aimAtGalaxy());

  document.getElementById('btn-touch-space').addEventListener('click', recenterSpaceView);
  document.querySelectorAll('.thrust-btn, #btn-boost-hold').forEach((button) => {
    const direction = button.dataset.thrust ?? 'boost';
    button.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || state.isWarping) return;
      event.preventDefault();
      if (state.flightMode !== 'free') enterFreeFlight({ showHint: false });
      if (event.pointerType === 'touch') button.setPointerCapture(event.pointerId);
      state.touchThrust[direction] = true;
    });
    for (const event of ['pointerup', 'pointerleave', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(event, () => { state.touchThrust[direction] = false; });
    }
  });

  function recordPointer(e) {
    state.lastPointerX = e.clientX;
    state.lastPointerY = e.clientY;
    state.pointerOnSky = e.pointerType === 'mouse';
  }

  function zoomCamera(factor) {
    if (state.flightMode === 'overview') {
      state.overviewDist = Math.max(350, Math.min(overviewZoomLimit(), state.overviewDist * factor));
    } else if (state.flightMode === 'orbit') {
      const destination = getDestination(state.currentTargetId);
      state.targetOrbitDist = Math.max(destination.radius * 1.4,
        Math.min(destination.orbitDist * 3.5, state.targetOrbitDist * factor));
      state.lastInteractionTime = Date.now();
    }
  }

  function touchSpan() {
    const [first, second] = skyTouches.values();
    return Math.hypot(first.x - second.x, first.y - second.y);
  }

  function pickOrbitTarget(x, y, tolerance) {
    const offsets = [[0, 0], [-tolerance, 0], [tolerance, 0], [0, -tolerance], [0, tolerance]];
    for (const [dx, dy] of offsets) {
      const destination = pickSkyTarget(x + dx, y + dy)?.destination;
      if (destination) return destination;
    }
  }

  container.addEventListener('pointerenter', recordPointer);
  container.addEventListener('pointerleave', () => { state.pointerOnSky = false; });
  container.addEventListener('pointerdown', (e) => {
    stopAutoTour();
    if (state.flightMode === 'surface' && e.pointerType === 'mouse') return;
    if (e.pointerType === 'touch') {
      skyTouches.set(e.pointerId, { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, moved: false });
      if (skyTouches.size > 1) {
        for (const touch of skyTouches.values()) touch.moved = true;
        state.isDragging = false;
        container.setPointerCapture(e.pointerId);
        return;
      }
    }
    state.isDragging = true;
    if (state.flightMode === 'free') centerFlightAim();
    recordPointer(e);
    state.lastInteractionTime = Date.now();
    container.setPointerCapture(e.pointerId);
  });

  container.addEventListener('pointermove', (e) => {
    const touch = skyTouches.get(e.pointerId);
    if (touch) {
      const previousSpan = skyTouches.size > 1 ? touchSpan() : 0;
      touch.x = e.clientX;
      touch.y = e.clientY;
      touch.moved ||= Math.hypot(touch.x - touch.startX, touch.y - touch.startY) > 8;
      if (previousSpan > 0) {
        const nextSpan = touchSpan();
        if (nextSpan > 0 && webglAvailable) zoomCamera(previousSpan / nextSpan);
        return;
      }
    }
    const dx = e.clientX - state.lastPointerX;
    const dy = e.clientY - state.lastPointerY;
    const wasOnSky = state.pointerOnSky;
    recordPointer(e);
    if (state.flightMode === 'surface') {
      if (!state.autoTour && (state.isDragging || (e.pointerType === 'mouse' && wasOnSky))) {
        lookAroundSurface(dx, e.pointerType === 'touch' ? -dy : dy, state.isDragging);
      }
      return;
    }
    if (!state.isDragging) {
      if (e.pointerType === 'mouse' && state.flightMode === 'free' && webglAvailable) {
        const x = 2 * e.clientX / window.innerWidth - 1;
        const y = 1 - 2 * e.clientY / window.innerHeight;
        setFlightAim(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)));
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

  const endDrag = (event) => {
    const touch = skyTouches.get(event.pointerId);
    skyTouches.delete(event.pointerId);
    state.isDragging = false;
    if (!touch) return;
    if (event.type !== 'pointerup' || touch.moved || state.flightMode === 'surface' || !webglAvailable) {
      lastSkyTap = undefined;
      return;
    }
    const now = performance.now();
    if (lastSkyTap && now - lastSkyTap.at < 340 && Math.hypot(touch.x - lastSkyTap.x, touch.y - lastSkyTap.y) < 26) {
      const destination = lastSkyTap.destination ?? pickOrbitTarget(event.clientX, event.clientY, 10);
      orbitScannedDestination(destination, { directSelection: true });
      lastSkyTap = undefined;
    } else {
      lastSkyTap = { x: touch.x, y: touch.y, at: now, destination: pickOrbitTarget(event.clientX, event.clientY, 10) };
    }
  };
  container.addEventListener('pointerup', endDrag);
  container.addEventListener('pointercancel', endDrag);
  container.addEventListener('lostpointercapture', endDrag);

  function isSkyMouseClick(event) {
    return event.button === 0 && !event.sourceCapabilities?.firesTouchEvents &&
      webglAvailable && state.flightMode !== 'surface' && !event.target.closest('button, a');
  }
  container.addEventListener('click', (event) => {
    if (event.detail !== 1 || !isSkyMouseClick(event)) return;
    firstSkyClick = pickOrbitTarget(event.clientX, event.clientY, 6);
  });
  container.addEventListener('dblclick', (event) => {
    if (!isSkyMouseClick(event)) return;
    const destination = firstSkyClick ?? pickOrbitTarget(event.clientX, event.clientY, 6);
    firstSkyClick = undefined;
    orbitScannedDestination(destination, { directSelection: true });
  });
  document.getElementById('telemetry-panel').addEventListener('dblclick', (event) => {
    if (isSkyMouseClick(event)) orbitScannedDestination(getDisplayedScannerTarget());
  });

  container.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (webglAvailable) zoomCamera(e.deltaY > 0 ? 1.12 : 0.89);
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (settingsDialog.open || scienceTour.open || !passport.classList.contains('hidden') || !gModal.classList.contains('hidden')) return;
    if (state.autoTour && e.key === 'Escape') {
      stopAutoTour();
      return;
    }
    if (surfaceMovementKeys.has(e.code)) stopAutoTour();
    if (state.flightMode === 'surface') {
      if (e.key === 'Escape') returnToOrbit();
      else if (e.code === 'Space') {
        if (e.target.closest?.('#surface-scanner-scroll, button:focus-visible, a:focus-visible')) return;
        e.preventDefault();
        stopAutoTour();
        if (!e.repeat) jumpOnSurface();
      } else if (surfaceMovementKeys.has(e.code)) {
        if (e.code.startsWith('Arrow') && e.target.closest?.('#surface-scanner-scroll')) return;
        e.preventDefault();
        state.keys[e.code] = true;
      } else if (e.code === 'KeyH' && !e.repeat) {
        toggleHud(!state.hudVisible);
      }
      return;
    }
    if (e.key === 'Escape') return;
    if (e.target.closest?.('#scanner-scroll') && ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', 'Space'].includes(e.code)) return;
    if (e.code === 'Space') {
      if (e.target.closest?.('button:focus-visible, a:focus-visible')) return;
      e.preventDefault();
      if (!e.repeat) recenterSpaceView();
      return;
    }
    state.keys[e.code] = true;

    if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code) && state.flightMode !== 'free' && !state.isWarping) {
      enterFreeFlight({ showHint: state.flightMode !== 'orbit' });
    }

    if (e.code === 'KeyH' && !e.repeat) {
      toggleHud(!state.hudVisible);
    } else if (e.code === 'KeyG' && state.flightMode === 'free' && !e.repeat) {
      aimAtGalaxy();
    } else if (e.code === 'BracketRight') {
      stepDestination(1);
    } else if (e.code === 'BracketLeft') {
      stepDestination(-1);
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
    skyTouches.clear();
    lastSkyTap = undefined;
    firstSkyClick = undefined;
    state.keys = {};
    state.surfaceKeys = {};
    state.isDragging = false;
    state.pointerOnSky = false;
  });

  window.addEventListener('resize', resizeSceneViewport);
}
