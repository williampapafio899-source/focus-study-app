// Study friends who read alongside the learner. Decorative only.
import { DRIFT, LEFT_BOTTOM, LEFT_FRIENDS, LEFT_MID, LEFT_TOP, RIGHT_BOTTOM, RIGHT_FRIENDS, RIGHT_MID, RIGHT_TOP } from './scene-art.js';

const KEY = 'focus.cat';
const MESSAGES = ['Nice and steady.', 'One page at a time.', 'You’re doing well.', 'Breathe. Keep going.', 'We’re right here with you.'];
const ENCOURAGE_SECONDS = 300;
const SHOW_MS = 8000;
const ACTIONS = { cat: ['look', 'stretch', 'yawn', 'wave'], bunny: ['think', 'hop', 'look', 'wave'] };
const ACTION_MS = 3000;

function dropStale(animations) {
  const seen = new Map();
  for (const a of animations.toReversed()) {
    const { target } = a.effect;
    const names = seen.get(target) ?? seen.set(target, new Set()).get(target);
    const applies = getComputedStyle(target).animationName.split(', ').includes(a.animationName);
    if (!applies || names.has(a.animationName)) a.cancel();
    names.add(a.animationName);
  }
}

// Drawing the scene at full frame rate is costly on laptops that also run face detection.
// Slow movement looks the same at 20 frames a second, so the drawings are stepped by hand.
// The drifting snow is left alone: the graphics card moves it almost for free.
function capFrameRate(doc, fps = 20) {
  let ticks = 0;
  let last = performance.now();
  setInterval(() => {
    const now = performance.now();
    const elapsed = Math.min(now - last, 200);
    last = now;
    if (doc.hidden) return;
    const scene = doc.getAnimations().filter((a) => a.animationName && a.effect.target.closest('.friends, .side-scene svg'));
    // The browser keeps a hand-stepped animation alive after its style is gone, so once a second
    // cancel any that no longer apply, or that were replaced when the scene was hidden and shown.
    if (ticks % fps === 0) dropStale(scene);
    ticks += 1;
    for (const a of scene) {
      if (a.playState === 'running') a.pause();
      else if (a.playState !== 'paused') continue;
      else if (!a.effect.target.closest('.side-scene')) a.currentTime += elapsed;
      else if (ticks % 2) a.currentTime += elapsed * 2; // the scenery is slower, so half the frames will do
    }
  }, 1000 / fps);
}

export function mountScene(doc) {
  for (const [side, top, mid, bottom] of [['left', LEFT_TOP, LEFT_MID, LEFT_BOTTOM], ['right', RIGHT_TOP, RIGHT_MID, RIGHT_BOTTOM]]) {
    const node = doc.createElement('div');
    node.className = `side-scene ${side}`;
    node.setAttribute('aria-hidden', 'true');
    node.innerHTML = `<div class="drift">${DRIFT}</div>${top.replace('<svg', '<svg class="top"')}${mid.replace('<svg', '<svg class="mid"')}${bottom.replace('<svg', '<svg class="bottom"')}`;
    doc.body.prepend(node);
  }
  doc.getElementById('friends-left').insertAdjacentHTML('afterbegin', LEFT_FRIENDS);
  doc.getElementById('friends-right').innerHTML = RIGHT_FRIENDS;
  capFrameRate(doc);
  return { cat: doc.getElementById('friend-cat'), bunny: doc.getElementById('friend-bunny') };
}

export function createCompanion({ root, actors, bubble, toggle, storage, date = new Date(), random = Math.random }) {
  let lastSlot = 0;
  let nextMessage = 0;
  let nextActionIn = 5;
  let bubbleTimeout;

  root.classList.toggle('festive', date.getMonth() === 11);

  function apply() {
    const off = storage.getItem(KEY) === 'off';
    root.classList.toggle('scene-off', off);
    toggle.textContent = off ? 'Show scene' : 'Hide scene';
  }

  function act(name, action) {
    actors[name].classList.add(`act-${action}`);
    setTimeout(() => actors[name].classList.remove(`act-${action}`), ACTION_MS);
  }

  function say(message) {
    bubble.textContent = message;
    bubble.classList.add('visible');
    clearTimeout(bubbleTimeout);
    bubbleTimeout = setTimeout(() => bubble.classList.remove('visible'), SHOW_MS);
  }

  toggle.addEventListener('click', () => {
    storage.setItem(KEY, storage.getItem(KEY) === 'off' ? 'on' : 'off');
    apply();
  });
  apply();

  return {
    start() { lastSlot = 0; nextActionIn = 5; root.classList.remove('scene-nap'); say('Let’s study together.'); act('cat', 'wave'); act('bunny', 'wave'); },
    // Called once a second. The friends nap while the timer is paused and wake when it resumes.
    progress(focusedSeconds, paused = false) {
      root.classList.toggle('scene-nap', paused);
      if (paused) return;
      const slot = Math.floor(focusedSeconds / ENCOURAGE_SECONDS);
      if (slot > lastSlot) {
        lastSlot = slot; nextActionIn = 8;
        say(MESSAGES[nextMessage++ % MESSAGES.length]); act('cat', 'wave');
        return;
      }
      nextActionIn -= 1;
      if (nextActionIn > 0) return;
      const name = random() < 0.5 ? 'cat' : 'bunny';
      act(name, ACTIONS[name][Math.floor(random() * ACTIONS[name].length)]);
      nextActionIn = 6 + Math.floor(random() * 7);
    },
    reset() { storage.removeItem(KEY); apply(); },
  };
}
