// Tiny WebAudio synth: engine hum tied to speed, countdown beeps, finish jingle.
// Nothing is created until the first user gesture calls unlock().
let ctx = null;
let master = null;
let engine = null;
let muted = false;

export function unlock() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.85;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
}

function tone(freq, dur, type = 'square', vol = 0.08, delay = 0) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
}

export function beep(freq = 620, dur = 0.1, type = 'square', vol = 0.07) {
  tone(freq, dur, type, vol);
}

export function startEngine() {
  if (!ctx || engine) return;
  const o1 = ctx.createOscillator();
  const o2 = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  o1.type = 'sawtooth';
  o2.type = 'square';
  filter.type = 'lowpass';
  filter.frequency.value = 380;
  filter.Q.value = 5;
  gain.gain.value = 0;
  o1.connect(filter);
  o2.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  o1.start();
  o2.start();
  engine = { o1, o2, filter, gain };
}

/** ratio 0..~1.2 follows speed; on=false fades the hum out. */
export function updateEngine(ratio, on) {
  if (!engine) {
    if (!on) return;
    startEngine();
    if (!engine) return;
  }
  const t = ctx.currentTime;
  const r = Math.max(0, Math.min(1.25, ratio));
  engine.o1.frequency.setTargetAtTime(50 + r * 140, t, 0.06);
  engine.o2.frequency.setTargetAtTime(25 + r * 70, t, 0.06);
  engine.filter.frequency.setTargetAtTime(260 + r * 950, t, 0.08);
  engine.gain.gain.setTargetAtTime(on ? 0.035 + r * 0.03 : 0, t, on ? 0.05 : 0.12);
}

export function stopEngine() {
  if (engine) engine.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
}

export function jingle() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, 'triangle', 0.09, i * 0.14));
}

export function toggleMute() {
  muted = !muted;
  if (ctx && master) master.gain.setTargetAtTime(muted ? 0 : 0.85, ctx.currentTime, 0.02);
  return muted;
}

export function isMuted() {
  return muted;
}
