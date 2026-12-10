import { audioEngine } from './audio.js';
import { enterFreeFlight, enterOrbitMode } from './flight.js';
import { revealActiveGalaxyChip, updateDockUI, updateModeUI } from './interface.js';
import { webglAvailable } from './scene.js';
import { preferences, savePreferences, state } from './state.js';

const cockpitControls = {
  showGalaxyView: 'btn-galaxy-overview',
  showGalaxyBar: 'galaxy-quick-bar',
  showDestinationBar: 'destination-bar',
  showFlightModes: 'flight-mode-buttons',
  showExplorationCounter: 'btn-passport',
  showScannerControls: 'scanner-controls'
};

export function bindSettings(openExplorationLog, openGalaxyMap) {
  const dialog = document.getElementById('settings-dialog');
  const mode = document.getElementById('settings-flight-mode');
  mode.disabled = !webglAvailable;

  document.getElementById('btn-settings').addEventListener('click', () => {
    state.keys = {};
    dialog.showModal();
  });
  mode.addEventListener('change', () => {
    if (mode.value === 'free') enterFreeFlight();
    else enterOrbitMode();
  });

  const startupMode = document.getElementById('settings-startup-mode');
  startupMode.value = preferences.startupMode;
  startupMode.addEventListener('change', () => {
    preferences.startupMode = startupMode.value;
    savePreferences();
  });

  const slider = document.getElementById('warp-speed-slider');
  const speedReadout = document.getElementById('warp-speed-readout');
  slider.value = preferences.warpSpeedMultiplier;
  speedReadout.value = `${preferences.warpSpeedMultiplier.toFixed(2)}×`;
  slider.addEventListener('input', () => {
    preferences.warpSpeedMultiplier = slider.valueAsNumber;
    speedReadout.value = `${preferences.warpSpeedMultiplier.toFixed(2)}×`;
    savePreferences();
  });

  const audio = document.getElementById('settings-audio');
  audio.checked = preferences.audioEnabled;
  audio.addEventListener('change', () => {
    preferences.audioEnabled = audio.checked;
    audioEngine.setEnabled(audio.checked);
    savePreferences();
  });
  if (preferences.audioEnabled) {
    const activation = new AbortController();
    const startAudio = (event) => {
      if (!event.isTrusted || navigator.userActivation?.isActive === false) return;
      if (preferences.audioEnabled) audioEngine.setEnabled(true);
      activation.abort();
    };
    const options = { capture: true, signal: activation.signal };
    window.addEventListener('pointerup', startAudio, options);
    window.addEventListener('keydown', startAudio, options);
  }

  for (const checkbox of dialog.querySelectorAll('[data-display-setting]')) {
    const setting = checkbox.dataset.displaySetting;
    const controlId = cockpitControls[setting];
    const control = controlId ? document.getElementById(controlId) : null;
    checkbox.checked = preferences[setting];
    checkbox.disabled = checkbox.hasAttribute('data-requires-webgl') && !webglAvailable;
    const apply = () => {
      if (control) {
        control.hidden = !checkbox.checked || checkbox.disabled;
        if (!control.hidden && setting === 'showGalaxyBar') revealActiveGalaxyChip();
        if (!control.hidden && setting === 'showDestinationBar') updateDockUI();
      } else {
        updateModeUI();
      }
    };
    apply();
    checkbox.addEventListener('change', () => {
      preferences[setting] = checkbox.checked;
      apply();
      savePreferences();
    });
  }

  document.getElementById('btn-settings-passport').addEventListener('click', () => {
    dialog.close();
    openExplorationLog();
  });
  document.getElementById('btn-galaxy-map').addEventListener('click', () => {
    dialog.close();
    openGalaxyMap();
  });
  return dialog;
}
