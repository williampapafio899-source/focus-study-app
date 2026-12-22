// Turns recorded speech into text on this computer. It runs as its own process so the app never freezes, and it is
// told never to look online: it only uses the files in models/whisper-base.
const path = require('node:path');
const { env, pipeline } = require('@huggingface/transformers');

env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = process.argv[2] + path.sep;
let ready;
const load = () => { ready ??= pipeline('automatic-speech-recognition', 'whisper-base', { dtype: 'q8', device: 'cpu' }); return ready; };

process.parentPort.on('message', async ({ data }) => {
  try {
    const listen = await load();
    if (!data.sound) { process.parentPort.postMessage({ id: data.id, text: '' }); return; }
    const { text } = await listen(data.sound, { language: 'english', task: 'transcribe', max_new_tokens: 200 });
    process.parentPort.postMessage({ id: data.id, text });
  } catch (error) { process.parentPort.postMessage({ id: data.id, error: String(error?.message ?? error).slice(0, 300) }); }
});
