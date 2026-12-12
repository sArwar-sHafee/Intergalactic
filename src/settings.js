import { audioEngine } from './audio.js';
import { enterOrbitMode, updateSurfaceHudVisibility } from './flight.js';
import {
  revealActiveGalaxyChip, updateDockUI, updateGalaxyCountVisibility, updateGalaxyObjectCounts, updateModeUI,
  updateTelemetryVisibility
} from './interface.js';
import { setSimulatedObjectsVisible, webglAvailable } from './scene.js';
import { mobileCockpit, preferences, resetPreferences, savePreferences, state } from './state.js';

const cockpitControls = {
  showGalaxyView: 'btn-galaxy-overview',
  showGalaxyBar: 'galaxy-quick-bar',
  showGalaxyMap: 'btn-galaxy-map',
  showAutoTour: 'btn-tour-toggle',
  showScienceTour: 'btn-science-tour',
  showDestinationBar: 'destination-bar',
  showExplorationCounter: 'btn-passport',
  showScannerControls: 'scanner-controls'
};

export function bindSettings() {
  const dialog = document.getElementById('settings-dialog');
  const speed = document.getElementById('quick-flight-speed');
  const speedValue = document.getElementById('quick-flight-speed-value');
  const speeds = [0.25, 0.5, 1, 1.5, 2];

  function updateSpeedLabel(multiplier) {
    speedValue.value = multiplier + '×';
    speed.setAttribute('aria-valuetext', speedValue.value);
  }

  const audio = document.getElementById('settings-audio');
  const simulatedObjects = document.getElementById('settings-simulated-objects');
  const autoTourMode = document.getElementById('settings-auto-tour-mode');
  simulatedObjects.disabled = !webglAvailable;
  const displayOptions = dialog.querySelectorAll('[data-display-setting]');
  for (const option of displayOptions) {
    option.disabled = option.hasAttribute('data-requires-webgl') && !webglAvailable;
    option.addEventListener('change', () => {
      preferences[option.dataset.displaySetting] = option.checked;
      syncControls();
      savePreferences();
    });
  }

  function syncControls() {
    for (const [setting, id] of Object.entries(cockpitControls)) {
      document.getElementById(id).hidden = !preferences[setting] ||
        (!webglAvailable && (setting === 'showGalaxyView' || setting === 'showAutoTour' || setting === 'showScannerControls'));
    }
    if (preferences.showGalaxyBar) revealActiveGalaxyChip();
    if (preferences.showDestinationBar) updateDockUI();
    setSimulatedObjectsVisible(preferences.showSimulatedObjects);
    updateGalaxyObjectCounts();
    updateGalaxyCountVisibility();
    updateModeUI();
    updateTelemetryVisibility();
    updateSurfaceHudVisibility();

    const multiplier = preferences.warpSpeedMultiplier;
    speed.value = speeds.reduce((nearest, candidate, index) =>
      Math.abs(candidate - multiplier) < Math.abs(speeds[nearest] - multiplier) ? index : nearest, 0);
    updateSpeedLabel(multiplier);
    audio.checked = preferences.audioEnabled;
    simulatedObjects.checked = preferences.showSimulatedObjects;
    autoTourMode.value = preferences.autoTourStartMode;
    for (const option of displayOptions) {
      option.checked = preferences[option.dataset.displaySetting];
    }
  }

  function openSettings() {
    state.keys = {};
    state.surfaceKeys = {};
    dialog.showModal();
  }
  document.getElementById('btn-settings').addEventListener('click', openSettings);
  document.getElementById('btn-surface-settings').addEventListener('click', openSettings);

  speed.addEventListener('input', () => {
    preferences.warpSpeedMultiplier = speeds[speed.valueAsNumber];
    updateSpeedLabel(preferences.warpSpeedMultiplier);
    savePreferences();
  });
  audio.addEventListener('change', () => {
    preferences.audioEnabled = audio.checked;
    audioEngine.setEnabled(audio.checked);
    savePreferences();
  });

  simulatedObjects.addEventListener('change', () => {
    preferences.showSimulatedObjects = simulatedObjects.checked;
    setSimulatedObjectsVisible(preferences.showSimulatedObjects);
    updateGalaxyObjectCounts();
    savePreferences();
  });

  const activation = new AbortController();
  const startAudio = (event) => {
    if (!event.isTrusted || navigator.userActivation?.isActive === false) return;
    if (preferences.audioEnabled) audioEngine.setEnabled(true);
    activation.abort();
  };
  const options = { capture: true, signal: activation.signal };
  window.addEventListener('pointerup', startAudio, options);
  window.addEventListener('keydown', startAudio, options);
  mobileCockpit.addEventListener('change', syncControls);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) location.reload();
  });

  document.getElementById('btn-reset-settings').addEventListener('click', () => {
    resetPreferences();
    audioEngine.setEnabled(preferences.audioEnabled);
    if (webglAvailable && state.flightMode !== 'orbit' && state.flightMode !== 'surface') enterOrbitMode();
    syncControls();
  });
  autoTourMode.addEventListener('change', () => {
    preferences.autoTourStartMode = autoTourMode.value;
    savePreferences();
  });
  syncControls();
  return dialog;
}
