// Lantern Vale — original WebAudio sound: wind bed, footsteps, cart creak,
// pickup/deliver/lantern/shard chimes and a completion arpeggio. No samples.

let ctx = null;
let master = null;
let muted = false;
let windGain = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startWind();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function startWind() {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
    data[i] = last * 3.2;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  windGain = ctx.createGain();
  windGain.gain.value = 0.05;
  source.connect(filter).connect(windGain).connect(master);
  source.start();
}

export function setWindLevel(speedRatio) {
  if (windGain && ctx) {
    windGain.gain.setTargetAtTime(0.04 + speedRatio * 0.10, ctx.currentTime, 0.25);
  }
}

function tone(freq, start, duration, type = 'sine', volume = 0.16) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t = ctx.currentTime + start;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + duration + 0.05);
}

export function playStep(sprinting) {
  tone(sprinting ? 92 : 78, 0, 0.09, 'triangle', 0.05);
}

export function playCartCreak() {
  tone(140 + Math.random() * 60, 0, 0.16, 'sawtooth', 0.018);
}

export function playQuestEvent(event) {
  if (event === 'pickup') { tone(523, 0, 0.18); tone(784, 0.09, 0.24); }
  if (event === 'deliver') { tone(523, 0, 0.2); tone(659, 0.1, 0.2); tone(784, 0.2, 0.34); }
  if (event === 'lantern') { tone(880, 0, 0.4, 'sine', 0.13); tone(1318, 0.07, 0.5, 'sine', 0.08); }
  if (event === 'shard') { tone(1175, 0, 0.16, 'triangle', 0.13); tone(1568, 0.06, 0.22, 'triangle', 0.1); }
  if (event === 'mount') { tone(330, 0, 0.14, 'triangle', 0.1); tone(440, 0.08, 0.18, 'triangle', 0.1); }
  if (event === 'jump') { tone(280, 0, 0.12, 'sine', 0.05); }
  if (event === 'complete') {
    [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.14, 0.5, 'triangle', 0.15));
  }
}
