export function renderGalaxyCard(card, galaxy) {
  card.innerHTML = `
    <div class="flex items-start justify-between gap-2 mb-1">
      <span class="flex items-center gap-2 min-w-0 text-sm font-bold text-white">
        <span class="w-2.5 h-2.5 rounded-full shrink-0" data-galaxy-accent></span>
        <span data-stream-text data-galaxy-field="name"></span>
      </span>
      <span data-stream-text data-galaxy-field="distance" class="shrink-0 text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-slate-800 text-slate-300"></span>
    </div>
    <div data-stream-text data-galaxy-field="type" class="text-[10px] uppercase tracking-wider text-purple-300 font-semibold mb-1.5"></div>
    <p data-stream-text data-galaxy-field="physics" class="text-xs mb-1 text-sky-200"></p>
    <p data-stream-text data-galaxy-field="description" class="text-[11px] text-slate-400 leading-relaxed"></p>
  `;

  const accent = card.querySelector('[data-galaxy-accent]');
  accent.style.backgroundColor = galaxy.accent;
  accent.style.boxShadow = `0 0 8px ${galaxy.accent}`;
  const fields = {
    name: galaxy.name,
    distance: galaxy.catalog === 'Galaxy model' ? '≈' + galaxy.distanceLabel : galaxy.distanceLabel,
    type: `${galaxy.type} • ${galaxy.destinations.length} charted`,
    physics: `${galaxy.physics.label} flight settings`,
    description: galaxy.desc
  };
  for (const element of card.querySelectorAll('[data-galaxy-field]')) {
    element.textContent = fields[element.dataset.galaxyField];
  }
}
