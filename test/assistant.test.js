import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseReply, parseInline } from '../src/assistant/format.js';

const require = createRequire(import.meta.url);
const { createAssistant, readRoadmap, costOf } = require('../electron/assistant.cjs');
const { readScene, sceneReader, PRACTICE_LESSON } = require('../electron/lesson.cjs');
const sdk = require('@anthropic-ai/sdk');

const KEY = `sk-ant-api03-${'a'.repeat(40)}`;
const safeStorage = { isEncryptionAvailable: () => true, encryptString: (s) => Buffer.from([...s].reverse().join('')), decryptString: (b) => [...b.toString()].reverse().join('') };
const map = { title: 'Subnetting', steps: [{ title: 'Read', detail: 'Read it.', minutes: 5 }, { title: 'Try', detail: 'Try it.', minutes: 10 }] };
const usage = { input_tokens: 100, output_tokens: 50 };
const textReply = (text, extra = {}) => ({ text, message: { model: 'claude-opus-5-6', stop_reason: 'end_turn', usage, content: [{ type: 'thinking', thinking: '', signature: 's' }, { type: 'text', text }], ...extra } });

function setup(replies = [], options = {}) {
  const file = path.join(mkdtempSync(path.join(tmpdir(), 'focus-ai-')), 'assistant.json'); const requests = []; const events = [];
  const makeClient = () => ({
    models: { retrieve: async () => { if (options.badKey) throw new sdk.AuthenticationError(401, undefined, 'no', new Headers()); } },
    beta: { messages: { stream(request, { signal }) {
      requests.push(structuredClone(request)); const next = replies.shift(); let onText;
      return {
        currentMessage: next.message, on(_name, fn) { onText = fn; },
        async finalMessage() {
          if (next.error) throw next.error;
          for (const part of next.parts ?? [next.text ?? '']) onText(part);
          if (next.hang) await new Promise((_r, reject) => { signal.addEventListener('abort', () => reject(new sdk.APIUserAbortError())); });
          return next.message;
        },
      };
    } } },
  });
  const assistant = createAssistant({ file, safeStorage, sdk, makeClient, fetch: options.fetch, practiceDelay: 0, now: options.now });
  return { assistant, file, requests, events, emit: (e) => events.push(e) };
}

test('the helper is off by default and practice mode never contacts the AI', async () => {
  const { assistant, requests, events, emit, file } = setup();
  assistant.begin({ goal: 'Subnetting', minutes: 30 });
  assert.equal(assistant.status().connected, false);
  await assistant.send({ text: 'Draw me a roadmap' }, emit);
  assert.equal(requests.length, 0);
  const drawn = events.find((e) => e.type === 'roadmap').roadmap;
  assert.equal(drawn.title, 'Subnetting'); assert.ok(readRoadmap(drawn));
  assert.equal(events.at(-1).practice, true); assert.equal(existsSync(file), false);
});

test('the key is checked, encrypted at rest, and never handed back', async () => {
  const { assistant, file } = setup();
  for (const bad of ['', 'hello', 'sk-ant-short', `sk-ant-admin01-${'a'.repeat(40)}`, null, { key: KEY }]) assert.equal((await assistant.connect(bad)).ok, false);
  const result = await assistant.connect(` ${KEY} `);
  assert.equal(result.ok, true);
  assert.equal(JSON.stringify([result, assistant.status()]).includes('sk-ant'), false);
  assert.equal(readFileSync(file, 'utf8').includes(KEY), false);
  assistant.disconnect(); assert.equal(assistant.status().connected, false); assert.equal(JSON.parse(readFileSync(file, 'utf8')).key, null);
});

test('a rejected key, or a computer that cannot encrypt, saves nothing', async () => {
  const rejected = setup([], { badKey: true }); assert.equal((await rejected.assistant.connect(KEY)).ok, false); assert.equal(existsSync(rejected.file), false);
  const assistant = createAssistant({ file: rejected.file, sdk, safeStorage: { isEncryptionAvailable: () => false }, makeClient: () => ({}) });
  assert.equal((await assistant.connect(KEY)).ok, false); assert.equal(existsSync(rejected.file), false);
});

test('the goal goes with every question, history only grows, and no message text is saved', async () => {
  const { assistant, requests, events, emit, file } = setup([textReply('First answer'), textReply('Second answer')]);
  await assistant.connect(KEY); assistant.begin({ goal: 'Photosynthesis basics', minutes: 45 });
  await assistant.send({ text: 'What is chlorophyll?' }, emit); await assistant.send({ text: 'And light?' }, emit);
  assert.match(requests[0].system[1].text, /Photosynthesis basics/); assert.match(requests[0].system[1].text, /45 minutes/);
  assert.equal(requests[1].messages.length, 3);
  assert.deepEqual(requests[1].messages[0], requests[0].messages[0]);
  assert.equal(requests[1].messages[1].content[0].type, 'thinking'); // passed back unchanged
  assert.equal(events.filter((e) => e.type === 'text').map((e) => e.delta).join('|'), 'First answer|Second answer');
  assert.equal(/chlorophyll|Photosynthesis|answer/.test(readFileSync(file, 'utf8')), false);
  assistant.begin({ goal: 'Other' }); assert.equal(requests.length, 2);
});

test('a roadmap is drawn, answered, and its ticks are sent once', async () => {
  const call = (input) => ({ message: { model: 'claude-opus-5-6', stop_reason: 'tool_use', usage, content: [{ type: 'tool_use', id: 't1', name: 'draw_roadmap', input }] } });
  const { assistant, requests, events, emit } = setup([call({ title: 'x', steps: [] }), call(map), textReply('Start with reading.'), textReply('Good.'), textReply('Yes.')]);
  await assistant.connect(KEY); assistant.begin({ goal: 'Subnetting' });
  await assistant.send({ text: 'Make me a plan' }, emit);
  assert.equal(requests[1].messages.at(-1).content[0].is_error, true);
  assert.deepEqual(events.filter((e) => e.type === 'roadmap').map((e) => e.roadmap), [map]);
  await assistant.send({ text: 'Done one', done: [0] }, emit); await assistant.send({ text: 'Next?', done: [0] }, emit);
  assert.match(requests[3].messages.at(-1).content[0].text, /\[done\] Read\n\[to do\] Try/);
  assert.equal(requests[4].messages.at(-1).content.length, 1);
});

test('malformed roadmaps are refused', () => {
  for (const bad of [null, {}, { title: 'a', steps: 'b' }, { title: 'a', steps: [map.steps[0]] }, { title: 'a', steps: [map.steps[0], { title: 'x', detail: 'y', minutes: '5' }] }, { title: 'a', steps: Array(11).fill(map.steps[0]) }]) assert.equal(readRoadmap(bad), null);
});

test('spending is counted and the monthly limit stops new questions until next month', async () => {
  let date = new Date('2026-12-10T10:00:00Z'); const big = { input_tokens: 0, output_tokens: 49_500 };
  const { assistant, requests, events, emit } = setup([textReply('Long', { usage: big }), textReply('Later')], { now: () => date });
  await assistant.connect(KEY); assert.equal(assistant.setLimit(0).ok, false); assert.equal(assistant.setLimit('abc').ok, false); assistant.setLimit(1); assistant.begin({});
  await assistant.send({ text: 'One' }, emit); assert.equal(assistant.status().spent, 0.99);
  await assistant.send({ text: 'Two' }, emit); assert.equal(requests.length, 1); assert.equal(events.at(-1).code, 'limit');
  date = new Date('2027-01-01T00:00:00Z'); assert.equal(assistant.status().spent, 0);
  await assistant.send({ text: 'Three' }, emit); assert.equal(requests.length, 2);
  assert.equal(costOf({ input_tokens: 1e6, output_tokens: 1e6, cache_read_input_tokens: 1e6 }), 24.2);
});

test('stopping keeps the partial answer, and a new session silences the old one', async () => {
  const { assistant, requests, events, emit } = setup([{ ...textReply('Half an'), hang: true }, textReply('Ok'), { ...textReply('Old'), hang: true }]);
  await assistant.connect(KEY); assistant.begin({});
  const first = assistant.send({ text: 'Explain' }, emit); await new Promise(setImmediate);
  assert.equal((await assistant.send({ text: 'Again' }, emit)).ok, false);
  assistant.stop(); await first; assert.equal(events.at(-1).stopped, true); assert.ok(assistant.status().spent > 0);
  await assistant.send({ text: 'Go on' }, emit); assert.equal(requests[1].messages[1].content, 'Half an');
  const old = assistant.send({ text: 'Old one' }, emit); await new Promise(setImmediate); const count = events.length;
  assistant.begin({}); await old; assert.equal(events.length, count);
});

test('problems are explained plainly and refused questions leave no trace in the conversation', async () => {
  const { assistant, requests, events, emit } = setup([{ error: new sdk.APIConnectionError({ message: 'x' }) }, textReply('', { stop_reason: 'refusal' }), textReply('Fine')]);
  await assistant.connect(KEY); assistant.begin({});
  await assistant.send({ text: 'One' }, emit); assert.equal(events.at(-1).code, 'offline');
  await assistant.send({ text: 'Two' }, emit); assert.equal(events.at(-1).code, 'declined');
  await assistant.send({ text: 'Three' }, emit); assert.equal(requests[2].messages.length, 1);
  for (const bad of ['', '   ', 'x'.repeat(4001), 5, undefined]) assert.equal((await assistant.send({ text: bad }, emit)).ok, false);
});

test('replies become safe blocks', () => {
  assert.deepEqual(parseReply('Hi\nthere\n\n- a\n- **b**\n\n1. x\n\n2. y\n\nEnd\n```js\nlet a\n\nb\n```').map((b) => [b.kind, b.text ?? b.items]), [['p', 'Hi\nthere'], ['ul', ['a', '**b**']], ['ol', ['x', 'y']], ['p', 'End'], ['pre', 'let a\n\nb']]);
  assert.deepEqual(parseInline('a **b** `c` <img>'), [{ kind: 'text', text: 'a ' }, { kind: 'strong', text: 'b' }, { kind: 'text', text: ' ' }, { kind: 'code', text: 'c' }, { kind: 'text', text: ' <img>' }]);
});

const tool = (name, input, id = name) => ({ message: { model: 'claude-opus-5-6', stop_reason: 'tool_use', usage, content: [{ type: 'tool_use', id, name, input }] } });
const scene = (n) => ({ heading: `Scene ${n}`, narration: 'Some words to say.', visual: { kind: 'points', items: ['a', 'b'] } });

test('a lesson is made in the background and its scenes arrive one by one', async () => {
  const lines = `${JSON.stringify(scene(1))}\nnot json\n${JSON.stringify(scene(2))}`;
  // Requests start in this order: the question, the lesson, then the follow-up reply.
  const { assistant, requests, events, emit } = setup([tool('make_lesson', { topic: 'Cells', minutes: 40 }), { ...textReply(lines), parts: [lines.slice(0, 30), lines.slice(30)] }, textReply('It is on its way.')]);
  await assistant.connect(KEY); assistant.begin({ goal: 'Biology' }); await assistant.send({ text: 'Make me a video' }, emit); await new Promise(setImmediate);
  assert.deepEqual(events.filter((e) => e.type === 'lesson-scene').map((e) => e.scene.heading), ['Scene 1', 'Scene 2']);
  assert.equal(events.find((e) => e.type === 'lesson-end').problem, null);
  assert.match(requests[1].messages[0].content, /about 6 minutes/); assert.equal(requests[1].tools, undefined);
});

test('scenes are checked before they are drawn', () => {
  for (const bad of ['', '{', '[]', 'null', '{"heading":"x"}']) assert.equal(readScene(bad), null);
  assert.deepEqual(readScene(JSON.stringify({ heading: 'H', narration: 'N', visual: { kind: 'constructor' } })).visual, { kind: 'idea', text: 'H' });
  assert.deepEqual(readScene(JSON.stringify({ heading: 'H', narration: 'N', visual: { kind: 'bars', items: [{ label: 'a', value: 'x' }, { label: 'b', value: 1 }] } })).visual.kind, 'idea');
  for (const item of PRACTICE_LESSON.scenes) assert.deepEqual(readScene(JSON.stringify(item)), item);
  const seen = []; const reader = sceneReader((s) => seen.push(s.heading)); for (const ch of JSON.stringify(scene(3))) reader.add(ch); reader.end(); assert.deepEqual(seen, ['Scene 3']);
});

test('tab actions wait for the app, and page text is marked as material', async () => {
  const { assistant, requests, events, emit } = setup([tool('open_page', { url: 'https://a.org', search: 'both' }), tool('read_page', {}), textReply('It says hello.')]);
  await assistant.connect(KEY); assistant.begin({}); const sent = assistant.send({ text: 'What is on my page?', spoken: true }, emit);
  while (!events.some((e) => e.type === 'tab')) await new Promise(setImmediate);
  assert.equal(requests[1].messages.at(-1).content[0].is_error, true);
  assert.equal(assistant.answerTab({ id: 'wrong', ok: true }), false); assert.equal(assistant.answerTab({ id: 'read_page', ok: true, text: 'x'.repeat(20000) }), true); await sent;
  const page = requests[2].messages.at(-1).content[0].content; assert.match(page, /^<page_text>\n/); assert.ok(page.length < 12100);
  assert.match(requests[0].messages[0].content[0].text, /spoken/);
});

test('stopping while a tab action waits ends the turn', async () => {
  const { assistant, events, emit } = setup([tool('read_page', {})]); await assistant.connect(KEY); assistant.begin({});
  const sent = assistant.send({ text: 'Read it' }, emit); while (!events.some((e) => e.type === 'tab')) await new Promise(setImmediate);
  assistant.stop(); await sent; assert.equal(events.at(-1).stopped, true);
});

test('an open PDF is passed on as a document, and files that are too long are not', async () => {
  const pdf = (pages) => new Uint8Array(Buffer.from(`%PDF-1.4 ${'/Type /Page '.repeat(pages)}`));
  for (const [pages, fine] of [[9, true], [61, false]]) {
    const { assistant, requests, events, emit } = setup([tool('read_page', {}), textReply('Read it.')]); await assistant.connect(KEY); assistant.begin({});
    const sent = assistant.send({ text: 'Read my file' }, emit); while (!events.some((e) => e.type === 'tab')) await new Promise(setImmediate);
    assistant.answerTab({ id: 'read_page', ok: true, text: 'notes.pdf', pdf: pdf(pages) }); await sent;
    const answer = requests[1].messages.at(-1).content[0]; assert.equal(Array.isArray(answer.content) && answer.content[1].type === 'document', fine); assert.equal(Boolean(answer.is_error), !fine);
  }
});

const FAL = `${'a'.repeat(12)}:${'b'.repeat(32)}`;
const falStub = (calls, { status = 200, image = 'data:image/jpeg;base64,AAAA', host = 'v3.fal.media' } = {}) => async (url, init = {}) => {
  calls.push({ url: String(url), headers: init.headers, body: init.body && JSON.parse(init.body) });
  if (!init.body) return { ok: true, arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer };
  if (status !== 200) return { ok: false, status };
  return { ok: true, json: async () => (String(url).includes('flux') ? { images: [{ url: image }] } : { audio: { url: `https://${host}/files/a.wav` } }) };
};

test('the picture and voice key is checked, encrypted, and never handed back', async () => {
  const calls = []; const { assistant, file } = setup([], { fetch: falStub(calls) });
  for (const bad of ['', 'abc', 'no-colon-here-but-long-enough', null]) assert.equal((await assistant.connectMedia(bad)).ok, false);
  assert.equal(calls.length, 0); const result = await assistant.connectMedia(FAL); assert.equal(result.ok, true); assert.equal(result.status.media, true);
  assert.equal(JSON.stringify(result).includes(FAL), false); assert.equal(readFileSync(file, 'utf8').includes(FAL), false);
  assert.equal(calls[0].url, 'https://fal.run/fal-ai/kokoro/american-english'); assert.equal(calls[0].headers['X-Fal-Store-IO'], '0'); assert.equal(calls[1].headers, undefined); // the key is not sent to the file host
  assistant.disconnectMedia(); assert.equal(assistant.status().media, false); assert.deepEqual(await assistant.voice({ text: 'Hi' }), { ok: false });
  const refused = setup([], { fetch: falStub([], { status: 401 }) }); assert.match((await refused.assistant.connectMedia(FAL)).message, /did not accept/); assert.equal(refused.assistant.status().media, false);
});

test('paintings arrive beside their scenes, and a bad one never stops the lesson', async () => {
  for (const [image, fine] of [['data:image/jpeg;base64,AAAA', true], ['https://elsewhere.example/x.jpg', false], ['data:image/svg+xml;base64,AAAA', false]]) {
    const painted = { ...scene(1), picture: 'A lighthouse keeper sorting letters' };
    const { assistant, events, emit } = setup([tool('make_lesson', { topic: 'Cells', minutes: 1 }), textReply(`${JSON.stringify(painted)}\n${JSON.stringify(scene(2))}`), textReply('On its way.')], { fetch: falStub([], { image }) });
    await assistant.connect(KEY); await assistant.connectMedia(FAL); assistant.begin({}); await assistant.send({ text: 'Video please' }, emit); for (let i = 0; i < 20; i += 1) await new Promise(setImmediate);
    const art = events.filter((e) => e.type === 'lesson-art'); assert.deepEqual(art.map((e) => Boolean(e.image)).sort(), [false, fine].sort()); assert.equal(events.filter((e) => e.type === 'lesson-scene').length, 2); assert.equal(events.find((e) => e.type === 'lesson-start').art, true);
  }
});

test('the natural voice counts towards the limit and only downloads from fal', async () => {
  const good = setup([], { fetch: falStub([]) }); await good.assistant.connectMedia(FAL); good.assistant.setLimit(1);
  assert.deepEqual([...(await good.assistant.voice({ text: 'Hello', voice: 'nonsense' })).sound], [1, 2, 3]); for (let i = 0; i < 60; i += 1) await good.assistant.voice({ text: 'x'.repeat(1000) });
  assert.ok(good.assistant.status().spent <= 1); assert.equal((await good.assistant.voice({ text: 'x'.repeat(1000) })).ok, false); assert.equal((await good.assistant.voice({ text: 'x'.repeat(1001) })).ok, false);
  const calls = []; const odd = setup([], { fetch: falStub(calls, { host: 'fal.media.example.com' }) }); assert.equal((await odd.assistant.connectMedia(FAL)).ok, false); assert.equal(calls.length, 1);
});
