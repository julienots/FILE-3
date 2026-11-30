// Sons et musiques 100 % générés (aucun fichier audio).
// Le contexte audio n'est créé qu'après un premier geste de l'utilisateur.

const GAMMES = {
  majeur: [0, 2, 4, 5, 7, 9, 11], mineur: [0, 2, 3, 5, 7, 8, 10], dorien: [0, 2, 3, 5, 7, 9, 10],
  mixo: [0, 2, 4, 5, 7, 9, 10], lydien: [0, 2, 4, 6, 7, 9, 11], phrygien: [0, 1, 3, 5, 7, 8, 10], arabe: [0, 1, 4, 5, 7, 8, 11],
};
const mtof = (n) => 440 * Math.pow(2, (n - 69) / 12);

function rng(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

// Compose un morceau à partir d'une graine : 4 accords, mélodie A A' B A, basse et batterie.
function composer(seed, gamme, racine, style) {
  const r = rng(seed * 7919 + 17), g = GAMMES[gamme] || GAMMES.majeur;
  const progs = [[0, 5, 3, 4], [0, 3, 4, 4], [0, 4, 5, 3], [0, 5, 1, 4], [0, 2, 3, 4]];
  const prog = progs[Math.floor(r() * progs.length)];
  const deg = (d, oct = 0) => racine + g[((d % 7) + 7) % 7] + 12 * (Math.floor(d / 7) + oct);
  const rythmes = [[1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 0], [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 0], [1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0], [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0]];
  const phrase = (rv) => {
    const out = []; let d = Math.floor(r() * 3) * 2;
    for (let mes = 0; mes < 4; mes++) {
      const ry = rythmes[(rv + mes) % rythmes.length], ch = prog[mes];
      for (let s = 0; s < 16; s++) {
        if (!ry[s]) { out.push(null); continue; }
        if (s % 4 === 0) { const cibles = [ch, ch + 2, ch + 4]; d = cibles[Math.floor(r() * 3)] + 7; } else d += [-1, 1, 1, -2, 2, 0][Math.floor(r() * 6)];
        out.push(deg(d, 0));
      }
    }
    return out;
  };
  const A = phrase(0), A2 = A.slice(0, 48).concat(phrase(2).slice(48)), B = phrase(1);
  return { prog, deg, melodie: [...A, ...A2, ...B, ...A], style };
}

export class Son {
  constructor(options) {
    this.o = options; this.ctx = null; this.piste = null; this.voulu = null; this.pas = 0; this.prochain = 0;
    this.vitesse = 1;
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
    // Petit écho doux pour la musique.
    this.echo = c.createDelay(0.5); this.echo.delayTime.value = 0.27;
    const fb = c.createGain(); fb.gain.value = 0.28; const ef = c.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 2200;
    this.echoEnvoi = c.createGain(); this.echoEnvoi.gain.value = 0.22;
    this.echoEnvoi.connect(this.echo); this.echo.connect(ef).connect(fb).connect(this.echo); ef.connect(this.busM);
    const n = c.sampleRate; this.bruit = c.createBuffer(1, n, n);
    const d = this.bruit.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.appliquerVolumes();
    this.horloge = setInterval(() => this.planifier(), 25);
    if (this.voulu) this.musique(...this.voulu);
  }

  appliquerVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.maitre.gain.setTargetAtTime(this.o.muet ? 0 : 1, t, 0.05);
    this.busM.gain.setTargetAtTime(this.o.volMusique * 0.55, t, 0.05);
    this.busE.gain.setTargetAtTime(this.o.volEffets * 0.8, t, 0.05);
  }
  suspendre() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); }
  reprendre() { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); }

  // ---------- musique ----------
  musique(nom, seed = 1, gamme = 'majeur', racine = 60, tempo = 128) {
    this.voulu = [nom, seed, gamme, racine, tempo];
    if (!this.ctx) return;
    const cle = this.voulu.join('|');
    if (this.cle === cle) return;
    this.cle = cle;
    if (nom === null) { this.piste = null; return; }
    this.piste = { nom, tempo, ...composer(seed, gamme, racine, nom) };
    this.pas = 0; this.prochain = this.ctx.currentTime + 0.08;
  }
  arreterMusique() { this.musique(null); }

  planifier() {
    if (!this.piste || !this.ctx || this.ctx.state !== 'running') return;
    const c = this.ctx, p = this.piste;
    const dpas = 60 / (p.tempo * this.vitesse) / 4;
    if (this.prochain < c.currentTime - 0.5) this.prochain = c.currentTime + 0.05;
    while (this.prochain < c.currentTime + 0.15) {
      this.jouerPas(p, this.pas, this.prochain, dpas);
      this.pas = (this.pas + 1) % p.melodie.length;
      this.prochain += dpas;
    }
  }

  jouerPas(p, i, t, d) {
    const s = i % 16, mes = Math.floor(i / 16) % 4, ch = p.prog[mes];
    const calme = p.style === 'carte' || p.style === 'eau' || p.style === 'titre';
    const sombre = p.style === 'fort' || p.style === 'boss';
    // Mélodie
    const n = p.melodie[i];
    if (n != null) {
      const duree = d * (p.melodie[i + 1] == null ? 1.8 : 0.95);
      this.note(n + (calme ? 0 : 0), t, duree, p.style === 'eau' ? 'sine' : 'triangle', calme ? 0.16 : 0.18, true);
      if (!calme) this.note(n + 12, t, duree * 0.8, 'square', 0.025, true);
    }
    // Basse
    const motifBasse = sombre ? [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1] : calme ? [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0] : [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0];
    if (motifBasse[s]) this.note(p.deg(ch, -2) + (s === 6 || s === 14 ? 7 : 0), t, d * 1.6, 'triangle', 0.3);
    // Accords
    if (s % (calme ? 8 : 4) === (calme ? 0 : 2)) for (const k of [0, 2, 4]) this.note(p.deg(ch + k, -1), t, d * (calme ? 6 : 1.5), calme ? 'sine' : 'square', calme ? 0.045 : 0.03);
    // Batterie
    if (!calme || p.style === 'titre') {
      if (s % 8 === 0) this.tambour(t, 'kick');
      if (s % 8 === 4) this.tambour(t, 'caisse');
      if (s % 2 === 0 && !calme) this.tambour(t, 'charley');
    } else if (s % 8 === 4) this.tambour(t, 'charley');
  }

  note(n, t, d, type, v, echo = false) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = mtof(n);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012);
    g.gain.exponentialRampToValueAtTime(v * 0.5, t + d * 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.05);
    o.connect(g); g.connect(this.busM); if (echo) g.connect(this.echoEnvoi);
    o.start(t); o.stop(t + d + 0.1);
  }

  tambour(t, type) {
    const c = this.ctx;
    if (type === 'kick') {
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      o.connect(g).connect(this.busM); o.start(t); o.stop(t + 0.2);
    } else {
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = this.bruit; f.type = type === 'caisse' ? 'bandpass' : 'highpass'; f.frequency.value = type === 'caisse' ? 1800 : 7000;
      const v = type === 'caisse' ? 0.22 : 0.06, d = type === 'caisse' ? 0.14 : 0.04;
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      s.connect(f).connect(g).connect(this.busM); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02);
    }
  }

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
