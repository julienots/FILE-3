// Moteur physique déterministe de Contre-Chute (aucune dépendance : tourne aussi sous Node pour les tests
// et le générateur de niveaux). Unités : mètres, secondes. y vers le haut. Pas fixe de 1/120 s.
export const DT = 1 / 120;
export const P = {
  G: 22,            // gravité (m/s²) : sauts nets, peu flottants
  VMIN: 3.2,        // vitesse du plus petit bond
  VMAX: 13.2,       // vitesse du bond maximal (≈ 3,9 m de haut, ≈ 7,9 m de long)
  TERMINAL: 24,     // vitesse de chute maximale
  W: 0.5, H: 0.9,   // taille de l'allumeur
  GRIP: 1.2,        // durée d'accroche à une paroi
  GRIP_VY: -11,     // trop rapide en chute : impossible de s'agripper
  GRIPS_MAX: 2,     // accroches consécutives sans reprendre pied (empêche de grimper les murs à l'infini)
  REBOND: 0.5,      // rebond sur paroi lisse
  PAS_VX: 2.0, PAS_VY: 4.6, // petit pas (toucher bref)
  GLACE: 1.6,       // freinage sur la glace (m/s²)
  STUN: 0.35,       // étourdissement après des pics
  DEBUT_EFFRITE: 0.55, RETOUR_EFFRITE: 3,
};
const EPS = 1e-4;

export const actifCycle = (t, c) => !c || ((t / c.period + c.phase) % 1 + 1) % 1 < c.duty;
export const phaseCycle = (t, c) => ((t / c.period + c.phase) % 1 + 1) % 1;

export class Monde {
  static requete = 0;
  constructor(niveau, opts = {}) {
    this.n = niveau;
    this.mode = opts.mode || 'normal';
    this.tick = opts.tick || 0;
    this.solides = niveau.solides.filter((s) => !(this.mode === 'sans' && s.palier));
    this.etat = new Map(); // état des plateformes qui s'effritent
    this.ev = [];
    this.p = { x: 0, y: 0, vx: 0, vy: 0, etat: 'sol', sur: null, mur: null, cote: 0, grip: 0, grips: 0,
      stun: 0, appuiY: 0, vent: 0, jet: 0 };
    this.indexer();
    this.suie = null;
  }

  indexer() {
    this.seaux = new Map();
    const ajout = (o, ymin, ymax, liste) => {
      for (let k = Math.floor(ymin / 2); k <= Math.floor(ymax / 2); k++) {
        let b = this.seaux.get(k); if (!b) this.seaux.set(k, b = { s: [], h: [], z: [] });
        b[liste].push(o);
      }
    };
    for (const s of this.solides) { const a = s.move ? Math.abs(s.move.dy) : 0; ajout(s, s.y0 - a, s.y1 + a, 's'); }
    for (const h of this.n.dangers) ajout(h, h.y0, h.y1, 'h');
    for (const z of this.n.zones) ajout(z, z.y0, z.y1, 'z');
  }

  autour(liste, y0, y1) {
    const out = this.tampon || (this.tampon = { s: [], h: [], z: [] });
    const o2 = out[liste]; o2.length = 0;
    const q = ++Monde.requete;
    for (let k = Math.floor(y0 / 2); k <= Math.floor(y1 / 2); k++) {
      const b = this.seaux.get(k); if (!b) continue;
      for (const o of b[liste]) if (o._q !== q) { o._q = q; o2.push(o); }
    }
    return o2.slice();
  }

  get t() { return this.tick * DT; }

  // Position actuelle d'un solide (plateformes mobiles).
  boite(s, t = this.t) {
    if (!s.move) return s;
    const k = Math.sin(2 * Math.PI * (t / s.move.period + s.move.phase));
    return { x0: s.x0 + s.move.dx * k, x1: s.x1 + s.move.dx * k, y0: s.y0 + s.move.dy * k, y1: s.y1 + s.move.dy * k };
  }

  actif(s, t = this.t) {
    if (s.rythme && !actifCycle(t, s.rythme)) return false;
    if (s.effrite) { const e = this.etat.get(s.id); if (e && e.tombe) return false; }
    return true;
  }

  placer(x, y) {
    const p = this.p;
    Object.assign(p, { x, y, vx: 0, vy: 0, etat: 'air', sur: null, mur: null, grip: 0, grips: 0, stun: 0, appuiY: y });
    this.atterrirSiPossible();
  }

  atterrirSiPossible() {
    const p = this.p;
    for (const s of this.autour('s', p.y - 1, p.y + 1)) {
      if (!this.actif(s)) continue;
      const b = this.boite(s);
      if (p.x + P.W / 2 > b.x0 && p.x - P.W / 2 < b.x1 && Math.abs(p.y - b.y1) < 0.05) {
        p.y = b.y1; p.etat = 'sol'; p.sur = s; p.vx = 0; p.vy = 0; p.grips = 0; return true;
      }
    }
    return false;
  }

  peutLancer() { return this.p.etat === 'sol' || this.p.etat === 'accroche'; }

  // dir : vecteur (dx, dy) quelconque ; puissance 0..1.
  lancer(dx, dy, puissance) {
    const p = this.p;
    if (!this.peutLancer()) return false;
    let l = Math.hypot(dx, dy); if (l < 1e-6) return false;
    dx /= l; dy /= l;
    if (p.etat === 'sol' && dy < 0.08) { dy = 0.08; dx = Math.sign(dx || 1) * Math.sqrt(1 - dy * dy); }
    if (p.etat === 'accroche' && dx * p.cote > -0.15) { dx = -p.cote * 0.15; dy = Math.sign(dy || 1) * Math.sqrt(1 - dx * dx); }
    const v = P.VMIN + Math.max(0, Math.min(1, puissance)) * (P.VMAX - P.VMIN);
    p.vx = dx * v; p.vy = dy * v;
    if (p.etat === 'accroche') p.x -= p.cote * 0.02;
    p.etat = 'air'; p.sur = null; p.mur = null;
    this.ev.push({ type: 'lance', v, x: p.x, y: p.y });
    return true;
  }

  pas(sens) {
    const p = this.p;
    if (p.etat !== 'sol') return false;
    p.vx = sens * P.PAS_VX; p.vy = P.PAS_VY; p.etat = 'air'; p.sur = null;
    this.ev.push({ type: 'pas', x: p.x, y: p.y });
    return true;
  }

  majEffrite() {
    for (const [id, e] of this.etat) {
      if (!e.tombe && e.timer > 0) {
        e.timer -= DT;
        if (e.timer <= 0) { e.tombe = true; e.retour = P.RETOUR_EFFRITE; this.ev.push({ type: 'effondre', s: e.s }); }
      } else if (e.tombe) {
        e.retour -= DT;
        if (e.retour <= 0) { this.etat.delete(id); this.ev.push({ type: 'reforme', s: e.s }); }
      }
    }
  }

  forces(p) {
    p.vent = 0; p.jet = 0;
    let ax = 0, ay = -P.G;
    for (const z of this.autour('z', p.y, p.y + P.H)) {
      if (p.x < z.x0 || p.x > z.x1 || p.y + P.H / 2 < z.y0 || p.y + P.H / 2 > z.y1) continue;
      if (!actifCycle(this.t, z.cycle)) continue;
      ax += z.ax; ay += z.ay;
      if (z.type === 'vent') p.vent = Math.sign(z.ax); else p.jet = 1;
    }
    return [ax, ay];
  }

  step() {
    this.tick++;
    const p = this.p, t = this.t;
    this.majEffrite();
    if (p.etat === 'sol') this.stepSol(p, t);
    else if (p.etat === 'accroche') this.stepAccroche(p);
    else this.stepAir(p);
    this.dangers(p);
    this.depenetrer(p);
    if (this.suie) this.stepSuie(p);
  }

  stepSol(p, t) {
    const s = p.sur;
    if (!s || !this.actif(s)) { p.etat = 'air'; p.sur = null; return; }
    if (s.move) {
      const a = this.boite(s, t - DT), b = this.boite(s, t);
      p.x += b.x0 - a.x0; p.y = b.y1;
    }
    if (s.effrite && !this.etat.has(s.id)) { this.etat.set(s.id, { s, timer: P.DEBUT_EFFRITE, tombe: false }); this.ev.push({ type: 'craque', s }); }
    if (s.type === 'glace' && p.vx !== 0) {
      const d = P.GLACE * DT;
      p.vx = Math.abs(p.vx) <= d ? 0 : p.vx - Math.sign(p.vx) * d;
      this.bougerX(p, p.vx * DT, false);
    } else p.vx = 0;
    // toujours soutenu ?
    const b = this.boite(s);
    if (p.x + P.W / 2 <= b.x0 || p.x - P.W / 2 >= b.x1) {
      if (!this.atterrirSiPossible()) { p.etat = 'air'; p.sur = null; p.vy = 0; }
    }
  }

  stepAccroche(p) {
    p.grip -= DT;
    const m = p.mur;
    if (p.grip <= 0 || !m || !this.actif(m)) {
      p.etat = 'air'; p.mur = null; p.vx = -p.cote * 0.6; p.vy = 0;
      this.ev.push({ type: 'lache' });
      return;
    }
    if (m.move) { const a = this.boite(m, this.t - DT), b = this.boite(m); p.x += b.x0 - a.x0; p.y += b.y0 - a.y0; }
  }

  stepAir(p) {
    if (p.etat === 'etourdi') { p.stun -= DT; if (p.stun <= 0) p.etat = 'air'; }
    const [ax, ay] = this.forces(p);
    p.vx += ax * DT; p.vy += ay * DT;
    if (p.vy < -P.TERMINAL) p.vy = -P.TERMINAL;
    if (p.vx > 18) p.vx = 18; else if (p.vx < -18) p.vx = -18;
    this.bougerX(p, p.vx * DT, true);
    if (p.etat === 'accroche') return;
    this.bougerY(p, p.vy * DT);
  }

  bougerX(p, dx, enVol) {
    if (dx === 0) return;
    const nx = p.x + dx;
    let touche = null;
    for (const s of this.autour('s', p.y, p.y + P.H)) {
      if (s.oneway || !this.actif(s)) continue;
      const b = this.boite(s);
      if (p.y + P.H <= b.y0 + EPS || p.y >= b.y1 - EPS) continue;
      if (dx > 0 && p.x + P.W / 2 <= b.x0 + EPS && nx + P.W / 2 > b.x0) {
        if (!touche || b.x0 < touche.b.x0) touche = { s, b, cote: 1 };
      } else if (dx < 0 && p.x - P.W / 2 >= b.x1 - EPS && nx - P.W / 2 < b.x1) {
        if (!touche || b.x1 > touche.b.x1) touche = { s, b, cote: -1 };
      }
    }
    if (!touche) { p.x = nx; return; }
    p.x = touche.cote > 0 ? touche.b.x0 - P.W / 2 - EPS : touche.b.x1 + P.W / 2 + EPS;
    if (!enVol) { p.vx = 0; return; }
    const s = touche.s;
    if (p.etat === 'air' && s.cling && p.vy > P.GRIP_VY && p.grips < P.GRIPS_MAX) {
      p.etat = 'accroche'; p.mur = s; p.cote = touche.cote; p.grip = P.GRIP; p.grips++;
      const chute = p.appuiY - p.y;
      this.ev.push({ type: 'agrippe', x: p.x, y: p.y, cote: p.cote, chute, vy: p.vy });
      if (chute > 3) this.ev.push({ type: 'chute', d: chute });
      p.appuiY = p.y;
      p.vx = 0; p.vy = 0;
    } else {
      const v = Math.abs(p.vx);
      p.vx = -p.vx * P.REBOND;
      if (v > 1) this.ev.push({ type: 'rebond', x: p.x, y: p.y, v, cote: touche.cote, glace: s.type === 'glace' });
    }
  }

  bougerY(p, dy) {
    const ny = p.y + dy;
    if (dy < 0) {
      let sol = null;
      for (const s of this.autour('s', ny - 0.5, p.y + 0.5)) {
        if (!this.actif(s)) continue;
        const b = this.boite(s);
        if (p.x + P.W / 2 <= b.x0 + EPS || p.x - P.W / 2 >= b.x1 - EPS) continue;
        if (p.y >= b.y1 - 0.02 && ny <= b.y1) { if (!sol || b.y1 > sol.b.y1) sol = { s, b }; }
      }
      if (sol) {
        const vy = p.vy;
        p.y = sol.b.y1; p.vy = 0; p.etat = 'sol'; p.sur = sol.s; p.grips = 0; p.mur = null;
        p.vx = sol.s.type === 'glace' ? p.vx * 0.85 : 0;
        const chute = p.appuiY - p.y;
        this.ev.push({ type: 'atterrit', x: p.x, y: p.y, vy, chute, s: sol.s });
        if (chute > 3) this.ev.push({ type: 'chute', d: chute });
        p.appuiY = p.y;
        return;
      }
    } else if (dy > 0) {
      let plafond = null;
      for (const s of this.autour('s', p.y, ny + P.H + 0.5)) {
        if (s.oneway || !this.actif(s)) continue;
        const b = this.boite(s);
        if (p.x + P.W / 2 <= b.x0 + EPS || p.x - P.W / 2 >= b.x1 - EPS) continue;
        if (p.y + P.H <= b.y0 + 0.02 && ny + P.H > b.y0) { if (!plafond || b.y0 < plafond.y0) plafond = b; }
      }
      if (plafond) {
        p.y = plafond.y0 - P.H - EPS;
        if (p.vy > 2) this.ev.push({ type: 'tete', x: p.x, y: p.y + P.H });
        p.vy = 0; return;
      }
    }
    p.y = ny;
  }

  dangers(p) {
    if (p.etat === 'etourdi') return;
    for (const h of this.autour('h', p.y, p.y + P.H)) {
      if (p.x + P.W / 2 > h.x0 && p.x - P.W / 2 < h.x1 && p.y + P.H > h.y0 && p.y < h.y1) {
        const cx = (h.x0 + h.x1) / 2, cy = (h.y0 + h.y1) / 2;
        p.vx = (p.x < cx ? -1 : 1) * 3.2;
        p.vy = p.y + P.H / 2 > cy ? 3 : -4;
        p.etat = 'etourdi'; p.stun = P.STUN; p.sur = null; p.mur = null;
        this.ev.push({ type: 'pique', x: p.x, y: p.y });
        return;
      }
    }
  }

  // Sécurité : si une plateforme mobile entre dans le joueur, on le pousse dehors par le plus court chemin.
  depenetrer(p) {
    for (const s of this.autour('s', p.y, p.y + P.H)) {
      if (s.oneway || !this.actif(s) || s === p.sur) continue;
      const b = this.boite(s);
      const ox = Math.min(p.x + P.W / 2 - b.x0, b.x1 - (p.x - P.W / 2));
      const oy = Math.min(p.y + P.H - b.y0, b.y1 - p.y);
      if (ox <= 0.001 || oy <= 0.001) continue;
      if (oy < ox) {
        if (p.y + P.H / 2 > (b.y0 + b.y1) / 2) { p.y = b.y1; if (p.etat !== 'accroche') { p.etat = 'sol'; p.sur = s; p.vy = 0; } }
        else { p.y = b.y0 - P.H - EPS; if (p.vy > 0) p.vy = 0; }
      } else {
        p.x = p.x < (b.x0 + b.x1) / 2 ? b.x0 - P.W / 2 - EPS : b.x1 + P.W / 2 + EPS;
        if (p.etat === 'accroche' && p.mur === s) continue;
        p.vx = 0;
      }
    }
  }

  // La suie de la strate VII monte et pourchasse l'allumeur.
  demarrerSuie(y) { const z = this.n.suie; if (z) this.suie = { niveau: y, vitesse: z.vitesse, fin: z.y1 }; }
  stepSuie(p) {
    const s = this.suie;
    if (s.niveau < s.fin) s.niveau += s.vitesse * DT;
    if (p.y + P.H * 0.6 < s.niveau) { this.ev.push({ type: 'asphyxie' }); }
  }

  // Trajectoire affichée pendant la visée (gravité seule, sans vent : le joueur doit lire le vent lui-même).
  trajectoire(dx, dy, puissance, duree) {
    const p = this.p, pts = [];
    const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    if (p.etat === 'sol' && dy < 0.08) { dy = 0.08; dx = Math.sign(dx || 1) * Math.sqrt(1 - dy * dy); }
    if (p.etat === 'accroche' && dx * p.cote > -0.15) { dx = -p.cote * 0.15; dy = Math.sign(dy || 1) * Math.sqrt(1 - dx * dx); }
    const v = P.VMIN + puissance * (P.VMAX - P.VMIN);
    for (let t = 0.03; t <= duree; t += 0.03) pts.push([p.x + dx * v * t, p.y + P.H / 2 + dy * v * t - P.G * t * t / 2]);
    return pts;
  }

  vider() { const e = this.ev; this.ev = []; return e; }
}
