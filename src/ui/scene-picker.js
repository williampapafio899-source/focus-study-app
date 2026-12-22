// Lets the learner choose which mood scene surrounds the app. The choice is kept on this device.
export const SCENE_KEY = 'focus.scene';
const OLD_KEY = 'focus.cat'; // earlier versions could only hide the scene
export const FRIENDS = 'friends';
export const NONE = 'none';

export function savedScene(storage, worlds) {
  const id = storage.getItem(SCENE_KEY);
  if (id === FRIENDS || id === NONE || worlds.some((w) => w.id === id)) return id;
  return storage.getItem(OLD_KEY) === 'off' ? NONE : worlds[0].id;
}

export function createScenePicker({ doc, worlds, stage, storage, paintPreview }) {
  const dialog = doc.getElementById('scene-dialog');
  const grid = doc.getElementById('scene-grid');
  const bubble = doc.getElementById('cat-bubble');
  const choices = new Map();
  let current; let onChange = () => {};

  function apply(id) {
    current = id;
    const world = worlds.find((w) => w.id === id) ?? null;
    doc.body.classList.toggle('scene-off', id !== FRIENDS);
    doc.body.classList.toggle('scene-none', id === NONE);
    // The encouragement sits beside the friends, or under the timer in every other scene.
    if (id === FRIENDS) doc.getElementById('friends-left').prepend(bubble); else doc.querySelector('.timer-wrap').append(bubble);
    stage.show(world);
    for (const [key, button] of choices) button.setAttribute('aria-pressed', String(key === id));
    onChange(world);
  }

  function addChoice(id, name, paint) {
    const button = doc.createElement('button'); button.type = 'button'; button.className = 'scene-choice';
    const picture = doc.createElement('canvas'); picture.width = 320; picture.height = 170; picture.setAttribute('aria-hidden', 'true');
    const label = doc.createElement('span'); label.textContent = name;
    button.append(picture, label); button.addEventListener('click', () => { storage.setItem(SCENE_KEY, id); apply(id); });
    grid.append(button); choices.set(id, button); return () => paint(picture);
  }

  function flat(picture, friends) {
    const c = picture.getContext('2d'); c.fillStyle = '#eef2f5'; c.fillRect(0, 0, 320, 170); c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(54, 78, 212, 110, 6); c.fill();
    if (friends) for (const [x, fur] of [[112, '#e2a873'], [208, '#dcd2cb']]) { c.fillStyle = fur; c.beginPath(); c.ellipse(x, 74, 19, 14, 0, 0, 7); c.ellipse(x, 55, 13, 11, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - 12, 52); c.lineTo(x - 9, 37); c.lineTo(x, 47); c.lineTo(x + 9, 37); c.lineTo(x + 12, 52); c.fill(); }
  }

  let paints;
  function open() {
    if (!paints) {
      paints = worlds.map((w) => addChoice(w.id, w.name, (picture) => paintPreview(w, picture, 320)));
      addChoice(FRIENDS, 'Study friends', (picture) => flat(picture, true))();
      addChoice(NONE, 'No scene', (picture) => flat(picture, false))();
      // One small picture at a time, so the window opens at once and stays responsive.
      const next = () => { const paint = paints.shift(); if (!paint) return; paint(); setTimeout(next, 30); };
      setTimeout(next, 30);
    }
    apply(current); dialog.showModal(); choices.get(current).focus();
  }

  doc.getElementById('scene-button').addEventListener('click', open);
  doc.getElementById('scene-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  apply(savedScene(storage, worlds));

  return { watch(callback) { onChange = callback; callback(worlds.find((w) => w.id === current) ?? null); }, pause: (value) => stage.pause(value), reset() { storage.removeItem(SCENE_KEY); storage.removeItem(OLD_KEY); apply(savedScene(storage, worlds)); } };
}
