// audio.js — every sound is a WebAudio oscillator; the game ships no audio files.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; return muted; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  if (muted) return;
  try {
    const ac = ensureContext();
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch { /* sound is decoration; never break the game for it */ }
}

export const sfx = {
  cast() { tone(520, 0.28, 'sine', 0.05, 180); },
  splash() { tone(220, 0.18, 'triangle', 0.07, 90); tone(340, 0.12, 'sine', 0.04, 140, 0.05); },
  bite() { tone(880, 0.1, 'square', 0.045); tone(1174, 0.14, 'square', 0.045, null, 0.11); },
  reelTick() { tone(660 + Math.random() * 120, 0.045, 'triangle', 0.025); },
  strain() { tone(140, 0.16, 'sawtooth', 0.035, 110); },
  caught() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.07, null, i * 0.09)); },
  escaped() { tone(392, 0.3, 'sine', 0.06, 196); },
  coin() { tone(1318, 0.09, 'square', 0.04); tone(1760, 0.16, 'square', 0.04, null, 0.07); },
  click() { tone(740, 0.06, 'triangle', 0.04); },
};
