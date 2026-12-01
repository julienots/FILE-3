// Sons de Ressac, tous synthétisés (aucun fichier audio à charger).
let ctx = null, maitre = null, ambiance = null;
let sonActif = true, ambianceActive = true;

function init() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  maitre = ctx.createDynamicsCompressor();
  const g = ctx.createGain(); g.gain.value = 0.8;
  maitre.connect(g); g.connect(ctx.destination);
  return ctx;
}

export function reveiller() {
  if (!init()) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  if (ambianceActive && !ambiance) demarrerAmbiance();
}

export function regler(son, amb) {
  sonActif = son; ambianceActive = amb;
  if (!amb) arreterAmbiance(); else if (ctx) demarrerAmbiance();
}

let bruitBuf = null;
function bruit() {
  if (bruitBuf) return bruitBuf;
  const n = ctx.sampleRate * 2;
  bruitBuf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = bruitBuf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return bruitBuf;
}

function ton(freq, duree, { type = 'sine', vol = 0.25, fin = null, delai = 0, attaque = 0.005 } = {}) {
  if (!sonActif || !init()) return;
  const t = ctx.currentTime + delai;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (fin) o.frequency.exponentialRampToValueAtTime(fin, t + duree);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attaque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  o.connect(g); g.connect(maitre);
  o.start(t); o.stop(t + duree + 0.02);
}

function souffle(duree, { de = 400, a = 2000, vol = 0.3, delai = 0, q = 1 } = {}) {
  if (!sonActif || !init()) return;
  const t = ctx.currentTime + delai;
  const src = ctx.createBufferSource(); src.buffer = bruit();
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q;
  f.frequency.setValueAtTime(de, t); f.frequency.exponentialRampToValueAtTime(a, t + duree * 0.6);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + duree * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  src.connect(f); f.connect(g); g.connect(maitre);
  src.start(t, Math.random()); src.stop(t + duree + 0.05);
}

export const sons = {
  tape: () => ton(520, 0.07, { type: 'triangle', vol: 0.15, fin: 700 }),
  choisir: () => ton(660, 0.09, { type: 'triangle', vol: 0.18, fin: 880 }),
  pose: () => { ton(180, 0.12, { vol: 0.3, fin: 90 }); souffle(0.08, { de: 1500, a: 900, vol: 0.06 }); },
  saut: () => ton(380, 0.14, { type: 'sine', vol: 0.2, fin: 760 }),
  prise: () => { souffle(0.35, { de: 2500, a: 500, vol: 0.35, q: 0.7 }); ton(240, 0.25, { type: 'square', vol: 0.06, fin: 80 }); },
  perle: () => { [988, 1319, 1760].forEach((f, i) => ton(f, 0.35, { vol: 0.12, delai: i * 0.07 })); },
  vague: () => { souffle(0.9, { de: 200, a: 1800, vol: 0.5, q: 0.6 }); ton(110, 0.6, { vol: 0.15, fin: 55 }); },
  maree: () => { souffle(1.6, { de: 150, a: 900, vol: 0.55, q: 0.5 }); ton(73, 1.4, { type: 'triangle', vol: 0.18, fin: 49 }); },
  erreur: () => ton(160, 0.12, { type: 'square', vol: 0.06, fin: 120 }),
  victoire: () => { [523, 659, 784, 1047].forEach((f, i) => ton(f, 0.5, { type: 'triangle', vol: 0.16, delai: i * 0.12 })); },
  defaite: () => { [392, 330, 262].forEach((f, i) => ton(f, 0.55, { type: 'triangle', vol: 0.14, delai: i * 0.18 })); },
};

// Bruit doux de la mer : souffle filtré qui monte et descend lentement.
function demarrerAmbiance() {
  if (!init() || ambiance || !ambianceActive) return;
  const src = ctx.createBufferSource(); src.buffer = bruit(); src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520;
  const g = ctx.createGain(); g.gain.value = 0.035;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11;
  const lg = ctx.createGain(); lg.gain.value = 0.028;
  lfo.connect(lg); lg.connect(g.gain);
  src.connect(f); f.connect(g); g.connect(maitre);
  src.start(); lfo.start();
  ambiance = { src, lfo };
}
function arreterAmbiance() {
  if (!ambiance) return;
  try { ambiance.src.stop(); ambiance.lfo.stop(); } catch (e) { /* déjà arrêté */ }
  ambiance = null;
}

document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend().catch(() => {});
  else ctx.resume().catch(() => {});
});
