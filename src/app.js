import { jumpToGalaxy, positionCameraForOrbit, startFlightLoop, warpToDestination } from './flight.js';
import { bindEvents } from './input.js';
import {
  buildDestinationDock, buildGalaxyQuickBar, updateModeUI, updatePassportUI,
  updateTelemetryUI, updateTelemetryVisibility
} from './interface.js';
import { buildGalaxyScene, initThreeRenderer } from './scene.js';
import { getCurrentGalaxy, getDestination, state } from './state.js';

export function startApplication() {
  if (window.lucide) window.lucide.createIcons();
  initThreeRenderer();
  buildGalaxyScene(getCurrentGalaxy());
  positionCameraForOrbit(getDestination(state.currentTargetId), true);
  buildGalaxyQuickBar(jumpToGalaxy);
  buildDestinationDock(warpToDestination);
  updateTelemetryUI(getDestination(state.currentTargetId));
  updateModeUI();
  updateTelemetryVisibility();
  updatePassportUI(warpToDestination);
  bindEvents();
  startFlightLoop();
}
