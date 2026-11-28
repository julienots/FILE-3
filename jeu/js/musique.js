// Musique oppressante générée en temps réel (aucun fichier audio).
// Chaque couche a sa nappe dissonante, ses textures et ses « événements » ;
// la tension (Correcteur en chasse, boucle qui se referme) ajoute un battement de cœur
// et des cordes stridentes.

// Fréquences fondamentales (graves, tonalités mineures) par couche.
const RACINES = [55.0, 49.0, 43.65, 36.71]; // La, Sol, Fa, Ré
// Berceuse désaccordée de la boîte à musique (degrés en demi-tons, mineur).
const BERCEUSE = [12, 15, 19, 17, 15, 14, 12, null, 10, 12, 15, 14, 12, 11, 12, null];

export class Musique {
  constructor(ctx, sortie, bruit) {
    this.ctx = ctx;
    this.sortie = sortie;
    this.bruit = bruit;
    this.noeuds = [];
    this.couche = -1;
    this.tension = 0;
    this.cibleTension = 0;
    this.prochainCoeur = 0;
    this.prochainEvenement = 0;
    this.prochaineMelodie = 0;
    this.indexMelodie = 0;
    this.creerReverb();
    this.horloge = setInterval(() => this.tic(), 120);
  }

  // Réverbération légère : 4 lignes de retard rebouclées et filtrées (très peu de calcul,
  // contrairement à une convolution qui faisait craquer le son sur téléphone).
  creerReverb() {
    const c = this.ctx;
    this.envoi = c.createGain();
    this.envoi.gain.value = 0.6;
    const entree = c.createBiquadFilter();
    entree.type = 'lowpass';
    entree.frequency.value = 2400;
    this.envoi.connect(entree);
    const sortie = c.createGain();
    sortie.gain.value = 0.32;
    sortie.connect(this.sortie);
    for (const [t, fb] of [[0.0437, 0.78], [0.0611, 0.76], [0.0797, 0.74], [0.1031, 0.72]]) {
      const d = c.createDelay(0.25);
      d.delayTime.value = t;
      const amorti = c.createBiquadFilter();
      amorti.type = 'lowpass';
      amorti.frequency.value = 2800;
      const g = c.createGain();
      g.gain.value = fb;
      entree.connect(d);
      d.connect(amorti).connect(g).connect(d);
      d.connect(sortie);
    }
  }

  definirTension(t) { this.cibleTension = Math.max(0, Math.min(1, t)); }

  arreter() {
    const t = this.ctx.currentTime;
    for (const n of this.noeuds) {
      try {
        if (n.gain) n.gain.setTargetAtTime(0, t, 0.8);
        if (n.stop) n.stop(t + 4);
      } catch (e) { /* déjà arrêté */ }
    }
    this.noeuds = [];
  }

  osc(type, freq, det = 0) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    o.detune.value = det;
    o.start();
    this.noeuds.push(o);
    return o;
  }

  gain(v) {
    const g = this.ctx.createGain();
    g.gain.value = v;
    this.noeuds.push(g);
    return g;
  }

  lfo(freq, ampleur, cible) {
    const o = this.osc('sine', freq);
    const g = this.ctx.createGain();
    g.gain.value = ampleur;
    o.connect(g).connect(cible);
    return o;
  }

  bruitEnBoucle() {
    const s = this.ctx.createBufferSource();
    s.buffer = this.bruit;
    s.loop = true;
    s.start();
    this.noeuds.push(s);
    return s;
  }

  jouer(couche) {
    if (couche === this.couche) return;
    this.arreter();
    this.couche = couche;
    if (couche < 0) return;
    const c = this.ctx;
    const f = RACINES[couche];
    const t = c.currentTime;

    // Bus de la couche : fondu d'entrée lent.
    const bus = this.gain(0);
    bus.gain.setTargetAtTime(1, t, 2.5);
    bus.connect(this.sortie);
    const versReverb = this.gain(0.5);
    bus.connect(versReverb).connect(this.envoi);
    this.bus = bus;

    // 1. Nappe grave dissonante : fondamentale + seconde mineure + triton, désaccordés.
    const filtre = c.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.value = 260;
    filtre.Q.value = 2;
    this.noeuds.push(filtre);
    const nappe = this.gain(0.08);
    this.lfo(0.05, 0.025, nappe.gain); // la nappe respire lentement (modulation de volume : peu coûteuse)
    filtre.connect(nappe).connect(bus);
    // Désaccords fixes : les battements entre voix donnent l'effet « bande usée » sans calcul en plus.
    for (const [r, d] of [[1, -9], [1, 8], [1.0595, 3], [1.4142, -5]]) {
      const o = this.osc('sawtooth', f * r, d);
      o.connect(filtre);
    }
    // 2. Sous-basse qui respire.
    const sous = this.osc('sine', f / 2);
    const gSous = this.gain(0.16);
    this.lfo(0.09, 0.07, gSous.gain);
    sous.connect(gSous).connect(bus);

    // 3. Texture propre à la couche.
    if (couche === 0 || couche === 2) {
      // Bourdonnement des néons (60 Hz harmoniques) qui vacille.
      const hum = this.osc('sawtooth', 100);
      const hf = c.createBiquadFilter();
      hf.type = 'bandpass';
      hf.frequency.value = 300;
      hf.Q.value = 3;
      this.noeuds.push(hf);
      const hg = this.gain(0.012);
      hum.connect(hf).connect(hg).connect(bus);
    }
    if (couche === 1) {
      // Vent du soir.
      const v = this.bruitEnBoucle();
      const vf = c.createBiquadFilter();
      vf.type = 'bandpass';
      vf.frequency.value = 500;
      vf.Q.value = 0.8;
      this.noeuds.push(vf);
      const vg = this.gain(0.05);
      this.lfo(0.11, 0.03, vg.gain);
      v.connect(vf).connect(vg).connect(bus);
    }
    if (couche === 2) {
      // Grondement de canalisations sous la piscine.
      const r = this.bruitEnBoucle();
      const rf = c.createBiquadFilter();
      rf.type = 'lowpass';
      rf.frequency.value = 90;
      this.noeuds.push(rf);
      const rg = this.gain(0.12);
      r.connect(rf).connect(rg).connect(bus);
    }
    if (couche === 3) {
      // Souffle numérique sombre + pulsation lente.
      const r = this.bruitEnBoucle();
      const rf = c.createBiquadFilter();
      rf.type = 'bandpass';
      rf.frequency.value = 2200;
      rf.Q.value = 12;
      this.noeuds.push(rf);
      const rg = this.gain(0.02);
      r.connect(rf).connect(rg).connect(bus);
      const pul = this.osc('square', f);
      const pf = c.createBiquadFilter();
      pf.type = 'lowpass';
      pf.frequency.value = 120;
      this.noeuds.push(pf);
      const pg = this.gain(0.0);
      this.lfo(0.5, 0.05, pg.gain);
      pul.connect(pf).connect(pg).connect(bus);
    }

    // 4. Couche de tension : cordes stridentes (cluster aigu), réglée par la tension.
    const tf = c.createBiquadFilter();
    tf.type = 'bandpass';
    tf.frequency.value = f * 16;
    tf.Q.value = 4;
    this.noeuds.push(tf);
    this.gTension = this.gain(0);
    for (const [r, d] of [[16, 0], [16.95, 14]]) {
      const o = this.osc('sawtooth', f * r, d);
      o.connect(tf);
    }
    tf.connect(this.gTension).connect(bus);

    this.prochainEvenement = t + 4;
    this.prochaineMelodie = t + 6;
    this.prochainCoeur = t + 1;
    this.indexMelodie = 0;
  }

  // Petit son ponctuel envoyé dans la réverbération.
  note(freq, duree, { type = 'sine', vol = 0.1, delai = 0, det = 0, vers = null, sec = 0.3 } = {}) {
    const c = this.ctx;
    const t = c.currentTime + delai;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.detune.value = det;
    if (vers) o.frequency.exponentialRampToValueAtTime(vers, t + duree);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    const sec_ = c.createGain();
    sec_.gain.value = sec;
    o.connect(g);
    g.connect(sec_).connect(this.bus || this.sortie);
    g.connect(this.envoi);
    o.start(t);
    o.stop(t + duree + 0.1);
  }

  souffle(duree, freq, { vol = 0.08, q = 6, vers = null, delai = 0 } = {}) {
    const c = this.ctx;
    const t = c.currentTime + delai;
    const s = c.createBufferSource();
    s.buffer = this.bruit;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(freq, t);
    if (vers) f.frequency.exponentialRampToValueAtTime(vers, t + duree);
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + duree * 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    s.connect(f).connect(g);
    g.connect(this.envoi);
    g.connect(this.bus || this.sortie);
    s.start(t, Math.random() * 0.5);
    s.stop(t + duree + 0.1);
  }

  // Ordonnanceur : événements aléatoires, mélodie, battement de cœur, tension.
  tic() {
    const c = this.ctx;
    if (!c || c.state !== 'running' || this.couche < 0) return;
    const t = c.currentTime;
    this.tension += (this.cibleTension - this.tension) * 0.12;
    if (this.gTension) this.gTension.gain.setTargetAtTime(this.tension * this.tension * 0.05, t, 0.3);
    const f = RACINES[this.couche];

    // Battement de cœur : de plus en plus rapide et fort avec la tension.
    if (this.tension > 0.08 && t >= this.prochainCoeur) {
      const v = 0.12 + this.tension * 0.45;
      this.note(58, 0.22, { vol: v, vers: 38, sec: 1 });
      this.note(54, 0.2, { vol: v * 0.7, vers: 36, delai: 0.24, sec: 1 });
      this.prochainCoeur = t + (1.5 - this.tension * 0.95);
    }

    // Mélodie de boîte à musique désaccordée (Maison), une note toutes les ~0,7 s, par phrases.
    if (this.couche === 0 && t >= this.prochaineMelodie) {
      const deg = BERCEUSE[this.indexMelodie % BERCEUSE.length];
      if (deg !== null) {
        const fr = 220 * Math.pow(2, deg / 12);
        const faux = (Math.random() - 0.5) * 45 - this.tension * 60;
        this.note(fr, 1.8, { type: 'triangle', vol: 0.05, det: faux, sec: 0.25 });
        this.note(fr * 2.01, 0.9, { type: 'sine', vol: 0.015, det: faux, sec: 0.25 });
      }
      this.indexMelodie++;
      // La berceuse ralentit comme une bande usée, puis se tait longtemps.
      const finPhrase = this.indexMelodie % BERCEUSE.length === 0;
      this.prochaineMelodie = t + (finPhrase ? 18 + Math.random() * 16 : 0.65 + (this.indexMelodie % 8) * 0.04);
    }

    if (t < this.prochainEvenement) return;
    const r = Math.random();
    switch (this.couche) {
      case 0: // Maison : craquements, coups sourds derrière les murs.
        if (r < 0.5) this.souffle(1.4, 300 + Math.random() * 400, { vol: 0.06, q: 18, vers: 150 });
        else if (r < 0.8) { this.note(70, 0.35, { vol: 0.2, vers: 45, sec: 0.6 }); this.note(68, 0.3, { vol: 0.12, vers: 44, delai: 0.5, sec: 0.6 }); }
        else this.souffle(3, 900, { vol: 0.03, q: 30, vers: 1800 }); // sifflement de tuyau
        this.prochainEvenement = t + 7 + Math.random() * 12;
        break;
      case 1: { // Quartier : cloche lointaine aux harmoniques fausses, chien absent, rafales.
        if (r < 0.55) {
          const b = 196 * (Math.random() < 0.5 ? 1 : 0.75);
          for (const [h, v] of [[1, 0.05], [2.76, 0.025], [5.4, 0.012], [8.93, 0.006]]) this.note(b * h, 4.5, { vol: v, sec: 0.1 });
        } else this.souffle(4, 400, { vol: 0.08, q: 1.5, vers: 1100 });
        this.prochainEvenement = t + 9 + Math.random() * 14;
        break;
      }
      case 2: // Coulisses : gouttes qui résonnent, claquement métallique au loin.
        if (r < 0.75) this.note(1400 + Math.random() * 1400, 0.09, { vol: 0.08, vers: 900, sec: 0.15 });
        else for (const [h, v] of [[1, 0.06], [2.32, 0.04], [4.1, 0.02]]) this.note(f * 3 * h, 2.5, { type: 'triangle', vol: v, sec: 0.1 });
        this.prochainEvenement = t + 1.5 + Math.random() * 4.5;
        break;
      case 3: // Noyau : gazouillis numériques, nappes inversées.
        if (r < 0.6) for (let i = 0; i < 6; i++) this.note(400 + Math.random() * 2400, 0.05, { type: 'square', vol: 0.025, delai: i * 0.05, sec: 0.4 });
        else this.souffle(3.5, 160, { vol: 0.12, q: 2, vers: 60 });
        this.prochainEvenement = t + 4 + Math.random() * 8;
        break;
      default: break;
    }
  }
}
