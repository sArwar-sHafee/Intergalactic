import { preloadGalaxyTextures } from './space-assets.js';
import { enterFreeFlight, jumpToGalaxy, positionCameraForOrbit, startFlightLoop, warpToDestination } from './flight.js';
import { bindEvents } from './input.js';
import {
  bindFirstFlightGuide, buildDestinationDock, buildGalaxyQuickBar, setScannerTarget, updateGalaxyLocationUI, updateModeUI,
  updatePassportUI, updateTargetUI
} from './interface.js';
import { buildGalaxyScene, getDestinationPosition, initThreeRenderer, webglAvailable } from './scene.js';
import { getCurrentGalaxy, getDestination, preferences, state } from './state.js';

export function startApplication() {
  if (window.lucide) window.lucide.createIcons();
  initThreeRenderer();
  if (webglAvailable) preloadGalaxyTextures(getCurrentGalaxy(), state.currentTargetId);
  buildGalaxyScene(getCurrentGalaxy());
  const target = getDestination(state.currentTargetId);
  if (webglAvailable) {
    const earth = getDestinationPosition(target);
    const sun = getDestinationPosition(getDestination('sun'));
    state.orbitYaw = Math.atan2(earth.x - sun.x, earth.z - sun.z);
    // Lift the view enough to show the Sun just beyond Earth's edge.
    state.orbitPitch = 0.44;
    state.lastInteractionTime = Date.now();
    positionCameraForOrbit(target, true);
  }
  buildGalaxyQuickBar(jumpToGalaxy);
  buildDestinationDock(warpToDestination);
  updateGalaxyLocationUI(true);
  updateTargetUI(target);
  if (webglAvailable && preferences.startupMode === 'free') enterFreeFlight({ announce: false });
  else updateModeUI();
  if (!webglAvailable) setScannerTarget(target);
  updatePassportUI(warpToDestination);
  bindEvents();
  bindFirstFlightGuide();
  startFlightLoop();
}
