// Decides when someone is talking. Takes short frames of 16 kHz sound and hands back whole sentences.
const FRAME = 512; // 32 ms
export const LISTEN = Object.freeze({ startFrames: 4, endFrames: 24, before: 10, shortest: 10, longest: 850, quiet: 0.009 });

export function createListener({ onSpeech, onStart = () => {} }) {
  let floor = 0.004; let loud = 0; let silent = 0; let recent = []; let speech = null;
  const reset = () => { loud = 0; silent = 0; recent = []; speech = null; };
  function finish() {
    const frames = speech; const spoken = frames.length - silent; reset();
    if (spoken < LISTEN.shortest) return;
    const sound = new Float32Array(frames.length * FRAME); frames.forEach((f, i) => sound.set(f, i * FRAME)); onSpeech(sound);
  }
  return {
    reset,
    get talking() { return Boolean(speech); },
    push(frame) {
      let sum = 0; for (const s of frame) sum += s * s; const level = Math.sqrt(sum / frame.length);
      const heard = level > Math.max(LISTEN.quiet, floor * (speech ? 2 : 3));
      if (!heard) floor += (level - floor) * 0.05; else floor += (level - floor) * 0.001;
      if (speech) {
        speech.push(frame); silent = heard ? 0 : silent + 1;
        if (silent >= LISTEN.endFrames || speech.length >= LISTEN.longest) finish();
      } else {
        recent.push(frame); if (recent.length > LISTEN.before + LISTEN.startFrames) recent.shift();
        loud = heard ? loud + 1 : 0; if (loud >= LISTEN.startFrames) { speech = recent; recent = []; silent = 0; onStart(); }
      }
      return level;
    },
  };
}

// Whisper writes notes like "[BLANK_AUDIO]" or "(music)" when nobody spoke.
export const cleanHeard = (text) => text.replace(/\[[^\]]*\]|\([^)]*\)|♪/g, ' ').replace(/\s+/g, ' ').trim();

// Splits streamed text into whole sentences that are ready to be read aloud.
export function sentenceReader(onSentence) {
  let rest = '';
  const say = (text) => { const plain = text.replace(/```[\s\S]*?```/g, ' ').replace(/[*`#]/g, '').replace(/^\s*[-\d.]+\s+/gm, '').replace(/\s+/g, ' ').trim(); if (/[\p{L}\p{N}]/u.test(plain)) onSentence(plain); };
  return { add(delta) { rest += delta; for (let m; (m = rest.match(/^[\s\S]*?(?:[.!?](?=\s)|\n)/));) { say(m[0]); rest = rest.slice(m[0].length); } }, end() { say(rest); rest = ''; } };
}
