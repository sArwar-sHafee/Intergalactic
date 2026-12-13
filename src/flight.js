import { preloadGalaxyTextures } from './space-assets.js';
import { ALL_DESTINATIONS, GALAXIES } from '../components/index.js';
import { audioEngine } from './audio.js';
import { getTourRoute, shortTourStops, tourRoute } from './auto-tour-route.js';
import { galaxyRadius } from './galaxy-light.js';
import { applyFlightGravity } from './physics.js';
import {
  buildDestinationDock, buildGalaxyQuickBar, getDisplayedScannerTarget, setFlightStatus, setScannerTarget, showToast, stopAutoTour,
  updateAutoTourControls, updateDockUI, updateFirstFlightGuide, updateFlightNavigationVisibility,
  updateGalaxyLocationUI, updateModeUI, updateNavigationReadout,
  updatePassportUI, updateTargetUI
} from './interface.js';
import {
  advanceScene, buildGalaxyScene, camera, container, drawFallback2D, getActiveDestinations, getDestinationPosition,
  getHoveredDestination, getOverviewDistance, getScannerDistance, renderer, renderScene, updateWarpStreaks, webglAvailable
} from './scene.js';
import { getCurrentGalaxy, getDestination, mobileCockpit, preferences, saveLastVisit, saveTourLog, saveVisited, state } from './state.js';
import { getSurfaceProfile } from './surface-profiles.js';
import { hideSurfaceScanner, showSurfaceScanner, updateSurfaceScannerVisibility } from './surface-scanner.js';
import { createSurfaceScene } from './surface-scene.js';
import { convertGalaxyPosition, findGalaxyAhead, getCosmicWebView, getLandmarkView, getGalaxyCenterInFrame, keepShipInBounds, locateGalaxy, rebaseShip, slowOuterApproach } from './universe.js';

const THREE = window.THREE;

const baseFlightMultiplier = 0.375;

const warpAnim = {
  startPos: new THREE.Vector3(),
  endPos: new THREE.Vector3(),
  controlPos: new THREE.Vector3(),
  startLook: new THREE.Vector3(),
  endLook: new THREE.Vector3(),
  duration: 2.0,
  elapsed: 0
};

const orbitTargetMotion = new THREE.Vector3();
const captureOffset = new THREE.Vector3();
const captureScreenPoint = new THREE.Vector3();
const captureTargetPosition = new THREE.Vector3();
const captureTargetVelocity = new THREE.Vector3();
const previousOrbitView = new THREE.Quaternion();
const orbitDwellSeconds = 2;
const scannerRangeMultiplier = 2.2;
const captureRangeMultiplier = 1.25;
const galaxyCenter = new THREE.Vector3();
const recenterTarget = new THREE.Vector3();
const recenterView = new THREE.Quaternion();
const recenterMatrix = new THREE.Matrix4();
const flightAngles = new THREE.Euler(0, 0, 0, 'YXZ');
const aimDirection = new THREE.Vector3();
const hoverDirection = new THREE.Vector3();
const viewDirection = new THREE.Vector3();
const inverseView = new THREE.Quaternion();
const right = new THREE.Vector3();
const up = new THREE.Vector3(0, 1, 0);
const screenUp = new THREE.Vector3();
const thrust = new THREE.Vector3();
const maxRollRate = 1.25;
const rollResponse = 6;
const localLookRate = 0.55;
const intergalacticLookRate = localLookRate / 5;
let hoverAim = null;
let recenterVisit = null;
let recenterElapsed = 0;
let reachedFlightLimit = false;
let rollRate = 0;
let jumpTimer = null;
let arrivalTimer;
let captureTarget = null;
let captureElapsed = 0;
let releasedOrbitTargetId = null;
let orbitSettleTime = 0;
let takeoffPullback = 0;
let orbitApproach = null;
let surfaceScene = null;
let surfaceTransition = null;
let pendingSurfaceScan = null;
let surfaceStatusTimer;
let landingTarget = null;
let orbitActionTarget = null;
let galaxyTransfer = null;
let approachingGalaxyId = null;
let scenicFlight = null;
let tourPhase;
let tourElapsed;
let activeTourRoute = tourRoute;
let shortTourStop = null;
const landingButton = document.getElementById('btn-land');
const orbitButton = document.getElementById('btn-orbit-nearby');
const surfaceHud = document.getElementById('surface-hud');
const surfaceStatus = document.getElementById('surface-info');
const warpVignette = document.getElementById('warp-vignette');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function canDescend() {
  return webglAvailable && state.flightMode === 'orbit' && !state.isWarping &&
    !surfaceTransition && !orbitApproach && jumpTimer === null;
}

function updateLandingControl() {
  if (state.flightMode !== 'free' || state.isWarping || jumpTimer !== null) setOrbitActionTarget(null);
  const target = canDescend() ? getDestination(state.currentTargetId) : null;
  if (target === landingTarget) return;
  landingTarget = target;
  const profile = target && getSurfaceProfile(target);
  landingButton.hidden = !profile;
  if (profile) {
    landingButton.title = `${profile.action} · ${target.name}`;
  }
  updateFlightNavigationVisibility();
}

function setOrbitActionTarget(destination) {
  if (orbitActionTarget === destination) return;
  orbitActionTarget = destination;
  orbitButton.hidden = !destination;
  if (destination) orbitButton.title = `Orbit ${destination.name}`;
  updateFlightNavigationVisibility();
}

export function orbitNearbyDestination() {
  if (state.flightMode === 'free') orbitScannedDestination(orbitActionTarget, { directSelection: true });
}

function fadeSurfaceTransition() {
  if (reducedMotion.matches) return;
  const veil = document.getElementById('surface-veil');
  veil.getAnimations().forEach((animation) => animation.cancel());
  veil.animate([{ opacity: 0.92 }, { opacity: 0 }], { duration: 380, easing: 'ease-out' });
}

function cancelSurfaceTransition() {
  if (!surfaceTransition) return;
  surfaceTransition = null;
  camera.fov = 58;
  camera.updateProjectionMatrix();
  updateWarpStreaks(0);
  warpVignette.classList.remove('active', 'surface-boost');
}

export function updateSurfaceHudVisibility() {
  if (state.flightMode !== 'surface') return;
  surfaceStatus.hidden = !state.hudVisible || !preferences.showStatusBar;
  document.getElementById('surface-cockpit-actions').hidden = !state.hudVisible;
  document.getElementById('btn-surface-cinematic').hidden = state.cinematicMode;
  document.getElementById('btn-restore-surface-hud').hidden = !state.cinematicMode;
  const eye = document.getElementById('btn-surface-cinematic-eye');
  eye.hidden = !state.cinematicMode || !preferences.showCinematicEye;
  eye.setAttribute('aria-pressed', String(state.hudVisible));
  if (surfaceStatus.hidden) surfaceStatus.classList.remove('is-hovered');
  const showControls = mobileCockpit.matches ? preferences.showMobileController
    : state.hudVisible && preferences.showFreeFlyHelm;
  document.getElementById('surface-hint').hidden = !showControls;
  document.getElementById('surface-adjustments').hidden = !showControls;
  if (!showControls) state.surfaceKeys = {};
  updateSurfaceScannerVisibility();
}

export function landOnDestination({ tour = false } = {}) {
  if (!canDescend()) return;
  const target = getDestination(state.currentTargetId);
  const profile = getSurfaceProfile(target);
  if (!profile) return;
  if (!tour) stopAutoTour();
  if (reducedMotion.matches) {
    finishLanding(target, profile, tour);
    return;
  }
  const offset = camera.position.clone().sub(getDestinationPosition(target));
  surfaceTransition = { target, profile, tour, offset, elapsed: 0 };
  warpVignette.classList.add('active');
  audioEngine.playWarp(false);
  setFlightStatus('DESCENT BOOST');
  updateLandingControl();
}

function finishLanding(target, profile, tour) {
  const parent = target.kind === 'moon' && target.primaryId ? getDestination(target.primaryId) : null;
  surfaceScene = createSurfaceScene(target, profile, parent, () => camera.aspect, reducedMotion);
  pendingSurfaceScan = () => {
    if (!profile.airborne && target.charted !== false && !state.landedIds.has(target.id)) {
      state.visitedIds.add(target.id);
      state.landedIds.add(target.id);
      saveVisited();
      saveTourLog();
      updatePassportUI(warpToDestination);
    }
    showSurfaceScanner(target, profile, parent, getCurrentGalaxy());
    surfaceStatusTimer = setTimeout(() => surfaceStatus.classList.add('is-idle'), 5000);
  };
  setScannerTarget(null);
  state.flightMode = 'surface';
  audioEngine.setSurfaceSoundtrack(target, profile);
  updateFirstFlightGuide();
  state.keys = {};
  state.surfaceKeys = {};
  state.isDragging = false;
  state.pointerOnSky = false;
  rollRate = 0;
  updateLandingControl();

  clearTimeout(arrivalTimer);
  document.getElementById('galaxy-flash').classList.remove('active');
  document.getElementById('destination-hover-label').hidden = true;
  document.getElementById('galaxy-hover-card').hidden = true;
  document.getElementById('hud-root').hidden = true;
  document.getElementById('surface-mode').textContent = profile.mode;
  document.getElementById('surface-destination').textContent = target.name;
  document.getElementById('surface-site').textContent = profile.title;
  surfaceStatus.classList.remove('is-idle', 'is-hovered');
  updateSurfaceHudVisibility();
  surfaceHud.hidden = false;
  fadeSurfaceTransition();
  if (!tour) document.getElementById('btn-takeoff').focus();
  audioEngine.playClick();
}

export function lookAroundSurface(dx, dy, dragging) {
  if (!surfaceTransition) surfaceScene?.lookWithPointer(dx, dy, dragging);
}

export function jumpOnSurface() {
  if (!surfaceTransition) surfaceScene?.jump();
}

export function returnToOrbit({ tour = false } = {}) {
  if (!surfaceScene || surfaceTransition) return;
  if (!tour) stopAutoTour();
  if (reducedMotion.matches) {
    finishReturnToOrbit(tour);
    return;
  }
  surfaceTransition = { tour, elapsed: 0 };
  surfaceScene.beginTakeoff();
  warpVignette.classList.add('active', 'surface-boost');
  audioEngine.playWarp(false);
}

function finishReturnToOrbit(tour, animatePullback = false) {
  surfaceScene.dispose();
  surfaceScene = null;
  pendingSurfaceScan = null;
  clearTimeout(surfaceStatusTimer);
  hideSurfaceScanner();
  state.flightMode = 'orbit';
  audioEngine.setSoundtrack(state.currentGalaxyId);
  state.lastInteractionTime = Date.now();
  state.keys = {};
  state.surfaceKeys = {};
  state.isDragging = false;
  orbitSettleTime = 0;
  const target = getDestination(state.currentTargetId);
  takeoffPullback = animatePullback ? 1 : 0;
  positionCameraForOrbit(target, true);
  setFlightStatus('IN ORBIT');
  surfaceHud.hidden = true;
  document.getElementById('hud-root').hidden = false;
  updateLandingControl();
  fadeSurfaceTransition();
  if (!tour) landingButton.focus();
  audioEngine.playClick();
}

function advanceSurfaceTransition(dt) {
  const transition = surfaceTransition;
  const duration = transition.target ? 1.1 : 1.45;
  const progress = Math.min((transition.elapsed += dt) / duration, 1);
  const zoom = progress ** 2.4;
  if (progress === 1) {
    cancelSurfaceTransition();
    if (transition.target) finishLanding(transition.target, transition.profile, transition.tour);
    else finishReturnToOrbit(transition.tour, !reducedMotion.matches);
    return false;
  }
  if (!transition.target) {
    surfaceScene.render(renderer, dt, {}, {}, null, progress);
    return true;
  }
  const { target, offset } = transition;
  advanceScene(dt);
  const center = getDestinationPosition(target);
  const nearSurface = Math.min(1, target.radius * 1.04 / Math.max(offset.length(), 0.001));
  camera.position.copy(center).addScaledVector(offset, THREE.MathUtils.lerp(1, nearSurface, zoom));
  lookAtOrbitTarget(center, state.orbitYaw, state.orbitPitch, state.orbitRoll);
  camera.fov = THREE.MathUtils.lerp(58, 34, zoom);
  camera.updateProjectionMatrix();
  updateWarpStreaks(Math.sin(progress * Math.PI / 2) * 0.85);
  renderScene();
  return true;
}

function computeOrbitOffset(yaw, pitch, dist) {
  return new THREE.Vector3(
    dist * Math.cos(pitch) * Math.sin(yaw),
    dist * Math.sin(pitch),
    dist * Math.cos(pitch) * Math.cos(yaw)
  );
}

function lookAtOrbitTarget(target, yaw, pitch, roll) {
  // The tangent stays continuous as the camera travels over either pole.
  camera.up.set(-Math.sin(pitch) * Math.sin(yaw), Math.cos(pitch), -Math.sin(pitch) * Math.cos(yaw));
  camera.lookAt(target);
  camera.rotateZ(roll);
  camera.up.copy(up);
}

function advanceRoll(dt) {
  const input = Number(Boolean(state.keys.KeyZ)) - Number(Boolean(state.keys.KeyX));
  const targetRate = input * maxRollRate;
  const ease = -Math.expm1(-rollResponse * dt);
  // Integrate the changing roll rate over the frame.
  const step = targetRate * dt + (rollRate - targetRate) * ease / rollResponse;
  rollRate += (targetRate - rollRate) * ease;
  if (!input && Math.abs(rollRate) < 0.001) rollRate = 0;
  return step;
}

function updateFlightAngles() {
  flightAngles.setFromQuaternion(camera.quaternion, 'YXZ');
  state.freeYaw = flightAngles.y;
  state.freePitch = flightAngles.x;
  state.freeRoll = flightAngles.z;
}

function positionFlightReticle(x, y) {
  if (state.aimX === x && state.aimY === y) return;
  state.aimX = x;
  state.aimY = y;
  const reticle = document.getElementById('flight-reticle');
  reticle.style.transform = `translate3d(${x * 50}vw, ${-y * 50}vh, 0) translate(-50%, -50%)`;
}

function trackHoverDirection(direction) {
  hoverAim = {
    yaw: Math.atan2(-direction.x, -direction.z),
    pitch: Math.asin(THREE.MathUtils.clamp(direction.y, -1, 1))
  };
}

export function setFlightAim(x, y) {
  if (recenterVisit) return;
  const tangent = Math.tan(camera.fov * Math.PI / 360);
  hoverDirection.set(x * tangent * camera.aspect, y * tangent, -1)
    .normalize().applyQuaternion(camera.quaternion);
  trackHoverDirection(hoverDirection);
}

export function centerFlightAim() {
  recenterVisit = null;
  hoverAim = null;
  positionFlightReticle(0, 0);
}

function followFlightAim(rate, dt) {
  if (!hoverAim) return;
  const delta = hoverAim.yaw - state.freeYaw;
  const yaw = Math.atan2(Math.sin(delta), Math.cos(delta));
  const pitch = hoverAim.pitch - state.freePitch;
  if (Math.hypot(yaw, pitch) < 0.001) {
    state.freeYaw = hoverAim.yaw;
    state.freePitch = hoverAim.pitch;
    centerFlightAim();
    return;
  }
  const amount = -Math.expm1(-rate * dt);
  state.freeYaw += yaw * amount;
  state.freePitch += pitch * amount;
}

function projectFlightReticle() {
  if (!hoverAim) return;
  viewDirection.copy(hoverDirection).applyQuaternion(inverseView.copy(camera.quaternion).invert());
  const tangent = Math.tan(camera.fov * Math.PI / 360);
  positionFlightReticle(
    THREE.MathUtils.clamp(viewDirection.x / (-viewDirection.z * tangent * camera.aspect), -1, 1),
    THREE.MathUtils.clamp(viewDirection.y / (-viewDirection.z * tangent), -1, 1)
  );
}

function updateFlightAxes() {
  if (hoverAim) aimDirection.copy(hoverDirection);
  else aimDirection.set(0, 0, -1).applyQuaternion(camera.quaternion);
  screenUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
  right.crossVectors(aimDirection, screenUp).normalize();
}

export function aimAtGalaxy(galaxyId = state.flightCourseId) {
  if (!webglAvailable || galaxyId === state.currentGalaxyId) return;
  if (state.flightMode !== 'free') enterFreeFlight();
  updateFlightAxes();
  const course = findGalaxyAhead(state.currentGalaxyId, camera.position, aimDirection, galaxyId);
  state.flightCourseId = course.galaxy.id;
  approachingGalaxyId = course.galaxy.id;
  preloadGalaxyTextures(course.galaxy);
  camera.lookAt(course.localCenter);
  centerFlightAim();
  updateFlightAngles();
}

export function recenterSpaceView() {
  if (!webglAvailable || state.flightMode === 'surface' || state.isWarping || jumpTimer !== null) return;
  if (state.flightMode !== 'free') enterFreeFlight({ showHint: false });
  centerFlightAim();
  recenterVisit = state.lastVisit;
  recenterElapsed = 0;
}

function followRecenterTarget(galaxyId, dt) {
  const { id, galaxyId: visitGalaxyId, position } = recenterVisit;
  const destination = getDestination(id);
  if (visitGalaxyId === galaxyId && destination.id === id) {
    recenterTarget.copy(getDestinationPosition(destination));
  } else {
    recenterTarget.fromArray(position);
    convertGalaxyPosition(visitGalaxyId, galaxyId, recenterTarget, recenterTarget);
  }
  if (camera.position.distanceToSquared(recenterTarget) <= 1e-8) {
    centerFlightAim();
    return;
  }
  recenterMatrix.lookAt(camera.position, recenterTarget, up);
  recenterView.setFromRotationMatrix(recenterMatrix);
  const angle = camera.quaternion.angleTo(recenterView);
  recenterElapsed += dt;
  const rate = 0.96 * THREE.MathUtils.smoothstep(recenterElapsed, 0, 0.36);
  const step = Math.min(rate * dt, angle * -Math.expm1(-6 * dt));
  camera.quaternion.rotateTowards(recenterView, angle < 0.002 ? angle : step);
  updateFlightAngles();
  if (angle < 0.002) centerFlightAim();
}

function rememberVisit(destination) {
  saveLastVisit(destination, getDestinationPosition(destination));
}

function refreshGalaxyControls(target) {
  audioEngine.setSoundtrack(state.currentGalaxyId);
  buildGalaxyQuickBar(jumpToGalaxy);
  buildDestinationDock(warpToDestination);
  updateModeUI();
  updateGalaxyLocationUI(true);
  updateTargetUI(target);
  setScannerTarget(state.flightMode === 'orbit' ? target : null);
  updatePassportUI(warpToDestination);
  updateNavigationReadout('btn-lock-nearest', target.name);
}

function crossIntoGalaxy(previous, galaxy) {
  if (hoverAim) {
    viewDirection.copy(hoverDirection).applyQuaternion(inverseView.copy(camera.quaternion).invert());
  }
  rebaseShip(previous.id, galaxy.id, camera, state.freeVelocity);
  if (hoverAim) trackHoverDirection(hoverDirection.copy(viewDirection).applyQuaternion(camera.quaternion));
  updateFlightAngles();
  const target = galaxy.destinations[0];
  state.currentGalaxyId = galaxy.id;
  state.currentTargetId = target.id;
  state.nearestBodyId = target.id;
  releasedOrbitTargetId = null;
  if (state.flightCourseId === galaxy.id) state.flightCourseId = null;
  buildGalaxyScene(galaxy);
  refreshGalaxyControls(target);
  showToast(`Entered ${galaxy.name} in Free Fly.`, 'purple');
}

export function positionCameraForOrbit(dest, snap) {
  if (!camera) return;
  const target = getDestinationPosition(dest);
  const pitch = state.orbitPitch;
  let distance = state.orbitDist;
  if (takeoffPullback > 0 && distance > dest.radius) {
    // Projected radius scales as 1 / sqrt(distance² - radius²).
    // Start at 5× apparent size, then ease out to the selected orbit.
    const scale = 1 - 0.8 * takeoffPullback ** 3;
    distance = Math.sqrt(dest.radius ** 2 + (distance ** 2 - dest.radius ** 2) * scale ** 2);
  }
  const desired = computeOrbitOffset(state.orbitYaw, pitch, distance).add(target);
  if (snap) camera.position.copy(desired);
  else camera.position.lerp(desired, 0.12);
  lookAtOrbitTarget(target, state.orbitYaw, pitch, state.orbitRoll);
}

function setArrivalBearing(destination) {
  if (!camera || destination.orbitBearing === undefined) return;
  const position = getDestinationPosition(destination);
  const [x, , z] = destination.orbitAround;
  state.orbitYaw = Math.atan2(position.x - x, position.z - z) + destination.orbitBearing;
  state.orbitPitch = 0.19;
}

export function enterGalaxyOverview() {
  stopAutoTour();
  cancelSurfaceTransition();
  cancelScenicFlight();
  galaxyTransfer = null;
  centerFlightAim();
  orbitApproach = null;
  state.isWarping = false;
  state.flightMode = 'overview';
  warpVignette.classList.remove('active');
  setScannerTarget(null);
  state.overviewYaw = 0.4;
  state.overviewPitch = 1.38;
  state.overviewRoll = 0;
  state.overviewDist = getOverviewDistance();
  camera.fov = 58;
  camera.updateProjectionMatrix();
  updateModeUI();
  audioEngine.playClick();
  setFlightStatus('GALAXY VIEW');
  showToast(`Viewing ${getCurrentGalaxy().name} — drag to inspect its star systems.`, 'purple');
}

export function jumpToGalaxy(galaxyId, targetDestId, { overview = false, boost = false } = {}) {
  const galaxy = GALAXIES.find((g) => g.id === galaxyId);
  if (!galaxy) return;
  stopAutoTour();
  cancelScenicFlight();
  galaxyTransfer = null;
  cancelSurfaceTransition();
  if (surfaceScene) finishReturnToOrbit(false);
  centerFlightAim();
  reachedFlightLimit = false;

  const isSameGalaxy = galaxy.id === state.currentGalaxyId;
  const chartedTarget = galaxy.destinations.find((d) => d.id === targetDestId) ?? galaxy.destinations[0];

  clearTimeout(jumpTimer);
  jumpTimer = null;
  clearTimeout(arrivalTimer);
  orbitApproach = null;
  const flash = document.getElementById('galaxy-flash');
  if (isSameGalaxy) {
    flash.classList.remove('active');
    if (overview && webglAvailable) enterGalaxyOverview();
    else warpToDestination(targetDestId ?? chartedTarget.id, { orbitLock: boost && !reducedMotion.matches });
    return;
  }

  if (boost && webglAvailable && !reducedMotion.matches) {
    flash.classList.remove('active');
    beginGalaxyTransfer(chartedTarget);
    return;
  }

  state.isWarping = false;
  if (webglAvailable) {
    camera.fov = 58;
    camera.updateProjectionMatrix();
    updateWarpStreaks(0);
  }
  document.getElementById('warp-vignette').classList.remove('active');
  audioEngine.playWarp(true);
  setScannerTarget(null);
  if (webglAvailable) preloadGalaxyTextures(galaxy, chartedTarget.id);
  flash.classList.add('active');
  setFlightStatus('INTERGALACTIC JUMP');

  jumpTimer = setTimeout(() => {
    jumpTimer = null;
    orbitSettleTime = 0;
    state.currentGalaxyId = galaxy.id;
    state.flightCourseId = null;
    state.flightMode = 'orbit';
    state.isWarping = false;
    state.orbitYaw = 0.65;
    state.orbitPitch = 0.22;
    state.orbitRoll = 0;
    buildGalaxyScene(galaxy);
    const localTarget = getDestination(targetDestId);
    const targetDest = localTarget.id === targetDestId && localTarget.galaxyId === galaxy.id ? localTarget : chartedTarget;
    state.currentTargetId = targetDest.id;
    state.nearestBodyId = targetDest.id;
    state.orbitDist = targetDest.orbitDist;
    state.targetOrbitDist = targetDest.orbitDist;
    setArrivalBearing(targetDest);
    positionCameraForOrbit(targetDest, true);

    if (targetDest.charted !== false && !state.visitedIds.has(targetDest.id)) {
      state.visitedIds.add(targetDest.id);
      saveVisited();
    }
    if (!overview || !webglAvailable) rememberVisit(targetDest);

    refreshGalaxyControls(targetDest);
    drawFallback2D?.();
    setFlightStatus('IN ORBIT');

    showToast(`Arrived inside ${galaxy.name} (${galaxy.distanceLabel})`, 'purple');
    if (overview && webglAvailable) enterGalaxyOverview();

    arrivalTimer = setTimeout(() => flash.classList.remove('active'), 260);
  }, 360);
}

export function warpToDestination(id, { tour = false, orbitLock = false, galaxyArrival = false } = {}) {
  const dest = getDestination(id);
  if (!dest) return;
  if (!tour) {
    stopAutoTour();
    galaxyTransfer = null;
  }
  cancelScenicFlight();
  cancelSurfaceTransition();
  if (surfaceScene) finishReturnToOrbit(tour);
  centerFlightAim();
  reachedFlightLimit = false;

  if (dest.galaxyId !== state.currentGalaxyId) {
    if (tour) beginGalaxyTransfer(dest, { tour });
    else jumpToGalaxy(dest.galaxyId, dest.id);
    return;
  }

  audioEngine.playWarp(false);
  orbitApproach = null;
  orbitSettleTime = 0;
  setScannerTarget(webglAvailable ? null : dest);
  state.currentTargetId = dest.id;
  state.flightMode = 'orbit';
  state.targetOrbitDist = dest.orbitDist;
  state.orbitDist = dest.orbitDist;
  state.lastInteractionTime = Date.now();

  const isFirstVisit = !tour && dest.charted !== false && !state.visitedIds.has(dest.id);
  if (isFirstVisit) {
    state.visitedIds.add(dest.id);
    saveVisited();
  }

  updateModeUI();
  updateTargetUI(dest);
  updateDockUI();
  updatePassportUI(warpToDestination);

  if (isFirstVisit) {
    if (state.visitedIds.size === ALL_DESTINATIONS.length) {
      showToast(`Intergalactic Grand Tour Complete! All ${ALL_DESTINATIONS.length} charted objects explored.`, 'amber');
    } else {
      showToast(`Discovered ${dest.name} (${state.visitedIds.size}/${ALL_DESTINATIONS.length})`, 'sky');
    }
  }

  if (!webglAvailable) {
    rememberVisit(dest);
    drawFallback2D?.();
    setFlightStatus('IN ORBIT');
    return;
  }

  setArrivalBearing(dest);
  warpAnim.startPos.copy(camera.position);
  const orbitOffset = computeOrbitOffset(state.orbitYaw, state.orbitPitch, dest.orbitDist);
  warpAnim.endPos.copy(getDestinationPosition(dest)).add(orbitOffset);

  const currentDir = new THREE.Vector3();
  camera.getWorldDirection(currentDir);
  warpAnim.startLook.copy(camera.position).add(currentDir.multiplyScalar(50));

  const dist = warpAnim.startPos.distanceTo(warpAnim.endPos);
  const normalDuration = THREE.MathUtils.clamp((dist / 240) + 0.85, 0.95, 2.6)
    / (preferences.warpSpeedMultiplier * baseFlightMultiplier);
  warpAnim.duration = tour ? (dist > 3000 ? 3.4 : 2.4) : orbitLock ? Math.min(normalDuration, 2.4) : normalDuration;
  warpAnim.tour = tour;
  warpAnim.boost = tour || orbitLock;
  warpAnim.galaxyArrival = galaxyArrival;
  warpAnim.entryFov = galaxyArrival ? camera.fov : 58;
  warpAnim.elapsed = 0;
  state.isWarping = true;

  document.getElementById('warp-vignette').classList.add('active');
  setFlightStatus(warpAnim.boost ? 'HYPER-BOOST' : 'WARP ENGAGED');
}

function getTourResumeDestination() {
  const checkpoint = state.tourCheckpoint;
  if (checkpoint) return getDestination(checkpoint.destinationId);
  const nearestLogged = tourRoute
    .filter(({ id }) => id !== 'earth' && state.visitedIds.has(id) && !state.landedIds.has(id))
    .sort((a, b) => (a.distFromEarthKm ?? Infinity) - (b.distFromEarthKm ?? Infinity))[0];
  if (state.visitedIds.has('earth') && nearestLogged) return nearestLogged;
  if (state.landedIds.has('earth')) {
    return tourRoute.find(({ id }) => !state.landedIds.has(id)) ?? null;
  }
  return null;
}

function setTourPhase(phase, label) {
  tourPhase = phase;
  tourElapsed = 0;
  const title = shortTourStop?.title ?? getDestination(state.tourCheckpoint.destinationId).name;
  document.getElementById('auto-tour-progress').textContent = `${label} · ${title}`;
}

function goToTourStop(destination) {
  state.tourCheckpoint = { destinationId: destination.id, startId: activeTourRoute[0].id };
  saveTourLog();
  setTourPhase('travel', 'Hyper-boost');
  warpToDestination(destination.id, { tour: true });
}

function goToShortTourStop(stop) {
  shortTourStop = stop;
  state.shortTourCheckpoint = { stopId: stop.id };
  saveTourLog();
  if (stop.waypoint) {
    setTourPhase('travel', 'Hyper-boost');
    beginScenicFlight(true, stop);
  } else if (stop.destinationId) {
    setTourPhase('travel', 'Hyper-boost');
    if (stop.id === 'moon' && stop.galaxyId !== state.currentGalaxyId) {
      cancelSurfaceTransition();
      if (surfaceScene) finishReturnToOrbit(true);
      beginGalaxyTransfer({ id: stop.destinationId, galaxyId: 'milky_way', galaxyName: 'Milky Way' }, { tour: true });
    } else {
      warpToDestination(stop.destinationId, { tour: true });
    }
  } else {
    setTourPhase('finale', 'Hyper-boost');
    beginScenicFlight(true);
  }
}

function nextShortTourStop() {
  goToShortTourStop(shortTourStops[shortTourStops.indexOf(shortTourStop) + 1]);
}

export function startAutoTour() {
  if (!webglAvailable || state.autoTour) return false;
  const resume = preferences.autoTourStartMode === 'resume';
  const short = preferences.autoTourStartMode === 'short';
  const checkpoint = resume ? state.tourCheckpoint : null;
  if (checkpoint?.complete && checkpoint.phase === 'cosmic-web') {
    showToast('Auto Tour is complete. Choose Start from beginning in Quick settings to run it again.', 'sky');
    return false;
  }
  const destination = (resume && !checkpoint?.complete ? getTourResumeDestination() : null) ?? tourRoute[0];
  clearTimeout(jumpTimer);
  jumpTimer = null;
  clearTimeout(arrivalTimer);
  document.getElementById('galaxy-flash').classList.remove('active');
  cancelScenicFlight();
  galaxyTransfer = null;
  state.keys = {};
  state.surfaceKeys = {};
  state.isDragging = false;
  state.pointerOnSky = false;
  activeTourRoute = getTourRoute(resume ? state.tourCheckpoint?.startId ?? destination.id : 'earth');
  state.autoTour = true;
  shortTourStop = null;
  if (short) {
    goToShortTourStop(shortTourStops.find(({ id }) => id === state.shortTourCheckpoint?.stopId) ?? shortTourStops[0]);
  } else if (checkpoint?.complete || checkpoint?.phase === 'cosmic-web') beginCosmicWebFinale();
  else goToTourStop(destination);
  updateAutoTourControls();
  return true;
}

function beginCosmicWebFinale() {
  const checkpoint = state.tourCheckpoint;
  state.tourCheckpoint = {
    destinationId: checkpoint?.destinationId ?? tourRoute.at(-1).id,
    startId: checkpoint?.startId ?? 'earth',
    phase: 'cosmic-web'
  };
  saveTourLog();
  document.getElementById('auto-tour-progress').textContent = 'Hyper-boost · Cosmic Web';
  beginScenicFlight(true);
}

export function travelToCosmicWeb() {
  if (!webglAvailable) return;
  stopAutoTour();
  beginScenicFlight(false);
}

function beginScenicFlight(tour, stop = null) {
  clearTimeout(jumpTimer);
  jumpTimer = null;
  clearTimeout(arrivalTimer);
  document.getElementById('galaxy-flash').classList.remove('active');
  galaxyTransfer = null;
  cancelSurfaceTransition();
  if (surfaceScene) finishReturnToOrbit(tour);
  orbitApproach = null;
  state.keys = {};
  state.isDragging = false;
  const from = camera.position.clone();
  const { position, target } = stop
    ? getLandmarkView(state.currentGalaxyId, stop.waypoint, camera.aspect)
    : getCosmicWebView(state.currentGalaxyId, tour && shortTourStop?.id === 'cosmic-web');
  const heading = new THREE.Matrix4();
  scenicFlight = {
    from, position, target, tour, stop, elapsed: 0, observing: false, startView: camera.quaternion.clone(),
    outwardView: new THREE.Quaternion().setFromRotationMatrix(heading.lookAt(from, position, up)),
    arrivalView: new THREE.Quaternion().setFromRotationMatrix(heading.lookAt(position, target, up))
  };
  state.flightMode = 'free';
  state.isWarping = true;
  state.freeVelocity.set(0, 0, 0);
  for (const key of Object.keys(state.touchThrust)) state.touchThrust[key] = false;
  centerFlightAim();
  updateModeUI();
  setScannerTarget(null);
  setFlightStatus('INTERGALACTIC BOOST');
  if (!reducedMotion.matches) {
    warpVignette.classList.add('active');
    audioEngine.playWarp(true);
  }
}

function cancelScenicFlight() {
  if (!scenicFlight) return;
  scenicFlight = null;
  state.isWarping = false;
  camera.fov = 58;
  camera.updateProjectionMatrix();
  updateWarpStreaks(0);
  warpVignette.classList.remove('active');
}

function advanceScenicFlight(dt) {
  const flight = scenicFlight;
  if (flight.tour && !state.autoTour) {
    cancelScenicFlight();
    return false;
  }

  if (flight.observing) {
    tourElapsed += dt;
    if (!reducedMotion.matches) {
      const progress = THREE.MathUtils.smootherstep(tourElapsed / flight.stop.seconds, 0, 1);
      const cluster = flight.stop.waypoint === 'cluster';
      camera.position.copy(flight.position).sub(flight.target)
        .applyAxisAngle(up, progress * (cluster ? 0.22 : 0.38))
        .multiplyScalar(cluster ? 1 + progress * 0.18 : 1).add(flight.target);
      camera.lookAt(flight.target);
      updateFlightAngles();
    }
    advanceScene(dt);
    renderScene();
    if (tourElapsed >= flight.stop.seconds) nextShortTourStop();
    return true;
  }

  const progress = reducedMotion.matches ? 1 : Math.min((flight.elapsed += dt) / 5.8, 1);
  camera.position.copy(flight.from).lerp(flight.position, THREE.MathUtils.smootherstep(progress, 0, 0.86));
  camera.quaternion.copy(flight.startView)
    .slerp(flight.outwardView, THREE.MathUtils.smoothstep(progress, 0, 0.3))
    .slerp(flight.arrivalView, THREE.MathUtils.smootherstep(progress, 0.57, 1));
  updateFlightAngles();
  const boost = Math.max(0, Math.sin(Math.min(1, progress / 0.85) * Math.PI));
  camera.fov = 58 + 27 * boost;
  camera.updateProjectionMatrix();
  advanceScene(dt);
  updateWarpStreaks(boost);
  const region = renderScene();
  updateGalaxyLocationUI(region.insideActiveGalaxy, region.webExposure >= 0.35);
  audioEngine.setSoundtrack(region.insideActiveGalaxy ? state.currentGalaxyId : null);
  if (progress < 1) return true;

  if (flight.stop) {
    flight.observing = true;
    state.isWarping = false;
    warpVignette.classList.remove('active');
    setTourPhase('observe', 'Short Tour');
    setFlightStatus('OBSERVING');
    return true;
  }
  cancelScenicFlight();
  if (!flight.tour) {
    showToast('Arrived at the Cosmic Web observation point.', 'purple');
    return true;
  }
  const short = Boolean(shortTourStop);
  if (short) state.shortTourCheckpoint = { complete: true };
  else state.tourCheckpoint = { complete: true, phase: 'cosmic-web' };
  saveTourLog();
  updatePassportUI(warpToDestination);
  stopAutoTour();
  showToast(short ? 'Short Tour complete · Cosmic Web' : 'Auto Tour complete · Cosmic Web', 'amber');
  return true;
}

function beginGalaxyTransfer(destination, { tour = false } = {}) {
  preloadGalaxyTextures(GALAXIES.find(g => g.id === destination.galaxyId), destination.id);
  const toCenter = getGalaxyCenterInFrame(state.currentGalaxyId, destination.galaxyId);
  const from = camera.position.clone();
  galaxyTransfer = {
    destination, tour, from, toCenter, midpoint: from.clone().lerp(toCenter, 0.5),
    startView: camera.quaternion.clone(), elapsed: 0
  };
  state.isWarping = true;
  state.flightMode = 'orbit';
  orbitApproach = null;
  updateModeUI();
  setScannerTarget(null);
  audioEngine.playWarp(true);
  document.getElementById('warp-vignette').classList.add('active');
  setFlightStatus('INTERGALACTIC BOOST');
  if (tour) setTourPhase('travel', `Crossing to ${destination.galaxyName}`);
}

function advanceGalaxyTransfer(dt) {
  const transfer = galaxyTransfer;
  if (transfer.tour && !state.autoTour) {
    galaxyTransfer = null;
    state.isWarping = false;
    camera.fov = 58;
    camera.updateProjectionMatrix();
    updateWarpStreaks(0);
    document.getElementById('warp-vignette').classList.remove('active');
    if (state.flightMode === 'orbit') {
      positionCameraForOrbit(getDestination(state.currentTargetId), true);
      setFlightStatus('IN ORBIT');
    }
    return false;
  }

  const progress = Math.min((transfer.elapsed += dt) / 3.6, 1);
  if (progress === 1) {
    const { destination, tour } = transfer;
    galaxyTransfer = null;
    camera.position.copy(transfer.midpoint);
    rebaseShip(state.currentGalaxyId, destination.galaxyId, camera, state.freeVelocity);
    state.currentGalaxyId = destination.galaxyId;
    state.currentTargetId = destination.id;
    state.nearestBodyId = destination.id;
    state.flightCourseId = null;
    buildGalaxyScene(getCurrentGalaxy());
    refreshGalaxyControls(getDestination(destination.id));
    warpToDestination(destination.id, { tour, orbitLock: !tour, galaxyArrival: true });
    return false;
  }

  camera.position.copy(transfer.from).lerp(transfer.midpoint, progress ** 3);
  camera.lookAt(transfer.toCenter);
  camera.quaternion.slerp(transfer.startView, (1 - progress) ** 5);
  camera.fov = 58 + 30 * Math.sin(progress * Math.PI / 2);
  camera.updateProjectionMatrix();
  advanceScene(dt);
  updateWarpStreaks(progress);
  const region = renderScene();
  updateGalaxyLocationUI(region.insideActiveGalaxy);
  audioEngine.setSoundtrack(region.insideActiveGalaxy ? state.currentGalaxyId : null);
  return true;
}

function advanceAutoTour(dt) {
  if (!state.autoTour) return;
  if (state.isWarping) return;
  const destination = getDestination(shortTourStop?.destinationId ?? state.tourCheckpoint.destinationId);
  if (tourPhase === 'travel') {
    if ((!shortTourStop || shortTourStop.land) && getSurfaceProfile(destination)) {
      setTourPhase('descent', 'Descending');
      landOnDestination({ tour: true });
    } else {
      setTourPhase('orbit', 'Orbital view');
    }
    return;
  }

  if (tourPhase === 'descent') {
    if (!pendingSurfaceScan) setTourPhase('panorama', '360° view');
    return;
  }

  if (tourPhase === 'takeoff') {
    if (surfaceScene) returnToOrbit({ tour: true });
    else setTourPhase('hold', 'In orbit');
    return;
  }

  if (tourPhase === 'hold') {
    tourElapsed += dt;
    if (tourElapsed < 1.2) return;
  } else {
    const duration = tourPhase === 'panorama' ? (shortTourStop ? 5.5 : 8) : (shortTourStop ? 4 : 6);
    const step = Math.min(dt, duration - tourElapsed);
    const yaw = 2 * Math.PI * step / duration;
    if (tourPhase === 'panorama') surfaceScene.turn(yaw);
    else {
      state.orbitYaw += yaw;
      state.lastInteractionTime = Date.now();
    }
    tourElapsed += step;
    if (tourElapsed < duration) return;
    setTourPhase(surfaceScene ? 'takeoff' : 'hold', surfaceScene ? 'Returning to orbit' : 'In orbit');
    return;
  }

  if (shortTourStop) {
    nextShortTourStop();
    return;
  }
  const next = activeTourRoute[activeTourRoute.indexOf(destination) + 1];
  if (next) {
    goToTourStop(next);
    return;
  }

  beginCosmicWebFinale();
}

function prepareOrbitApproach(offset, minimumDistance) {
  const distance = offset.length();
  const viewBack = new THREE.Vector3(0, 0, 1).applyQuaternion(camera.quaternion);
  const away = distance > 0 ? offset.clone().divideScalar(distance) : viewBack;
  // The path follows the moving target, so coast with the velocity relative to it.
  const velocity = state.freeVelocity.clone().sub(captureTargetVelocity);
  const speed = velocity.length();
  const turnAngle = viewBack.angleTo(away);
  const clearance = Math.min(distance, minimumDistance * 0.8);
  const duration = Math.min(9, 4.5 + 2 * turnAngle
    + Math.min(3, 1.5 * speed / Math.max(distance, 8))
    + Math.max(0, 1 - distance / minimumDistance));

  // Keep the initial velocity where there is room to coast.
  const inwardSpeed = -velocity.dot(away);
  if (inwardSpeed > 0 && distance === clearance) velocity.addScaledVector(away, inwardSpeed);
  const clearanceTime = inwardSpeed > 0 && distance > clearance ? (distance - clearance) / inwardSpeed : Infinity;
  const coastTime = Math.min(duration / 4, distance * 0.45 / (velocity.length() || 1), clearanceTime);

  return {
    offset: offset.clone(), velocity, coastTime, clearance, duration, elapsed: 0,
    startView: camera.quaternion.clone(), startFov: camera.fov
  };
}

function captureNearbyOrbit(destination, automatic = false) {
  trackFlyby(destination);
  setScannerTarget(destination);
  captureOffset.subVectors(camera.position, getDestinationPosition(destination));
  const minimumDistance = destination.radius * 1.4;
  orbitApproach = automatic ? prepareOrbitApproach(captureOffset, minimumDistance) : null;
  if (orbitApproach) captureOffset.addScaledVector(orbitApproach.velocity, orbitApproach.coastTime);
  state.orbitYaw = Math.atan2(captureOffset.x, captureOffset.z);
  const horizontal = Math.hypot(captureOffset.x, captureOffset.z);
  state.orbitPitch = THREE.MathUtils.clamp(Math.atan2(captureOffset.y, horizontal), -1.25, 1.25);
  state.orbitRoll = state.freeRoll;
  const distance = Math.max(minimumDistance, captureOffset.length());
  state.orbitDist = distance;
  state.targetOrbitDist = distance;
  state.flightMode = 'orbit';
  state.lastInteractionTime = Date.now();
  state.freeVelocity.set(0, 0, 0);
  centerFlightAim();
  orbitSettleTime = automatic ? 0 : 0.5;
  document.getElementById('warp-vignette').classList.remove('active');

  updateModeUI();
  updateTargetUI(destination);
  setFlightStatus(automatic ? 'ENTERING ORBIT' : 'IN ORBIT');
  if (automatic) document.getElementById('header-speed').textContent = 'Coasting';
}

function advanceOrbitApproach(destination, dt) {
  const approach = orbitApproach;
  approach.elapsed += dt;
  const blend = THREE.MathUtils.smootherstep(approach.elapsed, 0, approach.duration);
  const coast = approach.coastTime > 0 ? approach.coastTime * -Math.expm1(-approach.elapsed / approach.coastTime) : 0;
  const { orbitYaw, orbitPitch, orbitRoll, orbitDist } = state;
  const target = getDestinationPosition(destination);
  const goal = computeOrbitOffset(orbitYaw, orbitPitch, orbitDist);
  captureOffset.copy(approach.offset).addScaledVector(approach.velocity, coast).lerp(goal, blend);
  if (captureOffset.lengthSq() < approach.clearance ** 2) captureOffset.setLength(approach.clearance);
  camera.position.copy(target).add(captureOffset);
  lookAtOrbitTarget(target, orbitYaw, orbitPitch, orbitRoll);
  previousOrbitView.copy(approach.startView).slerp(camera.quaternion, blend);
  camera.quaternion.copy(previousOrbitView);
  camera.fov = THREE.MathUtils.lerp(approach.startFov, 58, blend);
  camera.updateProjectionMatrix();

  if (blend >= 1) {
    orbitApproach = null;
    state.lastInteractionTime = Date.now();
    setFlightStatus('IN ORBIT');
    updateTargetUI(destination);
  }
}

export function orbitScannedDestination(destination, { directSelection = false } = {}) {
  if (!destination || jumpTimer !== null || state.isWarping || state.flightMode === 'surface') return;
  if (!directSelection && ((state.flightMode !== 'free' && !orbitApproach)
    || getDisplayedScannerTarget() !== destination)) return;
  if (state.flightMode === 'orbit' && state.currentTargetId === destination.id && !orbitApproach) return;
  const range = destination.orbitDist * scannerRangeMultiplier;
  const distance = camera.position.distanceTo(getDestinationPosition(destination));
  if (!directSelection && getScannerDistance(destination, camera.position, distance) > range) return;
  if (distance > range) warpToDestination(destination.id, { orbitLock: directSelection });
  else captureNearbyOrbit(destination);
}

function trackFlyby(destination) {
  if (destination.id !== state.lastVisit.id) rememberVisit(destination);
  if (destination.id !== state.currentTargetId) {
    state.currentTargetId = destination.id;
    updateTargetUI(destination);
    updateDockUI();
  }
  if (destination.charted !== false && !state.visitedIds.has(destination.id)) {
    state.visitedIds.add(destination.id);
    saveVisited();
    updatePassportUI(warpToDestination);
    showToast(`Flyby discovery: ${destination.name}`, 'sky');
  }
}

function isOnScreen(position) {
  captureScreenPoint.copy(position).project(camera);
  return Math.abs(captureScreenPoint.x) <= 1 && Math.abs(captureScreenPoint.y) <= 1
    && Math.abs(captureScreenPoint.z) <= 1;
}

const flightSystemCenter = new THREE.Vector3();
let freeFlightLocation;
function updateNearbyDestination(dt) {
  let nearest = null;
  let nearestDistance = Infinity;
  let nearby = null;
  let nearbyDistance = Infinity;
  let hoveredNearby = null;
  let candidate = null;
  let candidateDistance = Infinity;
  const hovered = getHoveredDestination();
  // The renderer updates the camera matrices after the proximity check.
  camera.updateMatrixWorld();
  for (const destination of getActiveDestinations()) {
    const position = getDestinationPosition(destination);
    const distance = camera.position.distanceTo(position);
    const scanDistance = getScannerDistance(destination, camera.position, distance);
    const proximity = destination.orbitDist;
    const captureRange = proximity * captureRangeMultiplier;
    if (scanDistance < nearestDistance) {
      nearest = destination;
      nearestDistance = scanDistance;
    }
    if (scanDistance <= proximity * scannerRangeMultiplier) {
      if (scanDistance < nearbyDistance) {
        nearby = destination;
        nearbyDistance = scanDistance;
      }
      if (destination === hovered) hoveredNearby = destination;
    }
    if (destination.id === releasedOrbitTargetId && distance > captureRange) {
      releasedOrbitTargetId = null;
    }
    if (destination.id !== releasedOrbitTargetId && distance <= captureRange
      && (destination === hovered || distance < candidateDistance) && isOnScreen(position)) {
      candidate = destination;
      candidateDistance = destination === hovered ? 0 : distance;
    }
  }
  if (nearest.id !== state.nearestBodyId) {
    state.nearestBodyId = nearest.id;
    updateNavigationReadout('btn-lock-nearest', nearest.name);
  }

  nearby = jumpTimer === null ? hoveredNearby ?? nearby : null;
  setOrbitActionTarget(nearby);
  if (jumpTimer !== null) candidate = null;
  freeFlightLocation = !nearby && nearestDistance > 120
    && camera.position.distanceTo(flightSystemCenter.fromArray(getCurrentGalaxy().systemCenter)) > 1050
    ? 'Interstellar Space' : (nearby ?? nearest).name;
  setScannerTarget(nearby);
  if (nearby) trackFlyby(nearby);

  if (candidate !== captureTarget || !candidate) {
    captureTarget = candidate;
    captureElapsed = 0;
    if (candidate) captureTargetPosition.copy(getDestinationPosition(candidate));
    return;
  }
  const position = getDestinationPosition(candidate);
  captureTargetVelocity.subVectors(position, captureTargetPosition).divideScalar(dt || 1);
  captureTargetPosition.copy(position);
  captureElapsed += dt;
  if (captureElapsed >= orbitDwellSeconds) captureNearbyOrbit(candidate, true);
}

let lastTime = performance.now();
let animFrameId = null;
const tourDialog = document.getElementById('science-tour');
const quickSettingsDialog = document.getElementById('settings-dialog');

function animate(now) {
  animFrameId = requestAnimationFrame(animate);
  const worldDt = Math.min(0.25, Math.max(0, (now - lastTime) / 1000));
  const dt = Math.min(0.05, worldDt);
  lastTime = now;
  updateFirstFlightGuide();

  if (!webglAvailable || tourDialog.open) return;
  updateLandingControl();
  if (galaxyTransfer && advanceGalaxyTransfer(worldDt)) return;
  if (!quickSettingsDialog.open && !surfaceTransition && !scenicFlight && advanceAutoTour(worldDt)) return;
  if (scenicFlight && advanceScenicFlight(worldDt)) return;
  if (surfaceTransition && advanceSurfaceTransition(worldDt)) return;
  if (surfaceScene) {
    const mouseLook = !state.autoTour && state.pointerOnSky && !state.isDragging ? {
      x: 2 * state.lastPointerX / Math.max(1, container.clientWidth) - 1,
      y: 2 * state.lastPointerY / Math.max(1, container.clientHeight) - 1
    } : null;
    const arrived = surfaceScene.render(renderer, dt, state.keys, state.surfaceKeys, mouseLook);
    if (arrived && pendingSurfaceScan) {
      pendingSurfaceScan();
      pendingSurfaceScan = null;
    }
    return;
  }

  const target = getDestination(state.currentTargetId);
  const followsTarget = !state.isWarping && !orbitApproach && state.flightMode === 'orbit';
  if (!followsTarget) takeoffPullback = 0;
  if (followsTarget) orbitTargetMotion.copy(getDestinationPosition(target)).negate();
  advanceScene(worldDt);
  if (followsTarget) {
    orbitTargetMotion.add(getDestinationPosition(target));
    camera.position.add(orbitTargetMotion);
  }

  const speedEl = document.getElementById('header-speed');
  const rollStep = advanceRoll(worldDt);

  if (state.isWarping) {
    warpAnim.elapsed += worldDt;
    const rawT = Math.min(1, warpAnim.elapsed / warpAnim.duration);
    const t = warpAnim.galaxyArrival
      ? 1 - (1 - rawT) ** 3
      : rawT < 0.5 ? 16 * rawT ** 5 : 1 - (2 - 2 * rawT) ** 5 / 2;

    setArrivalBearing(target);
    warpAnim.endLook.copy(getDestinationPosition(target));
    const pitch = state.orbitPitch;
    warpAnim.endPos.copy(computeOrbitOffset(state.orbitYaw, pitch, target.orbitDist)).add(warpAnim.endLook);
    warpAnim.controlPos.copy(warpAnim.startPos).lerp(warpAnim.endPos, 0.5);
    warpAnim.controlPos.y += 38;
    warpAnim.controlPos.z += 35;

    const inv = 1 - t;
    camera.position.set(
      inv * inv * warpAnim.startPos.x + 2 * inv * t * warpAnim.controlPos.x + t * t * warpAnim.endPos.x,
      inv * inv * warpAnim.startPos.y + 2 * inv * t * warpAnim.controlPos.y + t * t * warpAnim.endPos.y,
      inv * inv * warpAnim.startPos.z + 2 * inv * t * warpAnim.controlPos.z + t * t * warpAnim.endPos.z
    );
    const look = new THREE.Vector3().lerpVectors(warpAnim.startLook, warpAnim.endLook, Math.min(1, t * 1.15));
    lookAtOrbitTarget(look, state.orbitYaw, pitch, state.orbitRoll);

    const warpIntensity = warpAnim.galaxyArrival ? Math.cos(rawT * Math.PI / 2) : Math.sin(rawT * Math.PI);
    const boostFov = warpAnim.galaxyArrival ? warpAnim.entryFov : 92;
    camera.fov = THREE.MathUtils.lerp(58, boostFov, warpIntensity);
    camera.updateProjectionMatrix();
    updateWarpStreaks(warpIntensity);
    const speedMultiplier = warpAnim.boost ? 8 : preferences.warpSpeedMultiplier * baseFlightMultiplier;
    speedEl.textContent = `${(1 + warpIntensity * 999 * speedMultiplier).toFixed(0)}× c`;

    if (rawT >= 1) {
      state.isWarping = false;
      rememberVisit(target);
      if (warpAnim.tour && !state.visitedIds.has(target.id)) {
        state.visitedIds.add(target.id);
        saveVisited();
        updatePassportUI(warpToDestination);
      }
      camera.fov = 58;
      camera.updateProjectionMatrix();
      updateWarpStreaks(0);
      document.getElementById('warp-vignette').classList.remove('active');
      setFlightStatus('IN ORBIT');
      if (warpAnim.galaxyArrival && !warpAnim.tour) {
        const galaxy = getCurrentGalaxy();
        showToast(`Arrived inside ${galaxy.name} (${galaxy.distanceLabel})`, 'purple');
      }
      speedEl.textContent = target.orbitalVelKms > 0 ? `${target.orbitalVelKms} km/s` : 'Orbital Hold';
    }
  } else if (state.flightMode === 'overview') {
    state.overviewRoll = (state.overviewRoll + rollStep) % (Math.PI * 2);
    if (!state.isDragging && !rollStep) state.overviewYaw += 0.08 * dt;
    const pitch = state.overviewPitch;
    const desired = computeOrbitOffset(state.overviewYaw, pitch, state.overviewDist);
    camera.position.lerp(desired, 0.08);
    lookAtOrbitTarget(galaxyCenter, state.overviewYaw, pitch, state.overviewRoll);
    updateWarpStreaks(0);
    speedEl.textContent = 'Galactic Scale';
  } else if (state.flightMode === 'orbit') {
    if (rollStep) {
      state.orbitRoll = (state.orbitRoll + rollStep) % (Math.PI * 2);
      state.lastInteractionTime = Date.now();
    }
    if (state.keys['ArrowLeft']) { state.orbitYaw -= 1.5 * dt; state.lastInteractionTime = Date.now(); }
    if (state.keys['ArrowRight']) { state.orbitYaw += 1.5 * dt; state.lastInteractionTime = Date.now(); }
    if (state.keys['ArrowUp']) { state.orbitPitch = Math.min(1.25, state.orbitPitch + 1.2 * dt); state.lastInteractionTime = Date.now(); }
    if (state.keys['ArrowDown']) { state.orbitPitch = Math.max(-1.25, state.orbitPitch - 1.2 * dt); state.lastInteractionTime = Date.now(); }

    if (!orbitApproach && !state.isDragging && Date.now() - state.lastInteractionTime > 2500) {
      state.orbitYaw += 0.14 * dt;
    }
    state.orbitDist += (state.targetOrbitDist - state.orbitDist) * Math.min(1, dt * 8);
    if (orbitApproach) {
      advanceOrbitApproach(target, worldDt);
    } else {
      if (orbitSettleTime > 0) previousOrbitView.copy(camera.quaternion);
      // Bypass normal camera lag so the boost finishes in one second.
      const pullingBack = takeoffPullback > 0;
      takeoffPullback = Math.max(0, takeoffPullback - worldDt);
      positionCameraForOrbit(target, pullingBack);
      if (orbitSettleTime > 0) {
        previousOrbitView.slerp(camera.quaternion, -Math.expm1(-12 * worldDt));
        camera.quaternion.copy(previousOrbitView);
        orbitSettleTime -= worldDt;
      }
    }
    const nearTarget = camera.position.distanceToSquared(getDestinationPosition(target))
      <= (target.orbitDist * scannerRangeMultiplier) ** 2;
    setScannerTarget(nearTarget && jumpTimer === null ? target : null);
    updateWarpStreaks(0);

  } else {
    // FREE-FLIGHT MODE (Arrows + WASD + Q/E + Shift Boost)
    let galaxy = getCurrentGalaxy();
    const edge = galaxyRadius(galaxy);
    const distanceFromCenter = camera.position.length();
    const flightDt = Math.min(worldDt, 0.1);
    const lookRate = distanceFromCenter <= edge ? localLookRate : intergalacticLookRate;
    if (recenterVisit) followRecenterTarget(galaxy.id, flightDt);
    else followFlightAim(lookRate, flightDt);
    state.freeRoll = (state.freeRoll + rollStep) % (Math.PI * 2);
    flightAngles.set(state.freePitch, state.freeYaw, state.freeRoll);
    camera.quaternion.setFromEuler(flightAngles);
    updateFlightAxes();
    const isBoost = !!(state.keys['ShiftLeft'] || state.keys['ShiftRight'] || state.touchThrust.boost);
    const { physics } = galaxy;
    const intergalactic = THREE.MathUtils.smoothstep(distanceFromCenter, edge + 300, edge + 2100);
    const accel = (isBoost ? 280 * (1 + 5 * intergalactic) : 72 * (1 + 2 * intergalactic))
      * (preferences.warpSpeedMultiplier * baseFlightMultiplier) * physics.thrust;
    thrust.set(0, 0, 0);

    if (state.keys['KeyW'] || state.keys['ArrowUp'] || state.touchThrust.forward
      || (mobileCockpit.matches && state.touchThrust.boost)) thrust.add(aimDirection);
    if (state.keys['KeyS'] || state.keys['ArrowDown'] || state.touchThrust.backward) thrust.sub(aimDirection);
    if (state.keys['KeyD'] || state.keys['ArrowRight'] || state.touchThrust.right) thrust.add(right);
    if (state.keys['KeyA'] || state.keys['ArrowLeft'] || state.touchThrust.left) thrust.sub(right);
    if (state.keys['KeyE'] || state.touchThrust.up) thrust.add(up);
    if (state.keys['KeyQ'] || state.touchThrust.down) thrust.sub(up);

    if (thrust.lengthSq() > 0) {
      state.freeVelocity.addScaledVector(thrust.normalize(), accel * flightDt);
    }

    applyFlightGravity(state.freeVelocity, camera.position, physics, flightDt);
    const retention = THREE.MathUtils.lerp(physics.retention, 0.55, intergalactic);
    state.freeVelocity.multiplyScalar(Math.pow(retention, flightDt));
    slowOuterApproach(galaxy.id, camera.position, state.freeVelocity, flightDt);
    camera.position.addScaledVector(state.freeVelocity, flightDt);
    const atBoundary = keepShipInBounds(galaxy.id, camera.position, state.freeVelocity);
    if (atBoundary && !reachedFlightLimit) {
      showToast('You’ve reached the outer flight boundary. Turn around to fly back.', 'purple');
    }
    reachedFlightLimit = atBoundary;
    const entered = locateGalaxy(galaxy.id, camera.position);
    if (entered) {
      crossIntoGalaxy(galaxy, entered);
      galaxy = entered;
      updateFlightAxes();
    }

    const nav = findGalaxyAhead(galaxy.id, camera.position, aimDirection, state.flightCourseId);
    const approaching = state.flightCourseId || (nav.inSight && nav.distance < galaxyRadius(nav.galaxy) + 3000);
    if (approaching && approachingGalaxyId !== nav.galaxy.id) preloadGalaxyTextures(nav.galaxy);
    approachingGalaxyId = approaching ? nav.galaxy.id : null;
    const range = nav.distance >= 1000 ? `${(nav.distance / 1000).toFixed(1)}k` : String(Math.round(nav.distance));
    const bearing = !nav.inSight && state.flightCourseId === nav.galaxy.id ? 'Course' : 'Ahead';
    const courseText = `${bearing} · ${nav.galaxy.name} · ${range} units`;
    updateNavigationReadout('galaxy-course-label', courseText);

    const speedMag = state.freeVelocity.length();
    const boostRatio = Math.min(1, speedMag / 190);
    const boosting = isBoost && speedMag > 25;
    camera.fov = 58 + boostRatio * 20;
    camera.updateProjectionMatrix();
    if (preferences.showFlightReticle) projectFlightReticle();
    updateWarpStreaks(boosting ? boostRatio : 0);

    document.getElementById('warp-vignette').classList.toggle('active', boosting);
    speedEl.textContent = boosting ? `${(speedMag * 2.4).toFixed(1)}× c` : `${(speedMag * 1200).toFixed(0)} km/s`;
    if (jumpTimer === null) {
      let status = intergalactic > 0.35 ? 'INTERGALACTIC FLIGHT' : 'FREE FLY';
      if (boosting) status = intergalactic > 0.6 ? 'INTERGALACTIC BOOST' : 'HYPER-BOOST';
      setFlightStatus(atBoundary ? 'FLIGHT LIMIT' : status);
    }

    updateNearbyDestination(worldDt);
  }

  const region = renderScene();
  const inGalaxy = state.flightMode === 'overview' || region.insideActiveGalaxy;
  updateGalaxyLocationUI(inGalaxy, state.flightMode === 'free' && region.webExposure >= 0.35);
  if (inGalaxy && state.flightMode === 'free' && freeFlightLocation) {
    const label = document.getElementById('header-target-name');
    if (label.textContent !== freeFlightLocation) label.textContent = freeFlightLocation;
  }
  audioEngine.setSoundtrack(inGalaxy ? state.currentGalaxyId : null);
}



export function enterFreeFlight({ announce = true, showHint = announce } = {}) {
  if (!webglAvailable) return;
  releasedOrbitTargetId = announce && state.flightMode === 'orbit' ? state.currentTargetId : null;
  orbitApproach = null;
  captureTarget = null;
  captureElapsed = 0;
  stopAutoTour();
  cancelSurfaceTransition();
  cancelScenicFlight();
  galaxyTransfer = null;
  state.isWarping = false;
  document.getElementById('warp-vignette').classList.remove('active');
  state.flightMode = 'free';
  state.freeVelocity.set(0, 0, 0);
  centerFlightAim();
  if (camera) updateFlightAngles();
  updateModeUI();
  if (announce) audioEngine.playClick();
  if (showHint) {
    showToast('Free Fly active — use Arrow keys or WASD to explore the galaxy!', 'emerald');
  }
}

export function enterOrbitMode() {
  state.flightMode = 'orbit';
  updateModeUI();
  warpToDestination(state.currentTargetId);
}

export function startFlightLoop() {
  if (animFrameId) cancelAnimationFrame(animFrameId);
  lastTime = performance.now();
  animate(lastTime);
}
