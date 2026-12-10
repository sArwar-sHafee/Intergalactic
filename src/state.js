import { ALL_DESTINATIONS, GALAXIES } from '../components/index.js';

const THREE = window.THREE;

export const state = {
  currentGalaxyId: 'milky_way',
  currentTargetId: 'earth',
  flightMode: 'orbit', // 'orbit' | 'free' | 'overview'
  isWarping: false,
  warpSpeedMultiplier: 1.25,
  audioEnabled: false,
  hudVisible: true,
  telemetryOpen: window.innerWidth >= 1024,
  autoTour: false,
  autoTourTimer: 0,
  propulsion: 'light',
  visitedIds: new Set(['earth']),
  orbitYaw: 0.65,
  orbitPitch: 0.22,
  orbitTilt: 0,
  orbitDist: 16.5,
  targetOrbitDist: 16.5,
  overviewYaw: 0.4,
  overviewPitch: 0.68,
  overviewTilt: 0,
  overviewDist: 1350,
  freeVelocity: new THREE.Vector3(),
  freeYaw: 0,
  freePitch: 0,
  freeRoll: 0,
  aimX: 0,
  aimY: 0,
  flightCourseId: null,
  keys: {},
  touchThrust: { forward: false, backward: false, left: false, right: false, up: false, down: false, boost: false },
  nearestBodyId: 'earth',
  isDragging: false,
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
        if (ALL_DESTINATIONS.some((d) => d.id === id)) state.visitedIds.add(id);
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
  return ALL_DESTINATIONS.find((d) => d.id === id) || getCurrentGalaxy().destinations[0];
}
