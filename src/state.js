import { ALL_DESTINATIONS, GALAXIES } from '../components/index.js';
import { shortTourStops } from './auto-tour-route.js';

const THREE = window.THREE;
export const mobileCockpit = window.matchMedia('(max-width: 680px), (hover: none) and (pointer: coarse)');
const chartedDestinationsById = new Map(ALL_DESTINATIONS.map((destination) => [destination.id, destination]));
let localDestinationsById = new Map();
const lastVisitKey = 'astralis_last_visit_v1';
const tourLogKey = 'astralis_tour_log_v1';

const preferencesKey = 'astralis_preferences_v1';
const defaultPreferences = {
  startupMode: 'orbit',
  audioEnabled: true,
  milkyWayMusic: 'warm',
  warpSpeedMultiplier: 1,
  showFlightReticle: false,
  showGalaxyView: false,
  showGalaxyBar: false,
  showGalaxyMap: true,
  showAutoTour: false,
  autoTourStartMode: 'short',
  showScienceTour: false,
  showDestinationBar: true,
  showStatusBar: true,
  showFreeFlyNavigation: false,
  showFlightModes: false,
  showExplorationCounter: true,
  showGalaxyObjectCounts: false,
  showFreeFlyHelm: false,
  showMobileController: true,
  showScannerControls: false,
  cinematicFullscreen: true,
  showCinematicScanner: true,
  showCinematicEye: true,
  showSimulatedObjects: false
};
export const preferences = { ...defaultPreferences };

try {
  const saved = JSON.parse(localStorage.getItem(preferencesKey));
  if (saved?.startupMode === 'orbit' || saved?.startupMode === 'free') preferences.startupMode = saved.startupMode;
  if (saved?.milkyWayMusic === 'cinematic') preferences.milkyWayMusic = saved.milkyWayMusic;
  if (['resume', 'beginning', 'short'].includes(saved?.autoTourStartMode)) {
    preferences.autoTourStartMode = saved.autoTourStartMode;
  }
  const speed = saved?.speedMultiplier;
  if (Number.isFinite(speed) && speed >= 0.25 && speed <= 3) {
    preferences.warpSpeedMultiplier = Math.round(speed * 4) / 4;
  }
  for (const key of Object.keys(preferences)) {
    if (typeof preferences[key] === 'boolean' && typeof saved?.[key] === 'boolean') {
      preferences[key] = saved[key];
    }
  }
  if (saved?.showSimulatedUniverses === true) preferences.showSimulatedObjects = true;
} catch (e) {}

export function savePreferences() {
  try {
    localStorage.setItem(preferencesKey, JSON.stringify({ ...preferences, speedMultiplier: preferences.warpSpeedMultiplier }));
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
  cinematicMode: false,
  telemetryOpen: !mobileCockpit.matches,
  cinematicTelemetryOpen: true,
  autoTour: false,
  tourCheckpoint: null,
  shortTourCheckpoint: null,
  visitedIds: new Set(['earth']),
  landedIds: new Set(),
  lastVisit: null,
  orbitYaw: 0.65,
  orbitPitch: 0.22,
  orbitRoll: 0,
  orbitDist: chartedDestinationsById.get('earth').orbitDist,
  targetOrbitDist: chartedDestinationsById.get('earth').orbitDist,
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

try {
  const log = JSON.parse(localStorage.getItem(tourLogKey));
  if (Array.isArray(log?.landedIds)) {
    for (const id of log.landedIds) {
      if (!chartedDestinationsById.has(id)) continue;
      state.landedIds.add(id);
      state.visitedIds.add(id);
    }
  }
  if (log?.checkpoint?.complete === true) {
    state.tourCheckpoint = { complete: true };
  } else if (chartedDestinationsById.has(log?.checkpoint?.destinationId)) {
    const startId = chartedDestinationsById.has(log.checkpoint.startId)
      ? log.checkpoint.startId : 'earth';
    state.tourCheckpoint = { destinationId: log.checkpoint.destinationId, startId };
  }
  if (state.tourCheckpoint && log.checkpoint.phase === 'cosmic-web') state.tourCheckpoint.phase = 'cosmic-web';
  if (log?.shortCheckpoint?.complete === true) state.shortTourCheckpoint = { complete: true };
  else if (shortTourStops.some(({ id }) => id === log?.shortCheckpoint?.stopId)) {
    state.shortTourCheckpoint = { stopId: log.shortCheckpoint.stopId };
  }
} catch (e) {}

const mostRecentCharted = chartedDestinationsById.get(Array.from(state.visitedIds).at(-1));
state.lastVisit = { id: mostRecentCharted.id, galaxyId: mostRecentCharted.galaxyId, position: mostRecentCharted.pos };
try {
  const visit = JSON.parse(localStorage.getItem(lastVisitKey));
  if (typeof visit?.id === 'string' && GALAXIES.some((galaxy) => galaxy.id === visit.galaxyId)
    && Array.isArray(visit.position) && visit.position.length === 3 && visit.position.every(Number.isFinite)) {
    state.lastVisit = visit;
  }
} catch (e) {}

export function saveLastVisit(destination, position) {
  state.lastVisit = { id: destination.id, galaxyId: destination.galaxyId, position: position.toArray() };
  try {
    localStorage.setItem(lastVisitKey, JSON.stringify(state.lastVisit));
  } catch (e) {}
}

export function saveVisited() {
  try {
    localStorage.setItem('astralis_visited_v3', JSON.stringify(Array.from(state.visitedIds)));
  } catch (e) {}
}

export function saveTourLog() {
  try {
    localStorage.setItem(tourLogKey, JSON.stringify({
      landedIds: Array.from(state.landedIds),
      checkpoint: state.tourCheckpoint,
      shortCheckpoint: state.shortTourCheckpoint
    }));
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
