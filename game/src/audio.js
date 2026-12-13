// Procedural WebAudio: cast whoosh, splash, bite plip, reel clicks,
// catch chime and shop coins. No files, no network.
let ctx = null;
let muted = false;

export function setMuted(v) { muted = v; }
export function isMuted() { return muted; }

function ac() {
  if (muted) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const osc = a.createOscillator(); const g = a.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noise(dur, filterFreq, gain = 0.1, delay = 0) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = filterFreq;
  const g = a.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}

export const sfx = {
  cast: () => noise(0.35, 1400, 0.07),
  splash: () => { noise(0.28, 700, 0.14); tone(320, 0.18, "sine", 0.05, 140); },
  nibble: () => tone(880, 0.07, "sine", 0.05, 660),
  bite: () => { tone(1180, 0.1, "square", 0.05); tone(1180, 0.12, "square", 0.05, null, 0.13); },
  hook: () => { noise(0.2, 900, 0.12); tone(520, 0.16, "triangle", 0.1, 780); },
  reelClick: () => tone(1900, 0.03, "square", 0.018),
  strain: () => tone(140, 0.14, "sawtooth", 0.035, 110),
  snap: () => { noise(0.12, 2600, 0.16); tone(900, 0.25, "sawtooth", 0.06, 180); },
  escape: () => tone(660, 0.3, "sine", 0.07, 300),
  caught: (rare) => {
    const notes = rare ? [523, 659, 784, 1046, 1318] : [523, 659, 784, 1046];
    notes.forEach((n, i) => tone(n, 0.28, "triangle", 0.1, null, i * 0.09));
    noise(0.4, 600, 0.1);
  },
  coin: () => { tone(1568, 0.09, "square", 0.045); tone(2093, 0.16, "square", 0.045, null, 0.07); },
  order: () => [784, 988, 1175].forEach((n, i) => tone(n, 0.22, "triangle", 0.09, null, i * 0.1)),
  deny: () => tone(220, 0.16, "square", 0.05, 180),
};
