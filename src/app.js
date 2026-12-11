import { enterFreeFlight, jumpToGalaxy, positionCameraForOrbit, startFlightLoop, warpToDestination } from './flight.js';
import { bindEvents } from './input.js';
import {
  bindFirstFlightGuide, buildDestinationDock, buildGalaxyQuickBar, setScannerTarget, updateGalaxyLocationUI, updateModeUI,
  updatePassportUI, updateTargetUI
} from './interface.js';
import { buildGalaxyScene, initThreeRenderer, webglAvailable } from './scene.js';
import { getCurrentGalaxy, getDestination, preferences, state } from './state.js';

export function startApplication() {
  if (window.lucide) window.lucide.createIcons();
  initThreeRenderer();
  buildGalaxyScene(getCurrentGalaxy());
  positionCameraForOrbit(getDestination(state.currentTargetId), true);
  buildGalaxyQuickBar(jumpToGalaxy);
  buildDestinationDock(warpToDestination);
  const target = getDestination(state.currentTargetId);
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
