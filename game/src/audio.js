// audio.js — synthesized WebAudio sound: no audio files at all.
// Short oscillator/noise effects for cards and hits, plus a slow
// forge-drone music loop (low pulse + sparse bell notes).

let ctx = null;
let master = null;
let musicTimer = null;
let muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch { ctx = null; }
}
export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, vol = 0.25, lowpass = 1200, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = lowpass;
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}

export const sfx = {
  playCard() { tone(520, 0.12, 'triangle', 0.16, 880); noiseBurst(0.08, 0.1, 2400); },
  attack() { noiseBurst(0.16, 0.3, 900); tone(150, 0.18, 'square', 0.14, 60); },
  bigHit() { noiseBurst(0.3, 0.42, 600); tone(90, 0.34, 'square', 0.24, 40); },
  block() { tone(300, 0.14, 'triangle', 0.2, 210); tone(620, 0.1, 'sine', 0.1); },
  hurt() { tone(220, 0.2, 'sawtooth', 0.16, 110); },
  poison() { tone(700, 0.22, 'sine', 0.12, 320); },
  buff() { tone(392, 0.16, 'triangle', 0.16); tone(587, 0.22, 'triangle', 0.16, null, 0.1); },
  draw() { noiseBurst(0.06, 0.07, 3200); },
  gold() { tone(1320, 0.12, 'sine', 0.14); tone(1760, 0.18, 'sine', 0.12, null, 0.07); },
  heal() { tone(523, 0.25, 'sine', 0.14); tone(784, 0.32, 'sine', 0.12, null, 0.12); },
  death() { tone(320, 0.5, 'sawtooth', 0.18, 50); noiseBurst(0.4, 0.25, 500); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.18, null, i * 0.13)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.42, 'triangle', 0.18, null, i * 0.17)); },
  click() { tone(660, 0.06, 'triangle', 0.1); },
  turn() { tone(440, 0.12, 'triangle', 0.13, 660); },
};

/* Slow forge drone: a low fifth pulse under sparse anvil-bell notes
   from a minor scale. Starts on first user gesture (initAudio). */
const BELL_NOTES = [220, 261.6, 293.7, 329.6, 392, 440];
export function startMusic() {
  if (!ctx || musicTimer) return;
  let step = 0;
  const tick = () => {
    if (!muted) {
      if (step % 4 === 0) tone(55, 1.6, 'sine', 0.16);
      if (step % 4 === 2) tone(82.4, 1.4, 'sine', 0.1);
      if (Math.random() < 0.55) {
        const note = BELL_NOTES[Math.floor(Math.random() * BELL_NOTES.length)];
        tone(note * 2, 0.9, 'sine', 0.045);
        tone(note * 3.01, 0.5, 'sine', 0.02);
      }
      if (Math.random() < 0.2) noiseBurst(0.05, 0.03, 5000); // distant hammer tap
    }
    step += 1;
  };
  tick();
  musicTimer = setInterval(tick, 1150);
}
