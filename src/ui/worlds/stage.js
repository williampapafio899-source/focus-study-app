// Shows one study world behind the app, inside a fixed performance limit.
import { canvas, clamp, finish } from './kit.js';

// The limit every world must stay inside, set from the first scene that ran comfortably on a student laptop.
// `drawing` is the share of the app's main thread a world may use. A world that goes over it slows itself down.
export const LIMIT = Object.freeze({ fps: 20, slowestFps: 6, drawing: 0.2, pixels: 2_600_000 });

// Picks the next frame rate from what the last frames cost. It only ever steps down, one notch at a time.
export function nextFps(fps, drawMs, lateMs) {
  const tooCostly = (drawMs * fps) / 1000 > LIMIT.drawing;
  const computerBusy = lateMs > 1000 / fps;
  return tooCostly || computerBusy ? Math.max(LIMIT.slowestFps, Math.round(fps * 0.75)) : fps;
}

export function measure(W, H, gutter, px) { return { W, H, G: gutter, X: W - gutter, s: clamp(Math.min(gutter / 230, H / 780), 0.5, 1.5), px, nap: 0 }; }

function paintAll(world, v, layers) {
  const [back, live, front] = layers.map((el) => { el.width = Math.round(v.W * v.px); el.height = Math.round(v.H * v.px); const c = el.getContext('2d'); c.setTransform(v.px, 0, 0, v.px, 0, 0); return c; });
  world.back(back, v); finish(back, v, world.finish);
  world.front?.(front, v);
  return { live, state: world.setup?.(v) };
}

export function paintPreview(world, el, width) {
  const v = measure(1536, 816, 230, width / 1536);
  const layers = [canvas(1, 1), canvas(1, 1), canvas(1, 1)]; const { live, state } = paintAll(world, v, layers); world.live(live, v, 7.3, state);
  el.width = layers[0].width; el.height = layers[0].height; const c = el.getContext('2d'); layers.forEach((l) => c.drawImage(l, 0, 0));
  c.scale(v.px, v.px); c.fillStyle = '#fbfcfd'; c.beginPath(); c.roundRect(256, 372, 1024, 500, 26); c.fill();
}

// Scenes whose animals sit high up are moved down so their faces stay in the strip.
const LOWER = { train: 44, koi: 30, orbit: 22, beacon: 12, isles: 14, market: 14 };

// A wide strip of the scene for the study helper: the two detailed side panels, brought together.
export function paintStrip(world, el, width, height) {
  const px = Math.min(devicePixelRatio || 1, 1.5); const v = measure(520, 780, 260, 1); const zoom = width / v.W; v.px = zoom * px;
  const layers = [canvas(1, 1), canvas(1, 1), canvas(1, 1)]; const { live, state } = paintAll(world, v, layers); world.live(live, v, 7.3, state);
  el.width = Math.round(width * px); el.height = Math.round(height * px); const c = el.getContext('2d');
  const down = (LOWER[world.id] ?? 0) * px; layers.forEach((l) => c.drawImage(l, 0, el.height - l.height + down)); layers.forEach((l) => { l.width = 1; l.height = 1; });
}

// One scene as a film backdrop: the still parts are painted once, and draw() moves the living parts.
export function createScenery(world, root, width, height) {
  const v = measure(width, height, width * 0.21, 1); const layers = [canvas(1, 1), canvas(1, 1), canvas(1, 1)]; root.replaceChildren(...layers);
  const { live, state } = paintAll(world, v, layers);
  return (t) => { live.clearRect(0, 0, width, height); world.live(live, v, t, state); };
}

export function createStage(doc, { still = matchMedia('(prefers-reduced-motion: reduce)') } = {}) {
  const root = doc.createElement('div'); root.className = 'world-stage'; root.setAttribute('aria-hidden', 'true');
  const layers = [0, 1, 2].map(() => doc.createElement('canvas')); root.append(...layers); doc.body.prepend(root);
  const cards = [...doc.querySelectorAll('.setup-card, .session-card, .summary-card')]; const material = doc.querySelector('.material-placeholder');
  let world; let v; let live; let state; let t = 4; let paused = false; let timer; let last = 0; let fps = LIMIT.fps; let cost = 0; let late = 0; let frames = 0; let relayout;

  function draw() { live.clearRect(0, 0, v.W, v.H); world.live(live, v, t, state); }
  function layout() {
    if (!world) return;
    const W = innerWidth; const H = innerHeight; const card = cards.find((el) => el.offsetWidth);
    const gutter = Math.max(60, card ? card.getBoundingClientRect().left : W * 0.15);
    if (v && v.world === world && v.W === W && v.H === H && Math.abs(v.G - gutter) < 2) return;
    const nap = v?.nap ?? 0; v = measure(W, H, gutter, Math.min(devicePixelRatio, 1.5, Math.sqrt(LIMIT.pixels / (W * H)))); v.world = world; v.nap = nap;
    ({ live, state } = paintAll(world, v, layers)); draw();
  }
  function frame() {
    const now = performance.now(); const gap = now - last; last = now;
    if (doc.hidden || still.matches || material.classList.contains('material-expanded')) { frames = 0; return; }
    v.nap += ((paused ? 1 : 0) - v.nap) * 0.12; t += (Math.min(gap, 200) / 1000) * (1 - v.nap * 0.65);
    draw();
    const spent = performance.now() - now; cost += (spent - cost) * 0.08; late += (Math.max(0, gap - 1000 / fps) - late) * 0.08; frames += 1;
    if (frames % 60) return;
    const slower = nextFps(fps, cost, late); if (slower !== fps) { fps = slower; late = 0; run(); }
  }
  function run() { clearInterval(timer); last = performance.now(); timer = setInterval(frame, 1000 / fps); }
  const watch = new ResizeObserver(() => { clearTimeout(relayout); relayout = setTimeout(layout, 60); }); cards.forEach((el) => watch.observe(el)); watch.observe(doc.documentElement);
  still.addEventListener?.('change', () => world && draw());

  return {
    show(next) {
      world = next; clearInterval(timer); root.classList.toggle('on', Boolean(next)); doc.body.classList.toggle('world', Boolean(next)); doc.body.classList.toggle('world-dark', Boolean(next?.dark));
      if (!next) { layers.forEach((el) => { el.width = 1; el.height = 1; }); v = undefined; return; }
      doc.body.style.setProperty('--world-scrim', next.scrim); doc.body.dataset.world = next.id;
      fps = LIMIT.fps; cost = 0; late = 0; frames = 0; layout(); run();
    },
    pause(value) { paused = value; },
    stats: () => ({ fps, drawMs: cost }),
  };
}
