import confetti from 'canvas-confetti';

let ctx: AudioContext | null = null;
let soundOn = true;
let hapticsOn = true;
export function configureFx(o: { sound: boolean; haptics: boolean }) {
  soundOn = o.sound;
  hapticsOn = o.haptics;
}

function tone(freq: number, at: number, dur: number, type: OscillatorType = 'sine', vol = 0.08) {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, ctx.currentTime + at);
  g.gain.setValueAtTime(0, ctx.currentTime + at);
  g.gain.linearRampToValueAtTime(vol, ctx.currentTime + at + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
  o.connect(g).connect(ctx.destination);
  o.start(ctx.currentTime + at);
  o.stop(ctx.currentTime + at + dur + 0.05);
}

const SOUNDS = {
  check: () => { tone(660, 0, 0.12, 'triangle'); tone(990, 0.06, 0.16, 'triangle'); },
  undo: () => tone(330, 0, 0.12, 'triangle', 0.05),
  tick: () => tone(880, 0, 0.04, 'square', 0.025),
  perfect: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.25, 'triangle')),
  levelup: () => [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.07, 0.35, 'triangle', 0.07)),
  damage: () => { tone(180, 0, 0.25, 'sawtooth', 0.05); tone(120, 0.08, 0.3, 'sawtooth', 0.04); },
  done: () => [784, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.3, 'sine', 0.09)),
};
export type SoundName = keyof typeof SOUNDS;

export function play(name: SoundName) {
  if (!soundOn) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    SOUNDS[name]();
  } catch { /* audio unavailable */ }
}

export function buzz(pattern: number | number[] = 12) {
  if (hapticsOn && 'vibrate' in navigator) navigator.vibrate(pattern);
}

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const accent = () => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#c6f135';

export function celebrate(big = false) {
  if (reduced()) return;
  const colors = [accent(), '#ffffff', '#ffb340', '#5ab8ff'];
  if (!big) {
    confetti({ particleCount: 70, spread: 70, startVelocity: 38, origin: { y: 0.75 }, colors, scalar: 0.9 });
    return;
  }
  const end = Date.now() + 900;
  (function frame() {
    confetti({ particleCount: 6, angle: 60, spread: 60, origin: { x: 0, y: 0.7 }, colors });
    confetti({ particleCount: 6, angle: 120, spread: 60, origin: { x: 1, y: 0.7 }, colors });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
}
