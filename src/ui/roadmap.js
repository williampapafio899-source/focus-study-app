// Draws a roadmap as a winding path. Finished stretches are solid, and Pip waits at the next step.
import { drawPip } from './mascot.js';
import { icon } from './icons.js';

const BENDS = [26, 46, 30, 18, 38, 50, 28, 20, 42, 26];
const SVG = 'http://www.w3.org/2000/svg';

export function trail(points) {
  return points.map(([x, y], i) => { if (!i) return `M${x} ${y}`; const [px, py] = points[i - 1]; const bow = (y - py) * 0.5; return `C${px} ${py + bow} ${x} ${y - bow} ${x} ${y}`; }).join(' ');
}

export function createRoadmap(doc, roadmap, onChange) {
  const done = new Set(); const el = doc.createElement('section'); el.className = 'roadmap'; el.setAttribute('aria-label', `Roadmap: ${roadmap.title}`);
  const title = doc.createElement('h3'); title.textContent = roadmap.title; const count = doc.createElement('p'); count.className = 'roadmap-count';
  const list = doc.createElement('ol'); const svg = doc.createElementNS(SVG, 'svg'); svg.setAttribute('aria-hidden', 'true');
  const ahead = doc.createElementNS(SVG, 'path'); ahead.classList.add('ahead'); const behind = doc.createElementNS(SVG, 'path'); behind.classList.add('behind'); svg.append(ahead, behind);
  const pip = doc.createElement('canvas'); pip.className = 'roadmap-pip'; pip.setAttribute('aria-hidden', 'true');
  const rows = roadmap.steps.map((step, i) => {
    const li = doc.createElement('li'); const button = doc.createElement('button'); button.type = 'button'; button.style.setProperty('--x', `${BENDS[i % BENDS.length]}px`);
    const node = doc.createElement('span'); node.className = 'roadmap-node'; node.append(icon(doc, 'check'));
    const text = doc.createElement('span'); text.className = 'roadmap-text';
    const name = doc.createElement('strong'); name.textContent = step.title; const detail = doc.createElement('span'); detail.textContent = step.detail; const time = doc.createElement('small'); time.textContent = `${step.minutes} min`;
    text.append(name, detail, time); button.append(node, text); li.append(button); list.append(li);
    button.addEventListener('click', () => { if (done.has(i)) done.delete(i); else done.add(i); update(); });
    return { button, node };
  });
  list.append(pip); el.append(title, count, svg, list);

  function place() {
    const box = el.getBoundingClientRect(); if (!box.width) return;
    const points = rows.map(({ node }) => { const r = node.getBoundingClientRect(); return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2]; });
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    const next = rows.findIndex((_row, i) => !done.has(i)); const reach = next < 0 ? rows.length : next + 1;
    ahead.setAttribute('d', trail(points)); behind.setAttribute('d', reach > 1 ? trail(points.slice(0, reach)) : '');
    const listBox = list.getBoundingClientRect(); const stop = points[next < 0 ? rows.length - 1 : next];
    pip.style.transform = `translate(${stop[0] - (listBox.left - box.left) - 21}px, ${stop[1] - (listBox.top - box.top) - 21}px)`; drawPip(pip, { nap: 0 });
  }
  function update() {
    const next = rows.findIndex((_row, i) => !done.has(i));
    rows.forEach(({ button }, i) => { button.setAttribute('aria-pressed', String(done.has(i))); button.classList.toggle('next', i === next); });
    const left = roadmap.steps.reduce((sum, step, i) => sum + (done.has(i) ? 0 : step.minutes), 0);
    count.textContent = done.size === rows.length ? 'All steps done. Well done!' : `${done.size} of ${rows.length} done, about ${left} min left`;
    place(); onChange?.([...done], next < 0 ? null : roadmap.steps[next].title);
  }
  new ResizeObserver(place).observe(el); update();
  return { el, done: () => [...done] };
}
