import { ALL_DESTINATIONS, GALAXIES } from '../components/index.js';
import { audioEngine } from './audio.js';
import { galaxyRadius } from './galaxy-light.js';
import { applyFlightGravity } from './physics.js';
import {
  buildDestinationDock, buildGalaxyQuickBar, showToast, stopAutoTour,
  updateDockUI, updateModeUI, updatePassportUI, updateTelemetryUI
} from './interface.js';
import {
  advanceScene, buildGalaxyScene, camera, drawFallback2D, getDestinationPosition, getOverviewDistance,
  renderScene, updateWarpStreaks, webglAvailable
} from './scene.js';
import { getCurrentGalaxy, getDestination, saveVisited, state } from './state.js';
import { findGalaxyAhead, keepShipInBounds, locateGalaxy, rebaseShip } from './universe.js';

const THREE = window.THREE;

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
const galaxyCenter = new THREE.Vector3();
const flightAngles = new THREE.Euler(0, 0, 0, 'YXZ');
const aimDirection = new THREE.Vector3();
const hoverDirection = new THREE.Vector3();
const viewDirection = new THREE.Vector3();
const inverseView = new THREE.Quaternion();
const right = new THREE.Vector3();
const up = new THREE.Vector3(0, 1, 0);
const screenUp = new THREE.Vector3();
const thrust = new THREE.Vector3();
const pitchRate = 1.25;
const localLookRate = 0.55;
const intergalacticLookRate = localLookRate / 5;
let hoverAim = null;
let jumpTimer;
let arrivalTimer;

function computeOrbitOffset(yaw, pitch, dist) {
  return new THREE.Vector3(
    dist * Math.cos(pitch) * Math.sin(yaw),
    dist * Math.sin(pitch),
    dist * Math.cos(pitch) * Math.cos(yaw)
  );
}

function lookAtOrbitTarget(target, yaw, pitch) {
  // The tangent stays continuous as the camera travels over either pole.
  camera.up.set(-Math.sin(pitch) * Math.sin(yaw), Math.cos(pitch), -Math.sin(pitch) * Math.cos(yaw));
  camera.lookAt(target);
  camera.up.copy(up);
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
  reticle.style.left = `${50 + x * 50}%`;
  reticle.style.top = `${50 - y * 50}%`;
}

function trackHoverDirection(direction) {
  hoverAim = {
    yaw: Math.atan2(-direction.x, -direction.z),
    pitch: Math.asin(THREE.MathUtils.clamp(direction.y, -1, 1))
  };
}

export function setFlightAim(x, y) {
  const tangent = Math.tan(camera.fov * Math.PI / 360);
  hoverDirection.set(x * tangent * camera.aspect, y * tangent, -1)
    .normalize().applyQuaternion(camera.quaternion);
  trackHoverDirection(hoverDirection);
  positionFlightReticle(x, y);
}

export function centerFlightAim() {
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
  camera.lookAt(course.localCenter);
  centerFlightAim();
  updateFlightAngles();
}

function refreshGalaxyControls(target) {
  audioEngine.playGalaxy(state.currentGalaxyId);
  buildGalaxyQuickBar(jumpToGalaxy);
  buildDestinationDock(warpToDestination);
  updateModeUI();
  updateTelemetryUI(target);
  updatePassportUI(warpToDestination);
  document.getElementById('btn-lock-nearest').textContent = target.name;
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
  if (state.flightCourseId === galaxy.id) state.flightCourseId = null;
  buildGalaxyScene(galaxy);
  refreshGalaxyControls(target);
  showToast(`Entered ${galaxy.name} in Free Fly.`, 'purple');
}

export function positionCameraForOrbit(dest, snap) {
  if (!camera) return;
  const target = getDestinationPosition(dest);
  const pitch = state.orbitPitch + state.orbitTilt;
  const desired = computeOrbitOffset(state.orbitYaw, pitch, state.orbitDist).add(target);
  if (snap) camera.position.copy(desired);
  else camera.position.lerp(desired, 0.12);
  lookAtOrbitTarget(target, state.orbitYaw, pitch);
}

export function enterGalaxyOverview() {
  stopAutoTour();
  state.isWarping = false;
  state.flightMode = 'overview';
  state.overviewYaw = 0.4;
  state.overviewPitch = 1.38;
  state.overviewTilt = 0;
  state.overviewDist = getOverviewDistance();
  camera.fov = 58;
  camera.updateProjectionMatrix();
  updateModeUI();
  audioEngine.playClick();
  document.getElementById('status-badge-text').textContent = 'GALAXY VIEW';
  showToast(`Viewing ${getCurrentGalaxy().name} — drag to inspect its star systems.`, 'purple');
}

export function jumpToGalaxy(galaxyId, targetDestId) {
  const galaxy = GALAXIES.find((g) => g.id === galaxyId);
  if (!galaxy) return;

  const isSameGalaxy = galaxy.id === state.currentGalaxyId;
  const targetDest = targetDestId
    ? galaxy.destinations.find((d) => d.id === targetDestId) || galaxy.destinations[0]
    : galaxy.destinations[0];

  clearTimeout(jumpTimer);
  clearTimeout(arrivalTimer);
  const flash = document.getElementById('galaxy-flash');
  if (isSameGalaxy) {
    flash.classList.remove('active');
    warpToDestination(targetDest.id);
    return;
  }

  audioEngine.playWarp(true);
  flash.classList.add('active');
  document.getElementById('status-badge-text').textContent = 'INTERGALACTIC JUMP';

  jumpTimer = setTimeout(() => {
    state.currentGalaxyId = galaxy.id;
    state.currentTargetId = targetDest.id;
    state.flightCourseId = null;
    state.nearestBodyId = targetDest.id;
    state.flightMode = 'orbit';
    state.isWarping = false;
    state.orbitYaw = 0.65;
    state.orbitPitch = 0.22;
    state.orbitTilt = 0;
    state.orbitDist = targetDest.orbitDist;
    state.targetOrbitDist = targetDest.orbitDist;

    buildGalaxyScene(galaxy);
    positionCameraForOrbit(targetDest, true);

    if (!state.visitedIds.has(targetDest.id)) {
      state.visitedIds.add(targetDest.id);
      saveVisited();
    }

    refreshGalaxyControls(targetDest);
    drawFallback2D?.();

    showToast(`Arrived inside ${galaxy.name} (${galaxy.distanceLabel})`, 'purple');

    arrivalTimer = setTimeout(() => {
      flash.classList.remove('active');
      if (state.flightMode === 'orbit' && !state.isWarping) {
        document.getElementById('status-badge-text').textContent = 'IN ORBIT';
      }
    }, 260);
  }, 360);
}

export function warpToDestination(id) {
  const dest = getDestination(id);
  if (!dest) return;

  if (dest.galaxyId !== state.currentGalaxyId) {
    jumpToGalaxy(dest.galaxyId, dest.id);
    return;
  }

  audioEngine.playWarp(false);
  state.currentTargetId = dest.id;
  state.flightMode = 'orbit';
  state.targetOrbitDist = dest.orbitDist;
  state.orbitDist = dest.orbitDist;
  state.lastInteractionTime = Date.now();

  const isFirstVisit = !state.visitedIds.has(dest.id);
  if (isFirstVisit) {
    state.visitedIds.add(dest.id);
    saveVisited();
  }

  updateModeUI();
  updateTelemetryUI(dest);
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
    drawFallback2D?.();
    return;
  }

  warpAnim.startPos.copy(camera.position);
  const orbitOffset = computeOrbitOffset(state.orbitYaw, state.orbitPitch + state.orbitTilt, dest.orbitDist);
  warpAnim.endPos.copy(getDestinationPosition(dest)).add(orbitOffset);

  const currentDir = new THREE.Vector3();
  camera.getWorldDirection(currentDir);
  warpAnim.startLook.copy(camera.position).add(currentDir.multiplyScalar(50));

  const dist = warpAnim.startPos.distanceTo(warpAnim.endPos);
  warpAnim.duration = Math.max(0.95, Math.min(2.6, (dist / 240) + 0.85)) / state.warpSpeedMultiplier;
  warpAnim.elapsed = 0;
  state.isWarping = true;

  document.getElementById('warp-vignette').classList.add('active');
  document.getElementById('status-badge-text').textContent = 'WARP ENGAGED';
}

let lastTime = performance.now();
let animFrameId = null;

function animate(now) {
  animFrameId = requestAnimationFrame(animate);
  const worldDt = Math.min(0.25, Math.max(0, (now - lastTime) / 1000));
  const dt = Math.min(0.05, worldDt);
  lastTime = now;

  if (!webglAvailable) return;

  const target = getDestination(state.currentTargetId);
  const followsTarget = !state.isWarping && state.flightMode === 'orbit';
  if (followsTarget) orbitTargetMotion.copy(getDestinationPosition(target)).negate();
  advanceScene(worldDt);
  if (followsTarget) {
    orbitTargetMotion.add(getDestinationPosition(target));
    camera.position.add(orbitTargetMotion);
  }

  const speedEl = document.getElementById('header-speed');
  const badgeEl = document.getElementById('status-badge-text');
  const pitchStep = (Number(Boolean(state.keys.KeyZ)) - Number(Boolean(state.keys.KeyX))) * pitchRate * worldDt;

  if (state.isWarping) {
    warpAnim.elapsed += worldDt;
    const rawT = Math.min(1, warpAnim.elapsed / warpAnim.duration);
    const t = rawT < 0.5 ? 16 * rawT * rawT * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 5) / 2;

    warpAnim.endLook.copy(getDestinationPosition(target));
    const pitch = state.orbitPitch + state.orbitTilt;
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
    lookAtOrbitTarget(new THREE.Vector3().lerpVectors(warpAnim.startLook, warpAnim.endLook, Math.min(1, t * 1.15)), state.orbitYaw, pitch);

    const warpIntensity = Math.sin(rawT * Math.PI);
    camera.fov = 58 + warpIntensity * 34;
    camera.updateProjectionMatrix();
    updateWarpStreaks(warpIntensity);
    speedEl.textContent = `${(1 + warpIntensity * 999 * state.warpSpeedMultiplier).toFixed(0)}× c`;

    if (rawT >= 1) {
      state.isWarping = false;
      camera.fov = 58;
      camera.updateProjectionMatrix();
      updateWarpStreaks(0);
      document.getElementById('warp-vignette').classList.remove('active');
      badgeEl.textContent = 'IN ORBIT';
      speedEl.textContent = target.orbitalVelKms > 0 ? `${target.orbitalVelKms} km/s` : 'Orbital Hold';
    }
  } else if (state.flightMode === 'overview') {
    state.overviewTilt = (state.overviewTilt - pitchStep) % (Math.PI * 2);
    if (!state.isDragging && !pitchStep) state.overviewYaw += 0.08 * dt;
    const pitch = state.overviewPitch + state.overviewTilt;
    const desired = computeOrbitOffset(state.overviewYaw, pitch, state.overviewDist);
    camera.position.lerp(desired, 0.08);
    lookAtOrbitTarget(galaxyCenter, state.overviewYaw, pitch);
    updateWarpStreaks(0);
    speedEl.textContent = 'Galactic Scale';
  } else if (state.flightMode === 'orbit') {
    if (pitchStep) {
      state.orbitTilt = (state.orbitTilt - pitchStep) % (Math.PI * 2);
      state.lastInteractionTime = Date.now();
    }
    if (state.keys['ArrowLeft']) { state.orbitYaw -= 1.5 * dt; state.lastInteractionTime = Date.now(); }
    if (state.keys['ArrowRight']) { state.orbitYaw += 1.5 * dt; state.lastInteractionTime = Date.now(); }
    if (state.keys['ArrowUp']) { state.orbitPitch = Math.min(1.25, state.orbitPitch + 1.2 * dt); state.lastInteractionTime = Date.now(); }
    if (state.keys['ArrowDown']) { state.orbitPitch = Math.max(-1.25, state.orbitPitch - 1.2 * dt); state.lastInteractionTime = Date.now(); }

    if (!state.isDragging && Date.now() - state.lastInteractionTime > 2500) {
      state.orbitYaw += 0.14 * dt;
    }
    state.orbitDist += (state.targetOrbitDist - state.orbitDist) * Math.min(1, dt * 8);
    positionCameraForOrbit(target, false);
    updateWarpStreaks(0);

    if (state.autoTour) {
      state.autoTourTimer += dt;
      if (state.autoTourTimer >= 5.2) {
        state.autoTourTimer = 0;
        const list = getCurrentGalaxy().destinations;
        const idx = list.findIndex((d) => d.id === state.currentTargetId);
        warpToDestination(list[(idx + 1) % list.length].id);
      }
    }
  } else {
    // FREE-FLIGHT MODE (Arrows + WASD + Q/E + Shift Boost)
    let galaxy = getCurrentGalaxy();
    const edge = galaxyRadius(galaxy);
    const distanceFromCenter = camera.position.length();
    const flightDt = Math.min(worldDt, 0.1);
    const lookRate = distanceFromCenter <= edge ? localLookRate : intergalacticLookRate;
    if (pitchStep) centerFlightAim();
    else followFlightAim(lookRate, flightDt);
    flightAngles.set(state.freePitch, state.freeYaw, state.freeRoll);
    camera.quaternion.setFromEuler(flightAngles);
    if (pitchStep) {
      camera.rotateX(pitchStep);
      updateFlightAngles();
    }
    updateFlightAxes();
    const isBoost = !!(state.keys['ShiftLeft'] || state.keys['ShiftRight'] || state.touchThrust.boost);
    const { physics } = galaxy;
    const intergalactic = THREE.MathUtils.smoothstep(distanceFromCenter, edge + 300, edge + 2100);
    const accel = (isBoost ? 280 * (1 + 5 * intergalactic) : 72 * (1 + 2 * intergalactic))
      * state.warpSpeedMultiplier * physics.thrust;
    thrust.set(0, 0, 0);

    if (state.keys['KeyW'] || state.keys['ArrowUp'] || state.touchThrust.forward) thrust.add(aimDirection);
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
    camera.position.addScaledVector(state.freeVelocity, flightDt);
    const atBoundary = keepShipInBounds(galaxy.id, camera.position, state.freeVelocity);
    const entered = locateGalaxy(galaxy.id, camera.position);
    if (entered) {
      crossIntoGalaxy(galaxy, entered);
      galaxy = entered;
      updateFlightAxes();
    }

    const nav = findGalaxyAhead(galaxy.id, camera.position, aimDirection, state.flightCourseId);
    const courseLabel = document.getElementById('galaxy-course-label');
    const range = nav.distance >= 1000 ? `${(nav.distance / 1000).toFixed(1)}k` : String(Math.round(nav.distance));
    const courseText = `${nav.inSight ? 'Ahead' : 'Aim'} · ${nav.galaxy.name} · ${range} units`;
    if (courseLabel.textContent !== courseText) courseLabel.textContent = courseText;

    const speedMag = state.freeVelocity.length();
    const boostRatio = Math.min(1, speedMag / 190);
    camera.fov = 58 + boostRatio * 20;
    camera.updateProjectionMatrix();
    projectFlightReticle();
    updateWarpStreaks(isBoost && speedMag > 25 ? boostRatio : 0);

    if (isBoost && speedMag > 25) {
      document.getElementById('warp-vignette').classList.add('active');
      badgeEl.textContent = intergalactic > 0.6 ? 'INTERGALACTIC BOOST' : 'HYPER-BOOST';
      speedEl.textContent = `${(speedMag * 2.4).toFixed(1)}× c`;
    } else {
      document.getElementById('warp-vignette').classList.remove('active');
      badgeEl.textContent = intergalactic > 0.35 ? 'INTERGALACTIC FLIGHT' : 'FREE FLY';
      speedEl.textContent = `${(speedMag * 1200).toFixed(0)} km/s`;
    }
    if (atBoundary) badgeEl.textContent = 'CHART LIMIT';

    const gDests = galaxy.destinations;
    let closestId = state.nearestBodyId;
    let minD = Infinity;
    gDests.forEach((d) => {
      const dist = camera.position.distanceTo(getDestinationPosition(d));
      if (dist < minD) { minD = dist; closestId = d.id; }
    });
    if (closestId !== state.nearestBodyId) {
      state.nearestBodyId = closestId;
      document.getElementById('btn-lock-nearest').textContent = getDestination(closestId).name;
    }
    const nearest = getDestination(closestId);
    const discovered = state.visitedIds.has(nearest.id);
    if (minD < nearest.orbitDist * 2.2 && (nearest.id !== state.currentTargetId || !discovered)) {
      state.currentTargetId = nearest.id;
      if (!discovered) {
        state.visitedIds.add(nearest.id);
        saveVisited();
        updatePassportUI(warpToDestination);
        showToast(`Flyby discovery: ${nearest.name}`, 'sky');
      }
      updateTelemetryUI(nearest);
      updateDockUI();
    }
  }

  renderScene();
}



export function enterFreeFlight() {
  stopAutoTour();
  state.isWarping = false;
  document.getElementById('warp-vignette').classList.remove('active');
  state.flightMode = 'free';
  state.freeVelocity.set(0, 0, 0);
  centerFlightAim();
  if (camera) updateFlightAngles();
  updateModeUI();
  audioEngine.playClick();
  showToast('Free Fly active — use Arrow keys or WASD to explore the galaxy!', 'emerald');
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
