// Sons 100 % générés (aucun fichier audio) : bourdonnement de néon, nappes d'ambiance,
// pas, pouvoirs, bugs. Le contexte audio n'est créé qu'après un geste de l'utilisateur.
import { Musique } from './musique.js';

export class Son {
  constructor(options) {
    this.o = options;
    this.ctx = null;
    this.coucheAmbiance = -1;
    this.musique = null;
  }

  init() {
    if (this.ctx) { this.reprendre(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    // « playback » : tampons audio plus larges, bien plus stables sur Android (pas de craquements).
    try { this.ctx = new AC({ latencyHint: 'playback' }); } catch (e) {
      try { this.ctx = new AC(); } catch (e2) { this.ctx = null; return; }
    }
    const c = this.ctx;
    // Limiteur général : la musique et les effets additionnés ne saturent jamais.
    this.limiteur = c.createDynamicsCompressor();
    this.limiteur.threshold.value = -6;
    this.limiteur.knee.value = 6;
    this.limiteur.ratio.value = 12;
    this.limiteur.attack.value = 0.003;
    this.limiteur.release.value = 0.25;
    this.limiteur.connect(c.destination);
    this.maitre = c.createGain();
    this.maitre.connect(this.limiteur);
    this.busMusique = c.createGain();
    this.busMusique.connect(this.maitre);
    this.busEffets = c.createGain();
    this.busEffets.connect(this.maitre);
    const n = c.sampleRate;
    this.bruit = c.createBuffer(1, n, n);
    const d = this.bruit.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.musique = new Musique(c, this.busMusique, this.bruit);
    this.appliquerVolumes();
    if (this.coucheAmbiance >= 0) this.musique.jouer(this.coucheAmbiance);
  }

  appliquerVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.maitre.gain.setTargetAtTime(this.o.muet ? 0 : 1, t, 0.05);
    this.busMusique.gain.setTargetAtTime(this.o.volMusique * 0.9, t, 0.05);
    this.busEffets.gain.setTargetAtTime(this.o.volEffets, t, 0.05);
  }

  suspendre() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); }
  reprendre() { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); }

  // Musique d'ambiance oppressante (voir musique.js).
  ambiance(couche) {
    this.coucheAmbiance = couche;
    if (this.musique) this.musique.jouer(couche);
  }

  definirTension(t) { if (this.musique) this.musique.definirTension(t); }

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
        // « Bug » numérique, volontairement doux (des bips, pas de grésillement).
        for (let i = 0; i < 3; i++) this._ton(300 + Math.random() * 900, 0.06, { type: 'triangle', vol: 0.05, delai: i * 0.05 });
        this._ton(900, 0.3, { type: 'sine', vol: 0.04, vers: 180 });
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
        this._bruit(0.6, { freq: 1200, vol: 0.06, vers: 200, type: 'lowpass' });
        break;
      case 'reset':
        this._ton(600, 1.4, { type: 'sawtooth', vol: 0.07, vers: 40 });
        this._bruit(1.4, { freq: 1500, vol: 0.06, vers: 100, type: 'lowpass' });
        break;
      case 'teleport':
        this._ton(1200, 0.18, { type: 'square', vol: 0.05, vers: 200 });
        this._bruit(0.15, { freq: 1800, q: 2, vol: 0.05 });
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
