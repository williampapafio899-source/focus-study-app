// The voice call: listens through the microphone, and reads replies aloud with the voices built into Windows.
import { createListener } from '../assistant/listener.js';

const VOICE_KEY = 'focus.voice';
const WORKLET = `registerProcessor('focus-ear', class extends AudioWorkletProcessor { constructor() { super(); this.f = new Float32Array(512); this.n = 0; } process([input]) { const s = input[0]; if (s) for (let i = 0; i < s.length; i += 1) { this.f[this.n] = s[i]; this.n += 1; if (this.n === 512) { this.port.postMessage(this.f, [this.f.buffer]); this.f = new Float32Array(512); this.n = 0; } } return true; } });`;

// Speaks one piece of text after another. With a fal.ai key it uses a natural voice, fetched ahead of time so there
// are no gaps; without one, or when that fails, it uses the voices built into Windows.
export function createSpeaker({ storage, fetchVoice, synth = window.speechSynthesis }) {
  let waiting = []; let current; let generation = 0; let idle = []; let onTalk = () => {}; let natural = false; let sounds = new Map();
  const windowsVoices = () => synth.getVoices().filter((v) => v.localService && v.lang.startsWith('en'));
  const NATURAL = [['af_heart', 'Heart'], ['af_bella', 'Bella'], ['af_nicole', 'Nicole, soft'], ['am_michael', 'Michael'], ['am_puck', 'Puck']];
  const voices = () => (natural ? NATURAL.map(([id, name]) => ({ id, name })) : windowsVoices().map((v) => ({ id: v.voiceURI, name: v.name.replace(/ - .*/, '') })));
  const chosen = () => { const all = voices(); return (all.find((v) => v.id === storage.getItem(VOICE_KEY)) ?? all.find((v) => /zira|hazel|sonia|aria|jenny/i.test(v.name)) ?? all[0])?.id; };
  const settle = () => { onTalk(false); idle.splice(0).forEach((done) => done()); };
  function sound(text) {
    const voice = chosen(); const name = `${voice}|${text}`;
    if (!sounds.has(name)) { if (sounds.size > 40) sounds.delete(sounds.keys().next().value); sounds.set(name, fetchVoice({ text, voice }).then((r) => (r.ok ? r.sound : null)).catch(() => null)); }
    return sounds.get(name);
  }
  async function next() {
    if (current) return; const item = waiting.shift(); if (!item) { settle(); return; }
    current = item; const mine = generation; const end = () => { if (mine !== generation || current !== item) return; current = undefined; item.onEnd?.(); next(); };
    const bytes = item.natural ? await sound(item.text) : null; if (mine !== generation) return;
    if (bytes) {
      const url = URL.createObjectURL(new Blob([bytes])); const audio = new Audio(url); item.audio = audio;
      const follow = setInterval(() => { if (audio.duration) item.onBoundary?.(Math.floor((audio.currentTime / audio.duration) * item.text.length)); }, 90);
      item.release = () => { clearInterval(follow); audio.pause(); URL.revokeObjectURL(url); }; const finish = () => { item.release(); end(); };
      audio.onended = finish; audio.onerror = finish; if (!item.held) audio.play().catch(finish); return;
    }
    const words = new SpeechSynthesisUtterance(item.text); const voice = windowsVoices(); words.voice = voice.find((v) => v.voiceURI === chosen()) ?? voice.find((v) => /zira|hazel|sonia|aria|jenny/i.test(v.name)) ?? voice[0] ?? null; words.rate = 1.03;
    words.onend = end; words.onerror = end; words.onboundary = (event) => { if (mine === generation) item.onBoundary?.(event.charIndex); }; synth.speak(words);
  }
  return {
    voices, chosen, choose(id) { storage.setItem(VOICE_KEY, id); }, watch(callback) { onTalk = callback; },
    natural(on) { natural = on; sounds = new Map(); },
    get loading() { return Boolean(current?.natural && !current.audio); },
    get talking() { return Boolean(current) || waiting.length > 0; },
    prepare(text) { if (natural) sound(text); },
    say(text, options = {}) { const item = { text, natural, ...options }; if (natural) sound(text); waiting.push(item); onTalk(true); next(); },
    // Holds a natural voice in place. Returns false for Windows voices, which can only stop.
    hold(on) { if (!current?.natural) return false; current.held = on; if (current.audio) { if (on) current.audio.pause(); else current.audio.play(); } return Boolean(current.audio); },
    stop() { generation += 1; waiting = []; current?.release?.(); current = undefined; synth.cancel(); settle(); },
    quiet: () => (current || waiting.length ? new Promise((done) => { idle.push(done); }) : Promise.resolve()),
  };
}

export async function openMicrophone({ onLevel, onStart, onSpeech, canHear }) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
  const context = new AudioContext({ sampleRate: 16000 }); const url = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }));
  const close = () => { stream.getTracks().forEach((track) => track.stop()); if (context.state !== 'closed') context.close(); };
  try { await context.audioWorklet.addModule(url); } catch (error) { close(); throw error; } finally { URL.revokeObjectURL(url); }
  const ear = new AudioWorkletNode(context, 'focus-ear', { numberOfOutputs: 0 }); context.createMediaStreamSource(stream).connect(ear);
  const listener = createListener({ onSpeech, onStart }); let muted = false;
  ear.port.onmessage = ({ data }) => { if (muted || !canHear()) { listener.reset(); onLevel(0); return; } onLevel(listener.push(data)); };
  return { close, mute(value) { muted = value; stream.getAudioTracks().forEach((track) => { track.enabled = !value; }); } };
}
