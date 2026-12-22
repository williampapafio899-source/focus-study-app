// Plays a lesson: Pip talks while each picture draws itself in step with the words.
import { createPip } from './mascot.js';
import { icon } from './icons.js';

const SVG = 'http://www.w3.org/2000/svg';
const WORDS_A_SECOND = 2.5;

function make(doc, tag, className, text) { const el = doc.createElement(tag); if (className) el.className = className; if (text !== undefined) el.textContent = text; return el; }

// Builds one picture and lists its parts in the order they should appear.
export function drawVisual(doc, visual) {
  const el = make(doc, 'div', `visual visual-${visual.kind}`); const parts = [];
  const add = (parent, child) => { child.classList.add('part'); parent.append(child); parts.push(child); return child; };
  if (visual.kind === 'idea') add(el, make(doc, 'p', '', visual.text));
  if (visual.kind === 'points') visual.items.forEach((item) => add(el, make(doc, 'p', '', item)));
  if (visual.kind === 'flow') visual.items.forEach((item) => add(el, make(doc, 'p', '', item)));
  if (visual.kind === 'compare') for (const side of [visual.left, visual.right]) { const column = add(el, make(doc, 'div', 'column')); column.append(make(doc, 'h4', '', side.title)); side.items.forEach((item) => add(column, make(doc, 'p', '', item))); }
  if (visual.kind === 'formula') { add(el, make(doc, 'p', 'formula-text', visual.text)); const meanings = make(doc, 'dl'); el.append(meanings); visual.parts.forEach(({ label, meaning }) => { const row = add(meanings, make(doc, 'div')); row.append(make(doc, 'dt', '', label), make(doc, 'dd', '', meaning)); }); }
  if (visual.kind === 'bars') { const most = Math.max(...visual.items.map((b) => b.value)) || 1; visual.items.forEach((b) => { const column = add(el, make(doc, 'div', 'bar')); column.append(make(doc, 'strong', '', `${b.value.toLocaleString()}${visual.unit ? ` ${visual.unit}` : ''}`)); const block = make(doc, 'i'); block.style.height = `${Math.max(3, (b.value / most) * 100)}%`; const room = make(doc, 'div', 'bar-room'); room.append(block); column.append(room, make(doc, 'span', '', b.label)); }); }
  if (visual.kind === 'cycle') {
    const ring = doc.createElementNS(SVG, 'svg'); ring.setAttribute('viewBox', '0 0 100 100'); const circle = doc.createElementNS(SVG, 'circle'); for (const [k, v] of Object.entries({ cx: 50, cy: 50, r: 34, pathLength: 100 })) circle.setAttribute(k, v); ring.append(circle); el.append(ring);
    visual.items.forEach((item, i) => { const angle = (i / visual.items.length) * Math.PI * 2 - Math.PI / 2; const p = add(el, make(doc, 'p', '', item)); p.style.left = `${50 + Math.cos(angle) * 34}%`; p.style.top = `${50 + Math.sin(angle) * 34}%`; });
  }
  return { el, parts };
}

export function createLessonPlayer({ doc, speaker, onToggle = () => {} }) {
  const $ = (id) => doc.getElementById(id); const dialog = $('lesson'); const stage = $('lesson-stage'); const words = $('lesson-words');
  const pip = createPip($('lesson-pip'), { whole: true }); $('lesson-pip').dataset.size = 150;
  let scenes = []; let complete = false; let index = 0; let playing = false; let picture; let clock; let from = 0; let reached = 0;
  const buttons = { back: $('lesson-back'), play: $('lesson-play'), next: $('lesson-next') };
  buttons.back.append(icon(doc, 'skip-back')); buttons.next.append(icon(doc, 'skip-forward')); $('lesson-close').append(icon(doc, 'x'));

  function controls() {
    buttons.play.replaceChildren(icon(doc, playing ? 'pause' : 'play')); buttons.play.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    buttons.back.disabled = index === 0; buttons.next.disabled = index >= scenes.length - 1;
    $('lesson-dots').replaceChildren(...scenes.map((scene, i) => { const dot = make(doc, 'button', i === index ? 'here' : i < index ? 'seen' : ''); dot.type = 'button'; dot.setAttribute('aria-label', `Go to ${scene.heading}`); dot.addEventListener('click', () => go(i, playing)); return dot; }), ...(complete ? [] : [make(doc, 'i')]));
  }
  function reveal(progress) { picture.parts.forEach((part, i) => part.classList.toggle('on', progress >= (i / picture.parts.length) * 0.82)); }
  function hush() { clearInterval(clock); clock = undefined; speaker.stop(); pip.move(false); }
  function show() {
    const scene = scenes[index]; picture = drawVisual(doc, scene.visual); const heading = make(doc, 'h3', '', scene.heading); heading.id = 'lesson-heading';
    stage.replaceChildren(heading, picture.el); words.textContent = scene.narration; from = 0; reached = 0; requestAnimationFrame(() => reveal(0)); controls();
  }
  function speak() {
    const scene = scenes[index]; const text = scene.narration.slice(from); const start = performance.now(); const seconds = text.split(/\s+/).length / WORDS_A_SECOND; let heard = false;
    playing = true; pip.move(true); controls();
    const at = (chars) => { reached = Math.max(reached, chars); reveal(reached / scene.narration.length); };
    clearInterval(clock); clock = setInterval(() => { if (!heard) at(from + Math.min(1, (performance.now() - start) / 1000 / seconds) * text.length * 0.98); }, 250);
    speaker.say(text, { onBoundary: (char) => { heard = true; at(from + char); }, onEnd: () => { clearInterval(clock); reveal(1); after(); } });
  }
  function after() {
    if (index < scenes.length - 1) { clock = setTimeout(() => go(index + 1, true), 700); return; }
    pip.move(false); if (complete) { playing = false; from = 0; reached = 0; controls(); } else words.textContent = 'The next part is almost ready.';
  }
  function go(to, play) { hush(); index = to; show(); if (play) speak(); else { playing = false; reveal(1); controls(); } }
  function toggle() { if (playing) { from = scenes[index].narration.lastIndexOf(' ', Math.max(0, reached)) + 1; playing = false; hush(); controls(); } else { if (from === 0) reached = 0; speak(); } }

  buttons.play.addEventListener('click', toggle);
  buttons.back.addEventListener('click', () => go(index - 1, playing)); buttons.next.addEventListener('click', () => go(index + 1, playing));
  $('lesson-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { playing = false; hush(); onToggle(false); });
  dialog.addEventListener('keydown', (event) => { if (event.key === ' ' && event.target.tagName !== 'BUTTON') { event.preventDefault(); toggle(); } if (event.key === 'ArrowRight' && !buttons.next.disabled) go(index + 1, playing); if (event.key === 'ArrowLeft' && !buttons.back.disabled) go(index - 1, playing); });

  return {
    get open() { return dialog.open; },
    play(lesson) { scenes = lesson.scenes; complete = lesson.complete; $('lesson-title').textContent = lesson.title; if (!dialog.open) dialog.showModal(); onToggle(true); buttons.play.focus(); go(0, true); },
    // More scenes arrived. If the lesson was waiting for them, it carries on by itself.
    update(lesson) { if (!dialog.open || lesson.scenes !== scenes) return; const wasWaiting = playing && !speaker.talking && !clock; complete = lesson.complete; controls(); if (wasWaiting || words.textContent.startsWith('The next part')) after(); },
    close() { if (dialog.open) dialog.close(); },
  };
}
