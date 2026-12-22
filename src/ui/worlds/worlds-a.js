import { alpha, at, bend, box, buddy, bump, clamp, clump, grad, halo, hill, leaf, line, loop, oval, peaks, pine, poly, puff, put, seeded, shape, sky, soft, sprite, stars, steam, TAU, wave } from './kit.js';

/* 1. A wet city seen from a warm room. */
const rain = {
  id: 'rain', name: 'Rain on the window', dark: true, scrim: '#0d1a26', finish: { dark: 0.3 },
  back(c, v) {
    sky(c, v, ['#0c1826', '#1d3547', '#3d5560', '#a0705a', '#2a2a30'], v.H * 1.05);
    const r = seeded(3);
    for (let d = 0; d < 3; d += 1) soft(c, v, [5, 2.4, 0.9][d], (c) => {
      let x = -30;
      while (x < v.W) {
        const w = 46 + r() * 62; const h = v.H * ([0.5, 0.42, 0.28][d] + r() * 0.24); const y = v.H - h - 40;
        c.fillStyle = grad(c, 0, y, 0, v.H, [['#31495a', '#59565a'], ['#1d3040', '#3c3d46'], ['#101d29', '#20262f']][d]); c.fillRect(x, y, w, h + 60);
        if (r() > 0.5) c.fillRect(x + w * 0.4, y - 26, 3, 28);
        for (let yy = y + 12; yy < v.H - 60; yy += 15) for (let xx = x + 8; xx < x + w - 9; xx += 12) if (r() > 0.6) { c.fillStyle = ['#ffd48a', '#ffb765', '#9fd6d9'][Math.floor(r() * 2.3)]; alpha(c, 0.35 + r() * 0.6, () => c.fillRect(xx, yy, 5.5, 8)); }
        x += w + r() * 10;
      }
    });
    for (let i = 0; i < 44; i += 1) { const x = r() * v.W; const y = v.H * (0.5 + r() * 0.4); const q = 6 + r() * 20; alpha(c, 0.1 + r() * 0.2, () => oval(c, x, y, q, q, ['#ffc46f', '#ff8a5c', '#7fd0cf', '#ffe3ae'][Math.floor(r() * 4)])); }
  },
  setup(v) {
    const r = seeded(8);
    return { fall: Array.from({ length: 130 }, () => [r(), r(), 0.5 + r() * 0.7]), beads: Array.from({ length: 90 }, () => { const side = r() < 0.5; return [side ? r() * v.G : v.X + r() * v.G, r(), 1.4 + r() * 3, 14 + r() * 40, r()]; }) };
  },
  live(c, v, t, st) {
    c.strokeStyle = '#cfe6f055'; c.lineWidth = 1.1; c.beginPath();
    for (const [a, b, k] of st.fall) { const y = loop(t, 1.5 / k, b) * (v.H + 60) - 40; const x = a * v.W - y * 0.06; c.moveTo(x, y); c.lineTo(x - 2.4 * k, y + 34 * k); } c.stroke();
    for (const [x, p, q, time, ph] of st.beads) {
      const k = loop(t, time, ph); const y = (k + 0.035 * Math.sin(k * 30 + p * 9)) * v.H * 1.05 - 10; const xx = x + Math.sin(k * 9 + p * 20) * 5;
      if (q > 2.6) bend(c, xx, y - 34, xx - 2, y - 16, xx, y, '#d9eef522', q * 0.9);
      oval(c, xx, y, q * 0.85, q * 1.2, '#dff2f866'); oval(c, xx - q * 0.25, y - q * 0.4, q * 0.3, q * 0.35, '#ffffffc0');
    }
    const s = v.s; const base = v.H - 74 * s; const L = v.G * 0.5; const R = v.X + v.G * 0.5;
    halo(c, R - 16 * s, base - 120 * s, 250 * s, '255,190,110', 0.5 + wave(t, 5) * 0.02); halo(c, L, base - 40 * s, 190 * s, '255,170,90', 0.2);
    // sill
    c.fillStyle = grad(c, 0, base, 0, v.H, ['#8a5a3c', '#5d3a28', '#3a2419']); c.fillRect(0, base, v.W, v.H); c.fillStyle = '#c98f5c'; c.fillRect(0, base, v.W, 4 * s);
    at(c, L + 6 * s, base + 14 * s, 1.35 * s, () => buddy(c, { t, nap: v.nap, fur: '#e4a467', light: '#f8e3c8', dark: '#c47f45', cover: '#3f7f86', wear: '#b8483f' }));
    // books and fern on the left
    at(c, L - 86 * s, base, s, () => { box(c, -22, -12, 62, 12, 2, '#b8483f'); box(c, -18, -24, 54, 12, 2, '#e2b55d'); box(c, -24, -35, 58, 11, 2, '#46777a'); });
    // desk lamp, mug, little radio
    at(c, R - 4 * s, base, s, () => {
      poly(c, [-30, -118, -74, 0, 46, 0, 4, -118], '#ffd89014'); oval(c, 30, -3, 25, 6, '#26333a'); line(c, [30, -4, 44, -76, 4, -128], '#33464d', 6); oval(c, 44, -76, 6, 6, '#e2b55d');
      poly(c, [8, -148, 26, -122, -30, -98, -30, -114], '#d9604c'); oval(c, -13, -107, 17, 7, '#ffeeb8', -0.4); halo(c, -14, -104, 60, '255,226,160', 0.9);
    });
    at(c, R - 72 * s, base, s, () => { oval(c, 19, -15, 9, 9, '#f1e6d6'); oval(c, 19, -15, 5, 5, '#7a4d35'); box(c, -17, -32, 34, 32, 7, '#f1e6d6'); box(c, -17, -20, 34, 5, 0, '#d9604c'); oval(c, 0, -31, 15, 4, '#5b3422'); steam(c, 0, -36, 1.1, t, '#fff3df', 0.55); });
    at(c, R - 34 * s, base + 38 * s, s, () => { box(c, -52, -30, 104, 46, 8, '#2f5f63'); oval(c, -26, -8, 15, 15, '#1d3f43'); box(c, -2, -20, 44, 32, 3, '#1d3f43'); for (let i = 0; i < 6; i += 1) { const q = 3 + Math.abs(wave(t, 1.1 + i * 0.13, i * 0.2)) * 11 * (1 - v.nap * 0.7); box(c, 2 + i * 6.4, 10 - q, 4, q, 1, '#ffc46f'); }; });
  },
  front(c, v) {
    const s = v.s; const wood = grad(c, 0, 0, v.G, 0, ['#241a19', '#4a3029', '#2b1e1c']);
    for (const x of [v.G - 12, v.X]) { c.fillStyle = wood; c.fillRect(x, 0, 12, v.H - 74 * s); c.fillStyle = '#a86f4b55'; c.fillRect(x, 0, 2, v.H - 74 * s); }
    c.fillStyle = '#33221f'; c.fillRect(0, v.H * 0.36, v.G, 9); c.fillRect(v.X, v.H * 0.36, v.G, 9); c.fillRect(0, 0, v.W, 12);
    // curtains
    for (const k of [0, 1]) at(c, k ? v.W : 0, 0, [k ? -1 : 1, 1], () => { for (let i = 0; i < 5; i += 1) { const w = 15 * s; c.fillStyle = grad(c, i * w, 0, i * w + w, 0, ['#6d2f2c', '#a14d3f', '#5a2626']); c.beginPath(); c.moveTo(i * w - 1, 0); c.lineTo(i * w + w, 0); c.quadraticCurveTo(i * w + w * (0.6 - i * 0.1), v.H * 0.4, i * w * 0.62 + w * 0.7, v.H * 0.62); c.quadraticCurveTo(i * w * 0.8 + w, v.H * 0.8, i * w * 1.05 + w, v.H - 74 * s); c.lineTo(i * w * 1.05 - 1, v.H - 74 * s); c.quadraticCurveTo(i * w * 0.8, v.H * 0.8, i * w * 0.62, v.H * 0.62); c.quadraticCurveTo(i * w, v.H * 0.4, i * w - 1, 0); c.fill(); } box(c, 0, v.H * 0.61, 58 * s, 9 * s, 4, '#e2b55d'); });
    // fairy lights
    for (let x = 0; x < v.W; x += v.G) { const n = 7; bend(c, x, 14, x + v.G / 2, 84 * s, x + v.G, 14, '#1b1513', 1.6); for (let i = 1; i < n; i += 1) { const k = i / n; const xx = x + v.G * k; const yy = 14 + 2 * k * (1 - k) * 70 * s + 5; halo(c, xx, yy, 24, '255,200,110', 0.8); oval(c, xx, yy, 3, 4, '#fff0c4'); } }
    // hanging ivy
    for (const [x, len, seed] of [[v.G * 0.62, 150, 2], [v.X + v.G * 0.36, 190, 5]]) { const r = seeded(seed); at(c, x, 0, s, () => { for (let j = -1; j <= 1; j += 1) { const l = len * (0.7 + r() * 0.5); bend(c, j * 7, 40, j * 24, 40 + l * 0.5, j * 18, 52 + l, '#2f5a45', 2); for (let i = 0; i < 9; i += 1) { const k = i / 9; leaf(c, j * 7 + j * 17 * k * 1.1, 46 + l * k, 17, 6, (i % 2 ? 0.5 : 2.5) + r() * 0.4, i % 3 ? '#3f7a59' : '#6aa577'); } } box(c, -24, 16, 48, 32, 8, '#c56a49'); box(c, -27, 14, 54, 9, 4, '#dd835c'); line(c, [-20, 14, 0, -40, 20, 14], '#2a1c1a', 1.6); }); }
  },
};

/* 2. The view from a night train at dusk. The land slides past at three speeds. */
const strip = (v, w, h, draw) => sprite(v, w, h, draw);
const slide = (c, v, s, y, t, speed) => { const x = -((t * speed) % s.w); for (let k = x; k < v.W; k += s.w) c.drawImage(s.image, k, y, s.w, s.h); };
const train = {
  id: 'train', name: 'The slow train home', dark: true, scrim: '#2b2240', finish: { dark: 0.12 },
  back(c, v) { sky(c, v, ['#28304f', '#4b4d72', '#a3687a', '#ee9b77', '#f9c58b'], v.H * 0.78); halo(c, v.W * 0.8, v.H * 0.55, 330, '255,226,170', 0.9); oval(c, v.W * 0.9, v.H * 0.5, 44, 44, '#fff0c9'); stars(c, v, 70, 5, '#ffe8d0', 0.22); },
  setup(v) {
    const W = 1600; const wavey = (base, amp, n) => (x) => base - amp * (0.6 * Math.sin((x / W) * TAU * n) + 0.4 * Math.sin((x / W) * TAU * (n * 2 + 1) + 1)); const H = v.H * 0.6;
    const land = (c, f, colors) => { c.fillStyle = grad(c, 0, H * 0.2, 0, H, colors); c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 10) c.lineTo(x, f(x)); c.lineTo(W, H); c.fill(); };
    const far = strip(v, W, H, (c) => land(c, wavey(H * 0.36, 50, 2), ['#7f5c7c', '#c17f7d']));
    const mid = strip(v, W, H, (c) => { const f = wavey(H * 0.52, 34, 3); const r = seeded(4); for (let i = 0; i < 60; i += 1) { const x = r() * (W - 60) + 30; pine(c, x, f(x) + 8, 34 + r() * 40, '#4a4562'); } land(c, f, ['#565070', '#74576f']); for (const x of [250, 780, 1250]) { const y = f(x) + 4; box(c, x, y - 20, 38, 24, 1, '#3a3650'); poly(c, [x - 6, y - 19, x + 19, y - 40, x + 44, y - 19], '#2c2a43'); box(c, x + 8, y - 12, 9, 10, 1, '#ffd27d'); box(c, x + 23, y - 12, 8, 10, 1, '#ffd27d'); } });
    const near = strip(v, W, H, (c) => { const f = wavey(H * 0.72, 16, 4); land(c, f, ['#2f3450', '#23283f']); const r = seeded(9); for (let i = 0; i < 26; i += 1) { const x = 40 + r() * (W - 90); clump(c, x, f(x) - 6, 60 + r() * 50, 40 + r() * 24, i + 3, ['#262b44', '#343a57'], 9); } for (const x of [200, 1000]) { line(c, [x, f(x) + 20, x, f(x) - 170], '#1d2138', 6); line(c, [x - 26, f(x) - 152, x + 26, f(x) - 152], '#1d2138', 5); line(c, [x - 20, f(x) - 134, x + 20, f(x) - 134], '#1d2138', 4); } });
    const cloud = sprite(v, 300, 150, (c) => puff(c, 150, 80, 260, '#f2ac8c', '#b06f82'));
    return { far, mid, near, cloud };
  },
  live(c, v, t, st) {
    for (let i = 0; i < 6; i += 1) { const x = v.W + 200 - loop(t, 190, i / 6) * (v.W + 400); alpha(c, 0.62, () => put(c, st.cloud, x, v.H * (0.13 + (i % 3) * 0.12), 0, 0.62 + (i % 2) * 0.4)); }
    slide(c, v, st.far, v.H * 0.32, t, 12); slide(c, v, st.mid, v.H * 0.36, t, 38); slide(c, v, st.near, v.H * 0.36, t, 120);
    const bob = wave(t, 1.3) * 1.2 + wave(t, 0.7) * 0.6; const s = v.s; const L = v.G * 0.48; const R = v.X + v.G * 0.52; const y = v.H - 172 * s;
    at(c, L, y + 34 * s + bob, 1.5 * s, () => buddy(c, { t, nap: v.nap, fur: '#efe7e2', light: '#fffaf4', dark: '#cbbdb7', ear: 'bunny', cover: '#c9674f', wear: '#4f8a80' }));
    at(c, R, y + 30 * s + bob, 1.45 * s, () => buddy(c, { t: t + 3, nap: v.nap, phase: 0.4, fur: '#a8754f', light: '#f0d9bd', dark: '#77492f', ear: 'flop', prop: 'paws', wear: '#e0a94f' }));
    for (const x of [v.G * 0.3, v.G * 0.7, v.X + v.G * 0.3, v.X + v.G * 0.7]) at(c, x, 96 * s, s, () => { line(c, [0, -60, 0, 24], '#d9b98f', 5); c.strokeStyle = '#f0e2cc'; c.lineWidth = 6; c.beginPath(); c.arc(0, 40, 15, 0, TAU); c.stroke(); }, wave(t, 2.6, x * 0.0004) * 0.13);
    // sun flicker from passing trees
    alpha(c, 0.05 + 0.05 * Math.max(0, wave(t, 3.1)), () => { c.fillStyle = '#ffd9a0'; c.fillRect(0, 0, v.W, v.H); });
  },
  front(c, v) {
    const s = v.s; const m = 15 * s; const y0 = 62 * s; const y1 = v.H - 150 * s;
    c.fillStyle = grad(c, 0, 0, 0, v.H, ['#1f3f3c', '#2f5a52', '#1c3734']); c.beginPath(); c.rect(0, 0, v.W, v.H);
    const holes = [[m, y0, v.G - m * 1.7, y1 - y0], [v.X + m * 0.7, y0, v.G - m * 1.7, y1 - y0], [v.G + m * 0.7, 74, v.W - 2 * v.G - m * 1.4, v.H * 0.44]];
    for (const [x, y, w, h] of holes) c.roundRect(x, y, w, h, 30 * s); c.fill('evenodd');
    for (const [x, y, w, h] of holes) { c.strokeStyle = '#d3a55c'; c.lineWidth = 5 * s; c.beginPath(); c.roundRect(x, y, w, h, 30 * s); c.stroke(); c.strokeStyle = '#00000040'; c.lineWidth = 3; c.beginPath(); c.roundRect(x + 5, y + 5, w - 10, h - 10, 27 * s); c.stroke(); alpha(c, 0.09, () => { c.save(); c.beginPath(); c.roundRect(x, y, w, h, 30 * s); c.clip(); poly(c, [x + w * 0.1, y + h, x + w * 0.62, y, x + w * 0.85, y, x + w * 0.33, y + h], '#fff'); c.restore(); }); }
    c.fillStyle = '#caa06a'; c.fillRect(0, 34 * s, v.G, 5 * s); c.fillRect(v.X, 34 * s, v.G, 5 * s);
    for (const [x, col, col2] of [[0, '#a8473d', '#7f322d'], [v.X, '#a8473d', '#7f322d']]) { box(c, x + 6 * s, y1 + 12 * s, v.G - 12 * s, 200 * s, 26 * s, grad(c, 0, y1, 0, v.H, [col, col2])); for (let i = 1; i < 5; i += 1) for (let j = 0; j < 2; j += 1) oval(c, x + (v.G * i) / 5, y1 + (52 + j * 46) * s, 4 * s, 4 * s, '#5f2522'); box(c, x + 6 * s, y1 + 12 * s, v.G - 12 * s, 11 * s, 6 * s, '#d9b06c'); }
    at(c, v.X + v.G * 0.2, y1 + 14 * s, s, () => { box(c, -22, -44, 54, 44, 6, '#c98b4f'); box(c, -22, -30, 54, 5, 0, '#8d5a30'); line(c, [-4, -44, -4, -52, 14, -52, 14, -44], '#8d5a30', 4); });
    at(c, v.G * 0.82, y1 + 14 * s, s, () => { box(c, -13, -42, 25, 42, 6, '#e9e2d4'); box(c, -13, -28, 25, 9, 0, '#4f8a80'); box(c, -9, -50, 17, 9, 3, '#33524e'); });
  },
};

/* 3. A kelp forest with a passing whale. */
const reef = {
  id: 'reef', name: 'Whale song', dark: true, scrim: '#07303c', finish: { dark: 0.42, rgb: '1,16,26' },
  back(c, v) {
    sky(c, v, ['#7fd0c6', '#2f8f99', '#13596d', '#0a3346', '#06202f']);
    soft(c, v, 10, (c) => { for (let i = 0; i < 11; i += 1) { const x = (v.W / 10) * i; poly(c, [x, -20, x + 50 + (i % 3) * 30, -20, x - 60 + (i % 2) * 60, v.H * 0.95, x - 170, v.H * 0.95], '#bff3e21c'); } });
    const r = seeded(2); soft(c, v, 1.6, (c) => { for (let i = 0; i < 26; i += 1) { const x = r() * v.W; const top = v.H * (0.1 + r() * 0.4); for (let y = v.H; y > top; y -= 16) { const q = (y - top) / v.H; leaf(c, x + Math.sin(y * 0.011 + i) * 14, y, 20 + 60 * q, 5, (y / 16) % 2 < 1 ? -0.9 : -2.2, '#0e4a5b77'); } } });
    hill(c, v, v.H * 0.9, 30, 3, '#0a3a49'); hill(c, v, v.H * 0.95, 24, 6, '#0b2c3b');
    for (const k of [0, 1]) at(c, k ? v.W : 0, v.H, [k ? -v.s : v.s, v.s], () => {
      clump(c, 60, -6, 190, 90, 5 + k, ['#0c3142', '#174b5b'], 22);
      for (const [x, h, col] of [[34, 96, '#e0705f'], [150, 70, '#ef9f5b'], [92, 54, '#d98aa0']]) for (let i = -2; i <= 2; i += 1) { bend(c, x, -30, x + i * 6, -30 - h * 0.5, x + i * 15, -30 - h * (1 - Math.abs(i) * 0.14), col, 9); oval(c, x + i * 15, -31 - h * (1 - Math.abs(i) * 0.14), 6.5, 6.5, '#ffd3b0'); }
      for (let i = 0; i < 6; i += 1) oval(c, 190 + i * 7, -20 - (i % 3) * 12, 9, 9, ['#4fa69a', '#7cc7ae'][i % 2]);
    });
  },
  setup() { const r = seeded(6); return { kelp: Array.from({ length: 9 }, (_, i) => [i < 5 ? 0 : 1, 0.05 + r() * 0.95, 0.5 + r() * 0.46, r(), r() > 0.5]), jelly: Array.from({ length: 7 }, (_, i) => [i % 2, 0.18 + r() * 0.64, r(), 0.6 + r() * 0.8]), fish: Array.from({ length: 16 }, () => [r() * 90, r() * 54, r()]), bub: Array.from({ length: 26 }, () => [r(), r(), 1.5 + r() * 4]) }; },
  live(c, v, t, st) {
    const s = v.s; const p = loop(t, 95, 0.3); const wx = v.W * 1.25 - p * v.W * 1.5; const wy = v.H * 0.24 + wave(t, 17) * 16;
    at(c, wx, wy, 1.5 * s, () => {
      const f = wave(t, 5) * 16; shape(c, 'M-150 6 C-140 -46 -40 -62 50 -40 C96 -28 130 -12 168 -10 C130 12 80 34 10 42 C-70 50 -146 46 -150 6Z', '#123f55'); shape(c, 'M-149 14 C-120 44 -60 50 6 42 C-20 30 -90 26 -149 14Z', '#9fc9c6');
      for (let i = 0; i < 6; i += 1) bend(c, -132 + i * 17, 22 + i, -110 + i * 16, 36, -84 + i * 15, 42, '#5e9a9d', 1.4);
      at(c, 160, -11, 1, () => { shape(c, 'M0 0 C22 -8 40 -30 62 -30 C54 -14 44 -4 34 2 C46 8 56 18 62 30 C40 26 20 12 0 4Z', '#123f55'); }, f * 0.013); at(c, -36, 30, 1, () => shape(c, 'M0 0 C16 18 34 44 60 56 C30 58 -4 34 -14 4Z', '#0e3347'), 0.1 + f * 0.012);
      oval(c, -108, 6, 3.6, 3.6, '#e9f7f2'); oval(c, -108, 6, 2, 2, '#0a1f2b');
    });
    at(c, v.W * 0.5 + wave(t, 60) * v.W * 0.42, v.H * 0.12 + wave(t, 21) * 26, s, () => { const d = Math.cos((t / 60) * TAU) >= 0 ? -1 : 1; for (const [x, y, k] of st.fish) at(c, x * d + wave(t, 5, k) * 5, y + wave(t, 3.4, k) * 5, [d, 1], () => { oval(c, 0, 0, 8, 3.6, '#ffce7a'); poly(c, [6, 0, 13, -4 + wave(t, 0.5, k) * 2, 13, 4 + wave(t, 0.5, k) * 2], '#f2a552'); }); });
    for (const [k, x, h, ph, deep] of st.kelp) {
      const bx = (k ? v.X : 0) + x * v.G; const n = 13; const top = v.H * h; let px = bx; let py = v.H; const col = deep ? '#1c6a57' : '#3b9468';
      for (let i = 1; i <= n; i += 1) { const q = i / n; const nx = bx + Math.sin((t / 8 + ph) * TAU - q * 3.4) * 30 * q * s; const ny = v.H - top * q; line(c, [px, py, nx, ny], col, 5.5 * s * (1.1 - q * 0.6)); const turn = Math.sin((t / 8 + ph) * TAU - q * 3.4 - 0.8) * 0.3; for (const m of [-0.95, -2.2]) leaf(c, nx, ny, 66 * s * (1.15 - q * 0.65), 6.5 * s, m + turn, deep ? '#1f6f5b' : m > -1 ? '#4a9c6b' : '#3f8c64'); px = nx; py = ny; }
    }
    for (const [k, x, ph, q] of st.jelly) {
      const y = v.H * 1.1 - loop(t, 74, ph) * v.H * 1.3; const px = (k ? v.X : 0) + v.G * x + wave(t, 13, ph) * 16; const b = wave(t, 2.8, ph);
      at(c, px, y - b * 6, q * s, () => { halo(c, 0, 0, 70, '255,170,190', 0.4); for (let i = -3; i <= 3; i += 1) bend(c, i * 6, 4, i * 6 + wave(t, 3, ph + i * 0.13) * 13, 34, i * 5 + wave(t, 3, ph + i * 0.13 + 0.2) * 10, 62 - Math.abs(i) * 6, '#ffd0d6a0', 2.2); c.fillStyle = grad(c, 0, -26, 0, 10, ['#fff0eee0', '#ff9fae9a']); c.beginPath(); c.ellipse(0, 4, 26 + b * 3, 28 - b * 3, 0, Math.PI, TAU); c.quadraticCurveTo(14, 13, 0, 7); c.quadraticCurveTo(-14, 13, -26 - b * 3, 4); c.fill(); });
    }
    for (const [x, ph, q] of st.bub) { const k = loop(t, 16 + q * 2, ph); const y = v.H * (1.05 - k * 1.1); c.strokeStyle = '#d6fff466'; c.lineWidth = 1.2; c.beginPath(); c.arc(x * v.W + Math.sin(k * 20) * 6, y, q, 0, TAU); c.stroke(); }
    // octopus reading on the sea bed
    at(c, v.X + v.G * 0.47, v.H - 26 * s, 1.35 * s, () => {
      halo(c, -34, -40, 90, '255,214,140', 0.55); const u = wave(t, 4) * 1.5; for (let i = -3; i <= 3; i += 1) bend(c, i * 9, -20, i * 17, 4, i * 19 + wave(t, 4.4, i * 0.14) * 5, -4 - Math.abs(i) * 2, i % 2 ? '#d9604c' : '#e97a5f', 10); oval(c, 0, -52 - u + v.nap * 6, 32, 36, '#e97a5f'); oval(c, -9, -70 - u, 8, 5, '#f6a688', -0.5);
      const shut = v.nap > 0.5 || loop(t, 5) > 0.965; for (const k of [-1, 1]) { if (shut) bend(c, k * 12 - 4, -42, k * 12, -38, k * 12 + 4, -42, '#43211d', 2.2); else { oval(c, k * 12, -42 - u, 5, 5.6, '#2f1a1a'); oval(c, k * 12 + 1.6, -44 - u, 1.6, 1.6, '#fff'); } oval(c, k * 20, -33 - u, 5, 3, '#ffb09a'); } bend(c, -4, -34 - u, 0, -30 - u, 4, -34 - u, '#43211d', 1.8);
      poly(c, [-30, -20, 0, -14, 0, 6, -30, 0], '#2f7f8c'); poly(c, [30, -20, 0, -14, 0, 6, 30, 0], '#2f7f8c'); poly(c, [-27, -23, 0, -17, 0, -13, -27, -19], '#fff6e4'); poly(c, [27, -23, 0, -17, 0, -13, 27, -19], '#efe4cd');
    });
  },
};

/* 4. Paper lanterns over a dark river. */
const lanterns = {
  id: 'lanterns', name: 'Lanterns on the river', dark: true, scrim: '#101b33', finish: { dark: 0.35, rgb: '4,8,20' },
  back(c, v) {
    sky(c, v, ['#0b1530', '#17294c', '#33456a', '#a56a58'], v.H * 0.66); stars(c, v, 170, 3, '#e8f0ff', 0.5);
    peaks(c, v, v.H * 0.62, v.H * 0.24, 4, '#24365a'); peaks(c, v, v.H * 0.64, v.H * 0.15, 7, '#1a2947'); hill(c, v, v.H * 0.655, 12, 5, '#111d36');
    const r = seeded(5); const w = v.H * 0.66;
    for (const x0 of [0, v.X]) for (let i = 0; i < 6; i += 1) { const x = x0 + (v.G / 6) * i + 4; const h = (24 + r() * 46) * v.s; const q = v.G / 6 - 2; box(c, x, w - h, q, h, 1, '#1b2036'); poly(c, [x - 7, w - h + 2, x + q * 0.5, w - h - 17 * v.s, x + q + 7, w - h + 2], '#2b2338'); for (let y = w - h + 9; y < w - 8; y += 13) box(c, x + 5, y, q * 0.3, 7, 1, r() > 0.3 ? '#ffc169' : '#40324a'); box(c, x + q * 0.6, w - h + 9, q * 0.25, 7, 1, '#ff9d57'); }
    c.fillStyle = grad(c, 0, w, 0, v.H, ['#6d5059', '#26365a', '#0c1630']); c.fillRect(0, w, v.W, v.H);
    for (let i = 0; i < 90; i += 1) { const y = w + 4 + r() * (v.H - w); alpha(c, 0.06 + r() * 0.12, () => box(c, r() * v.W, y, 20 + r() * 70, 1.4, 1, '#ffd6a0')); }
  },
  setup(v) {
    const lamp = (a, b) => sprite(v, 64, 84, (c) => { halo(c, 32, 40, 32, '255,170,80', 0.35); c.fillStyle = grad(c, 0, 12, 0, 66, [a, b, '#fff1c0']); c.beginPath(); c.moveTo(18, 16); c.quadraticCurveTo(32, 5, 46, 16); c.quadraticCurveTo(53, 40, 43, 64); c.lineTo(21, 64); c.quadraticCurveTo(11, 40, 18, 16); c.fill(); for (const x of [25, 32, 39]) bend(c, 32, 10, x + (x - 32) * 0.7, 36, x, 64, '#a63d2540', 1); oval(c, 32, 64, 11, 2.6, '#c2572d'); });
    const r = seeded(12); return { kinds: [lamp('#e2572f', '#ffa648'), lamp('#e98a2e', '#ffc45e'), lamp('#c93d3a', '#ff8d4d')], all: Array.from({ length: 34 }, (_, i) => { const side = i < 26; return { x: side ? (i % 2 ? 0 : v.X) + r() * v.G : v.G + r() * (v.W - 2 * v.G), z: side ? 0.35 + r() ** 1.6 : 0.2 + r() * 0.2, ph: r(), k: Math.floor(r() * 3) }; }).sort((a, b) => a.z - b.z) };
  },
  live(c, v, t, st) {
    const w = v.H * 0.66; const s = v.s;
    for (const l of st.all) {
      const k = loop(t, 120 - l.z * 42, l.ph); const y = v.H * 0.86 - k * v.H * 1.05; const x = l.x + wave(t, 11, l.ph) * 15 * l.z; const a = clamp(k * 14, 0, 1);
      alpha(c, a, () => { halo(c, x, y, 82 * l.z * s, '255,160,75', 0.6 + wave(t, 2.3, l.ph) * 0.08); put(c, st.kinds[l.k], x, y, wave(t, 7, l.ph) * 0.09, l.z * s * 1.15); });
      const ry = w + (w - y) * 0.42 + 8; if (ry < v.H && ry > w) for (let i = 0; i < 4; i += 1) alpha(c, 0.2 * a, () => box(c, x - 13 * l.z + wave(t, 2.1, i * 0.21 + l.ph) * 6, ry + i * 8, 26 * l.z, 2.4, 1, '#ffb766'));
    }
    const b = wave(t, 5.4) * 3; at(c, v.G * 0.5, v.H - 58 * s + b, 1.3 * s, () => { halo(c, 52, -62, 110, '255,180,90', 0.7); at(c, -8, 4, 0.98, () => buddy(c, { t, nap: v.nap, fur: '#e0793f', light: '#fff0de', dark: '#b85527', ear: 'fox', cover: '#33576f' })); line(c, [52, 2, 56, -84, 46, -88], '#4a2f2a', 3); put(c, st.kinds[0], 46, -62, wave(t, 4) * 0.08, 0.62); shape(c, 'M-86 -16 C-60 -2 60 -2 88 -18 C80 22 50 30 0 30 C-50 30 -78 22 -86 -16Z', '#5b352c'); shape(c, 'M-86 -16 C-60 -2 60 -2 88 -18 L86 -9 C58 7 -58 7 -84 -7Z', '#8f5640'); }, wave(t, 6.5) * 0.025);
    for (let i = 0; i < 5; i += 1) { const q = loop(t, 6, i / 5); alpha(c, (1 - q) * 0.3, () => { c.strokeStyle = '#ffd9a8'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(v.G * 0.5, v.H - 22 * s, (90 + q * 110) * s, (9 + q * 15) * s, 0, 0, TAU); c.stroke(); }); }
    at(c, v.X + v.G * 0.52, v.H - 76 * s, 1.35 * s, () => { halo(c, 0, -30, 120, '255,170,90', 0.3); buddy(c, { t: t + 5, nap: v.nap, phase: 0.3, fur: '#9a6b47', light: '#d9b48a', dark: '#6e472e', ear: 'round', cover: '#d9a441' }); });
  },
  front(c, v) {
    const s = v.s; const y = v.H - 78 * s; for (let i = 0; i < 9; i += 1) { box(c, v.X - 10, y + i * 11 * s, v.G + 20, 9.5 * s, 2, i % 2 ? '#4c3030' : '#5d3b36'); } for (const x of [v.X + 6, v.X + v.G * 0.86]) { box(c, x, y - 40 * s, 11 * s, 140 * s, 3, '#38242a'); }
    for (const [x, k] of [[0, 1], [v.W, -1]]) at(c, x, 0, [k * s, s], () => { bend(c, -10, 40, 80, 50, 175, 14, '#0d1528', 7); bend(c, 60, 47, 100, 80, 120, 116, '#0d1528', 3.5); const r = seeded(9); for (let i = 0; i < 46; i += 1) { const q = r(); leaf(c, q * 170, 44 - q * 26 + r() * 58 * (1 - Math.abs(q - 0.5)), 21, 4.5, 1.1 + r() * 0.9, i % 4 ? '#152644' : '#28436a'); } });
  },
};

/* 5. Treehouses in the canopy, with a bucket lift and a sloth. */
const canopy = {
  id: 'canopy', name: 'The treehouse', dark: true, scrim: '#12281f', finish: { dark: 0.4, rgb: '2,14,10' },
  back(c, v) {
    sky(c, v, ['#1b3f3a', '#3d6f57', '#a5a868', '#5d7f52', '#173427'], v.H); halo(c, v.W * 0.5, v.H * 0.34, 460, '255,236,160', 0.55);
    const r = seeded(7); for (let d = 0; d < 3; d += 1) soft(c, v, [4, 2, 0.6][d], (c) => { for (let i = 0; i < 15 - d * 3; i += 1) { const x = r() * v.W; const w = 9 + d * 8 + r() * 10; box(c, x, 0, w, v.H, 0, ['#6f9160aa', '#46705acc', '#27503f'][d]); } for (let i = 0; i < 13; i += 1) clump(c, (v.W / 12) * i, 20 + r() * 40 - d * 26, 230, 120, i + d * 20, [['#7ea06a88'], ['#4c7d5dcc'], ['#214a3a', '#2f6249']][d], 12); });
    const s = v.s;
    for (const k of [0, 1]) at(c, k ? v.W : 0, 0, [k ? -1 : 1, 1], () => {
      const w = 92 * s; c.fillStyle = grad(c, 0, 0, w * 1.3, 0, ['#2b1f1a', '#5a3f2e', '#3a2920']); c.beginPath(); c.moveTo(0, 0); c.lineTo(w * 0.72, 0); c.bezierCurveTo(w * 0.62, v.H * 0.4, w * 0.8, v.H * 0.7, w * 1.6, v.H); c.lineTo(0, v.H); c.fill(); const q = seeded(3 + k); for (let i = 0; i < 40; i += 1) { const x = q() * w * 0.7; const y = q() * v.H; bend(c, x, y, x + 4, y + 26, x - 2 + (y / v.H) * 9, y + 54, q() > 0.5 ? '#7a5a4055' : '#1c131088', 2); }
      line(c, [w * 0.5, v.H * 0.3, v.G * 0.86, v.H * 0.2], '#4a3427', 15 * s); line(c, [w * 0.5, v.H * 0.74, v.G * 0.8, v.H * 0.66], '#4a3427', 13 * s);
    });
  },
  setup() { const r = seeded(4); return { fly: Array.from({ length: 34 }, () => [r(), r(), r(), 5 + r() * 9]) }; },
  live(c, v, t, st) {
    const s = v.s; const yb = 118 * s;
    // rope bridge with lamps
    c.lineCap = 'round'; const sag = (x) => yb + Math.sin((x / v.W) * Math.PI) * 26 * s + wave(t, 5, x / v.W) * 1.6; for (const o of [0, -34 * s]) { c.strokeStyle = '#3b2a20'; c.lineWidth = o ? 2.4 : 4; c.beginPath(); for (let x = 0; x <= v.W; x += 30) c.lineTo(x, sag(x) + o); c.stroke(); } c.strokeStyle = '#4b3527'; c.lineWidth = 2; c.beginPath(); for (let x = 10; x < v.W; x += 30) { c.moveTo(x, sag(x)); c.lineTo(x, sag(x) - 34 * s); } c.stroke();
    for (let i = 0; i < 9; i += 1) { const x = (v.W / 9) * (i + 0.5); const y = sag(x) + 16 * s; halo(c, x, y, 46 * s, '255,205,110', 0.7 + wave(t, 3, i * 0.3) * 0.12); oval(c, x + wave(t, 4, i * 0.2) * 1.5, y, 5 * s, 6.5 * s, '#ffeab0'); }
    house(c, v.G * 0.6, v.H * 0.44, s * 1.05, t, '#b8674a', '#7c3f34'); house(c, v.X + v.G * 0.42, v.H * 0.4, s, t + 2, '#4f7f79', '#335a58');
    // bucket lift
    const p = loop(t, 34); const up = p < 0.5 ? clamp(p * 2.6, 0, 1) : 1 - clamp((p - 0.5) * 2.6, 0, 1); const x = v.G * 0.9; const y = v.H * 0.84 - up * v.H * 0.33; line(c, [x, v.H * 0.4, x, y - 30 * s], '#d8c194', 2); at(c, x, y, s, () => { bend(c, -13, -17, 0, -34, 13, -17, '#d8c194', 2.4); oval(c, -4, -21, 7, 7, '#d9553f'); oval(c, 6, -21, 7, 7, '#eab04c'); poly(c, [-16, -18, 16, -18, 12, 8, -12, 8], '#8d5f3c'); line(c, [-15, -9, 15, -9], '#5f3d27', 2.4); }, wave(t, 2.8) * 0.06);
    // sloth in a hammock
    const h = wave(t, 5) * 0.05; at(c, v.X + v.G * 0.44, v.H * 0.68, 1.15 * s, () => { line(c, [-90, -34, -58, 4], '#d8c194', 2); line(c, [90, -34, 58, 4], '#d8c194', 2); oval(c, -4, 0, 40, 19, '#8c7560'); oval(c, -34, -13, 20, 18, '#a78d72'); oval(c, -36, -11, 14, 12, '#e6d3b4'); bend(c, -46, -13, -42, -9, -39, -13, '#3d2c24', 4); bend(c, -33, -13, -30, -9, -26, -13, '#3d2c24', 4); oval(c, -36, -8, 3, 2.2, '#3d2c24'); bend(c, -40, -3, -36, 0, -32, -3, '#3d2c24', 1.4); poly(c, [-12, -34, 14, -42, 20, -20, -6, -12], '#d9553f'); bend(c, 0, -4, 12, -14, 10, -24, '#8c7560', 9); shape(c, 'M-62 0 C-40 34 44 34 62 0 C40 14 -40 14 -62 0Z', '#e2b25a'); for (let i = -2; i <= 2; i += 1) bend(c, i * 20, 8, i * 21, 17, i * 17, 24, '#b9683d', 3); }, h);
    at(c, v.G * 0.5, v.H - 12 * s, 1.4 * s, () => { halo(c, 44, -46, 90, '255,200,110', 0.7); buddy(c, { t, nap: v.nap, fur: '#8d8378', light: '#efe9de', dark: '#4d463f', ear: 'round', cover: '#4b8b6d', mask: (k) => { oval(k, -12, 0, 11, 7, '#4d463f', 0.25); oval(k, 12, 0, 11, 7, '#4d463f', -0.25); oval(k, -11, -1, 6, 6.4, '#efe9de'); oval(k, 11, -1, 6, 6.4, '#efe9de'); } }); box(c, 36, -42, 16, 24, 4, '#ffe7a6'); box(c, 33, -46, 22, 5, 2, '#33241c'); box(c, 33, -19, 22, 5, 2, '#33241c'); });
    for (const [a, b, ph, q] of st.fly) { const xx = a * v.W + wave(t, q, ph) * 30; const yy = v.H * (0.2 + b * 0.76) + wave(t, q * 0.7, ph + 0.3) * 24; const g = Math.max(0, wave(t, 3.4, ph)); halo(c, xx, yy, 13, '225,255,140', g * 0.9); alpha(c, g, () => oval(c, xx, yy, 1.8, 1.8, '#fbffd8')); }
  },
  front(c, v) {
    const s = v.s; for (const k of [0, 1]) at(c, k ? v.W : 0, 0, [k ? -s : s, s], () => { clump(c, 60, 0, 250, 110, 31 + k, ['#0f2b20', '#1c4633', '#2f6a49'], 26); const r = seeded(8 + k); for (let i = 0; i < 9; i += 1) { const x = r() * 160; const l = 40 + r() * 110; bend(c, x, 30, x + 8, 30 + l * 0.6, x, 40 + l, '#2f6a49', 2); for (let j = 0; j < 5; j += 1) leaf(c, x + 3, 44 + (l * j) / 5, 11, 4, j % 2 ? 0.4 : 2.7, '#4d8a5f'); } });
    for (const k of [0, 1]) at(c, k ? v.W : 0, v.H, [k ? -s : s, s], () => { const r = seeded(15 + k); for (let i = 0; i < 15; i += 1) { const x = r() * 70 - 8 + (i % 3) * 5; leaf(c, x, 14, 58 + r() * 62, 8, -1.57 + (r() - 0.45) * 1.7, ['#143a2a', '#22573d', '#37784f'][i % 3], '#0d2a1e'); } });
  },
};
function house(c, x, y, s, t, wall, roof) {
  at(c, x, y, s, () => {
    line(c, [-54, 44, -30, 92], '#3b2a20', 6); line(c, [54, 44, 30, 92], '#3b2a20', 6); box(c, -72, 38, 144, 10, 3, '#6b4a34'); for (let i = -4; i <= 4; i += 1) line(c, [i * 17, 38, i * 17, 18], '#8d6546', 3); line(c, [-70, 18, 70, 18], '#8d6546', 3.4);
    box(c, -44, -34, 88, 72, 4, wall); for (let i = 0; i < 6; i += 1) line(c, [-43, -22 + i * 12, 43, -22 + i * 12], '#00000022', 1.5); poly(c, [-60, -30, 0, -84, 60, -30], roof); poly(c, [-60, -30, 0, -84, 0, -74, -48, -30], '#ffffff1c'); box(c, 20, -78, 11, 30, 1, '#4b352c');
    halo(c, -14, 0, 70, '255,206,120', 0.5); oval(c, -14, -2, 18, 18, '#4b352c'); oval(c, -14, -2, 14.5, 14.5, '#ffdf94'); line(c, [-14, -16, -14, 12], '#4b352c', 2.2); line(c, [-28, -2, 0, -2], '#4b352c', 2.2); box(c, 12, -8, 23, 46, 11, '#4b352c'); oval(c, 30, 18, 2, 2, '#ffdf94');
    const q = loop(t, 15); if (q > 0.35 && q < 0.8) { const k = bump(q, 0.35, 0.8) > 0.25 ? 0 : 4; oval(c, -14, 3 + k, 8, 7, '#5b4536'); poly(c, [-21, 1 + k, -19, -8 + k, -14, -2 + k], '#5b4536'); poly(c, [-7, 1 + k, -9, -8 + k, -14, -2 + k], '#5b4536'); }
    steam(c, 26, -84, 1.1, t, '#e9efe2', 0.35);
  });
}
export default [rain, train, reef, lanterns, canopy];
