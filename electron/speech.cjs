const { utilityProcess } = require('electron');
const { existsSync } = require('node:fs');
const path = require('node:path');

const MODELS = path.join(__dirname, '..', 'models').replace('app.asar', 'app.asar.unpacked');
const MAX_SAMPLES = 16000 * 30;

function createSpeech() {
  let child; let next = 0; const waiting = new Map();
  const installed = () => ['encoder', 'decoder'].every((part) => existsSync(path.join(MODELS, 'whisper-base', 'onnx', part === 'encoder' ? 'encoder_model_quantized.onnx' : 'decoder_model_merged_quantized.onnx')));
  function start() {
    child = utilityProcess.fork(path.join(__dirname, 'speech-worker.cjs'), [MODELS], { serviceName: 'Focus speech' });
    child.on('message', ({ id, text, error }) => { waiting.get(id)?.(error ? { ok: false } : { ok: true, text }); waiting.delete(id); });
    child.on('exit', () => { child = undefined; for (const done of waiting.values()) done({ ok: false }); waiting.clear(); });
  }
  const send = (sound) => new Promise((resolve) => { if (!child) start(); next += 1; waiting.set(next, resolve); child.postMessage({ id: next, sound }); });
  return {
    prepare: () => ({ ok: installed() }),
    warm: () => (installed() ? send(null) : { ok: false }),
    async hear(sound) { return sound instanceof Float32Array && sound.length > 0 && sound.length <= MAX_SAMPLES && installed() ? send(sound) : { ok: false }; },
    close() { child?.kill(); }, // frees its memory when the call ends
  };
}

module.exports = { createSpeech };
