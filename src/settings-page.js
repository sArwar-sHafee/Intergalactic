import { mobileCockpit, preferences, resetPreferences, savePreferences } from './state.js?v=63';
import { populateShortTourItinerary } from './auto-tour-route.js';

const mode = document.getElementById('settings-flight-mode');
const speed = document.getElementById('warp-speed-slider');
const audio = document.getElementById('settings-audio');
const music = document.getElementById('settings-milky-way-music');
const autoTourMode = document.getElementById('settings-auto-tour-mode');
populateShortTourItinerary(document.getElementById('short-tour-itinerary-list'));
const displaySettings = document.querySelectorAll('[data-display-setting]');

function syncForm() {
  mode.checked = preferences.startupMode === 'free';
  document.getElementById('settings-startup-mode').textContent = mode.checked ? 'Starts in Free Fly' : 'Starts in Orbit';
  speed.value = preferences.warpSpeedMultiplier;
  document.getElementById('warp-speed-readout').value = preferences.warpSpeedMultiplier.toFixed(2) + '×';
  audio.checked = preferences.audioEnabled;
  music.value = preferences.milkyWayMusic;
  autoTourMode.value = preferences.autoTourStartMode;
  for (const checkbox of displaySettings) {
    const setting = checkbox.dataset.displaySetting;
    checkbox.disabled = mobileCockpit.matches && setting === 'showFlightModes';
    checkbox.checked = checkbox.disabled || preferences[setting];
  }
}

document.querySelector('form').addEventListener('submit', (event) => event.preventDefault());
mode.addEventListener('change', () => {
  preferences.startupMode = mode.checked ? 'free' : 'orbit';
  savePreferences();
  syncForm();
});
speed.addEventListener('input', () => {
  preferences.warpSpeedMultiplier = speed.valueAsNumber;
  savePreferences();
  syncForm();
});
audio.addEventListener('change', () => {
  preferences.audioEnabled = audio.checked;
  savePreferences();
});
music.addEventListener('change', () => {
  preferences.milkyWayMusic = music.value;
  savePreferences();
});
autoTourMode.addEventListener('change', () => {
  preferences.autoTourStartMode = autoTourMode.value;
  savePreferences();
});
for (const checkbox of displaySettings) {
  checkbox.addEventListener('change', () => {
    preferences[checkbox.dataset.displaySetting] = checkbox.checked;
    savePreferences();
  });
}
document.getElementById('btn-reset-settings').addEventListener('click', () => {
  resetPreferences();
  syncForm();
});
mobileCockpit.addEventListener('change', syncForm);
syncForm();
