// Explainer lessons: short narrated scenes that Focus draws itself. The AI writes one scene per line, so the first
// scene can play while the rest are still being written.
const LESSON_SYSTEM = `You write short narrated explainer lessons for a student. An app reads the narration aloud while it draws a simple animated picture for each scene, so words and picture must teach the same thing at the same time.

Reply with JSON Lines only: one complete JSON object per line, no other text and no code fences.

Every line is one scene: {"heading": "...", "narration": "...", "picture": "...", "visual": {...}}
- heading: at most 7 words.
- narration: 35 to 75 words, spoken style, plain words, no symbols that sound odd when read aloud. Say "divided by" rather than "/".
- picture: 20 to 45 words describing one illustration to paint behind the scene: a concrete place, objects and action that show the idea or a clear metaphor for it. Never ask for text, numbers, diagrams, or real people. Carry the same characters or place through the lesson so it feels like one film.
- visual is what the app animates on top. It is one of:
  {"kind":"picture","text":"optional caption, at most 8 words"} when the painting alone tells the story
  {"kind":"idea","text":"one key sentence, at most 14 words"}
  {"kind":"points","items":["2 to 4 short phrases"]}
  {"kind":"flow","items":["2 to 5 stages in order"]}
  {"kind":"cycle","items":["3 to 5 stages that repeat"]}
  {"kind":"compare","left":{"title":"...","items":["1 to 3"]},"right":{"title":"...","items":["1 to 3"]}}
  {"kind":"formula","text":"F = m x a","parts":[{"label":"F","meaning":"force"}]}
  {"kind":"bars","unit":"...","items":[{"label":"...","value":12}]}
Keep every item under 8 words. Items appear one by one in the order the narration mentions them. Use "bars" only with real, well-known numbers.

Teach in this order: why it matters, the main idea, how it works, one concrete worked example, a common mistake, then a recap that ends with one question to think about. Vary the visuals, and use "picture" for one or two scenes, such as the opening. Do not use em dashes, emoji or LaTeX. If you are unsure of a fact, leave it out.`;

const short = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
const list = (value, min, max) => Array.isArray(value) && value.length >= min && value.length <= max && value.every((item) => short(item, 90));
const side = (value) => value && short(value.title, 60) && list(value.items, 1, 4);

const VISUALS = {
  picture: (v) => ({ kind: 'picture', text: short(v.text, 90) ? v.text : '' }),
  idea: (v) => short(v.text, 160) && { kind: 'idea', text: v.text },
  points: (v) => list(v.items, 2, 5) && { kind: 'points', items: v.items },
  flow: (v) => list(v.items, 2, 6) && { kind: 'flow', items: v.items },
  cycle: (v) => list(v.items, 3, 6) && { kind: 'cycle', items: v.items },
  compare: (v) => side(v.left) && side(v.right) && { kind: 'compare', left: { title: v.left.title, items: v.left.items }, right: { title: v.right.title, items: v.right.items } },
  formula: (v) => short(v.text, 80) && Array.isArray(v.parts) && v.parts.length <= 6 && v.parts.every((p) => p && short(p.label, 24) && short(p.meaning, 70)) && { kind: 'formula', text: v.text, parts: v.parts.map(({ label, meaning }) => ({ label, meaning })) },
  bars: (v) => Array.isArray(v.items) && v.items.length >= 2 && v.items.length <= 6 && v.items.every((b) => b && short(b.label, 40) && Number.isFinite(b.value) && b.value >= 0) && { kind: 'bars', unit: short(v.unit, 30) ? v.unit : '', items: v.items.map(({ label, value }) => ({ label, value })) },
};

// Returns a clean scene, or null when the line is not one. A scene with a bad picture keeps its words.
function readScene(line) {
  let raw; try { raw = JSON.parse(line); } catch { return null; }
  if (!raw || !short(raw.heading, 90) || !short(raw.narration, 900)) return null;
  const kind = raw.visual?.kind;
  const visual = (Object.hasOwn(VISUALS, kind ?? '') && VISUALS[kind](raw.visual)) || { kind: 'idea', text: raw.heading };
  return { heading: raw.heading.trim(), narration: raw.narration.trim(), ...(short(raw.picture, 700) ? { picture: raw.picture.trim() } : {}), visual };
}

// Feeds streamed text in and calls back once per finished scene.
function sceneReader(onScene) {
  let rest = '';
  const take = (line) => { const scene = line.trim() && readScene(line); if (scene) onScene(scene); };
  return { add(delta) { rest += delta; const lines = rest.split('\n'); rest = lines.pop(); lines.forEach(take); }, end() { take(rest); rest = ''; } };
}

const PRACTICE_LESSON = {
  title: 'How to remember what you study',
  scenes: [
    { heading: 'Why we forget', narration: 'You can understand a page perfectly today and lose most of it by next week. That is normal. Your brain clears out anything it does not seem to need. So the trick is to show your brain that you need it.', visual: { kind: 'flow', items: ['You learn it', 'You never use it', 'Your brain lets it go'] } },
    { heading: 'Pull it out, not in', narration: 'Reading a page again feels easy, so it feels like learning. But remembering gets stronger when you pull the answer out of your own head. Close the book, and try to say it. The effort is what makes it stick.', visual: { kind: 'compare', left: { title: 'Reading again', items: ['Feels easy', 'Fades quickly'] }, right: { title: 'Testing yourself', items: ['Feels harder', 'Lasts longer'] } } },
    { heading: 'Leave a gap, then return', narration: 'Now add time. Test yourself today, then tomorrow, then a few days later, then next week. Each time you almost forget and then remember, the memory grows stronger, and the next gap can be longer.', visual: { kind: 'cycle', items: ['Learn', 'Wait', 'Test yourself', 'Fix the gaps'] } },
    { heading: 'Try it tonight', narration: 'So here is the whole method. Close your notes, write what you remember, check what you missed, and come back tomorrow. Before you go, ask yourself this. What is the one idea from today that you most want to keep?', visual: { kind: 'points', items: ['Close your notes', 'Write what you remember', 'Check what you missed', 'Come back tomorrow'] } },
  ],
};

module.exports = { LESSON_SYSTEM, PRACTICE_LESSON, readScene, sceneReader };
