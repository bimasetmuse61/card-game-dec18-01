// audio.js — every sound is synthesised with WebAudio: card slides, suit
// chimes, combo swells, the floodback warning bell, and a slow sea ambient.
// No audio files, no network. Starts on first user gesture.

let ctx = null;
let muted = false;
let ambientNodes = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    startAmbient();
  } catch { ctx = null; }
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  if (ambientNodes) ambientNodes.gain.gain.value = muted ? 0 : 0.05;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(vol, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noiseBurst(dur, vol, filterFreq, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t);
}

const SUIT_NOTES = { ember: 220, tide: 330, thorn: 262, star: 523 };

export const sfx = {
  deal() { noiseBurst(0.12, 0.10, 2400); },
  flip() { noiseBurst(0.08, 0.08, 3600); },
  play(suit, value) {
    noiseBurst(0.14, 0.12, 1800);
    tone(SUIT_NOTES[suit] * (1 + value / 24), 0.35, 'triangle', 0.14);
    tone(SUIT_NOTES[suit] * 2, 0.22, 'sine', 0.06, null, 0.04);
  },
  combo() {
    [392, 494, 587, 784].forEach((f, i) => tone(f, 0.5, 'triangle', 0.13, null, i * 0.07));
    noiseBurst(0.4, 0.06, 900, 0.05);
  },
  anchor() { tone(140, 0.4, 'sine', 0.18, 55); noiseBurst(0.25, 0.08, 500); },
  hit(big) {
    noiseBurst(0.2, big ? 0.22 : 0.13, 700);
    tone(big ? 90 : 120, 0.3, 'sine', 0.2, 45);
  },
  hurt() { tone(196, 0.35, 'sawtooth', 0.08, 98); noiseBurst(0.2, 0.1, 600); },
  shield() { tone(660, 0.25, 'sine', 0.08, 880); },
  floodback() { tone(1046, 0.7, 'sine', 0.10); tone(1046, 0.7, 'sine', 0.08, null, 0.28); },
  counter() { tone(880, 0.3, 'triangle', 0.12, 1320); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.8, 'triangle', 0.14, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.9, 'sine', 0.13, null, i * 0.22)); },
  draft() { tone(587, 0.4, 'triangle', 0.1); tone(880, 0.5, 'triangle', 0.1, null, 0.1); },
  click() { tone(740, 0.07, 'sine', 0.06); },
  denied() { tone(160, 0.18, 'square', 0.05, 120); },
};

function startAmbient() {
  if (!ctx || ambientNodes) return;
  const gain = ctx.createGain();
  gain.gain.value = muted ? 0 : 0.05;
  gain.connect(ctx.destination);
  // Slow sea: filtered noise breathing on an LFO.
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { last = last * 0.98 + (Math.random() * 2 - 1) * 0.02; data[i] = last * 8; }
  const sea = ctx.createBufferSource();
  sea.buffer = buffer;
  sea.loop = true;
  const seaFilter = ctx.createBiquadFilter();
  seaFilter.type = 'lowpass';
  seaFilter.frequency.value = 420;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 180;
  lfo.connect(lfoGain).connect(seaFilter.frequency);
  sea.connect(seaFilter).connect(gain);
  sea.start();
  lfo.start();
  // A low drone fifth underneath.
  for (const freq of [73.4, 110]) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = 0.16;
    osc.connect(g).connect(gain);
    osc.start();
  }
  ambientNodes = { gain };
}
