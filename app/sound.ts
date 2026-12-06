// Small interface sounds, generated with the Web Audio API: no audio files to download and
// nothing to license. Off until the visitor turns them on; the choice is kept in localStorage.

export type Cue = "tick" | "whoosh" | "open" | "close";

const KEY = "sound";
const listeners = new Set<() => void>();

let on = false;
let loaded = false;
let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let noise: AudioBuffer | null = null;
let lastWhoosh = 0;

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    on = localStorage.getItem(KEY) === "on";
  } catch {}
}

export function soundOn(): boolean {
  load();
  return on;
}

export function setSound(next: boolean) {
  on = next;
  try {
    localStorage.setItem(KEY, next ? "on" : "off");
  } catch {}
  listeners.forEach((l) => l());
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function audio(): AudioContext | null {
  // Browsers only let audio start after the visitor has clicked, tapped or pressed a key. Creating
  // the context before that just logs a warning, so wait for it.
  const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
  if (ua && !ua.hasBeenActive) return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    // One soft low-pass and a master level for every cue, so nothing is ever sharp or loud.
    const soften = ctx.createBiquadFilter();
    soften.type = "lowpass";
    soften.frequency.value = 5000;
    out = ctx.createGain();
    out.gain.value = 0.9;
    out.connect(soften).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

// A gain envelope: silent, up to `peak` after `attack`, then a smooth fade over `decay`.
function envelope(c: AudioContext, t: number, peak: number, attack: number, decay: number) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  return g;
}

function burst(c: AudioContext, t: number, length: number) {
  const src = c.createBufferSource();
  src.buffer = noise;
  src.start(t, Math.random() * 0.5);
  src.stop(t + length);
  return src;
}

function pluck(c: AudioContext, t: number, freq: number) {
  const osc = c.createOscillator();
  osc.type = "triangle";
  osc.frequency.value = freq;
  osc.connect(envelope(c, t, 0.06, 0.005, 0.28)).connect(out!);
  osc.start(t);
  osc.stop(t + 0.32);
}

export function play(cue: Cue) {
  if (!soundOn() || typeof window === "undefined") return;
  const c = audio();
  if (!c || !out) return;
  const t = c.currentTime + 0.005;

  if (cue === "tick") {
    // A dry tap, like a pencil on paper.
    const band = c.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 3200;
    band.Q.value = 1.2;
    burst(c, t, 0.04).connect(band).connect(envelope(c, t, 0.09, 0.001, 0.025)).connect(out);
    return;
  }

  if (cue === "whoosh") {
    // Held arrow keys would fire one per repeat; one whoosh per 120 ms is plenty.
    const now = performance.now();
    if (now - lastWhoosh < 120) return;
    lastWhoosh = now;
    // Air rushing past: noise through a band that sweeps up, then settles.
    const band = c.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = 1.5;
    band.frequency.setValueAtTime(350, t);
    band.frequency.exponentialRampToValueAtTime(1400, t + 0.22);
    band.frequency.exponentialRampToValueAtTime(900, t + 0.42);
    burst(c, t, 0.45).connect(band).connect(envelope(c, t, 0.05, 0.08, 0.34)).connect(out);
    // Under it, the bomber's low rumble as it sets off.
    const low = c.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.setValueAtTime(160, t);
    low.frequency.exponentialRampToValueAtTime(320, t + 0.6);
    burst(c, t, 0.65).connect(low).connect(envelope(c, t, 0.12, 0.12, 0.5)).connect(out);
    return;
  }

  // Preview: two soft notes, rising to open and falling to close.
  const [a, b] = cue === "open" ? [523.25, 783.99] : [783.99, 523.25];
  pluck(c, t, a);
  pluck(c, t + 0.07, b);
}
