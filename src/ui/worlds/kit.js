// Painting tools shared by the study worlds. Everything is drawn in code: no image files, no network.
export const TAU = Math.PI * 2;
export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
export const lerp = (a, b, k) => a + (b - a) * k;
export const wave = (t, period, phase = 0) => Math.sin((t / period + phase) * TAU);
export const loop = (t, period, phase = 0) => (((t / period + phase) % 1) + 1) % 1;
export const ease = (k) => k * k * (3 - 2 * k);
// 0 most of the time; rises to 1 and falls back between a and b of each loop.
export const bump = (p, a, b) => (p <= a || p >= b ? 0 : Math.sin(((p - a) / (b - a)) * Math.PI));

export function seeded(seed) {
  let n = seed * 7919 + 13;
  return () => { n = (n + 0x6d2b79f5) | 0; let r = Math.imul(n ^ (n >>> 15), 1 | n); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
}

export function grad(c, x0, y0, x1, y1, colors) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  colors.forEach((s, i) => (Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (colors.length - 1), s)));
  return g;
}
export function oval(c, x, y, rx, ry, fill, rot = 0) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, TAU); c.fill(); }
export function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
export function poly(c, pts, fill) { c.fillStyle = fill; c.beginPath(); for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); }
export function line(c, pts, color, w = 2) { c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke(); }
export function bend(c, x0, y0, cx, cy, x1, y1, color, w = 2) { c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke(); }
const paths = new Map();
export function shape(c, d, fill, stroke, w = 2) {
  const p = paths.get(d) ?? paths.set(d, new Path2D(d)).get(d);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(p); }
}
export function at(c, x, y, s, draw, rot = 0) { c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (Array.isArray(s)) c.scale(s[0], s[1]); else c.scale(s, s); draw(c); c.restore(); }
export function alpha(c, a, draw) { const old = c.globalAlpha; c.globalAlpha = old * a; draw(c); c.globalAlpha = old; }

export function canvas(w, h) { const el = document.createElement('canvas'); el.width = Math.max(1, Math.ceil(w)); el.height = Math.max(1, Math.ceil(h)); return el; }
// A picture painted once and then moved around, which is far cheaper than repainting it.
export function sprite(v, w, h, draw) {
  const image = canvas(w * v.px, h * v.px); const c = image.getContext('2d');
  c.scale(v.px, v.px); draw(c); return { image, w, h };
}
export function put(c, s, x, y, rot = 0, scale = 1, ax = 0.5, ay = 0.5) { at(c, x, y, scale, () => c.drawImage(s.image, -s.w * ax, -s.h * ay, s.w, s.h), rot); }

// Paints a layer sharp, then blurs it once. Blurring each shape on its own is hundreds of times slower.
export function soft(c, v, radius, draw) {
  const image = canvas(v.W * v.px, v.H * v.px); const k = image.getContext('2d'); k.scale(v.px, v.px); draw(k);
  c.save(); c.filter = `blur(${radius * v.px}px)`; c.drawImage(image, 0, 0, v.W, v.H); c.restore();
}

const halos = new Map();
export function halo(c, x, y, r, rgb, a = 1) {
  let image = halos.get(rgb);
  if (!image) {
    image = canvas(128, 128); const k = image.getContext('2d'); const g = k.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(0.18, `rgba(${rgb},.55)`); g.addColorStop(0.45, `rgba(${rgb},.18)`); g.addColorStop(1, `rgba(${rgb},0)`);
    k.fillStyle = g; k.fillRect(0, 0, 128, 128); halos.set(rgb, image);
  }
  const old = c.globalAlpha; c.globalAlpha = old * clamp(a, 0, 1); c.drawImage(image, x - r, y - r, r * 2, r * 2); c.globalAlpha = old;
}

export const sky = (c, v, colors, y1 = v.H) => { c.fillStyle = grad(c, 0, 0, 0, y1, colors); c.fillRect(0, 0, v.W, v.H); };
export function stars(c, v, n, seed, color = '#fff', yMax = 1) {
  const r = seeded(seed);
  for (let i = 0; i < n; i += 1) alpha(c, 0.25 + r() * 0.7, () => oval(c, r() * v.W, r() * v.H * yMax, 0.5 + r() * r() * 1.5, 0.5 + r() * r() * 1.5, color));
}
export const hillY = (x, base, amp, seed) => base - amp * (0.55 * Math.sin(x * 0.0047 + seed * 2.1) + 0.3 * Math.sin(x * 0.0113 + seed * 5.3) + 0.15 * Math.sin(x * 0.027 + seed * 9.7));
export function hill(c, v, base, amp, seed, fill) { c.fillStyle = fill; c.beginPath(); c.moveTo(0, v.H); for (let x = 0; x <= v.W + 12; x += 12) c.lineTo(x, hillY(x, base, amp, seed)); c.lineTo(v.W, v.H); c.fill(); }
export function peaks(c, v, base, amp, seed, fill) {
  const r = seeded(seed); c.fillStyle = fill; c.beginPath(); c.moveTo(0, v.H); let x = -40;
  while (x < v.W + 80) { c.lineTo(x, base - r() * amp * 0.25); x += 40 + r() * 70; c.lineTo(x, base - amp * (0.45 + r() * 0.55)); x += 40 + r() * 80; }
  c.lineTo(v.W, v.H); c.fill();
}
export function pine(c, x, y, h, fill) { c.fillStyle = fill; c.beginPath(); c.moveTo(x, y - h); for (let i = 1; i <= 5; i += 1) { const w = h * 0.055 * i + h * 0.03; const yy = y - h + (h * i) / 5.4; c.lineTo(x + w, yy); c.lineTo(x + w * 0.45, yy - h * 0.02); } c.lineTo(x + h * 0.03, y); c.lineTo(x - h * 0.03, y); for (let i = 5; i >= 1; i -= 1) { const w = h * 0.055 * i + h * 0.03; const yy = y - h + (h * i) / 5.4; c.lineTo(x - w * 0.45, yy - h * 0.02); c.lineTo(x - w, yy); } c.fill(); }
export function puff(c, x, y, w, fill, shade) {
  const h = w * 0.3; const lobes = [[-0.32, 0.02, 0.2], [-0.12, -0.16, 0.25], [0.13, -0.1, 0.22], [0.33, 0.04, 0.16]];
  if (shade) { for (const [a, b, r] of lobes) oval(c, x + a * w, y + b * w + h * 0.16, r * w, r * w * 0.8, shade); box(c, x - w * 0.5, y, w, h * 0.72, h * 0.36, shade); }
  for (const [a, b, r] of lobes) oval(c, x + a * w, y + b * w, r * w, r * w * 0.8, fill); box(c, x - w * 0.5, y - h * 0.12, w, h * 0.62, h * 0.31, fill);
}
export function clump(c, x, y, w, h, seed, colors, n = 26) {
  const r = seeded(seed);
  colors.forEach((color, k) => { for (let i = 0; i < n; i += 1) { const a = r() * TAU; const d = Math.sqrt(r()); const q = (0.13 + r() * 0.1) * Math.min(w, h); oval(c, x + Math.cos(a) * d * w * 0.42 - k * w * 0.035, y + Math.sin(a) * d * h * 0.4 - k * h * 0.07, q * 1.15, q, color); } });
}
export function leaf(c, x, y, len, wid, rot, fill, vein) { at(c, x, y, 1, () => { c.fillStyle = fill; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(len * 0.25, -wid, len * 0.75, -wid, len, 0); c.bezierCurveTo(len * 0.75, wid, len * 0.25, wid, 0, 0); c.fill(); if (vein) line(c, [len * 0.06, 0, len * 0.92, 0], vein, Math.max(0.7, wid * 0.08)); }, rot); }
let noise;
export function finish(c, v, { grain = 0.07, dark = 0.35, rgb = '0,0,0' } = {}) {
  if (dark) { const g = c.createRadialGradient(v.W / 2, v.H * 0.4, v.H * 0.45, v.W / 2, v.H * 0.5, v.W * 0.68); g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(1, `rgba(${rgb},${dark})`); c.fillStyle = g; c.fillRect(0, 0, v.W, v.H); }
  if (!noise) { noise = canvas(160, 160); const k = noise.getContext('2d'); const d = k.createImageData(160, 160); const r = seeded(4); for (let i = 0; i < d.data.length; i += 4) { const g = r() * 255; d.data[i] = g; d.data[i + 1] = g; d.data[i + 2] = g; d.data[i + 3] = 255; } k.putImageData(d, 0, 0); }
  c.save(); c.globalAlpha = grain; c.globalCompositeOperation = 'overlay'; c.fillStyle = c.createPattern(noise, 'repeat'); c.fillRect(0, 0, v.W, v.H); c.restore();
}
export function steam(c, x, y, s, t, color = '#fff', a = 0.4) {
  for (let i = 0; i < 3; i += 1) { const p = loop(t, 4.2, i / 3); alpha(c, bump(p, 0, 1) * a, () => { const yy = y - p * 46 * s; const k = wave(t, 3, i * 0.4) * 5 * s; bend(c, x + (i - 1) * 8 * s, yy, x + (i - 1) * 8 * s + k + 7 * s, yy - 9 * s, x + (i - 1) * 8 * s + k, yy - 19 * s, color, 3.2 * s); }); }
}
export function bird(c, x, y, s, t, color, period = 0.9) { const f = wave(t, period) * 7 * s; bend(c, x - 13 * s, y - f, x - 6 * s, y - 6 * s - f * 0.3, x, y, color, 2.1 * s); bend(c, x, y, x + 6 * s, y - 6 * s - f * 0.3, x + 13 * s, y - f, color, 2.1 * s); }

// The animal who studies with you. Stands on 0,0 and is about 100 units tall. `nap` runs 0 to 1.
export function buddy(c, { t, nap = 0, fur, light, dark, inner = '#e9a79c', ear = 'cat', prop = 'book', cover = '#b8524a', mask, phase = 0, wear }) {
  const breath = 1 + wave(t, 3.8, phase) * 0.018; const p = loop(t, 13, phase); const up = nap > 0.5 ? 0 : clamp(bump(p, 0.62, 0.86) * 3, 0, 1);
  oval(c, 0, 1, 38, 6, '#00000030');
  if (ear === 'cat' || ear === 'fox') { const w = wave(t, 4.6, phase) * 9; const thick = ear === 'fox' ? 17 : 9; bend(c, 20, -9, 52, -4, 45 + w * 0.5, -34 - w, dark, thick); if (ear === 'fox') bend(c, 46 + w * 0.45, -26 - w * 0.8, 47 + w * 0.5, -31 - w, 45 + w * 0.5, -35 - w, light, thick * 0.8); }
  at(c, 0, 0, [1 / breath, breath], () => { oval(c, 0, -27, 27, 30, fur); oval(c, 0, -22, 17, 22, light); oval(c, -14, -3, 12, 6, fur); oval(c, 14, -3, 12, 6, fur); });
  if (wear) box(c, -20, -51, 40, 10, 5, wear);
  const tilt = (1 - nap) * (wave(t, 7, phase) * 0.045 - up * 0.06) + nap * 0.17; const hy = -63 + nap * 7 - up * 2;
  at(c, 0, hy, 1, () => {
    const tw = bump(loop(t, 6.4, phase), 0.9, 0.97) * 0.22;
    if (ear === 'cat' || ear === 'fox') { const tall = ear === 'fox' ? 1.2 : 1; for (const k of [-1, 1]) at(c, k * 16, -14, [k, tall], () => { poly(c, [-9, 4, 5, -21, 11, 7], fur); poly(c, [-4, 2, 4.5, -13, 7, 4], inner); }, k === 1 ? tw : 0); }
    if (ear === 'bunny') for (const k of [-1, 1]) at(c, k * 9, -16, 1, () => { oval(c, 0, -19, 7.5, 22, fur); oval(c, 0, -18, 3.6, 16, inner); }, k * (0.14 + nap * 0.5) + (k === 1 ? tw : 0));
    if (ear === 'round') for (const k of [-1, 1]) { oval(c, k * 20, -16, 9.5, 9.5, dark); oval(c, k * 20, -15, 5, 5, inner); }
    if (ear === 'flop') for (const k of [-1, 1]) oval(c, k * 25, -1, 8, 17, dark, k * (-0.25 - tw));
    oval(c, 0, 0, 28, 23.5, fur);
    if (mask) mask(c);
    oval(c, 0, 8, 13, 9, light);
    const shut = nap > 0.5 || loop(t, 5.1, phase) > 0.968;
    for (const k of [-1, 1]) {
      if (shut) bend(c, k * 11 - 4, 0, k * 11, 3.4, k * 11 + 4, 0, '#2a211f', 2);
      else { const ex = k * 11 + (1 - up) * wave(t, 5, phase) * 1.4; const ey = (1 - up) * 1.6 - 1; oval(c, ex, ey, 3.7, 4.3, '#2a211f'); oval(c, ex + 1.2, ey - 1.5, 1.25, 1.25, '#fff'); }
      alpha(c, 0.45, () => oval(c, k * 18, 7, 4.6, 2.8, '#e88f80'));
    }
    oval(c, 0, 5.4, 3, 2.1, '#4a2f2c'); bend(c, -4, 9, -2, 11.6, 0, 8.6, '#4a2f2c', 1.4); bend(c, 0, 8.6, 2, 11.6, 4, 9, '#4a2f2c', 1.4);
  }, tilt);
  if (nap > 0.5) for (let i = 0; i < 2; i += 1) { const q = loop(t, 2.4, i / 2); alpha(c, bump(q, 0, 1) * 0.8, () => { c.fillStyle = light; c.font = `700 ${11 + q * 6}px sans-serif`; c.fillText('z', 24 + q * 14, -84 - q * 22); }); }
  if (prop === 'book') {
    poly(c, [-29, -29, 0, -23, 0, -3, -29, -9], cover); poly(c, [29, -29, 0, -23, 0, -3, 29, -9], cover); poly(c, [-27, -32, 0, -26, 0, -23, -27, -29], '#f4efe4'); poly(c, [27, -32, 0, -26, 0, -23, 27, -29], '#e6dfd0');
    const turn = nap > 0.5 ? 0 : clamp((loop(t, 10, phase) - 0.9) * 10, 0, 1); if (turn) { const x = Math.cos(turn * Math.PI) * 26; poly(c, [0, -26, x, -32 - Math.sin(turn * Math.PI) * 11, x, -29 - Math.sin(turn * Math.PI) * 11, 0, -23], '#fffaf0'); }
    oval(c, -25, -18, 6.5, 5.5, fur); oval(c, 25, -18, 6.5, 5.5, fur);
  } else { oval(c, -15, -30, 6.5, 9, dark, 0.35); oval(c, 15, -30, 6.5, 9, dark, -0.35); }
}
