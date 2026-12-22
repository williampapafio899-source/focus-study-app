import test from 'node:test';
import assert from 'node:assert/strict';
import { materialKind, readLocalText } from '../src/materials/material-loader.js';

test('classifies supported local study materials', () => {
  assert.equal(materialKind('chapter.PDF'), 'pdf');
  assert.equal(materialKind('notes.md'), 'text');
  assert.equal(materialKind('outline.txt'), 'text');
  assert.equal(materialKind('slides.pptx'), 'unsupported');
});

test('reads text locally without a network dependency', async () => {
  const file = { name: 'notes.txt', text: async () => 'local notes' };
  assert.equal(await readLocalText(file), 'local notes');
});
