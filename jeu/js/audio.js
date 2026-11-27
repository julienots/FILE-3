// Sons 100 % générés (aucun fichier audio) : bourdonnement de néon, nappes d'ambiance,
// pas, pouvoirs, bugs. Le contexte audio n'est créé qu'après un geste de l'utilisateur.
const ACCORDS = [
  [220.0, 277.18, 329.63, 440.0], // Maison : lumineux
  [196.0, 246.94, 293.66, 369.99], // Quartier : crépuscule
  [174.61, 220.0, 261.63, 329.63], // Coulisses : piscine
  [146.83, 174.61, 220.0, 277.18], // Noyau : sombre
];

export class Son {
  constructor(options) {
    this.o = options;
    this.ctx = null;
    this.ambianceNoeuds = [];
    this.coucheAmbiance = -1;
  }

  init() {
    if (this.ctx) { this.reprendre(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { this.ctx = null; return; }
    const c = this.ctx;
    this.maitre = c.createGain();
    this.maitre.connect(c.destination);
    this.busMusique = c.createGain();
    this.busMusique.connect(this.maitre);
    this.busEffets = c.createGain();
    this.busEffets.connect(this.maitre);
    const n = c.sampleRate;
    this.bruit = c.createBuffer(1, n, n);
    const d = this.bruit.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.appliquerVolumes();
    if (this.coucheAmbiance >= 0) { const k = this.coucheAmbiance; this.coucheAmbiance = -1; this.ambiance(k); }
  }

  appliquerVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.maitre.gain.setTargetAtTime(this.o.muet ? 0 : 1, t, 0.05);
    this.busMusique.gain.setTargetAtTime(this.o.volMusique * 0.55, t, 0.05);
    this.busEffets.gain.setTargetAtTime(this.o.volEffets, t, 0.05);
  }

  suspendre() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); }
  reprendre() { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); }

  // Nappe + bourdonnement électrique propres à chaque couche.
  ambiance(couche) {
    if (couche === this.coucheAmbiance) return;
    this.coucheAmbiance = couche;
    if (!this.ctx) return;
    const c = this.ctx;
    const t = c.currentTime;
    for (const nd of this.ambianceNoeuds) {
      try {
        nd.g.gain.setTargetAtTime(0, t, 0.6);
        nd.osc.forEach((o) => o.stop(t + 3));
      } catch (e) { /* déjà arrêté */ }
    }
    this.ambianceNoeuds = [];
    if (couche < 0) return;

    // Nappe d'accords lents, légèrement désaccordés.
    const g = c.createGain();
    g.gain.value = 0;
    g.gain.setTargetAtTime(0.16, t, 1.5);
    const filtre = c.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.value = 700;
    filtre.Q.value = 0.7;
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoG = c.createGain();
    lfoG.gain.value = 350;
    lfo.connect(lfoG).connect(filtre.frequency);
    filtre.connect(g).connect(this.busMusique);
    const oscs = [lfo];
    for (const f of ACCORDS[couche]) {
      for (const det of [-6, 5]) {
        const o = c.createOscillator();
        o.type = 'triangle';
        o.frequency.value = f / 2;
        o.detune.value = det;
        const og = c.createGain();
        og.gain.value = 0.11;
        o.connect(og).connect(filtre);
        oscs.push(o);
      }
    }
    // Bourdonnement de néon (secteur) qui vacille.
    const hum = c.createOscillator();
    hum.type = 'sawtooth';
    hum.frequency.value = couche === 3 ? 55 : 100;
    const humF = c.createBiquadFilter();
    humF.type = 'lowpass';
    humF.frequency.value = 320;
    const humG = c.createGain();
    humG.gain.value = 0.035;
    const tremolo = c.createOscillator();
    tremolo.frequency.value = 0.31;
    const tremG = c.createGain();
    tremG.gain.value = 0.015;
    tremolo.connect(tremG).connect(humG.gain);
    hum.connect(humF).connect(humG).connect(g);
    oscs.push(hum, tremolo);
    oscs.forEach((o) => o.start());
    this.ambianceNoeuds.push({ g, osc: oscs });
  }

  _ton(freq, duree, { type = 'sine', vol = 0.3, vers = null, delai = 0, attaque = 0.005 } = {}) {
    const c = this.ctx;
    const t = c.currentTime + delai;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (vers) o.frequency.exponentialRampToValueAtTime(Math.max(20, vers), t + duree);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attaque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(g).connect(this.busEffets);
    o.start(t);
    o.stop(t + duree + 0.05);
  }

  _bruit(duree, { freq = 1200, q = 1, vol = 0.3, type = 'bandpass', delai = 0, vers = null } = {}) {
    const c = this.ctx;
    const t = c.currentTime + delai;
    const s = c.createBufferSource();
    s.buffer = this.bruit;
    s.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (vers) f.frequency.exponentialRampToValueAtTime(vers, t + duree);
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    s.connect(f).connect(g).connect(this.busEffets);
    s.start(t, Math.random() * 0.5);
    s.stop(t + duree + 0.05);
  }

  jouer(nom, p = 0) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const r = Math.random();
    switch (nom) {
      case 'pas':
        this._bruit(0.09, { freq: 350 + r * 200 + p * 300, q: 1.2, vol: 0.22, type: 'lowpass' });
        this._ton(70 + r * 15, 0.06, { vol: 0.08 });
        break;
      case 'saut':
        this._bruit(0.12, { freq: 600, vol: 0.12, vers: 1400 });
        break;
      case 'atterrir':
        this._bruit(0.18, { freq: 260, vol: 0.18 + Math.min(0.25, p * 0.03), type: 'lowpass' });
        this._ton(60, 0.12, { vol: 0.12 });
        break;
      case 'fragment':
        [0, 4, 7, 12].forEach((s, i) => this._ton(660 * 2 ** (s / 12), 0.25, { type: 'triangle', vol: 0.12, delai: i * 0.06 }));
        break;
      case 'nouveau':
        [0, 7, 12, 16, 19, 24].forEach((s, i) => this._ton(330 * 2 ** (s / 12), 0.5, { type: 'triangle', vol: 0.12, delai: i * 0.09 }));
        this._bruit(0.8, { freq: 3000, vol: 0.05, vers: 600 });
        break;
      case 'pouvoir':
        this._ton(300 + p * 40, 0.25, { type: 'square', vol: 0.05, vers: 900 + p * 60 });
        this._bruit(0.2, { freq: 2000, vol: 0.06, vers: 500 });
        break;
      case 'lancer':
        this._bruit(0.22, { freq: 900, vol: 0.14, vers: 300 });
        break;
      case 'refus':
        this._ton(180, 0.12, { type: 'square', vol: 0.06 });
        this._ton(140, 0.14, { type: 'square', vol: 0.06, delai: 0.1 });
        break;
      case 'glitch':
        for (let i = 0; i < 5; i++) this._ton(200 + Math.random() * 1800, 0.04, { type: 'square', vol: 0.05, delai: i * 0.035 });
        this._bruit(0.25, { freq: 4000, q: 8, vol: 0.08 });
        break;
      case 'porte':
        this._ton(90, 0.5, { type: 'sawtooth', vol: 0.06, vers: 60 });
        this._bruit(0.5, { freq: 300, vol: 0.12, type: 'lowpass' });
        break;
      case 'cible':
        this._ton(880, 0.15, { type: 'triangle', vol: 0.12 });
        this._ton(1320, 0.25, { type: 'triangle', vol: 0.1, delai: 0.08 });
        break;
      case 'plaque':
        this._ton(p ? 440 : 330, 0.12, { type: 'triangle', vol: 0.08 });
        break;
      case 'choc':
        this._bruit(0.12, { freq: 180 + r * 120, vol: Math.min(0.3, 0.05 + p * 0.03), type: 'lowpass' });
        break;
      case 'clic':
        this._ton(520, 0.05, { type: 'triangle', vol: 0.08 });
        break;
      case 'alerte':
        this._ton(740, 0.12, { type: 'square', vol: 0.06 });
        this._ton(740, 0.12, { type: 'square', vol: 0.06, delai: 0.18 });
        break;
      case 'corrige':
        this._ton(400, 0.6, { type: 'sawtooth', vol: 0.08, vers: 60 });
        this._bruit(0.6, { freq: 3000, vol: 0.1, vers: 200 });
        break;
      case 'reset':
        this._ton(600, 1.4, { type: 'sawtooth', vol: 0.07, vers: 40 });
        this._bruit(1.4, { freq: 5000, vol: 0.1, vers: 100 });
        break;
      case 'teleport':
        this._ton(1200, 0.18, { type: 'square', vol: 0.05, vers: 200 });
        this._bruit(0.15, { freq: 5000, q: 4, vol: 0.08 });
        break;
      case 'fin':
        [0, 4, 7, 11, 14, 19].forEach((s, i) => this._ton(220 * 2 ** (s / 12), 2.5, { type: 'sine', vol: 0.1, delai: i * 0.25, attaque: 0.3 }));
        break;
      case 'miaou':
        this._ton(700, 0.35, { type: 'triangle', vol: 0.06, vers: 520 });
        break;
      default:
        break;
    }
  }
}
