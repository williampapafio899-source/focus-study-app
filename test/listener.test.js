import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanHeard, createListener, LISTEN, sentenceReader } from '../src/assistant/listener.js';
import { captions } from '../src/ui/lesson-player.js';
import { trail } from '../src/ui/roadmap.js';

const frame = (level) => new Float32Array(512).fill(level);
const feed = (listener, level, count) => { for (let i = 0; i < count; i += 1) listener.push(frame(level)); };

test('a spoken sentence is handed over once, after a pause', () => {
  const heard = []; const listener = createListener({ onSpeech: (s) => heard.push(s) });
  feed(listener, 0.001, 30); feed(listener, 0.1, 40); assert.equal(listener.talking, true); assert.equal(heard.length, 0);
  feed(listener, 0.001, LISTEN.endFrames + 5); assert.equal(heard.length, 1); assert.ok(heard[0].length >= 40 * 512); assert.equal(listener.talking, false);
});
test('clicks, silence and steady noise are ignored', () => {
  const heard = []; const listener = createListener({ onSpeech: (s) => heard.push(s) });
  feed(listener, 0.001, 100); feed(listener, 0.3, 2); feed(listener, 0.001, 60); feed(listener, 0.006, 200); assert.equal(heard.length, 0);
});
test('very long speech is cut before the engine limit of 30 seconds', () => {
  const heard = []; const listener = createListener({ onSpeech: (s) => heard.push(s) }); feed(listener, 0.2, 1000); assert.ok(heard[0].length <= 480000);
});
test('engine notes are removed from what was heard', () => { assert.equal(cleanHeard(' [BLANK_AUDIO] '), ''); assert.equal(cleanHeard('(music) Hello  there'), 'Hello there'); });
test('streamed text is read aloud one whole sentence at a time, without symbols', () => {
  const said = []; const reader = sentenceReader((s) => said.push(s)); for (const ch of 'Hi **there**. Pi is 3.14 today!\n- One\n---\nLast') reader.add(ch); reader.end();
  assert.deepEqual(said, ['Hi there.', 'Pi is 3.14 today!', 'One', 'Last']);
});
test('the roadmap path passes through every step', () => { assert.equal(trail([[1, 2], [3, 10]]), 'M1 2 C1 6 3 6 3 10'); });
test('captions keep every word and its place', () => {
  const text = 'One two. Three four? Five'; const lines = captions(text); assert.deepEqual(lines.map((line) => line.map((w) => w.word).join(' ')), ['One two.', 'Three four?', 'Five']);
  for (const { word, at } of lines.flat()) assert.equal(text.slice(at, at + word.length), word);
});
