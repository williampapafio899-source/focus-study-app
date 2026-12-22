// The voice call: listens through the microphone, and reads replies aloud with the voices built into Windows.
import { createListener } from '../assistant/listener.js';

const VOICE_KEY = 'focus.voice';
const WORKLET = `registerProcessor('focus-ear', class extends AudioWorkletProcessor { constructor() { super(); this.f = new Float32Array(512); this.n = 0; } process([input]) { const s = input[0]; if (s) for (let i = 0; i < s.length; i += 1) { this.f[this.n] = s[i]; this.n += 1; if (this.n === 512) { this.port.postMessage(this.f, [this.f.buffer]); this.f = new Float32Array(512); this.n = 0; } } return true; } });`;

export function createSpeaker({ storage, synth = window.speechSynthesis }) {
  let queue = 0; let idle = []; let generation = 0; let onTalk = () => {};
  const voices = () => synth.getVoices().filter((v) => v.localService && v.lang.startsWith('en'));
  const voice = () => { const all = voices(); return all.find((v) => v.voiceURI === storage.getItem(VOICE_KEY)) ?? all.find((v) => /zira|hazel|sonia|aria|jenny/i.test(v.name)) ?? all[0]; };
  const settle = () => { if (queue) return; onTalk(false); idle.splice(0).forEach((done) => done()); };
  return {
    voices, voice, choose(uri) { storage.setItem(VOICE_KEY, uri); }, watch(callback) { onTalk = callback; },
    get talking() { return queue > 0; },
    say(text, { onBoundary, onEnd } = {}) {
      const mine = generation; const words = new SpeechSynthesisUtterance(text); const chosen = voice(); if (chosen) words.voice = chosen; words.rate = 1.03;
      queue += 1; onTalk(true);
      const end = () => { if (mine !== generation) return; queue -= 1; onEnd?.(); settle(); };
      words.onend = end; words.onerror = end; if (onBoundary) words.onboundary = (event) => { if (mine === generation) onBoundary(event.charIndex); };
      synth.speak(words);
    },
    stop() { generation += 1; queue = 0; synth.cancel(); settle(); },
    quiet: () => (queue ? new Promise((done) => { idle.push(done); }) : Promise.resolve()),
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
