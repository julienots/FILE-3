// Sons et musique 100 % synthétisés (aucun fichier). Contexte créé au premier geste du joueur.
// « playback » + limiteur : pas de craquements sur Android (même méthode que Hors Boucle).
export class Audio {
  constructor(reglages) { this.r = reglages; this.ctx = null; this.intensite = 0; this.strate = 0; this.boucles = {}; }

  init() {
    if (this.ctx) { this.reprendre(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC({ latencyHint: 'playback' }); } catch (e) { try { this.ctx = new AC(); } catch (e2) { return; } }
    const c = this.ctx;
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -8; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.25;
    lim.connect(c.destination);
    this.maitre = c.createGain(); this.maitre.connect(lim);
    this.busM = c.createGain(); this.busM.connect(this.maitre);
    this.busE = c.createGain(); this.busE.connect(this.maitre);
    // écho de caverne (retard + rétroaction filtrée)
    this.echo = c.createDelay(1); this.echo.delayTime.value = 0.31;
    const fb = c.createGain(); fb.gain.value = 0.38;
    const filtre = c.createBiquadFilter(); filtre.type = 'lowpass'; filtre.frequency.value = 1800;
    this.echo.connect(filtre); filtre.connect(fb); fb.connect(this.echo);
    this.envoiEcho = c.createGain(); this.envoiEcho.gain.value = 0.35; this.envoiEcho.connect(this.echo);
    filtre.connect(this.busE);
    const n = c.sampleRate * 2;
    this.bruit = c.createBuffer(1, n, c.sampleRate);
    const d = this.bruit.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.volumes();
    this.musique();
    this.boucle('vent', 'bandpass', 700, 0.8);
    this.boucle('jet', 'highpass', 2200, 0.4);
    this.boucle('suie', 'lowpass', 160, 0.9);
    this.boucle('visee', null);
  }

  volumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.maitre.gain.setTargetAtTime(this.r.muet ? 0 : 1, t, 0.05);
    this.busM.gain.setTargetAtTime(this.r.musique * 0.55, t, 0.1);
    this.busE.gain.setTargetAtTime(this.r.effets, t, 0.05);
  }
  suspendre() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); }
  reprendre() { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); }

  // ---------- briques ----------
  env(g, t, a, dur, pic = 1) {
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pic, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
  }
  osc(type, f0, f1, dur, vol, echo = 0, a = 0.005) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    this.env(g, t, a, dur, vol); o.connect(g); g.connect(this.busE); if (echo) { const e = c.createGain(); e.gain.value = echo; g.connect(e); e.connect(this.envoiEcho); }
    o.start(t); o.stop(t + a + dur + 0.05);
  }
  souffle(type, f0, f1, dur, vol, q = 1, echo = 0, a = 0.004) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.bruit; s.loop = true; s.playbackRate.value = 0.8 + Math.random() * 0.4;
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    this.env(g, t, a, dur, vol); s.connect(f); f.connect(g); g.connect(this.busE);
    if (echo) { const e = c.createGain(); e.gain.value = echo; g.connect(e); e.connect(this.envoiEcho); }
    s.start(t, Math.random()); s.stop(t + a + dur + 0.05);
  }
  boucle(nom, type, freq, q) {
    const c = this.ctx, g = c.createGain(); g.gain.value = 0;
    if (nom === 'visee') {
      const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = 180; o.connect(g); o.start();
      g.connect(this.busE); this.boucles[nom] = { g, o };
      return;
    }
    const s = c.createBufferSource(), f = c.createBiquadFilter();
    s.buffer = this.bruit; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q;
    s.connect(f); f.connect(g); g.connect(this.busE); s.start();
    this.boucles[nom] = { g, f };
  }
  niveauBoucle(nom, v, freq) {
    const b = this.boucles[nom]; if (!b) return;
    const t = this.ctx.currentTime;
    b.g.gain.setTargetAtTime(v, t, 0.12);
    if (freq && b.f) b.f.frequency.setTargetAtTime(freq, t, 0.2);
    if (freq && b.o) b.o.frequency.setTargetAtTime(freq, t, 0.03);
  }

  // ---------- effets ----------
  vib(ms) { if (this.r.vibrations && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} }
  lance(v) { const k = v / 13; this.souffle('bandpass', 400 + k * 600, 1800 + k * 1500, 0.22, 0.25 + k * 0.3, 1.2); this.osc('sine', 140, 70, 0.1, 0.25); this.vib(8); }
  pas() { this.souffle('lowpass', 900, 400, 0.08, 0.2); }
  atterrit(force, type) {
    const f = Math.min(1, force);
    if (type === 'glace') this.osc('sine', 1400, 900, 0.18, 0.12, 0.3);
    if (type === 'metal' || type === 'grille') this.osc('square', 260, 180, 0.08, 0.06 + f * 0.08, 0.4);
    if (type === 'bois' || type === 'pourri') this.osc('triangle', 180, 110, 0.12, 0.15 + f * 0.2);
    this.osc('sine', 110, 45, 0.16 + f * 0.2, 0.3 + f * 0.5); this.souffle('lowpass', 1200, 200, 0.12 + f * 0.25, 0.15 + f * 0.4, 0.7, f * 0.5);
    if (f > 0.6) this.vib(30 + f * 40);
  }
  chuteLourde(d) { const k = Math.min(1, d / 40); this.osc('sine', 70, 30, 0.6 + k, 0.6, 0.6); this.souffle('lowpass', 600, 60, 0.8 + k, 0.5, 0.5, 0.6); this.vib([60, 40, 90]); }
  agrippe() { this.souffle('highpass', 3000, 1500, 0.12, 0.2, 0.8); this.osc('triangle', 300, 200, 0.05, 0.12); this.vib(12); }
  lache() { this.souffle('highpass', 2500, 900, 0.25, 0.12, 0.6); }
  rebond(v, glace) { const k = Math.min(1, v / 10); if (glace) this.osc('sine', 1700, 1500, 0.2, 0.1 + k * 0.1, 0.4); else this.osc('triangle', 240, 160, 0.09, 0.12 + k * 0.2, 0.3); }
  tete() { this.osc('triangle', 200, 120, 0.08, 0.25); this.souffle('lowpass', 800, 300, 0.08, 0.2); this.vib(15); }
  craque() { for (let i = 0; i < 4; i++) setTimeout(() => this.souffle('bandpass', 1500 + Math.random() * 1500, 900, 0.03, 0.18, 4), i * 70 + Math.random() * 40); }
  effondre() { this.souffle('lowpass', 900, 120, 0.55, 0.45, 0.6, 0.5); this.osc('triangle', 120, 50, 0.3, 0.2); }
  pique() { this.osc('sawtooth', 520, 140, 0.15, 0.18, 0.4); this.osc('sine', 90, 40, 0.2, 0.4); this.vib([20, 30, 40]); }
  lanterne() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => setTimeout(() => this.osc('sine', f, f, 1.6, 0.12, 0.6, 0.01), i * 90)); this.souffle('bandpass', 2000, 4000, 0.4, 0.06, 2); }
  strate() { [146.83, 220, 293.66].forEach((f) => this.osc('sine', f, f, 3, 0.16, 0.7, 0.05)); this.osc('triangle', 587.33, 587.33, 2.5, 0.05, 0.8, 0.02); }
  asphyxie() { this.souffle('lowpass', 400, 60, 1.4, 0.5, 0.5, 0.4); this.osc('sine', 80, 35, 1.2, 0.4); this.vib([80, 60, 120]); }
  clic() { this.osc('triangle', 680, 520, 0.05, 0.1); }
  victoire() { [146.83, 220, 293.66, 369.99, 440, 587.33].forEach((f, i) => setTimeout(() => this.osc('sine', f, f, 5, 0.12, 0.8, 0.4), i * 220)); }

  // ---------- musique d'ambiance ----------
  // Nappe sombre (deux dents de scie désaccordées + basse), un accord par strate, gouttes métalliques dans l'écho.
  musique() {
    const c = this.ctx;
    this.filtreM = c.createBiquadFilter(); this.filtreM.type = 'lowpass'; this.filtreM.frequency.value = 380; this.filtreM.Q.value = 0.7;
    this.filtreM.connect(this.busM);
    this.voix = [0, 1, 2].map(() => {
      const o1 = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain();
      o1.type = o2.type = 'sawtooth'; o2.detune.value = 9; o1.detune.value = -7; g.gain.value = 0.06;
      o1.connect(g); o2.connect(g); g.connect(this.filtreM); o1.start(); o2.start();
      return { o1, o2, g };
    });
    const basse = c.createOscillator(); basse.type = 'sine'; this.basse = basse;
    const gb = c.createGain(); gb.gain.value = 0.18; basse.connect(gb); gb.connect(this.busM); basse.start();
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 140;
    lfo.connect(lg); lg.connect(this.filtreM.frequency); lfo.start();
    this.coeur = c.createGain(); this.coeur.gain.value = 0; this.coeur.connect(this.busM);
    this.accord(0);
    this.minuteur = setInterval(() => this.tic(), 250);
  }
  accord(i) {
    if (!this.ctx) return;
    // Ré mineur sombre qui monte d'une strate à l'autre
    const A = [[73.42, 87.31, 110], [65.41, 82.41, 98], [58.27, 73.42, 87.31], [69.3, 87.31, 103.83],
      [61.74, 77.78, 92.5], [55, 69.3, 82.41], [51.91, 65.41, 77.78], [73.42, 92.5, 110]][i % 8];
    const t = this.ctx.currentTime;
    this.voix.forEach((v, k) => { v.o1.frequency.setTargetAtTime(A[k] * 2, t, 2); v.o2.frequency.setTargetAtTime(A[k] * 2, t, 2); });
    this.basse.frequency.setTargetAtTime(A[0] / 2, t, 2);
    this.strate = i;
  }
  ambiance(strate, intensite, suie) {
    if (!this.ctx) return;
    if (strate !== this.strate) this.accord(strate);
    this.intensite = intensite; this.suieActive = suie;
    this.filtreM.frequency.setTargetAtTime(320 + intensite * 600, this.ctx.currentTime, 1.5);
  }
  tic() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    this.pas16 = (this.pas16 || 0) + 1;
    if (Math.random() < 0.06 + this.intensite * 0.08) {
      const notes = [587.33, 698.46, 880, 1174.66, 1396.91];
      const f = notes[Math.floor(Math.random() * notes.length)];
      const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = f; this.env(g, t, 0.003, 1.2, 0.05);
      o.connect(g); g.connect(this.busM); const e = c.createGain(); e.gain.value = 0.8; g.connect(e); e.connect(this.envoiEcho);
      o.start(t); o.stop(t + 1.3);
    }
    if (this.suieActive && this.pas16 % 4 === 0) {
      const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
      this.env(g, t, 0.005, 0.2, 0.35); o.connect(g); g.connect(this.busM); o.start(t); o.stop(t + 0.3);
    }
  }
}
