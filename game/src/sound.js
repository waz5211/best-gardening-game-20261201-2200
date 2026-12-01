// sound.js — tiny synthesized sounds (WebAudio, no audio files): a pop for
// planting, a splash for watering, a chime for harvest, coins for selling.

let context = null;
let enabled = true;

export function unlockAudio() {
  try {
    if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
    if (context.state === 'suspended') void context.resume();
  } catch {
    context = null;
  }
}

function tone(freq, dur, type, gain, when = 0) {
  if (!context || !enabled) return;
  try {
    const t0 = context.currentTime + when;
    const osc = context.createOscillator();
    const amp = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp);
    amp.connect(context.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch {
    // Audio is decoration; never break the game.
  }
}

function noise(dur, gain) {
  if (!context || !enabled) return;
  try {
    const t0 = context.currentTime;
    const len = Math.floor(context.sampleRate * dur);
    const buffer = context.createBuffer(1, len, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = context.createBufferSource();
    src.buffer = buffer;
    const amp = context.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200;
    src.connect(filter);
    filter.connect(amp);
    amp.connect(context.destination);
    src.start(t0);
  } catch {
    // Audio is decoration; never break the game.
  }
}

export const sfx = {
  plant() { tone(520, 0.12, 'sine', 0.12); tone(780, 0.1, 'sine', 0.08, 0.06); },
  water() { noise(0.25, 0.15); tone(300, 0.2, 'sine', 0.05); },
  harvest() { tone(660, 0.12, 'triangle', 0.12); tone(880, 0.16, 'triangle', 0.12, 0.08); },
  coin() { tone(990, 0.1, 'square', 0.06); tone(1320, 0.18, 'square', 0.06, 0.07); },
  error() { tone(180, 0.15, 'sawtooth', 0.06); },
  day() { tone(523, 0.14, 'triangle', 0.1); tone(659, 0.14, 'triangle', 0.1, 0.12); tone(784, 0.22, 'triangle', 0.1, 0.24); },
  refill() { noise(0.3, 0.1); },
};

export function setSoundEnabled(on) {
  enabled = on;
}
