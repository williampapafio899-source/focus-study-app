// Pip, the helper's face: the same kind of animal friend that lives in the study scenes.
import { at, buddy } from './worlds/kit.js';

const LOOK = { fur: '#e2a873', light: '#f8e6cf', dark: '#c4864f', cover: '#2d7a68', wear: '#2d7a68' };

export function drawPip(el, { t = 1, nap = 0, whole = false } = {}) {
  const size = el.clientWidth || Number(el.dataset.size) || 48; const px = Math.min(devicePixelRatio || 1, 2);
  if (el.width !== Math.round(size * px)) { el.width = Math.round(size * px); el.height = el.width; }
  const c = el.getContext('2d'); c.setTransform(px, 0, 0, px, 0, 0); c.clearRect(0, 0, size, size);
  const k = size / (whole ? 112 : 80);
  at(c, size * (whole ? 0.46 : 0.5), whole ? size * 0.95 : size * 0.56 + 62 * k, k, () => buddy(c, { ...LOOK, t, nap }));
}

// Moves Pip only while something is happening, at a low frame rate, so an idle helper costs nothing.
export function createPip(el, options = {}) {
  const still = matchMedia('(prefers-reduced-motion: reduce)'); let timer; let t = 1;
  const draw = () => drawPip(el, { ...options, t });
  return { draw, move(on) { clearInterval(timer); timer = undefined; if (on && !still.matches) timer = setInterval(() => { if (document.hidden) return; t += 0.16; draw(); }, 1000 / 12); draw(); } };
}
