// Lanternfin Cove — tiny synthesized soundscape. No audio files: every
// plink, splash and chime is built from oscillators and filtered noise,
// so the game stays a handful of text files and works fully offline.

let ctx = null;
let master = null;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startAmbience();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, type = "sine", vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, filterFreq, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

// Gentle looping water: slow-filtered noise breathing in and out.
function startAmbience() {
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.97 + white * 0.03;      // brownish, soft
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.055;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.14;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  lfo.start();
}

export const sfx = {
  cast()    { noiseBurst(0.35, 0.12, 1800); tone(620, 0.3, "sine", 0.05, 240); },
  plop()    { tone(340, 0.16, "sine", 0.22, 110); noiseBurst(0.18, 0.1, 900); },
  nibble()  { tone(880, 0.07, "triangle", 0.1); },
  bite()    { tone(1180, 0.12, "square", 0.08); tone(1560, 0.16, "square", 0.08, null, 0.09); noiseBurst(0.25, 0.16, 1200); },
  strike()  { noiseBurst(0.2, 0.18, 2000); tone(500, 0.18, "triangle", 0.14, 900); },
  reelTick(){ tone(1500 + Math.random() * 500, 0.03, "square", 0.025); },
  creak()   { tone(140, 0.22, "sawtooth", 0.05, 95); },
  snap()    { noiseBurst(0.12, 0.3, 3500); tone(900, 0.25, "sawtooth", 0.1, 180); },
  escape()  { tone(520, 0.35, "sine", 0.12, 210); noiseBurst(0.3, 0.08, 800, 0.05); },
  splash()  { noiseBurst(0.4, 0.2, 1100); },
  caught(rarity) {
    const base = rarity === "Legendary" ? 784 : rarity === "Epic" ? 659 : 523;
    [0, 4, 7, 12].forEach((semi, i) =>
      tone(base * Math.pow(2, semi / 12), 0.34, "triangle", 0.16, null, i * 0.1));
    if (rarity === "Legendary" || rarity === "Epic")
      [16, 19, 24].forEach((semi, i) =>
        tone(base * Math.pow(2, semi / 12), 0.5, "sine", 0.12, null, 0.42 + i * 0.12));
  },
  coin()    { tone(1320, 0.09, "square", 0.07); tone(1760, 0.18, "square", 0.07, null, 0.07); },
  buy()     { tone(740, 0.12, "triangle", 0.14); tone(1108, 0.22, "triangle", 0.14, null, 0.1); },
  denied()  { tone(220, 0.18, "square", 0.08); tone(185, 0.24, "square", 0.08, null, 0.14); },
  bell()    { tone(1046, 0.9, "sine", 0.14); tone(1568, 0.7, "sine", 0.06); },
  click()   { tone(980, 0.05, "triangle", 0.08); },
};
