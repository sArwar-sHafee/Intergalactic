import { audioEngine } from './audio.js';
import { enterFreeFlight, enterOrbitMode, updateSurfaceHudVisibility } from './flight.js';
import {
  revealActiveGalaxyChip, updateDockUI, updateGalaxyCountVisibility, updateGalaxyObjectCounts, updateModeUI,
  updateTelemetryVisibility
} from './interface.js';
import { setSimulatedObjectsVisible, webglAvailable } from './scene.js';
import { mobileCockpit, preferences, resetPreferences, savePreferences, state } from './state.js';

const cockpitControls = {
  showGalaxyView: 'btn-galaxy-overview',
  showGalaxyBar: 'galaxy-quick-bar',
  showScienceTour: 'btn-science-tour',
  showDestinationBar: 'destination-bar',
  showExplorationCounter: 'btn-passport',
  showScannerControls: 'scanner-controls'
};

export function bindSettings(openExplorationLog, openGalaxyMap) {
  const dialog = document.getElementById('settings-dialog');
  const mode = document.getElementById('settings-flight-mode');
  const startupMode = document.getElementById('settings-startup-mode');
  const updateStartupMode = () => {
    startupMode.textContent = preferences.startupMode === 'free' ? 'Starts in Free Fly' : 'Starts in Orbit';
  };
  mode.disabled = !webglAvailable;

  document.getElementById('btn-settings').addEventListener('click', () => {
    state.keys = {};
    dialog.showModal();
  });
  mode.addEventListener('change', () => {
    preferences.startupMode = mode.checked ? 'free' : 'orbit';
    updateStartupMode();
    savePreferences();
    if (mode.checked) enterFreeFlight();
    else enterOrbitMode();
  });

  const slider = document.getElementById('warp-speed-slider');
  const speedReadout = document.getElementById('warp-speed-readout');
  const updateSpeedReadout = () => {
    speedReadout.value = `${preferences.warpSpeedMultiplier.toFixed(2)}×`;
  };
  slider.addEventListener('input', () => {
    preferences.warpSpeedMultiplier = slider.valueAsNumber;
    updateSpeedReadout();
    savePreferences();
  });

  const audio = document.getElementById('settings-audio');
  const music = document.getElementById('settings-milky-way-music');
  music.addEventListener('change', () => {
    preferences.milkyWayMusic = music.value;
    audioEngine.playSoundtrack();
    savePreferences();
  });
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

  const displaySettings = dialog.querySelectorAll('[data-display-setting]');
  const flightControls = new Set(['showFlightModes', 'showFreeFlyHelm']);
  function applyDisplaySetting(checkbox) {
    const setting = checkbox.dataset.displaySetting;
    const controlId = cockpitControls[setting];
    const control = controlId ? document.getElementById(controlId) : null;
    const managedOnMobile = mobileCockpit.matches && flightControls.has(setting);
    checkbox.disabled = checkbox.hasAttribute('data-requires-webgl') && !webglAvailable || managedOnMobile;
    checkbox.checked = managedOnMobile ? webglAvailable : preferences[setting];
    checkbox.title = managedOnMobile && webglAvailable ? 'Always shown in the mobile cockpit' : '';
    if (control) {
      control.hidden = !checkbox.checked || checkbox.disabled;
      if (!control.hidden && setting === 'showGalaxyBar') revealActiveGalaxyChip();
      if (!control.hidden && setting === 'showDestinationBar') updateDockUI();
    } else if (setting === 'showSimulatedObjects') {
      setSimulatedObjectsVisible(checkbox.checked);
      updateGalaxyObjectCounts();
    } else if (setting === 'showGalaxyObjectCounts') {
      updateGalaxyCountVisibility();
    } else if (setting === 'showCinematicScanner') {
      updateTelemetryVisibility();
    } else if (flightControls.has(setting) || setting === 'showFlightReticle') {
      updateModeUI();
      updateSurfaceHudVisibility();
    }
  }

  for (const checkbox of displaySettings) {
    checkbox.addEventListener('change', () => {
      preferences[checkbox.dataset.displaySetting] = checkbox.checked;
      applyDisplaySetting(checkbox);
      savePreferences();
    });
  }
  mobileCockpit.addEventListener('change', () => {
    for (const checkbox of displaySettings) {
      if (flightControls.has(checkbox.dataset.displaySetting)) applyDisplaySetting(checkbox);
    }
  });

  function syncPreferences() {
    updateStartupMode();
    slider.value = preferences.warpSpeedMultiplier;
    updateSpeedReadout();
    audio.checked = preferences.audioEnabled;
    music.value = preferences.milkyWayMusic;
    displaySettings.forEach(applyDisplaySetting);
  }

  syncPreferences();
  document.getElementById('btn-reset-settings').addEventListener('click', () => {
    resetPreferences();
    audioEngine.setEnabled(preferences.audioEnabled);
    if (webglAvailable && state.flightMode !== 'orbit') enterOrbitMode();
    syncPreferences();
  });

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
