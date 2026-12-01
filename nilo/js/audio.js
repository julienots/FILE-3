// Sons et musiques 100 % générés (aucun fichier audio).
// Le contexte audio n'est créé qu'après un premier geste de l'utilisateur.

import { rendreMorceau, MORCEAUX } from './musique.js';

const mtof = (n) => 440 * Math.pow(2, (n - 69) / 12);

export class Son {
  constructor(options) {
    this.o = options; this.ctx = null; this.voulu = null; this.courant = null;
    this.cache = new Map(); this.enCours = new Map(); this._vitesse = 1;
  }

  init() {
    if (this.ctx) { this.reprendre(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC({ latencyHint: 'playback' }); } catch (e) { try { this.ctx = new AC(); } catch (e2) { return; } }
    const c = this.ctx;
    this.lim = c.createDynamicsCompressor();
    this.lim.threshold.value = -8; this.lim.ratio.value = 10; this.lim.attack.value = 0.003; this.lim.release.value = 0.2;
    this.lim.connect(c.destination);
    this.maitre = c.createGain(); this.maitre.connect(this.lim);
    this.busM = c.createGain(); this.busM.connect(this.maitre);
    this.busE = c.createGain(); this.busE.connect(this.maitre);
    const n = c.sampleRate; this.bruit = c.createBuffer(1, n, n);
    const d = this.bruit.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.appliquerVolumes();
    if (this.voulu) { const v = this.voulu; this.voulu = null; this.musique(v); }
    this.prechauffer(['titre', 'carte']);
  }

  appliquerVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.maitre.gain.setTargetAtTime(this.o.muet ? 0 : 1, t, 0.05);
    this.busM.gain.setTargetAtTime(this.o.volMusique * 0.8, t, 0.05);
    this.busE.gain.setTargetAtTime(this.o.volEffets * 0.8, t, 0.05);
  }
  suspendre() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); }
  reprendre() { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); }

  // ---------- musique ----------
  // Chaque morceau est rendu une fois (en arrière-plan), puis joué en boucle parfaite.
  // File de rendu : un seul morceau calculé à la fois, le plus urgent d'abord
  // (3 = début du morceau demandé, 2 = sa version complète, 1 = préchargement).
  obtenir(id, debut = false, prio = 1) {
    const cle = debut ? id + '|debut' : id;
    if (this.cache.has(cle)) { const b = this.cache.get(cle); this.cache.delete(cle); this.cache.set(cle, b); return Promise.resolve(b); }
    if (!debut) return this.obtenir(id, true, prio).then(() => this.rendreComplet(id, prio));
    return this.rendre(cle, id, true, prio);
  }
  rendreComplet(id, prio = 1) { return this.cache.has(id) ? Promise.resolve(this.cache.get(id)) : this.rendre(id, id, false, prio); }
  rendre(cle, id, debut, prio) {
    if (!this.file) { this.file = []; this.occupe = false; }
    if (prio >= 3 && this.actif && this.actif.id !== id && this.actif.signal) this.actif.signal.annule = true;
    if (this.enCours.has(cle)) { const j = this.file.find((x) => x.cle === cle); if (j) j.prio = Math.max(j.prio, prio); return this.enCours.get(cle); }
    let fin; const p = new Promise((r) => { fin = r; });
    this.file.push({ cle, id, debut, prio, fin });
    this.enCours.set(cle, p);
    this.pomper();
    return p;
  }
  pomper() {
    if (this.occupe || !this.file.length) return;
    this.file.sort((a, b) => b.prio - a.prio);
    const j = this.file.shift(); this.occupe = true; j.signal = { annule: false }; this.actif = j;
    rendreMorceau(j.id, j.debut, j.signal).then((b) => {
      if (j.signal.annule) return 'annule';
      this.cache.set(j.cle, b);
      // Garde au plus 5 morceaux complets en mémoire (l'étoile et le morceau joué restent).
      const complets = [...this.cache.keys()].filter((k) => !k.includes('|'));
      for (const k of complets.slice()) { if (complets.length <= 5) break; if (k !== j.id && k !== 'etoile' && k !== (this.courant && this.courant.id)) { this.cache.delete(k); complets.splice(complets.indexOf(k), 1); } }
      return b;
    }).catch((e) => { console.warn('Musique', j.id, e); return null; }).then((b) => {
      this.occupe = false; this.actif = null;
      if (b === 'annule') { j.prio = 1; this.file.push(j); this.pomper(); return; }
      this.enCours.delete(j.cle); j.fin(b); this.pomper();
    });
  }
  prechauffer(ids) {
    if (typeof OfflineAudioContext === 'undefined') return;
    for (const id of ids) if (MORCEAUX[id] && !this.cache.has(id)) this.obtenir(id, false, 1);
  }
  musique(id) {
    if (!MORCEAUX[id]) id = null;
    this.voulu = id;
    if (!this.ctx || typeof OfflineAudioContext === 'undefined') return;
    if (this.courant && this.courant.id === id) return;
    this.couper(0.6);
    if (!id) return;
    // Le morceau complet s'il est prêt, sinon son début (rendu bien plus vite) en attendant.
    const complet = this.cache.has(id);
    this.obtenir(id, !complet, 3).then((buf) => {
      if (!buf || this.voulu !== id || (this.courant && this.courant.id === id)) return;
      const c = this.ctx, src = c.createBufferSource(), g = c.createGain();
      src.buffer = buf; src.loop = true; src.playbackRate.value = this._vitesse;
      g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.linearRampToValueAtTime(1, c.currentTime + 0.5);
      src.connect(g).connect(this.busM);
      const t0 = c.currentTime + 0.02; src.start(t0);
      this.courant = { id, src, g, t0, partiel: !complet };
      if (!complet) this.rendreComplet(id, 2).then((b) => this.relayer(id, b));
    });
  }
  // Remplace le début par le morceau complet exactement au moment où la boucle recommence.
  relayer(id, buf) {
    const cur = this.courant;
    if (!buf || !cur || cur.id !== id || !cur.partiel) return;
    const c = this.ctx, per = cur.src.buffer.duration / cur.src.playbackRate.value;
    let bord = cur.t0 + Math.ceil((c.currentTime - cur.t0) / per) * per;
    if (bord - c.currentTime < 0.08) bord += per;
    const src = c.createBufferSource(); src.buffer = buf; src.loop = true; src.playbackRate.value = this._vitesse;
    src.connect(cur.g); src.start(bord);
    try { cur.src.stop(bord); } catch (e) { /* déjà arrêté */ }
    this.courant = { id, src, g: cur.g, t0: bord, partiel: false };
  }
  couper(fondu = 0.4) {
    if (!this.courant) return;
    const { src, g } = this.courant, t = this.ctx.currentTime;
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0.0001, t + fondu);
    try { src.stop(t + fondu + 0.05); } catch (e) { /* déjà arrêté */ }
    this.courant = null;
  }
  arreterMusique() { this.voulu = null; this.couper(0.3); }
  get vitesse() { return this._vitesse; }
  set vitesse(v) { this._vitesse = v; if (this.courant) this.courant.src.playbackRate.setTargetAtTime(v, this.ctx.currentTime, 0.3); }

  // ---------- effets ----------
  bip(f1, f2, d, type = 'square', v = 0.2, delai = 0) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + delai, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g).connect(this.busE); o.start(t); o.stop(t + d + 0.02);
  }
  souffle(d, f, v = 0.3, type = 'lowpass', delai = 0) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + delai, s = c.createBufferSource(), fi = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.bruit; fi.type = type; fi.frequency.value = f;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    s.connect(fi).connect(g).connect(this.busE); s.start(t, Math.random()); s.stop(t + d + 0.02);
  }
  arpege(notes, pas, type = 'square', v = 0.15) { notes.forEach((n, i) => this.bip(mtof(n), 0, pas * 1.6, type, v, i * pas)); }

  jouer(nom) {
    if (!this.ctx) return;
    switch (nom) {
      case 'saut': this.bip(300, 620, 0.14, 'square', 0.1); break;
      case 'grandSaut': this.bip(220, 760, 0.25, 'square', 0.12); break;
      case 'graine': this.bip(1318, 0, 0.06, 'square', 0.1); this.bip(1760, 0, 0.22, 'square', 0.1, 0.06); break;
      case 'goutte': this.arpege([76, 79, 84, 88, 91], 0.06, 'triangle', 0.25); break;
      case 'cogne': this.bip(160, 90, 0.08, 'triangle', 0.35); break;
      case 'casse': this.souffle(0.25, 1200, 0.4); this.bip(200, 60, 0.15, 'square', 0.15); break;
      case 'sort': this.arpege([60, 64, 67, 72, 76], 0.05, 'triangle', 0.2); break;
      case 'pouvoir': this.arpege([60, 67, 72, 64, 71, 76, 67, 74, 79], 0.04, 'square', 0.12); break;
      case 'perte': this.arpege([76, 71, 67, 64, 60, 55], 0.06, 'square', 0.12); break;
      case 'ecrase': this.bip(400, 120, 0.12, 'square', 0.2); this.souffle(0.08, 800, 0.2); break;
      case 'feu': this.souffle(0.15, 2400, 0.25, 'bandpass'); this.bip(900, 300, 0.1, 'sawtooth', 0.05); break;
      case 'glace': this.bip(2400, 1600, 0.15, 'sine', 0.15); this.bip(3200, 0, 0.1, 'sine', 0.08, 0.04); break;
      case 'gel': this.arpege([96, 91, 88], 0.04, 'sine', 0.15); break;
      case 'coup': this.bip(120, 40, 0.15, 'square', 0.25); this.souffle(0.12, 600, 0.3); break;
      case 'vie': this.arpege([64, 67, 76, 72, 74, 79], 0.08, 'square', 0.14); break;
      case 'mort': this.arpege([72, 71, 70, 69, 60, 55, 48], 0.12, 'square', 0.15); break;
      case 'tuyau': this.arpege([55, 50, 55, 50], 0.07, 'square', 0.15); break;
      case 'drapeau': this.arpege([67, 72, 76, 79, 84], 0.07, 'triangle', 0.22); break;
      case 'fin': this.arpege([60, 64, 67, 72, 67, 72, 76, 79, 84, 79, 84, 88], 0.1, 'square', 0.13); break;
      case 'ressort': this.bip(200, 900, 0.3, 'sine', 0.3); break;
      case 'eclair': this.souffle(0.25, 3000, 0.3, 'highpass'); this.bip(1400, 300, 0.2, 'sawtooth', 0.08); break;
      case 'helice': this.bip(300, 1100, 0.35, 'triangle', 0.18); this.souffle(0.35, 1200, 0.15, 'bandpass'); break;
      case 'bulle': this.bip(500, 1400, 0.12, 'sine', 0.2); this.bip(900, 1800, 0.08, 'sine', 0.12, 0.05); break;
      case 'cometeCharge': this.bip(120, 900, 0.34, 'sawtooth', 0.1); this.bip(240, 1800, 0.34, 'sine', 0.15); this.souffle(0.35, 2500, 0.2, 'bandpass'); break;
      case 'comete': this.souffle(0.5, 1800, 0.45, 'bandpass'); this.bip(900, 200, 0.45, 'sawtooth', 0.12); this.arpege([84, 88, 91, 96], 0.04, 'triangle', 0.12); break;
      case 'supernova': this.bip(70, 30, 0.8, 'sine', 0.7); this.souffle(0.9, 900, 0.6); this.souffle(0.6, 5000, 0.25, 'highpass', 0.05); this.arpege([72, 76, 79, 84, 88, 91, 96, 100], 0.045, 'triangle', 0.16); break;
      case 'aile': this.souffle(0.22, 1400, 0.3, 'bandpass'); this.bip(600, 1300, 0.18, 'sine', 0.12); this.bip(1600, 2400, 0.12, 'sine', 0.05, 0.05); break;
      case 'legendaire': this.arpege([60, 67, 72, 76, 79, 84, 88, 91, 96], 0.07, 'triangle', 0.2); this.arpege([48, 55, 60, 64], 0.14, 'sine', 0.25); break;
      case 'souffle': this.souffle(0.9, 900, 0.45, 'bandpass'); this.souffle(0.8, 2600, 0.2, 'bandpass', 0.05); this.bip(160, 70, 0.6, 'sawtooth', 0.1); break;
      case 'tonnerre': this.souffle(0.12, 6000, 0.5, 'highpass'); this.bip(90, 35, 1.1, 'sawtooth', 0.25); this.souffle(1.2, 300, 0.6, 'lowpass', 0.05); break;
      case 'vortex': this.bip(900, 80, 1.0, 'sine', 0.3); this.bip(600, 60, 1.2, 'triangle', 0.15, 0.1); this.souffle(1.0, 500, 0.25, 'bandpass'); break;
      case 'implosion': this.bip(60, 1200, 0.25, 'sine', 0.4); this.souffle(0.5, 2000, 0.35); this.arpege([96, 91, 84, 79], 0.04, 'triangle', 0.12); break;
      case 'evenement': this.arpege([67, 71, 74, 79, 83, 86], 0.07, 'square', 0.13); this.bip(98, 49, 0.5, 'triangle', 0.25); break;
      case 'aimant': this.bip(180, 520, 0.4, 'sine', 0.25); this.bip(260, 780, 0.4, 'sine', 0.12, 0.05); break;
      case 'plongeon': this.bip(600, 200, 0.12, 'square', 0.1); break;
      case 'impact': this.bip(90, 40, 0.25, 'sine', 0.5); this.souffle(0.2, 400, 0.35); break;
      case 'roule': this.souffle(0.3, 500, 0.2); break;
      case 'canon': this.bip(80, 30, 0.3, 'sine', 0.5); this.souffle(0.25, 300, 0.4); break;
      case 'boss': this.bip(100, 50, 0.4, 'sawtooth', 0.2); this.souffle(0.3, 500, 0.3); break;
      case 'nage': this.souffle(0.15, 900, 0.12, 'bandpass'); break;
      case 'pause': this.arpege([76, 72], 0.06, 'square', 0.1); break;
      case 'clic': this.bip(700, 900, 0.05, 'square', 0.08); break;
      case 'refus': this.bip(200, 150, 0.12, 'square', 0.12); break;
      case 'pas': this.bip(500, 0, 0.04, 'triangle', 0.06); break;
      case 'chrono': this.arpege([84, 84, 84], 0.09, 'square', 0.1); break;
    }
  }
}
