// Plays a lesson like a short film: a painted or living backdrop with a slow camera, words that rise in, pictures
// that build in step with the voice, and captions that follow each spoken word.
import { createPip } from './mascot.js';
import { icon } from './icons.js';

const SVG = 'http://www.w3.org/2000/svg';
const WORDS_A_SECOND = 2.5;
const FRAMES_A_SECOND = 14;
const LONGEST_INTRO = 9000;
const SHORTEST_INTRO = 2200;

function make(doc, tag, className, text) { const el = doc.createElement(tag); if (className) el.className = className; if (text !== undefined) el.textContent = text; return el; }

// Splits text into words that rise in one after another.
function rising(doc, tag, className, text) {
  const el = make(doc, tag, className); el.setAttribute('aria-label', text);
  text.split(/\s+/).forEach((word, i) => { const outer = make(doc, 'span', 'rise'); outer.setAttribute('aria-hidden', 'true'); const inner = make(doc, 'span', '', word); inner.style.setProperty('--i', i); outer.append(inner); el.append(outer, ' '); });
  return el;
}

// Builds one picture and lists its parts in the order they should appear.
export function drawVisual(doc, visual) {
  const el = make(doc, 'div', `visual visual-${visual.kind}`); const parts = [];
  const add = (parent, child) => { child.classList.add('part'); child.style.setProperty('--n', parts.length); parent.append(child); parts.push(child); return child; };
  if (visual.kind === 'picture' && visual.text) add(el, rising(doc, 'p', '', visual.text));
  if (visual.kind === 'idea') add(el, rising(doc, 'p', '', visual.text));
  if (visual.kind === 'points') visual.items.forEach((item) => add(el, make(doc, 'p', 'glass', item)));
  if (visual.kind === 'flow') visual.items.forEach((item) => add(el, make(doc, 'p', 'glass', item)));
  if (visual.kind === 'compare') for (const side of [visual.left, visual.right]) { const column = add(el, make(doc, 'div', 'column glass')); column.append(make(doc, 'h4', '', side.title)); side.items.forEach((item) => add(column, make(doc, 'p', '', item))); }
  if (visual.kind === 'formula') { add(el, make(doc, 'p', 'formula-text glass', visual.text)); const meanings = make(doc, 'dl'); el.append(meanings); visual.parts.forEach(({ label, meaning }) => { const row = add(meanings, make(doc, 'div', 'glass')); row.append(make(doc, 'dt', '', label), make(doc, 'dd', '', meaning)); }); }
  if (visual.kind === 'bars') { el.classList.add('glass'); const most = Math.max(...visual.items.map((b) => b.value)) || 1; visual.items.forEach((b) => { const column = add(el, make(doc, 'div', 'bar')); column.append(make(doc, 'strong', '', `${b.value.toLocaleString()}${visual.unit ? ` ${visual.unit}` : ''}`)); const block = make(doc, 'i'); block.style.height = `${Math.max(3, (b.value / most) * 100)}%`; const room = make(doc, 'div', 'bar-room'); room.append(block); column.append(room, make(doc, 'span', '', b.label)); }); }
  if (visual.kind === 'cycle') {
    const ring = doc.createElementNS(SVG, 'svg'); ring.setAttribute('viewBox', '0 0 190 100');
    for (const name of ['track', 'runner']) { const loop = doc.createElementNS(SVG, 'ellipse'); for (const [k, v] of Object.entries({ cx: 95, cy: 50, rx: 66, ry: 35, pathLength: 100, class: name })) loop.setAttribute(k, v); ring.append(loop); } el.append(ring);
    visual.items.forEach((item, i) => { const angle = (i / visual.items.length) * Math.PI * 2 - Math.PI / 2; const p = add(el, make(doc, 'p', 'glass', item)); p.style.left = `${50 + Math.cos(angle) * 34.7}%`; p.style.top = `${50 + Math.sin(angle) * 35}%`; });
  }
  return { el, parts };
}

// Cuts narration into captions of one sentence, with the place of every word in the whole text.
export function captions(text) {
  const lines = []; let line = [];
  for (const match of text.matchAll(/\S+/g)) { line.push({ word: match[0], at: match.index }); if (/[.!?]["')\]]*$/.test(match[0]) || line.length >= 18) { lines.push(line); line = []; } }
  if (line.length) lines.push(line); return lines;
}

export function createLessonPlayer({ doc, speaker, scenery, onToggle = () => {} }) {
  const $ = (id) => doc.getElementById(id); const dialog = $('lesson'); const stage = $('lesson-stage'); const words = $('lesson-words'); const film = $('lesson-film');
  const still = matchMedia('(prefers-reduced-motion: reduce)'); const pip = createPip($('lesson-pip'));
  let lesson; let index = -1; let playing = false; let waiting = false; let ended = false; let picture; let clock; let next; let intro; let from = 0; let reached = 0; let lines = []; let line = -1; let backdrop; let time = 0;
  const buttons = { back: $('lesson-back'), play: $('lesson-play'), next: $('lesson-next') };
  buttons.back.append(icon(doc, 'skip-back')); buttons.next.append(icon(doc, 'skip-forward')); $('lesson-close').append(icon(doc, 'x'));

  function controls() {
    buttons.play.replaceChildren(icon(doc, playing ? 'pause' : 'play')); buttons.play.setAttribute('aria-label', playing ? 'Pause' : ended ? 'Play again' : 'Play');
    buttons.back.disabled = index <= 0; buttons.next.disabled = index >= lesson.scenes.length - 1; dialog.classList.toggle('held', !playing);
    $('lesson-dots').replaceChildren(...lesson.scenes.map((scene, i) => { const dot = make(doc, 'button', i === index ? 'here' : i < index ? 'seen' : ''); dot.type = 'button'; dot.setAttribute('aria-label', `Go to ${scene.heading}`); dot.addEventListener('click', () => go(i, true)); return dot; }), ...(lesson.complete ? [] : [make(doc, 'i')]));
  }

  // --- Backdrop
  function shoot(i, image) {
    const layer = make(doc, 'div', `shot move-${i % 4}`); let draw;
    if (image) { const img = make(doc, 'img'); img.alt = ''; img.src = image; layer.append(img); } else draw = scenery(i, layer);
    dialog.classList.toggle('painted', Boolean(image)); if (image) pip.draw();
    const old = [...film.children]; film.append(layer); backdrop = { i, image: Boolean(image), draw }; draw?.(time); requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('on')));
    setTimeout(() => old.forEach((el) => el.remove()), still.matches ? 0 : 1300);
  }
  function roll() { clearInterval(next?.film); if (still.matches) return; next = { film: setInterval(() => { if (!playing || doc.hidden || !backdrop?.draw) return; time += 1 / FRAMES_A_SECOND; backdrop.draw(time); }, 1000 / FRAMES_A_SECOND) }; }

  // --- Words and pictures
  function reveal(progress) {
    let latest = -1; picture.parts.forEach((part, i) => { const on = progress >= (i / picture.parts.length) * 0.82; part.classList.toggle('on', on); if (on) latest = i; });
    picture.parts.forEach((part, i) => part.classList.toggle('now', i === latest && progress < 0.99));
  }
  function caption(chars) {
    let want = lines.findLastIndex((l) => l[0].at <= chars); if (want < 0) want = 0;
    if (want !== line) { line = want; words.replaceChildren(...lines[line].flatMap(({ word }) => [make(doc, 'span', '', word), ' '])); }
    [...words.children].forEach((span, i) => span.classList.toggle('said', lines[line][i].at <= chars));
  }
  function at(chars) { reached = Math.max(reached, chars); reveal(reached / lesson.scenes[index].narration.length); caption(reached); }
  function hush() { clearInterval(clock); clearTimeout(clock); clearTimeout(intro); clock = undefined; speaker.stop(); pip.move(false); }
  function show() {
    const scene = lesson.scenes[index]; picture = drawVisual(doc, scene.visual); const heading = rising(doc, 'h3', '', scene.heading); heading.classList.add('on');
    stage.className = `lesson-stage kind-${scene.visual.kind}`; stage.replaceChildren(heading, picture.el); lines = captions(scene.narration); line = -1; from = 0; reached = 0; waiting = false; ended = false; shoot(index, scene.image); requestAnimationFrame(() => at(0)); controls();
  }
  function speak() {
    const scene = lesson.scenes[index]; const text = scene.narration.slice(from); const seconds = text.split(/\s+/).length / WORDS_A_SECOND; const start = performance.now(); let heard = false;
    playing = true; pip.move(true); controls(); if (lesson.scenes[index + 1]) speaker.prepare(lesson.scenes[index + 1].narration);
    clearInterval(clock); clock = setInterval(() => { if (!heard && !speaker.loading) at(from + Math.min(1, (performance.now() - start) / 1000 / seconds) * text.length * 0.98); }, 250);
    speaker.say(text, { onBoundary: (char) => { heard = true; at(from + char); }, onEnd: () => { clearInterval(clock); clock = undefined; at(scene.narration.length); after(); } });
  }
  function after() {
    if (index < lesson.scenes.length - 1) { clock = setTimeout(() => go(index + 1, true), 900); return; }
    pip.move(false); if (lesson.complete) { playing = false; ended = true; controls(); } else { waiting = true; words.textContent = 'The next part is almost ready.'; line = -1; }
  }
  function go(to, play) { hush(); index = to; show(); if (play) speak(); else { playing = false; reveal(1); controls(); } }
  function toggle() {
    if (index < 0) { begin(); return; } if (ended) { go(0, true); return; }
    if (playing) { playing = false; if (!speaker.hold(true)) { from = lesson.scenes[index].narration.lastIndexOf(' ', Math.max(0, reached)) + 1; hush(); } pip.move(false); controls(); }
    else { playing = true; if (speaker.hold(false)) { pip.move(true); controls(); } else speak(); }
  }

  // --- Opening title, which also gives the first painting time to arrive
  function begin() { clearTimeout(intro); if (index < 0 && dialog.open) go(0, true); }
  function open(next) {
    hush(); lesson = next; index = -1; time = 0; playing = true; ended = false; waiting = false; $('lesson-title').textContent = lesson.title; if (!dialog.open) dialog.showModal(); onToggle(true); film.replaceChildren(); shoot(0); roll();
    const title = rising(doc, 'h3', 'lesson-opening', lesson.title); title.classList.add('on'); stage.className = 'lesson-stage kind-title'; stage.replaceChildren(title); words.textContent = ''; controls(); buttons.play.focus(); speaker.prepare(lesson.scenes[0].narration);
    const opened = performance.now(); const ready = () => { const passed = performance.now() - opened; if (passed >= LONGEST_INTRO || (passed >= SHORTEST_INTRO && (!lesson.art || lesson.scenes[0].image !== undefined))) begin(); else intro = setTimeout(ready, 200); }; intro = setTimeout(ready, SHORTEST_INTRO);
  }

  buttons.play.addEventListener('click', toggle); buttons.back.addEventListener('click', () => go(index - 1, true)); buttons.next.addEventListener('click', () => go(index + 1, true));
  $('lesson-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { playing = false; hush(); clearInterval(next?.film); film.replaceChildren(); stage.replaceChildren(); onToggle(false); });
  dialog.addEventListener('keydown', (event) => { if (event.key === ' ' && event.target.tagName !== 'BUTTON') { event.preventDefault(); toggle(); } if (event.key === 'ArrowRight' && !buttons.next.disabled) go(index + 1, true); if (event.key === 'ArrowLeft' && !buttons.back.disabled) go(index - 1, true); });

  return {
    get open() { return dialog.open; },
    play: open,
    // More of the lesson arrived: a scene, a painting, or the end.
    update(changed) {
      if (!dialog.open || changed !== lesson) return; if (index < 0) { controls(); return; }
      const image = lesson.scenes[index].image; if (image && !backdrop.image) shoot(index, image);
      const fresh = lesson.scenes[index + 1]; if (fresh && playing) speaker.prepare(fresh.narration);
      controls(); if (waiting) { waiting = false; after(); }
    },
    close() { if (dialog.open) dialog.close(); },
  };
}
