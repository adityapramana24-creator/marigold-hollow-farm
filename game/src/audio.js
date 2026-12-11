// Marigold Hollow — tiny sound effects, synthesized with WebAudio.
// No audio files: every sound is an oscillator or a noise burst made in
// code, so the game ships no assets and loads nothing over the network.

let audioContext = null;
let muted = false;

/** Lazily create the audio context on the first user gesture. */
export function ensureAudio() {
  if (muted) return null;
  try {
    if (!audioContext) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      audioContext = new Ctor();
    }
    if (audioContext.state === 'suspended') void audioContext.resume();
    return audioContext;
  } catch {
    return null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, duration, type, volume, when = 0) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function noiseBurst(duration, volume, lowpass) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start();
}

/** Named effects the game triggers: one function per sound. */
export const sfx = {
  till() {
    noiseBurst(0.12, 0.25, 500);
    tone(90, 0.1, 'sine', 0.2);
  },
  plant() {
    tone(520, 0.08, 'triangle', 0.16);
    tone(660, 0.1, 'triangle', 0.14, 0.07);
  },
  water() {
    noiseBurst(0.35, 0.14, 1800);
  },
  harvest() {
    tone(880, 0.09, 'triangle', 0.18);
    tone(1174, 0.12, 'triangle', 0.16, 0.08);
  },
  coin() {
    tone(1320, 0.08, 'sine', 0.15);
    tone(1760, 0.16, 'sine', 0.13, 0.07);
  },
  error() {
    tone(180, 0.14, 'square', 0.08);
  },
  sleep() {
    tone(392, 0.22, 'sine', 0.12);
    tone(330, 0.22, 'sine', 0.12, 0.18);
    tone(262, 0.34, 'sine', 0.12, 0.36);
  },
  cluck() {
    tone(420, 0.06, 'square', 0.06);
    tone(340, 0.07, 'square', 0.06, 0.08);
  },
  festival() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.15, i * 0.1));
  },
};
