const textParts = new WeakMap();

function partsFor(element) {
  let parts = textParts.get(element);
  if (!parts) {
    const full = document.createElement('span');
    full.className = 'stream-text-full';
    full.textContent = element.textContent;
    const visible = document.createElement('span');
    visible.className = 'stream-text-visible';
    visible.setAttribute('aria-hidden', 'true');
    element.replaceChildren(full, visible);
    parts = { full, visible };
    textParts.set(element, parts);
  }
  return parts;
}

export function setStreamText(element, text) {
  partsFor(element).full.textContent = text;
}

export function streamText(root, characterInterval) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fields = [];
  for (const element of root.querySelectorAll('[data-stream-text]:not([hidden])')) {
    const { full, visible } = partsFor(element);
    visible.textContent = reducedMotion ? full.textContent : '';
    if (!reducedMotion && full.textContent) {
      fields.push({ visible, characters: Array.from(full.textContent) });
    }
  }
  if (!fields.length) return;

  let fieldIndex = 0;
  let fieldStartedAt = performance.now();
  let shown = 0;
  let frame;
  function reveal(now) {
    const { visible, characters } = fields[fieldIndex];
    // Start each field with one letter even if a slow frame arrives late.
    const elapsed = Math.max(0, now - fieldStartedAt);
    const expected = 1 + Math.floor(elapsed / characterInterval);
    const count = shown === 0 ? 1 : Math.min(characters.length, expected);
    if (count !== shown) {
      visible.textContent = characters.slice(0, count).join('');
      shown = count;
    }
    if (shown === characters.length) {
      fieldIndex++;
      fieldStartedAt = now;
      shown = 0;
    }
    frame = fieldIndex < fields.length ? requestAnimationFrame(reveal) : null;
  }
  frame = requestAnimationFrame(reveal);
  return () => {
    if (frame !== null) cancelAnimationFrame(frame);
  };
}
