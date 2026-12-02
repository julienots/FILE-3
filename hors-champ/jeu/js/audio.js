// Sons 100 % générés (aucun fichier) : générique de sitcom qui se dérègle, rires enregistrés,
// applaudissements, nappe hors antenne, cœur, moteur de l'Œil, pas, clap.
// Le contexte audio n'est créé qu'après un geste de l'utilisateur.

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
// Grille d'accords de sitcom : Do, La m, Fa, Sol (I–vi–IV–V)
const ACCORDS = [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]];
const BASSES = [36, 33, 29, 31];
const MELODIE = [76, 74, 72, 74, 76, 76, 76, -1, 74, 74, 74, -1, 76, 79, 79, -1];

export class Son {
  constructor(options) {
    this.o = options;
    this.ctx = null;
    this.mode = null;
    this.malaise = 0; // 0 = générique joyeux, 1 = complètement faux
    this.tension = 0; // battement de cœur hors antenne
    this.prochain = 0;
    this.pas16 = 0;
  }

  init() {
    if (this.ctx) { this.reprendre(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC({ latencyHint: 'playback' }); } catch (e) {
      try { this.ctx = new AC(); } catch (e2) { this.ctx = null; return; }
    }
    const c = this.ctx;
    this.limiteur = c.createDynamicsCompressor();
    this.limiteur.threshold.value = -8; this.limiteur.ratio.value = 12; this.limiteur.attack.value = 0.003; this.limiteur.release.value = 0.25;
    this.limiteur.connect(c.destination);
    this.maitre = c.createGain(); this.maitre.connect(this.limiteur);
    this.busMusique = c.createGain(); this.busMusique.connect(this.maitre);
    this.busEffets = c.createGain(); this.busEffets.connect(this.maitre);
    // Réverbération courte « plateau » (impulsion générée).
    this.reverb = c.createConvolver();
    const n = Math.floor(c.sampleRate * 1.6);
    const ir = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
    this.reverb.buffer = ir;
    this.retourRev = c.createGain(); this.retourRev.gain.value = 0.35;
    this.reverb.connect(this.retourRev); this.retourRev.connect(this.maitre);
    const nb = c.sampleRate;
    this.bruit = c.createBuffer(1, nb, nb);
    const d = this.bruit.getChannelData(0);
    for (let i = 0; i < nb; i++) d[i] = Math.random() * 2 - 1;
    this.tamponRires = this._fabriquerRires();
    this.tamponApplau = this._fabriquerApplaudissements();
    // Moteur de l'Œil : bourdonnement continu, très discret.
    this.moteur = c.createOscillator(); this.moteur.type = 'sawtooth'; this.moteur.frequency.value = 118;
    const fm = c.createBiquadFilter(); fm.type = 'bandpass'; fm.frequency.value = 900; fm.Q.value = 3;
    this.gainMoteur = c.createGain(); this.gainMoteur.gain.value = 0;
    this.moteur.connect(fm); fm.connect(this.gainMoteur); this.gainMoteur.connect(this.busEffets);
    this.moteur.start();
    // Nappe hors antenne
    this.nappe = c.createGain(); this.nappe.gain.value = 0; this.nappe.connect(this.busMusique); this.nappe.connect(this.reverb);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; lp.connect(this.nappe);
    for (const f of [55, 58.3, 82.4]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const g = c.createGain(); g.gain.value = 0.12; o.connect(g); g.connect(lp); o.start(); }
    const lfo = c.createOscillator(); lfo.frequency.value = 0.07; const lg = c.createGain(); lg.gain.value = 140; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    this.appliquerVolumes();
    this.prochain = c.currentTime + 0.1;
    this.minuteur = setInterval(() => this._planifier(), 90);
  }

  appliquerVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.maitre.gain.setTargetAtTime(this.o.muet ? 0 : 1, t, 0.05);
    this.busMusique.gain.setTargetAtTime(this.o.volMusique * 0.8, t, 0.05);
    this.busEffets.gain.setTargetAtTime(this.o.volEffets, t, 0.05);
  }

  suspendre() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); }
  reprendre() { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); }

  // Modes de musique : 'sitcom', 'hors', 'coulisses', 'regie', null.
  musique(mode) {
    this.mode = mode;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.nappe.gain.setTargetAtTime(mode === 'hors' ? 0.5 : mode === 'coulisses' ? 0.22 : mode === 'regie' ? 0.3 : 0, t, 0.6);
  }

  setMoteur(v) { if (this.ctx) this.gainMoteur.gain.setTargetAtTime(v * 0.025, this.ctx.currentTime, 0.2); }

  _planifier() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const c = this.ctx;
    const tempo = 112 - this.malaise * 30;
    const d16 = 60 / tempo / 4;
    if (this.prochain < c.currentTime - 0.5) this.prochain = c.currentTime + 0.05;
    while (this.prochain < c.currentTime + 0.35) {
      const t = this.prochain, s = this.pas16 % 64, mesure = Math.floor(s / 16);
      if (this.mode === 'sitcom') this._sitcom(t, s, mesure, d16);
      if ((this.mode === 'hors' || this.mode === 'coulisses') && this.tension > 0.05 && s % Math.max(4, Math.round(16 - this.tension * 10)) === 0) this._coeur(t);
      if (this.mode === 'hors' && Math.random() < 0.012) this._chuchote(t);
      if (this.mode === 'coulisses' && Math.random() < 0.006) this._chuchote(t);
      if (this.mode === 'regie' && s % 32 === 0) this._ton(NOTE(45), t, 2.5, 'sine', 0.06, 0, true);
      this.prochain += d16;
      this.pas16++;
    }
  }

  _faux() { return this.malaise > 0 && Math.random() < this.malaise * 0.35 ? (Math.random() < 0.5 ? 1 : -1) : 0; }

  _sitcom(t, s, mesure, d16) {
    const acc = ACCORDS[mesure];
    const wob = 1 + Math.sin(t * 3) * 0.006 * (0.3 + this.malaise * 4);
    // Piano électrique : accord plaqué sur 1 et le « et » de 2.
    if (s % 16 === 0 || s % 16 === 6) for (const n of acc) this._ton(NOTE(n + this._faux()) * wob, t, d16 * 5, 'triangle', 0.035, 0.6);
    // Basse sautillante
    if (s % 4 === 0) this._ton(NOTE(BASSES[mesure] + (s % 8 === 4 ? 7 : 0) + this._faux()) * wob, t, d16 * 2.5, 'triangle', 0.11, 0);
    // Balais sur 2 et 4
    if (s % 8 === 4) this._souffle(t, 0.09, 5000, 0.04);
    if (s % 2 === 0) this._souffle(t, 0.025, 9000, 0.012);
    // Glockenspiel
    const m = MELODIE[s % 16];
    if (s % 2 === 0 && m > 0 && mesure % 2 === 0) this._ton(NOTE(m + 12 + this._faux()) * wob, t, 0.5, 'sine', 0.035, 0.4);
  }

  _ton(f, t, duree, type, vol, rev = 0, rampe = false) {
    const c = this.ctx;
    const o = c.createOscillator(); o.type = type; o.frequency.value = f;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (rampe ? duree * 0.4 : 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(g); g.connect(this.busMusique);
    if (rev) { const r = c.createGain(); r.gain.value = rev; g.connect(r); r.connect(this.reverb); }
    o.start(t); o.stop(t + duree + 0.05);
  }

  _souffle(t, duree, freq, vol, bus = this.busMusique, type = 'highpass') {
    const c = this.ctx;
    const s = c.createBufferSource(); s.buffer = this.bruit; s.playbackRate.value = 1;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    s.connect(f); f.connect(g); g.connect(bus);
    s.start(t, Math.random() * 0.5, duree + 0.05);
    return g;
  }

  _coeur(t) {
    for (const [dt, v] of [[0, 0.5], [0.16, 0.32]]) {
      const c = this.ctx;
      const o = c.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(70, t + dt); o.frequency.exponentialRampToValueAtTime(38, t + dt + 0.15);
      const g = c.createGain(); g.gain.setValueAtTime(v * (0.4 + this.tension * 0.6), t + dt); g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.2);
      o.connect(g); g.connect(this.busEffets); o.start(t + dt); o.stop(t + dt + 0.25);
    }
  }

  // Chuchotement : bruit filtré par un formant qui glisse (une voix sans mots).
  _chuchote(t) {
    const c = this.ctx;
    const s = c.createBufferSource(); s.buffer = this.bruit;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 8;
    const f0 = 900 + Math.random() * 1400;
    f.frequency.setValueAtTime(f0, t); f.frequency.linearRampToValueAtTime(f0 * (0.6 + Math.random() * 0.8), t + 1.2);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t);
    for (let k = 0; k < 6; k++) g.gain.linearRampToValueAtTime(k % 2 ? 0.01 : 0.11, t + 0.1 + k * 0.17);
    g.gain.linearRampToValueAtTime(0.0001, t + 1.3);
    const p = c.createStereoPanner ? c.createStereoPanner() : null;
    s.connect(f); f.connect(g);
    if (p) { p.pan.value = Math.random() * 2 - 1; g.connect(p); p.connect(this.busEffets); p.connect(this.reverb); } else g.connect(this.busEffets);
    s.start(t, Math.random() * 0.5, 1.4);
  }

  _fabriquerRires() {
    const c = this.ctx, sr = c.sampleRate, n = Math.floor(sr * 2.4);
    const b = c.createBuffer(1, n, sr), d = b.getChannelData(0);
    for (let v = 0; v < 22; v++) {
      const debut = Math.random() * 0.4, rythme = 4.5 + Math.random() * 3, f = 500 + Math.random() * 900, vol = 0.05 + Math.random() * 0.06;
      let y1 = 0, y2 = 0;
      const w = 2 * Math.PI * f / sr, q = 0.94, a1 = 2 * q * Math.cos(w), a2 = -q * q;
      for (let i = Math.floor(debut * sr); i < n; i++) {
        const t = i / sr - debut;
        const env = Math.max(0, Math.sin(t * Math.PI * rythme)) ** 2 * Math.exp(-t * 1.1);
        const y = (Math.random() * 2 - 1) * env + a1 * y1 + a2 * y2;
        y2 = y1; y1 = y;
        d[i] += y * vol * 0.12;
      }
    }
    return b;
  }

  _fabriquerApplaudissements() {
    const c = this.ctx, sr = c.sampleRate, n = Math.floor(sr * 3);
    const b = c.createBuffer(1, n, sr), d = b.getChannelData(0);
    for (let k = 0; k < 2600; k++) {
      const t0 = Math.floor(Math.random() * (n - 600));
      const env = Math.min(1, (t0 / n) * 6) * Math.exp(-(t0 / sr) * 0.7);
      for (let i = 0; i < 500; i++) d[t0 + i] += (Math.random() * 2 - 1) * Math.exp(-i / 70) * 0.25 * env;
    }
    return b;
  }

  _tampon(buf, vol, rate = 1) {
    if (!this.ctx) return;
    const c = this.ctx, s = c.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate;
    const g = c.createGain(); g.gain.value = vol;
    const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 300;
    s.connect(f); f.connect(g); g.connect(this.busEffets); g.connect(this.reverb);
    s.start();
  }

  // ---------- Effets ----------
  jouer(nom, opt = {}) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const c = this.ctx, t = c.currentTime, E = this.busEffets;
    switch (nom) {
      case 'pas': this._souffle(t, 0.07, opt.dur ? 600 : 1400, 0.09 * (opt.v || 1), E, 'bandpass'); break;
      case 'clic': this._bip(t, 880, 0.05, 'square', 0.04); break;
      case 'bip': this._bip(t, 1320, 0.08, 'sine', 0.08); this._bip(t + 0.09, 1760, 0.1, 'sine', 0.07); break;
      case 'voix': this._bip(t, opt.f || 300, 0.045, 'triangle', 0.05); break;
      case 'rires': this._tampon(this.tamponRires, 0.9 * (opt.v || 1), opt.rate || 1); break;
      case 'applaudissements': this._tampon(this.tamponApplau, 0.8 * (opt.v || 1)); break;
      case 'rires-faux': this._tampon(this.tamponRires, 0.9, 0.62); break;
      case 'debrancher': {
        this._souffle(t, 0.25, 3000, 0.4, E); this._bip(t, 220, 0.3, 'sawtooth', 0.12, 60);
        break;
      }
      case 'coupure': {
        const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(600, t); o.frequency.exponentialRampToValueAtTime(30, t + 1.2);
        const g = c.createGain(); g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
        o.connect(g); g.connect(E); o.start(t); o.stop(t + 1.4);
        this._souffle(t + 1.05, 0.4, 120, 0.6, E, 'lowpass');
        break;
      }
      case 'retour': {
        const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(40, t); o.frequency.exponentialRampToValueAtTime(900, t + 0.7);
        const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.15, t + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
        o.connect(g); g.connect(E); o.start(t); o.stop(t + 1);
        break;
      }
      case 'clap': this._souffle(t, 0.09, 2500, 1.0, E, 'bandpass'); this._souffle(t, 0.35, 800, 0.3, this.reverb, 'bandpass'); break;
      case 'stinger': {
        for (const f of [NOTE(84), NOTE(85), NOTE(91)]) {
          const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const g = c.createGain();
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
          o.connect(g); g.connect(E); g.connect(this.reverb); o.start(t); o.stop(t + 1.7);
        }
        this._souffle(t, 0.6, 80, 0.8, E, 'lowpass');
        break;
      }
      case 'fige': this._bip(t, 90, 0.18, 'sawtooth', 0.07, 45); break;
      case 'scratch': {
        const s = c.createBufferSource(); s.buffer = this.bruit; s.playbackRate.setValueAtTime(2, t); s.playbackRate.exponentialRampToValueAtTime(0.1, t + 0.5);
        const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 2;
        const g = c.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
        s.connect(f); f.connect(g); g.connect(E); s.start(t, 0, 0.6);
        break;
      }
      case 'bande': this._bip(t, 660, 0.1, 'sine', 0.1); this._bip(t + 0.1, 990, 0.18, 'sine', 0.1); this._bip(t + 0.22, 1320, 0.25, 'sine', 0.08); break;
      case 'porte': this._bip(t, 140, 0.4, 'sawtooth', 0.05, 90); this._souffle(t, 0.3, 400, 0.15, E, 'lowpass'); break;
      case 'perche': this._souffle(t, 1.2, 300, 0.2, E, 'bandpass'); this._bip(t, 200, 1.0, 'square', 0.02, 150); break;
      case 'chute': this._souffle(t, 0.5, 100, 0.9, E, 'lowpass'); this._bip(t, 60, 0.4, 'sine', 0.4, 30); break;
      case 'radio': this._souffle(t, 0.3, 2000, 0.12, E, 'bandpass'); break;
      default: break;
    }
  }

  _bip(t, f, d, type, v, fFin) {
    const c = this.ctx;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (fFin) o.frequency.exponentialRampToValueAtTime(fFin, t + d);
    const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(this.busEffets); o.start(t); o.stop(t + d + 0.02);
  }
}
