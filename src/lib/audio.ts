"use client";

/*
 * All sounds are synthesised with the Web Audio API — no audio files to load,
 * and nothing plays until the user has interacted (autoplay-safe).
 */

let ctx: AudioContext | null = null;

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, start: number, dur: number, gain = 0.12, type: OscillatorType = "sine", dest?: AudioNode) {
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(gain, start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(dest ?? c.destination);
  o.start(start);
  o.stop(start + dur + 0.05);
}

/** A bell: fundamental + inharmonic partials. */
function bell(freq: number, start: number, gain = 0.08, dest?: AudioNode) {
  tone(freq, start, 1.6, gain, "sine", dest);
  tone(freq * 2.01, start, 1.0, gain * 0.5, "sine", dest);
  tone(freq * 3.01, start, 0.6, gain * 0.25, "sine", dest);
  tone(freq * 4.2, start, 0.3, gain * 0.12, "sine", dest);
}

export const sfx = {
  tick() {
    const c = ac();
    if (c) tone(880, c.currentTime, 0.15, 0.08, "triangle");
  },
  go() {
    const c = ac();
    if (c) tone(1320, c.currentTime, 0.25, 0.1, "triangle");
  },
  shutter() {
    const c = ac();
    if (!c) return;
    const len = Math.floor(c.sampleRate * 0.09);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const src = c.createBufferSource();
    const g = c.createGain();
    const f = c.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = 1800;
    g.gain.value = 0.35;
    src.buffer = buf;
    src.connect(f).connect(g).connect(c.destination);
    src.start();
  },
  chime() {
    const c = ac();
    if (!c) return;
    const t = c.currentTime;
    [1046.5, 1318.5, 1568, 2093].forEach((f, i) => bell(f, t + i * 0.09, 0.05));
  },
  bells() {
    const c = ac();
    if (!c) return;
    const t = c.currentTime;
    [784, 988, 1175, 988, 1568].forEach((f, i) => bell(f, t + i * 0.22, 0.06));
  },
  /** Mechanical printer whirr for ~durationSec. */
  printer(durationSec = 3.2) {
    const c = ac();
    if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    const lfo = c.createOscillator();
    const lfoGain = c.createGain();
    const g = c.createGain();
    const f = c.createBiquadFilter();
    o.type = "sawtooth";
    o.frequency.value = 95;
    lfo.frequency.value = 14;
    lfoGain.gain.value = 18;
    lfo.connect(lfoGain).connect(o.frequency);
    f.type = "lowpass";
    f.frequency.value = 700;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.05, t + 0.2);
    g.gain.setValueAtTime(0.05, t + durationSec - 0.3);
    g.gain.linearRampToValueAtTime(0, t + durationSec);
    o.connect(f).connect(g).connect(c.destination);
    o.start(t);
    lfo.start(t);
    o.stop(t + durationSec + 0.1);
    lfo.stop(t + durationSec + 0.1);
  },
};

/* ------------------------- background music ------------------------- */
// An original, gentle music-box waltz (3/4) — loops quietly.
const MELODY: [number, number][] = [
  // [semitones from A4, beats]; NaN = rest
  [7, 1], [11, 1], [14, 1], [12, 2], [11, 1],
  [9, 1], [11, 1], [12, 1], [11, 3],
  [4, 1], [7, 1], [11, 1], [9, 2], [7, 1],
  [6, 1], [7, 1], [9, 1], [2, 3],
  [7, 1], [11, 1], [14, 1], [16, 2], [14, 1],
  [12, 1], [11, 1], [9, 1], [11, 3],
  [9, 1], [7, 1], [6, 1], [7, 2], [11, 1],
  [9, 2], [6, 1], [7, 3],
];
const BASS = [-14, -17, -19, -12, -14, -17, -12, -14]; // one note per bar-pair
const BEAT = 0.42;

let musicGain: GainNode | null = null;
let musicTimer: number | null = null;

function scheduleLoop(startAt: number) {
  const c = ac();
  if (!c || !musicGain) return 0;
  let t = startAt;
  for (const [semi, beats] of MELODY) {
    if (!Number.isNaN(semi)) bell(440 * Math.pow(2, semi / 12), t, 0.07, musicGain);
    t += beats * BEAT;
  }
  const total = t - startAt;
  BASS.forEach((semi, i) => tone(440 * Math.pow(2, semi / 12), startAt + i * 6 * BEAT, 6 * BEAT, 0.05, "triangle", musicGain!));
  return total;
}

export function startMusic() {
  const c = ac();
  if (!c || musicGain) return;
  musicGain = c.createGain();
  musicGain.gain.value = 0.0001;
  musicGain.gain.exponentialRampToValueAtTime(0.6, c.currentTime + 1.5);
  musicGain.connect(c.destination);
  let next = c.currentTime + 0.1;
  const loop = () => {
    if (!musicGain) return;
    const len = scheduleLoop(next);
    next += len + BEAT * 3;
    musicTimer = window.setTimeout(loop, (next - c.currentTime - 1) * 1000);
  };
  loop();
}

export function stopMusic() {
  const c = ac();
  if (musicTimer) window.clearTimeout(musicTimer);
  musicTimer = null;
  if (c && musicGain) {
    const g = musicGain;
    g.gain.cancelScheduledValues(c.currentTime);
    g.gain.setValueAtTime(g.gain.value, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.6);
    window.setTimeout(() => g.disconnect(), 800);
  }
  musicGain = null;
}
