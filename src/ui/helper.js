// The study helper panel: chat, roadmap, lessons, tab help and voice calls. It never sees the saved key.
import { icon } from './icons.js';
import { createPip } from './mascot.js';
import { createRoadmap } from './roadmap.js';
import { createLessonPlayer } from './lesson-player.js';
import { createSpeaker, openMicrophone } from './voice.js';
import { renderReply } from '../assistant/format.js';
import { cleanHeard, sentenceReader } from '../assistant/listener.js';

const money = (n) => `$${n.toFixed(2)}`;

export function createHelper({ doc, platform, storage, paintStrip, scenery, tabHelper }) {
  const $ = (id) => doc.getElementById(id); const ask = (action, value) => platform.assistant(action, value);
  const button = $('helper-button'); const panel = $('helper'); const log = $('helper-log'); const input = $('helper-input'); const send = $('helper-send');
  for (const [id, name] of [['helper-settings-button', 'gear-six'], ['helper-close', 'x'], ['helper-back', 'arrow-left'], ['helper-call', 'phone'], ['helper-suggest-map', 'path']]) $(id).prepend(icon(doc, name));
  button.querySelector('span').append(icon(doc, 'chat-circle-dots'));
  const face = createPip($('helper-face')); const avatar = createPip($('helper-avatar')); const caller = createPip($('call-pip'), { whole: true });
  let world = null; let status = { connected: false, limit: 5, spent: 0 }; let busy = false; let goal = ''; let map; let reply; let thinking; let lastAsked = ''; let drawn; const lessons = new Map();
  let speakerNatural = false; let call; let reader; const heardQueue = [];
  const speaker = createSpeaker({ storage, fetchVoice: (request) => ask('voice', request) });
  const player = createLessonPlayer({ doc, speaker, scenery, onToggle: () => callState() });
  speaker.watch(() => callState());

  const make = (tag, className, text) => { const el = doc.createElement(tag); if (className) el.className = className; if (text !== undefined) el.textContent = text; return el; };
  const nearEnd = () => log.scrollHeight - log.scrollTop - log.clientHeight < 90;
  const toEnd = () => { log.scrollTop = log.scrollHeight; };
  function add(el) { log.append(el); toEnd(); return el; }
  const note = (text, urgent) => { const el = make('p', 'helper-note', text); if (urgent) el.setAttribute('role', 'alert'); return add(el); };

  // --- Opening and closing
  function paint() {
    const strip = $('helper-strip'); strip.hidden = !world; if (world && panel.classList.contains('open')) paintStrip(world, strip, strip.parentElement.clientWidth, 190);
  }
  function open() { panel.hidden = false; panel.classList.add('open'); button.hidden = true; button.setAttribute('aria-expanded', 'true'); paint(); avatar.draw(); input.focus(); }
  function close() { panel.classList.remove('open'); panel.hidden = true; button.hidden = false; button.setAttribute('aria-expanded', 'false'); face.draw(); button.focus(); }
  button.addEventListener('click', open); $('helper-close').addEventListener('click', () => { hangUp(); close(); });
  doc.addEventListener('keydown', (event) => { if (call && event.key === ' ' && speaker.talking && !player.open && !/^(BUTTON|INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) { event.preventDefault(); hushCall(); } });
  panel.addEventListener('keydown', (event) => { if (event.key === 'Escape') { if (panel.classList.contains('settings')) settings(false); else { hangUp(); close(); } } });

  // --- Talking to the AI
  function setBusy(value) {
    busy = value; avatar.move(value); log.setAttribute('aria-busy', String(value));
    send.replaceChildren(icon(doc, value ? 'stop' : 'arrow-up')); send.setAttribute('aria-label', value ? 'Stop' : 'Send'); send.disabled = !value && !input.value.trim();
    thinking?.remove(); thinking = undefined; if (value) thinking = add(make('p', 'helper-thinking', 'Thinking')); callState();
  }
  function endReply() { if (reply) { clearTimeout(reply.timer); renderReply(doc, reply.el, reply.text); if (!reply.text.trim()) reply.el.remove(); } reply = undefined; }
  function text(delta) {
    if (!reply) { if (!delta.trim()) return; thinking?.remove(); thinking = undefined; reply = { el: make('div', 'helper-reply'), text: '' }; if (drawn) log.append(reply.el); else add(reply.el); }
    reply.text += delta; const current = reply;
    current.timer ??= setTimeout(() => { current.timer = undefined; const follow = nearEnd(); renderReply(doc, current.el, current.text); if (follow && !drawn) toEnd(); }, 50);
  }
  async function submit(words, spoken = false) {
    const message = words.trim(); if (!message) return; if (busy) { if (spoken) heardQueue.push(message); return; }
    $('helper-empty').hidden = true; panel.classList.add('talking'); lastAsked = spoken ? '' : message; drawn = undefined; add(make('p', 'helper-mine', message)); setBusy(true);
    reader = call ? sentenceReader((sentence) => speaker.say(sentence)) : null;
    const result = await ask('send', { text: message, done: map?.done(), spoken }).catch(() => ({ ok: false, message: 'Something went wrong. Try again.' }));
    if (!result.ok) { setBusy(false); note(result.message, true); }
  }
  send.addEventListener('click', () => { if (busy) { ask('stop'); return; } const words = input.value; input.value = ''; submit(words); });
  input.addEventListener('input', () => { if (!busy) send.disabled = !input.value.trim(); });
  input.addEventListener('keydown', (event) => { if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); if (!busy && input.value.trim()) send.click(); } });
  for (const el of panel.querySelectorAll('[data-ask]')) el.addEventListener('click', () => submit(el.dataset.ask));

  function done(event) {
    endReply(); reader?.end(); reader = null; setBusy(false); if (event.status) showStatus(event.status);
    if (event.type === 'error') { note(event.message, true); if (lastAsked && !input.value) { input.value = lastAsked; send.disabled = false; } if (call) speaker.say(event.message); }
    else if (event.stopped) note('Stopped.'); else if (event.cut) note('That answer hit its length limit. Ask me to go on.');
    if (heardQueue.length) submit(heardQueue.splice(0).join(' '), true);
  }
  function showMap(roadmap) {
    endReply(); $('helper-step').hidden = false;
    map = createRoadmap(doc, roadmap, (_done, next) => { $('helper-step').textContent = next ? `Next: ${next}` : 'Roadmap finished'; }); const card = map.el; add(card); drawn = card; card.scrollIntoView({ block: 'start' }); $('helper-step').onclick = () => card.scrollIntoView({ block: 'start' });
  }

  // --- Lessons
  function lessonCard(event) {
    endReply(); const lesson = { title: event.title, art: event.art === true, scenes: [], complete: false, card: make('section', 'lesson-card') }; lessons.set(event.id, lesson);
    lesson.state = make('p', '', 'Writing the first part'); lesson.play = make('button', 'lesson-card-play'); lesson.play.type = 'button'; lesson.play.disabled = true; lesson.play.setAttribute('aria-label', `Play ${event.title}`); lesson.play.append(icon(doc, 'play'));
    const words = make('div'); words.append(make('h3', '', event.title), lesson.state); lesson.card.append(lesson.play, words); lesson.play.addEventListener('click', () => { hushCall(); player.play(lesson); }); add(lesson.card);
  }
  async function lessonScene({ id, scene }) {
    const lesson = lessons.get(id); if (!lesson) return; lesson.scenes.push(scene); lesson.play.disabled = false; lesson.state.textContent = 'Ready to play. More parts are on the way.'; player.update(lesson);
    if (lesson.scenes.length > 1) return; speaker.prepare(scene.narration);
    await new Promise((resolve) => { setTimeout(resolve, 400); }); await speaker.quiet(); if (lessons.get(id) === lesson && panel.classList.contains('open') && !player.open) player.play(lesson);
  }
  function lessonArt({ id, index, image }) { const lesson = lessons.get(id); if (!lesson?.scenes[index]) return; lesson.scenes[index].image = image; player.update(lesson); }
  function lessonEnd({ id, problem, status: next }) {
    const lesson = lessons.get(id); if (!lesson) return; lesson.complete = true; if (next) showStatus(next); player.update(lesson);
    const seconds = lesson.scenes.reduce((sum, s) => sum + s.narration.split(/\s+/).length / 2.5, 0); lesson.state.textContent = problem ?? `${lesson.scenes.length} parts, about ${Math.max(1, Math.round(seconds / 60))} min`; if (!lesson.scenes.length) lesson.play.remove();
  }

  platform.onAssistant((event) => {
    if (event.type === 'text') { text(event.delta); reader?.add(event.delta); }
    else if (event.type === 'roadmap') showMap(event.roadmap);
    else if (event.type === 'lesson-start') lessonCard(event); else if (event.type === 'lesson-scene') lessonScene(event); else if (event.type === 'lesson-art') lessonArt(event); else if (event.type === 'lesson-end') lessonEnd(event);
    else if (event.type === 'tab') { endReply(); tabHelper.handle(event).then((result) => ask('tab', { id: event.id, ...result })); }
    else if (event.type === 'done' || event.type === 'error') done(event);
  });

  // --- Permission to use study tabs
  let settle;
  function confirmTabs() {
    settle?.(false);
    return new Promise((resolve) => {
      const card = make('section', 'helper-ask'); card.append(make('h3', '', 'Let me use your study tabs?'), make('p', '', 'I can open approved sites, read the page or file you have open, and highlight words on web pages. What I read is sent to the AI. I cannot click, sign in or type.'));
      const row = make('div'); const yes = make('button', 'helper-primary', 'Allow'); const no = make('button', 'helper-quiet', 'Not now'); yes.type = 'button'; no.type = 'button'; row.append(yes, no); card.append(row); add(card);
      const finish = (value) => { if (settle !== finish) return; settle = undefined; row.replaceChildren(make('p', '', value ? 'Allowed for this session.' : 'Not allowed.')); resolve(value); };
      settle = finish; yes.addEventListener('click', () => finish(true)); no.addEventListener('click', () => finish(false));
    });
  }

  // --- Settings
  function showStatus(next) {
    status = next; $('helper-mode').textContent = status.connected ? `${money(status.spent)} of ${money(status.limit)} used this month` : 'Practice mode: these are sample answers.';
    $('helper-connect-link').hidden = status.connected; $('key-form').hidden = status.connected; $('helper-connected').hidden = !status.connected; $('media-form').hidden = !status.connected || status.media; $('media-connected').hidden = !status.media; if (speakerNatural !== status.media) { speakerNatural = status.media; speaker.natural(status.media); } $('helper-limit').value = status.limit;
  }
  function listVoices() { const list = $('helper-voice'); list.replaceChildren(...speaker.voices().map((v) => { const option = make('option', '', v.name); option.value = v.id; return option; })); list.value = speaker.chosen() ?? ''; }
  function settings(show) {
    panel.classList.toggle('settings', show); $('helper-settings').hidden = !show; $('helper-chat').hidden = show; $('helper-back').hidden = !show; $('helper-settings-button').hidden = show; $('helper-title').textContent = show ? 'Helper settings' : 'Study helper';
    if (!show) { $('helper-key').value = ''; $('key-problem').textContent = ''; $('media-key').value = ''; $('media-problem').textContent = ''; input.focus(); return; }
    listVoices(); (status.connected ? $('helper-limit') : $('helper-key')).focus();
  }
  $('helper-settings-button').addEventListener('click', () => settings(true)); $('helper-connect-link').addEventListener('click', () => settings(true)); $('helper-back').addEventListener('click', () => settings(false));
  $('key-form').addEventListener('submit', async (event) => {
    event.preventDefault(); const field = $('helper-key'); const value = field.value; field.value = ''; $('key-problem').textContent = 'Checking the key'; $('key-save').disabled = true;
    const result = await ask('connect', value).catch(() => ({ ok: false, message: 'Something went wrong. Try again.' })); $('key-save').disabled = false; $('key-problem').textContent = result.ok ? '' : result.message; if (result.ok) { showStatus(result.status); settings(false); note('Connected. Ask me anything about your goal.'); }
  });
  $('media-form').addEventListener('submit', async (event) => {
    event.preventDefault(); const field = $('media-key'); const value = field.value; field.value = ''; $('media-problem').textContent = 'Checking the key'; $('media-save').disabled = true;
    const result = await ask('connect-media', value).catch(() => ({ ok: false, message: 'Something went wrong. Try again.' })); $('media-save').disabled = false; $('media-problem').textContent = result.ok ? '' : result.message; if (result.ok) { showStatus(result.status); listVoices(); speaker.stop(); speaker.say('Hi, I am Pip. This is my new voice.'); }
  });
  $('media-disconnect').addEventListener('click', async () => { showStatus(await ask('disconnect-media')); listVoices(); });
  $('helper-disconnect').addEventListener('click', async () => showStatus(await ask('disconnect')));
  $('helper-limit').addEventListener('change', async (event) => { const result = await ask('limit', event.target.value); $('limit-problem').textContent = result.ok ? 'Saved.' : result.message; if (result.ok) showStatus(result.status); });
  $('helper-voice').addEventListener('change', (event) => { speaker.choose(event.target.value); speaker.stop(); speaker.say('Hi, this is how I sound.'); });

  // --- Voice call
  const hushCall = () => { if (speaker.talking) speaker.stop(); };
  function callState() {
    if (!call) return; const state = call.starting ? 'Connecting' : player.open ? 'Playing your lesson' : speaker.talking ? 'Speaking' : call.muted ? 'Muted' : call.hearing ? 'Understanding' : busy ? 'Thinking' : 'Listening';
    $('call-state').textContent = state; $('call-hint').textContent = state === 'Speaking' ? 'Tap Pip to interrupt' : state === 'Listening' ? 'Just talk. Pause when you are done.' : state === 'Understanding' && call.warming ? 'The first one takes longer.' : ''; panel.dataset.call = state.split(' ')[0].toLowerCase(); caller.move(state === 'Speaking' || state === 'Thinking' || state === 'Understanding');
  }
  async function heard(sound) {
    if (!call) return; const mine = call; call.hearing += 1; callState(); const result = await ask('hear', sound).catch(() => ({ ok: false })); if (call !== mine) return; call.hearing -= 1; const words = result.ok ? cleanHeard(result.text) : ''; callState();
    if (words) submit(words, true); else if (!result.ok) note('I could not understand that. Please say it again.');
  }
  async function startCall() {
    if (call) return; call = { starting: true, warming: true, muted: false, hearing: 0 }; const mine = call; panel.classList.add('calling'); $('call').hidden = false; $('helper-compose').hidden = true; callState(); caller.draw();
    const ready = await ask('prepare-speech').catch(() => ({ ok: false })); if (call !== mine) return;
    if (!ready.ok) { hangUp(); note('The speech files are missing from this copy of Focus, so voice calls cannot start.', true); return; }
    try {
      const microphone = await openMicrophone({ canHear: () => !speaker.talking && !player.open, onLevel: (level) => $('call-ring').style.setProperty('--level', Math.min(1, level * 9).toFixed(2)), onStart: () => {}, onSpeech: heard });
      if (call !== mine) { microphone.close(); return; } call.microphone = microphone;
    } catch { hangUp(); note('Focus could not use the microphone. Check that one is connected and allowed in Windows settings, under Privacy, Microphone.', true); return; }
    call.starting = false; callState(); ask('warm-speech').then(() => { mine.warming = false; callState(); }); speaker.say(goal ? 'Hi! What would you like to work on first?' : 'Hi! What are you studying today?');
  }
  function hangUp() {
    if (!call) return; const back = !panel.hidden; call.microphone?.close(); call = undefined; heardQueue.length = 0; reader = null; speaker.stop(); ask('end-speech'); caller.move(false); delete panel.dataset.call; panel.classList.remove('calling'); $('call').hidden = true; $('helper-compose').hidden = false; if (back) input.focus();
  }
  $('helper-call').addEventListener('click', startCall); $('call-end').prepend(icon(doc, 'phone-disconnect')); $('call-end').addEventListener('click', hangUp); $('call-pip-button').addEventListener('click', hushCall);
  const mute = $('call-mute'); mute.prepend(icon(doc, 'microphone')); mute.addEventListener('click', () => { if (!call?.microphone) return; call.muted = !call.muted; call.microphone.mute(call.muted); mute.setAttribute('aria-pressed', String(call.muted)); mute.replaceChildren(icon(doc, call.muted ? 'microphone-slash' : 'microphone'), call.muted ? 'Unmute' : 'Mute'); callState(); });

  function clear() { hangUp(); player.close(); speaker.stop(); settle?.(false); tabHelper.reset(); lessons.clear(); map = undefined; reply = undefined; reader = null; log.replaceChildren($('helper-empty')); $('helper-empty').hidden = false; $('helper-step').hidden = true; panel.classList.remove('talking'); setBusy(false); }
  ask('status').then(showStatus); setBusy(false);

  return {
    confirmTabs,
    scene(next) { world = next; paint(); },
    begin(session) { clear(); goal = session.goal; ask('begin', session); $('helper-goal').textContent = goal || 'No goal set for this session'; $('helper-hello').textContent = goal ? 'Where shall we start?' : 'What are you studying today?'; },
    // The helper only appears while the study material fills the screen. The conversation is kept in between.
    show(visible) { if (visible === !(button.hidden && panel.hidden)) return; hangUp(); if (!panel.hidden) { panel.classList.remove('open'); panel.hidden = true; button.setAttribute('aria-expanded', 'false'); } button.hidden = !visible; if (visible) face.draw(); },
    end() { ask('stop'); ask('stop-lesson'); clear(); this.show(false); },
    forget() { ask('disconnect-media').then(() => ask('disconnect')).then(showStatus); },
  };
}
