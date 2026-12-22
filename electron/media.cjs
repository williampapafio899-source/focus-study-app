// Pictures for lessons and a natural voice, from fal.ai. Used only after the learner adds their own fal.ai key.
const HOME = 'https://fal.run/';
const PICTURE_MODEL = 'fal-ai/flux-2/klein/9b';
const VOICE_MODEL = 'fal-ai/kokoro/american-english';
const PICTURE_COST = 0.0056; // $0.006 per megapixel, at 1280 x 720
const VOICE_COST = 0.02 / 1000; // per character
const VOICES = ['af_heart', 'af_bella', 'af_nicole', 'am_michael', 'am_puck'];
const STYLE = 'Hand-painted storybook illustration, warm cinematic light, layered depth, muted teal and amber colours, clean shapes, main subjects towards the left and right, calm open space in the middle. No text, letters, numbers, labels or logos.';

async function call(key, model, input, { fetch, signal, wait = 40_000 }) {
  const timeout = AbortSignal.timeout(wait);
  const response = await fetch(HOME + model, {
    method: 'POST', signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    headers: { Authorization: `Key ${key}`, 'Content-Type': 'application/json', 'X-Fal-Store-IO': '0' }, body: JSON.stringify(input),
  });
  if (!response.ok) { const error = new Error(`fal ${response.status}`); error.status = response.status; throw error; }
  return response.json();
}

async function makePicture(key, { prompt, seed }, options) {
  const reply = await call(key, PICTURE_MODEL, { prompt: `${prompt}. ${STYLE}`, seed, image_size: { width: 1280, height: 720 }, num_images: 1, sync_mode: true, output_format: 'jpeg' }, options);
  const url = reply?.images?.[0]?.url;
  if (reply?.has_nsfw_concepts?.[0] || typeof url !== 'string' || url.length > 8_000_000 || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(url)) throw new Error('unusable picture');
  return url;
}

async function makeVoice(key, { text, voice }, options) {
  const reply = await call(key, VOICE_MODEL, { prompt: text, voice: VOICES.includes(voice) ? voice : VOICES[0], speed: 1 }, options);
  const url = new URL(reply?.audio?.url);
  if (url.protocol !== 'https:' || !(url.hostname === 'fal.media' || url.hostname.endsWith('.fal.media'))) throw new Error('unexpected sound address');
  const sound = await options.fetch(url, { signal: AbortSignal.timeout(20_000), redirect: 'error' });
  const bytes = sound.ok ? new Uint8Array(await sound.arrayBuffer()) : null;
  if (!bytes?.length || bytes.length > 12_000_000) throw new Error('unusable sound');
  return bytes;
}

module.exports = { makePicture, makeVoice, PICTURE_COST, VOICE_COST, VOICES };
