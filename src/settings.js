import { audioEngine } from './audio.js';
import { populateShortTourItinerary } from './auto-tour-route.js';
import { enterOrbitMode } from './flight.js';
import {
  revealActiveGalaxyChip, updateDockUI, updateGalaxyCountVisibility, updateGalaxyObjectCounts, updateModeUI,
  updateTelemetryVisibility
} from './interface.js';
import { setSimulatedObjectsVisible, webglAvailable } from './scene.js';
import { mobileCockpit, preferences, resetPreferences, savePreferences, state } from './state.js';

const cockpitControls = {
  showStatusBar: 'flight-status-wrap',
  showGalaxyView: 'btn-galaxy-overview',
  showGalaxyBar: 'galaxy-quick-bar',
  showGalaxyMap: 'btn-galaxy-map',
  showAutoTour: 'btn-tour-toggle',
  showScienceTour: 'btn-science-tour',
  showDestinationBar: 'destination-bar',
  showExplorationCounter: 'btn-passport',
  showScannerControls: 'scanner-controls'
};

export function bindSettings(syncCinematicControls) {
  const dialog = document.getElementById('settings-dialog');
  const speed = document.getElementById('quick-flight-speed');
  const speedValue = document.getElementById('quick-flight-speed-value');

  function updateSpeedLabel(multiplier) {
    speedValue.value = multiplier + '×';
    speed.setAttribute('aria-valuetext', speedValue.value);
  }

  const audio = document.getElementById('settings-audio');
  const simulatedObjects = document.getElementById('settings-simulated-objects');
  const autoTourMode = document.getElementById('settings-auto-tour-mode');
  populateShortTourItinerary(document.getElementById('short-tour-itinerary-list'));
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
    syncCinematicControls();

    const multiplier = preferences.warpSpeedMultiplier;
    speed.value = multiplier;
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
    preferences.warpSpeedMultiplier = speed.valueAsNumber;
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
