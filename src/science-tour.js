import { jumpToGalaxy } from './flight.js';
import { stopAutoTour } from './interface.js';
import { renderTourScene, supportsTourScene } from './tour-scenes.js';
import { renderer, webglAvailable } from './scene.js';
import { scienceStops } from './science-tour-stops.js';
import { drawTourVisual } from './science-tour-visuals.js';
import { state } from './state.js';

const durations = { magnetar: 3.4, supernova: 7.5, merger: 8 };
const captions = {
  diamonds: 'Neptune schematic cutaway, with diamonds sinking toward the interior.',
  magnetar: 'Rotating neutron star with optional magnetic field lines and a burst replay.',
  supernova: 'Reconstruction of the Crab supernova and its expanding debris.',
  merger: 'Illustration of two black holes merging above a schematic gravitational wave trace.',
  cluster: 'Schematic view of galaxies grouped together in a cluster.',
  web: 'Three-dimensional schematic of galaxy clusters, filaments, and voids. Drag or use the arrow keys to rotate.',
  string: 'Galaxy field with a hypothetical cosmic string. Toggle lensing to see paired images near the marked line.'
};
const effectLabels = { magnetar: 'Show magnetic field', string: 'Simulate string lensing' };

export function bindScienceTour() {
  const dialog = document.getElementById('science-tour');
  const list = document.getElementById('tour-stops');
  const panel = document.getElementById('tour-visual');
  const canvas = document.getElementById('tour-canvas');
  const play = document.getElementById('tour-play');
  const visit = document.getElementById('tour-visit');
  const effect = document.getElementById('tour-effect');
  const zoom = document.getElementById('tour-zoom');
  const zoomValue = document.getElementById('tour-zoom-value');
  const previous = document.getElementById('tour-prev');
  const next = document.getElementById('tour-next');
  const close = dialog.querySelector('button[type="submit"]');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let selected = 0;
  let frame = 0;
  let start = null;
  let motion = false;
  let drag = null;
  const settings = { time: 0, yaw: -0.17, pitch: 0.30, zoom: 1, toggle: true };

  const stop = () => scienceStops[selected];
  const buttons = scienceStops.map((entry, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = entry.title;
    button.addEventListener('click', () => select(index));
    list.appendChild(button);
    return button;
  });

  function updatePlay() {
    play.textContent = stop().view === 'diamonds' ? (motion ? 'Pause rain' : 'Animate rain')
      : motion ? 'Restart replay' : 'Play replay';
  }

  function draw() {
    if (!controls.hidden && dialog.open) {
      renderTourScene(renderer, stop().view, settings.time, yaw, pitch);
      return;
    }
    if (dialog.open && stop().view) drawTourVisual(canvas, stop().view, settings);
  }

  function animate(now) {
    if (!dialog.open || !motion) return;
    if (start === null) start = now - settings.time * 1000;
    const duration = durations[stop().view] ?? (controls.hidden ? Infinity : 6);
    settings.time = Math.min(duration, (now - start) / 1000);
    draw();
    if (settings.time < duration) frame = requestAnimationFrame(animate);
    else {
      motion = false;
      updatePlay();
    }
  }

  function setMotion(active, restart = false) {
    cancelAnimationFrame(frame);
    motion = active;
    start = null;
    if (restart) settings.time = 0;
    updatePlay();
    draw();
    if (active && dialog.open) frame = requestAnimationFrame(animate);
  }

  function setZoom() {
    settings.zoom = zoom.valueAsNumber;
    zoomValue.value = settings.zoom < 0.5 ? 'Galaxy groups' : settings.zoom < 1.5 ? 'Clusters and voids' : 'Observable universe';
    zoom.setAttribute('aria-valuetext', zoomValue.value);
    draw();
  }

  function select(index) {
    selected = index;
    const { title, region, status, text, source, lensSource, destination, galaxy, view } = stop();
    buttons.forEach((button, position) => {
      if (index === position) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    if (dialog.open) buttons[index].scrollIntoView({ block: 'nearest', inline: 'nearest' });
    document.getElementById('tour-region').textContent = region;
    document.getElementById('tour-stop-title').textContent = title;
    document.getElementById('tour-evidence').textContent = status;
    document.getElementById('tour-description').textContent = text;
    document.getElementById('tour-source').href = source;
    const lensLink = document.getElementById('tour-lens-source');
    lensLink.hidden = !lensSource;
    if (lensSource) lensLink.href = lensSource;
    panel.hidden = !view;
    canvas.setAttribute('aria-label', captions[view] ?? 'Science visualization');
    const rotates = view === 'web';
    canvas.setAttribute('role', rotates ? 'group' : 'img');
    canvas.tabIndex = rotates ? 0 : -1;
    canvas.toggleAttribute('data-draggable', rotates);
    play.hidden = !(view === 'diamonds' || durations[view]);
    document.getElementById('tour-effect-label').hidden = !effectLabels[view];
    document.getElementById('tour-effect-text').textContent = effectLabels[view] ?? '';
    effect.checked = true;
    document.getElementById('tour-zoom-label').hidden = !rotates;
    settings.yaw = view === 'string' ? 0 : -0.17;
    settings.pitch = 0.30;
    settings.toggle = true;
    drag = null;
    zoom.value = '1';
    setMotion(view === 'diamonds' && !reduceMotion.matches, true);
    if (rotates) setZoom();
    visit.hidden = !(destination || galaxy || supportsTourScene(view));
    visit.disabled = !webglAvailable && (!destination || stop().id === 'trappist');
    visit.textContent = visit.disabled ? 'Requires 3D view' : supportsTourScene(view) ? 'Open 3D view' : destination ? 'Travel there' : 'View galaxy';
    previous.disabled = index === 0;
    next.disabled = index === scienceStops.length - 1;
  }

  document.getElementById('btn-science-tour').addEventListener('click', () => {
    state.keys = {};
    state.isDragging = false;
    state.pointerOnSky = false;
    stopAutoTour();
    dialog.showModal();
    select(selected);
    close.focus({ preventScroll: true });
  });
  dialog.addEventListener('close', () => {
    cancelAnimationFrame(frame);
    motion = false;
  });
  previous.addEventListener('click', () => {
    select(selected - 1);
    if (previous.disabled) buttons[selected].focus();
  });
  next.addEventListener('click', () => {
    select(selected + 1);
    if (next.disabled) buttons[selected].focus();
  });
  const controls = document.getElementById('scene-controls');
  const back = document.getElementById('scene-back');
  let yaw = 0, pitch = 0, pointer = null;

  function leaveScene() {
    if (controls.hidden) return;
    pointer = null;
    controls.hidden = true;
    dialog.classList.remove('scene-open');
    setMotion(false, true);
    visit.focus();
  }

  back.addEventListener('click', leaveScene);
  dialog.addEventListener('close', leaveScene);
  dialog.addEventListener('cancel', event => {
    if (controls.hidden) return;
    event.preventDefault();
    leaveScene();
  });
  document.getElementById('scene-replay').addEventListener('click', () => setMotion(true, true));
  dialog.addEventListener('pointerdown', event => {
    if (controls.hidden || event.target !== dialog) return;
    pointer = event;
    dialog.setPointerCapture(event.pointerId);
  });
  dialog.addEventListener('pointermove', event => {
    if (pointer?.pointerId !== event.pointerId) return;
    yaw -= (event.clientX - pointer.clientX) * 0.009;
    pitch = Math.max(-1.6, Math.min(0.95, pitch + (event.clientY - pointer.clientY) * 0.009));
    pointer = event;
    draw();
  });
  dialog.addEventListener('lostpointercapture', () => { pointer = null; });
  visit.addEventListener('click', () => {
    const { galaxy, destination, view } = stop();
    if (supportsTourScene(view)) {
      yaw = pitch = 0;
      controls.hidden = false;
      dialog.classList.add('scene-open');
      back.focus();
      setMotion(!reduceMotion.matches, true);
      return;
    }
    dialog.close();
    jumpToGalaxy(galaxy ?? 'milky_way', destination, { overview: !destination });
  });
  play.addEventListener('click', () => {
    if (stop().view === 'diamonds') setMotion(!motion);
    else setMotion(true, true);
  });
  effect.addEventListener('change', () => {
    settings.toggle = effect.checked;
    draw();
  });
  zoom.addEventListener('input', setZoom);
  canvas.addEventListener('pointerdown', (event) => {
    if (stop().view !== 'web' || event.button !== 0 || drag) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    settings.yaw += (event.clientX - drag.x) * 0.01;
    settings.pitch = Math.max(-1.45, Math.min(1.45, settings.pitch + (event.clientY - drag.y) * 0.01));
    drag.x = event.clientX;
    drag.y = event.clientY;
    draw();
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });
  canvas.addEventListener('keydown', (event) => {
    if (stop().view !== 'web') return;
    const turns = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] };
    const rotation = turns[event.key];
    if (!rotation) return;
    event.preventDefault();
    settings.yaw += rotation[0];
    settings.pitch = Math.max(-1.45, Math.min(1.45, settings.pitch + rotation[1]));
    draw();
  });
  new ResizeObserver(draw).observe(canvas);
  new ResizeObserver(() => { if (!controls.hidden) draw(); }).observe(dialog);
  return dialog;
}
