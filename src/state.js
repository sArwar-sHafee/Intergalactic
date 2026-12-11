import { ALL_DESTINATIONS, GALAXIES } from '../components/index.js';

const THREE = window.THREE;
const chartedDestinationsById = new Map(ALL_DESTINATIONS.map((destination) => [destination.id, destination]));
let localDestinationsById = new Map();

const preferencesKey = 'astralis_preferences_v1';
const defaultPreferences = {
  startupMode: 'orbit',
  audioEnabled: true,
  warpSpeedMultiplier: 0.5,
  showFlightReticle: false,
  showGalaxyView: false,
  showGalaxyBar: false,
  showDestinationBar: false,
  showFlightModes: false,
  showExplorationCounter: false,
  showGalaxyObjectCounts: true,
  showFreeFlyHelm: false,
  showScannerControls: false,
  cinematicFullscreen: true,
  showCinematicScanner: true,
  showSimulatedObjects: false
};
export const preferences = { ...defaultPreferences };

try {
  const saved = JSON.parse(localStorage.getItem(preferencesKey));
  if (saved?.startupMode === 'orbit' || saved?.startupMode === 'free') preferences.startupMode = saved.startupMode;
  const speed = saved?.warpSpeedMultiplier;
  if (Number.isFinite(speed) && speed >= 0.5 && speed <= 3) {
    preferences.warpSpeedMultiplier = Math.round(speed * 4) / 4;
  }
  for (const key of Object.keys(preferences)) {
    if (typeof preferences[key] === 'boolean' && typeof saved?.[key] === 'boolean') {
      preferences[key] = saved[key];
    }
  }
} catch (e) {}

export function savePreferences() {
  try {
    localStorage.setItem(preferencesKey, JSON.stringify(preferences));
  } catch (e) {}
}

export function resetPreferences() {
  Object.assign(preferences, defaultPreferences);
  savePreferences();
}

export const state = {
  currentGalaxyId: 'milky_way',
  currentTargetId: 'earth',
  flightMode: 'orbit', // 'orbit' | 'free' | 'overview' | 'surface'
  isWarping: false,
  hudVisible: true,
  telemetryOpen: true,
  cinematicTelemetryOpen: true,
  autoTour: false,
  autoTourTimer: 0,
  visitedIds: new Set(['earth']),
  orbitYaw: 0.65,
  orbitPitch: 0.22,
  orbitRoll: 0,
  orbitDist: 16.5,
  targetOrbitDist: 16.5,
  overviewYaw: 0.4,
  overviewPitch: 0.68,
  overviewRoll: 0,
  overviewDist: 1350,
  freeVelocity: new THREE.Vector3(),
  freeYaw: 0,
  freePitch: 0,
  freeRoll: 0,
  aimX: 0,
  aimY: 0,
  flightCourseId: null,
  keys: {},
  surfaceKeys: {},
  touchThrust: { forward: false, backward: false, left: false, right: false, up: false, down: false, boost: false },
  nearestBodyId: 'earth',
  isDragging: false,
  pointerOnSky: false,
  lastPointerX: 0,
  lastPointerY: 0,
  lastInteractionTime: Date.now()
};

try {
  const saved = localStorage.getItem('astralis_visited_v3');
  if (saved) {
    const parsed = JSON.parse(saved);
    if (Array.isArray(parsed)) {
      parsed.forEach((id) => {
        if (chartedDestinationsById.has(id)) state.visitedIds.add(id);
      });
    }
  }
} catch (e) {}

export function saveVisited() {
  try {
    localStorage.setItem('astralis_visited_v3', JSON.stringify(Array.from(state.visitedIds)));
  } catch (e) {}
}

export function getCurrentGalaxy() {
  return GALAXIES.find((g) => g.id === state.currentGalaxyId) || GALAXIES[0];
}

export function getDestination(id) {
  return chartedDestinationsById.get(id) ?? localDestinationsById.get(id) ?? getCurrentGalaxy().destinations[0];
}

export function setLocalDestinations(destinations) {
  localDestinationsById = new Map(destinations.map((destination) => [destination.id, destination]));
}

export function getObservedDestinations() {
  return Array.from(localDestinationsById.values()).filter((destination) => destination.observed);
}
