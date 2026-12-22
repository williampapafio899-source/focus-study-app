// Fetches the open-source Whisper speech files (about 80 MB) that the voice call runs on this computer.
// It carries on from where it stopped, so it is safe to run again after a dropped connection.
import { createWriteStream, existsSync, statSync } from 'node:fs';
import { mkdir, rename } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import path from 'node:path';

const SOURCE = 'https://huggingface.co/onnx-community/whisper-base/resolve/main';
const FILES = ['config.json', 'generation_config.json', 'preprocessor_config.json', 'tokenizer.json', 'tokenizer_config.json', 'onnx/encoder_model_quantized.onnx', 'onnx/decoder_model_merged_quantized.onnx'];
const target = path.resolve('models', 'whisper-base');

async function get(name) {
  const file = path.join(target, name); const part = `${file}.part`;
  if (existsSync(file)) return;
  await mkdir(path.dirname(file), { recursive: true });
  const have = existsSync(part) ? statSync(part).size : 0;
  const response = await fetch(`${SOURCE}/${name}`, { headers: have ? { Range: `bytes=${have}-` } : {} });
  if (response.status !== 416) {
    if (!response.ok) throw new Error(`${name}: ${response.status}`);
    await pipeline(Readable.fromWeb(response.body), createWriteStream(part, { flags: response.status === 206 ? 'a' : 'w' }));
  }
  await rename(part, file);
}

for (const name of FILES) {
  for (let tries = 1; ; tries += 1) {
    try { await get(name); break; } catch (error) { if (tries === 40) throw error; await new Promise((resolve) => { setTimeout(resolve, 3000); }); }
  }
}
console.log(`Speech files are ready in ${target}`);
