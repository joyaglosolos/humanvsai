// Sounds are generated with the Web Audio API (no audio files). They play from
// the Host window, where the host has clicked, so the browser allows audio.
import confetti from 'canvas-confetti';

let ctx;

function audio() {
  ctx ||= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(c, master, { freq, start, dur, type = 'triangle', vol = 0.5, slideTo }) {
  const t0 = c.currentTime + 0.05 + start;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function play(notes, volume = 0.35) {
  try {
    const c = audio();
    const master = c.createGain();
    master.gain.value = volume;
    master.connect(c.destination);
    notes.forEach((n) => tone(c, master, n));
  } catch {
    /* no audio available */
  }
}

/** Human reveal: a warm "ta-da!" */
export function playHuman() {
  play([
    ...[392, 523.25, 659.25, 783.99].map((freq, i) => ({ freq, start: i * 0.11, dur: 0.25, type: 'square', vol: 0.25 })),
    { freq: 1046.5, start: 0.48, dur: 0.15, type: 'square', vol: 0.3 },
    ...[523.25, 659.25, 783.99, 1046.5].map((freq) => ({ freq, start: 0.66, dur: 1.4, vol: 0.45 })),
    { freq: 130.81, start: 0.66, dur: 1.4, type: 'sine', vol: 0.5 },
  ]);
}

/** AI reveal: robot bleeps and a "computing" sweep. */
export function playAi() {
  const bleeps = [880, 1320, 660, 1760, 990, 1480, 740, 1980];
  play([
    ...bleeps.map((freq, i) => ({ freq, start: i * 0.07, dur: 0.06, type: 'square', vol: 0.3 })),
    { freq: 220, start: 0.62, dur: 0.5, type: 'sawtooth', vol: 0.25, slideTo: 1760 },
    { freq: 1760, start: 1.15, dur: 0.6, type: 'square', vol: 0.2 },
    { freq: 2637, start: 1.15, dur: 0.6, type: 'sine', vol: 0.2 },
  ]);
}

/** Time's up: a short low buzzer. */
export function playBuzzer() {
  play([
    { freq: 130, start: 0, dur: 0.35, type: 'sawtooth', vol: 0.4 },
    { freq: 123, start: 0.4, dur: 0.5, type: 'sawtooth', vol: 0.4 },
  ], 0.3);
}

const HUMAN_COLORS = ['#f2c14e', '#d99e1f', '#3fb950', '#ffffff'];
const AI_COLORS = ['#58a6ff', '#a371f7', '#39c5cf', '#ffffff'];

export function fireConfetti(answer) {
  const colors = answer === 'human' ? HUMAN_COLORS : AI_COLORS;
  const base = { colors, disableForReducedMotion: true, zIndex: 50 };
  confetti({ ...base, particleCount: 140, spread: 100, startVelocity: 55, origin: { y: 0.6 } });
  const end = Date.now() + 1800;
  (function frame() {
    confetti({ ...base, particleCount: 5, angle: 60, spread: 60, origin: { x: 0, y: 0.75 } });
    confetti({ ...base, particleCount: 5, angle: 120, spread: 60, origin: { x: 1, y: 0.75 } });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
}
