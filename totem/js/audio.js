// Audio synthétisé (aucun fichier) : effets et musique en boucle. Volumes musique / sons séparés.
let ctx = null, master, sfxG, musG, noiseBuf;
const settings = { music: true, sfx: true };
let musicTimer = null, step = 0, nextT = 0, intensity = 0;
let musicLevel = 0.5; // pistes enregistrées ; 0.16 pour la musique de secours générée en direct

export function audioSettings() { return settings; }
export function setAudio(key, on) {
  settings[key] = on;
  if (!ctx) return;
  const g = key === 'music' ? musG : sfxG;
  g.gain.setTargetAtTime(on ? (key === 'music' ? musicLevel : 0.8) : 0, ctx.currentTime, 0.05);
}

export function initAudio() {
  try {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC({ latencyHint: 'interactive' });
    master = ctx.createGain(); master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
    sfxG = ctx.createGain(); sfxG.gain.value = settings.sfx ? 0.8 : 0; sfxG.connect(master);
    musG = ctx.createGain(); musG.gain.value = settings.music ? musicLevel : 0; musG.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    loadTracks();
  } catch (e) { ctx = null; }
}

const vary = (f) => f * (0.92 + Math.random() * 0.16);

function tone({ f = 440, f2, type = 'sine', dur = 0.15, vol = 0.3, delay = 0, dest, at }) {
  if (!ctx) return;
  const t = at ?? ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(dest || sfxG);
  o.start(t); o.stop(t + dur + 0.03);
}
function noise({ dur = 0.2, vol = 0.3, freq = 1200, f2, q = 1, type = 'lowpass', delay = 0, dest, at }) {
  if (!ctx) return;
  const t = at ?? ctx.currentTime + delay;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t);
  if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(dest || sfxG);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.03);
}

export const sfx = {
  click() { tone({ f: 700, f2: 1100, type: 'triangle', dur: 0.06, vol: 0.25 }); noise({ dur: 0.03, vol: 0.12, freq: 3000, type: 'bandpass' }); },
  select() { tone({ f: 523, dur: 0.08, vol: 0.2, type: 'square' }); tone({ f: 784, dur: 0.12, vol: 0.2, type: 'square', delay: 0.07 }); },
  shot(kind, near = 1) {
    const v = 0.5 * near;
    if (kind === 'spread') { noise({ dur: 0.16, vol: 0.5 * v, freq: 2200, f2: 300 }); tone({ f: vary(180), f2: 60, type: 'square', dur: 0.1, vol: 0.18 * v }); }
    else if (kind === 'bolt') { tone({ f: vary(1400), f2: 500, type: 'sawtooth', dur: 0.12, vol: 0.12 * v }); noise({ dur: 0.07, vol: 0.2 * v, freq: 5000, type: 'highpass' }); }
    else if (kind === 'lob' || kind === 'bigbomb') { tone({ f: vary(300), f2: 650, type: 'triangle', dur: 0.18, vol: 0.25 * v }); }
    else if (kind === 'pierce') { tone({ f: 300, f2: 1800, type: 'sawtooth', dur: 0.25, vol: 0.2 * v }); noise({ dur: 0.25, vol: 0.25 * v, freq: 800, f2: 6000, type: 'bandpass', q: 3 }); }
    else if (kind === 'charge') { noise({ dur: 0.4, vol: 0.4 * v, freq: 300, f2: 1500, type: 'bandpass', q: 2 }); tone({ f: 90, f2: 200, type: 'square', dur: 0.3, vol: 0.2 * v }); }
  },
  hit(mine) { tone({ f: vary(mine ? 520 : 300), f2: 120, type: 'square', dur: 0.08, vol: 0.22 }); noise({ dur: 0.06, vol: 0.25, freq: 1800 }); },
  hurt() { tone({ f: 220, f2: 90, type: 'sawtooth', dur: 0.14, vol: 0.2 }); },
  boom(big) { noise({ dur: big ? 0.9 : 0.5, vol: big ? 0.9 : 0.6, freq: 1400, f2: 60 }); tone({ f: big ? 110 : 150, f2: 35, type: 'sine', dur: big ? 0.7 : 0.4, vol: 0.6 }); },
  crate() { noise({ dur: 0.25, vol: 0.45, freq: 900, f2: 200, type: 'bandpass', q: 1.5 }); tone({ f: 200, f2: 90, type: 'triangle', dur: 0.12, vol: 0.25 }); },
  ko(mine) { [0, 0.08, 0.16].forEach((d, i) => tone({ f: (mine ? [660, 880, 1320] : [440, 330, 220])[i], type: 'square', dur: 0.12, vol: 0.18, delay: d })); },
  superReady() { [0, 0.06, 0.12, 0.18].forEach((d, i) => tone({ f: [784, 988, 1175, 1568][i], type: 'triangle', dur: 0.14, vol: 0.2, delay: d })); },
  spawn() { tone({ f: 400, f2: 900, type: 'sine', dur: 0.25, vol: 0.15 }); },
  beep(hi) { tone({ f: hi ? 1046 : 523, type: 'square', dur: hi ? 0.45 : 0.18, vol: 0.22 }); },
  win() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone({ f, type: 'square', dur: i === 5 ? 0.6 : 0.16, vol: 0.2, delay: i * 0.13 })); },
  lose() { [392, 349, 311, 262].forEach((f, i) => tone({ f, type: 'triangle', dur: i === 3 ? 0.7 : 0.25, vol: 0.25, delay: i * 0.22 })); },
};

// ---------- Musique : boucle de 4 mesures, Do – La m – Fa – Sol, 116 bpm ----------
const BPM = 116, STEP = 60 / BPM / 4;
const ROOTS = [48, 45, 41, 43];
const TRIADS = [[0, 4, 7], [0, 3, 7], [0, 4, 7], [0, 4, 7]];
const MEL = [12, -1, 16, -1, 19, 16, -1, 14, 12, -1, 7, -1, 9, -1, 11, -1];
const mtof = (m) => 440 * 2 ** ((m - 69) / 12);

export function setIntensity(v) { intensity = v; }

// ---------- Musiques enregistrées (totem/audio, composées par totem/musique/rendre.py) ----------
const TRACKS = { veilleuse: 'audio/veilleuse.ogg', tapis: 'audio/tapis.ogg', aube: 'audio/aube.ogg', victoire: 'audio/victoire.ogg', defaite: 'audio/defaite.ogg' };
const buffers = {};
let wanted = 'veilleuse', current = null, curSrc = null, curGain = null, fallback = false;
async function loadTracks() {
  const order = [wanted, ...Object.keys(TRACKS).filter((k) => k !== wanted)];
  let failures = 0;
  for (const name of order) {
    try {
      const r = await fetch(TRACKS[name]);
      if (!r.ok) throw new Error(r.status);
      const ab = await r.arrayBuffer();
      buffers[name] = await new Promise((ok, ko) => ctx.decodeAudioData(ab, ok, ko));
    } catch (e) { failures++; }
    if (name === wanted && buffers[name] && !curSrc) playMusic(wanted);
  }
  if (failures === order.length) useFallback();
}
function useFallback() {
  fallback = true; musicLevel = 0.16;
  if (musG && settings.music) musG.gain.setTargetAtTime(musicLevel, ctx.currentTime, 0.05);
  startMusic();
}
export function playMusic(name, fade = 0.9) {
  wanted = name;
  if (fallback) { setIntensity(name === 'veilleuse' ? 0 : 1); return; }
  if (!ctx || (current === name && curSrc)) return;
  const buf = buffers[name];
  if (!buf) return; // démarrera dès que la piste sera chargée
  stopMusic(fade);
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = buf; src.loop = true;
  g.gain.setValueAtTime(0.0001, ctx.currentTime); g.gain.exponentialRampToValueAtTime(1, ctx.currentTime + fade);
  src.connect(g).connect(musG); src.start();
  curSrc = src; curGain = g; current = name;
}
export function stopMusic(fade = 0.6) {
  if (!curSrc || !ctx) { current = null; return; }
  const s = curSrc, g = curGain, t = ctx.currentTime;
  g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), t); g.gain.exponentialRampToValueAtTime(0.0001, t + fade);
  try { s.stop(t + fade + 0.05); } catch (_) {}
  curSrc = null; curGain = null; current = null;
}
// Jingle de fin : joue la piste une fois si elle est chargée (renvoie false sinon)
export function sting(name) {
  if (!ctx || !buffers[name]) return false;
  stopMusic(0.3);
  const src = ctx.createBufferSource(); src.buffer = buffers[name]; src.connect(musG); src.start(ctx.currentTime + 0.1);
  wanted = null;
  return true;
}
export function musicState() { return { current, wanted, loaded: Object.keys(buffers), fallback, ctx: ctx ? ctx.state : 'none' }; }
function startMusic() {
  if (musicTimer) return;
  nextT = ctx.currentTime + 0.1;
  musicTimer = setInterval(() => {
    if (!ctx || ctx.state !== 'running') return;
    while (nextT < ctx.currentTime + 0.12) { playStep(step, nextT); step = (step + 1) % 64; nextT += STEP; }
  }, 25);
}
function playStep(i, t) {
  const bar = Math.floor(i / 16), s = i % 16, root = ROOTS[bar], tri = TRIADS[bar];
  const d = musG;
  if ([0, 6, 8, 11, 14].includes(s)) tone({ f: mtof(root - 12 + (s === 11 ? 7 : 0)), type: 'triangle', dur: STEP * 1.8, vol: 0.55, dest: d, at: t });
  if (s === 4 || s === 12) tri.forEach((n) => tone({ f: mtof(root + 12 + n), type: 'square', dur: STEP * 1.5, vol: 0.07, dest: d, at: t }));
  if (s % 2 === 0) tone({ f: mtof(root + 24 + tri[(s / 2) % 3]), type: 'sine', dur: STEP * 1.2, vol: 0.12, dest: d, at: t });
  if (intensity > 0) {
    if (s % 4 === 0) tone({ f: 150, f2: 45, type: 'sine', dur: 0.16, vol: 0.9, dest: d, at: t });
    if (s === 4 || s === 12) noise({ dur: 0.12, vol: 0.45, freq: 1800, type: 'bandpass', q: 0.8, dest: d, at: t });
    if (s % 2 === 1) noise({ dur: 0.03, vol: 0.18, freq: 7000, type: 'highpass', dest: d, at: t });
    const n = MEL[s];
    if (n >= 0 && bar % 2 === 1) tone({ f: mtof(root + 12 + n), type: 'square', dur: STEP * 1.6, vol: 0.08, dest: d, at: t });
  }
}
