// Générateur du gouffre de Vardane. Déterministe (graine fixe) et vérifié par simulation :
// chaque plateforme n'est retenue que si de vrais bonds, simulés avec le moteur du jeu, l'atteignent
// depuis la précédente. La part de bonds réussis sert de cadran de difficulté (de 12 % à 1 %).
// Exécuté hors ligne par outils/generer-niveau.mjs, qui écrit js/niveau-data.js.
import { Monde, P, DT } from './physique.js';

export const STRATES = [
  { cle: 'fosse',      w: [1.6, 2.6], dy: [1.2, 2.5], cible: [0.25, 0.06], mur: 'pierre' },
  { cle: 'etais',      w: [1.0, 1.7], dy: [1.6, 2.9], cible: [0.06, 0.035], mur: 'pierre', effrite: 0.5, piques: 0.3 },
  { cle: 'tirage',     w: [0.9, 1.5], dy: [1.6, 2.9], cible: [0.05, 0.03], mur: 'pierre', vent: true, piquesMur: 0.5 },
  { cle: 'glaciere',   w: [1.1, 1.8], dy: [1.4, 2.7], cible: [0.05, 0.03], mur: 'glace' },
  { cle: 'pompes',     w: [0.9, 1.4], dy: [1.6, 2.9], cible: [0.04, 0.025], mur: 'metal', jets: 0.4, piques: 0.2 },
  { cle: 'engrenages', w: [0.9, 1.4], dy: [1.5, 2.7], cible: [0.04, 0.02], mur: 'pierre', mobile: 0.4, rythme: 0.3, piquesMur: 0.4 },
  { cle: 'suie',       w: [0.9, 1.4], dy: [1.6, 2.9], cible: [0.04, 0.025], mur: 'pierre', effrite: 0.3, piques: 0.25 },
  { cle: 'phare',      w: [0.7, 1.2], dy: [1.6, 3.0], cible: [0.025, 0.012], mur: 'mixte', melange: true, piquesMur: 0.5 },
];
export const HAUTEUR_STRATE = 75;
export const SOMMET = STRATES.length * HAUTEUR_STRATE;

function mulberry32(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const r2 = (v) => Math.round(v * 100) / 100;

export function generer({ graine = 7, journal = () => {} } = {}) {
  const rnd = mulberry32(graine);
  const R = (a, b) => a + rnd() * (b - a);
  const n = { solides: [], dangers: [], zones: [], lanternes: [], strates: [], suie: null, sommet: SOMMET };
  let id = 0, modif = 0;
  const ajout = (s) => { modif++; s.id = id++; for (const k of ['x0', 'x1', 'y0', 'y1']) s[k] = r2(s[k]); n.solides.push(s); return s; };
  ajout({ x0: -4, x1: 4, y0: -3, y1: 0, type: 'pierre', cling: false, sol: true });

  const monde = { m: null, version: -1 };

  const obtenirMonde = () => {
    const v = modif + ":" + n.zones.length + ":" + n.dangers.length;
    if (monde.version !== v) { monde.m = new Monde(n); monde.version = v; }
    return monde.m;
  };

  // Part des bonds (grille d'angles × puissances) qui atterrissent sur « cible » depuis « dep ».
  function evaluer(dep, cible, dynamique) {
    const m = obtenirMonde();
    const largeur = dep.x1 - dep.x0;
    const xs = largeur < 0.9 ? [(dep.x0 + dep.x1) / 2] : [dep.x0 + 0.3, (dep.x0 + dep.x1) / 2, dep.x1 - 0.3];
    const phases = dynamique ? [0, 0.7, 1.4, 2.1] : [0];
    let meilleur = 0;
    for (const ph of phases) {
      let ok = 0, total = 0;
      for (const x0 of xs) {
        for (let a = 14; a <= 166; a += 6) {
          for (let pw = 0.2; pw <= 1.0001; pw += 0.08) {
            total++;
            m.etat.clear(); m.suie = null; m.tick = Math.round(ph / DT);
            const b = m.boite(dep);
            m.placer(Math.min(b.x1 - 0.05, Math.max(b.x0 + 0.05, x0 + (b.x0 - dep.x0))), b.y1);
            if (m.p.etat !== 'sol') continue;
            const rad = a * Math.PI / 180;
            m.lancer(Math.cos(rad), Math.sin(rad), pw);
            for (let i = 0; i < 300; i++) {
              m.step();
              const p = m.p;
              if (p.etat === 'sol') { if (p.sur === cible) ok++; break; }
              if (p.etat === 'accroche' || p.etat === 'etourdi' || p.y < b.y1 - 4) break;
            }
            m.ev.length = 0;
          }
        }
      }
      meilleur = Math.max(meilleur, ok / total);
    }
    return meilleur;
  }

  const chevauche = (a, liste, marge) => liste.some((s) => {
    const ax = a.move ? Math.abs(a.move.dx) : 0, ay = a.move ? Math.abs(a.move.dy) : 0;
    const bx = s.move ? Math.abs(s.move.dx) : 0, by = s.move ? Math.abs(s.move.dy) : 0;
    return a.x0 - ax - marge.x < s.x1 + bx && a.x1 + ax + marge.x > s.x0 - bx &&
      a.y0 - ay - marge.y < s.y1 + by && a.y1 + ay + marge.y > s.y0 - by;
  });

  let palierSuivant = null;
  for (let i = 0; i < STRATES.length; i++) {
    const S = STRATES[i], B = i * HAUTEUR_STRATE, T = B + HAUTEUR_STRATE;
    n.strates.push({ i, cle: S.cle, y0: B, y1: T });
    // Parois du puits
    const mur = (x0, x1, y0, y1, type) => ajout({ x0, x1, y0, y1, type, cling: type === 'pierre', mur: true });
    for (const [x0, x1] of [[-6, -4], [4, 6]]) {
      if (S.mur === 'mixte') { for (let y = B; y < T; y += 6) mur(x0, x1, y, Math.min(T, y + 6), ((y - B) / 6) % 2 ? 'metal' : 'pierre'); }
      else mur(x0, x1, B, T, S.mur);
    }
    // Palier de la strate (grille à sens unique). La partie centrale reste en mode Sans lanterne.
    let centre;
    if (i === 0) centre = n.solides[0];
    else centre = palierSuivant;
    n.lanternes.push({ id: n.lanternes.length, x: 0, y: B, strate: i, type: 'palier' });
    if (i < STRATES.length - 1) {
      palierSuivant = ajout({ x0: -1.2, x1: 1.2, y0: T - 0.25, y1: T, type: 'grille', oneway: true, cling: false });
      ajout({ x0: -4, x1: -1.2, y0: T - 0.25, y1: T, type: 'grille', oneway: true, cling: false, palier: true });
      ajout({ x0: 1.2, x1: 4, y0: T - 0.25, y1: T, type: 'grille', oneway: true, cling: false, palier: true });
    } else {
      palierSuivant = ajout({ x0: -1.8, x1: 1.8, y0: T - 0.6, y1: T, type: 'phare', cling: false, phare: true });
    }
    const but = palierSuivant;
    // Zones de vent
    if (S.vent) {
      let y = B + 4, sens = rnd() < 0.5 ? -1 : 1;
      while (y < T - 5) {
        const h = R(5, 9);
        n.zones.push({ type: 'vent', x0: -4, x1: 4, y0: r2(y), y1: r2(Math.min(T - 1, y + h)), ax: r2(sens * R(9, 15)), ay: 0,
          cycle: { period: r2(R(2.6, 3.6)), duty: 0.55, phase: r2(rnd()) } });
        sens = -sens; y += h + R(1.5, 3);
      }
    }
    // Pics sur les parois
    if (S.piquesMur) {
      for (let y = B + 6; y < T - 4; y += R(4, 8)) {
        if (rnd() > S.piquesMur) continue;
        const g = rnd() < 0.5, h = R(1.2, 2.4);
        n.dangers.push({ x0: g ? -4 : 3.78, x1: g ? -3.78 : 4, y0: r2(y), y1: r2(y + h), mur: true });
      }
    }
    if (S.cle === 'suie') n.suie = { y0: B, y1: T, vitesse: 0.42 };

    let cur = centre, lanternesPlacees = 0, nb = 0;
    const plateformesStrate = [];
    for (let garde = 0; garde < 400; garde++) {
      const dyn = (s) => !!(s.move || s.rythme);
      if (T - cur.y1 <= 3.0) {
        const zonesDyn = n.zones.some((z) => z.cycle && z.y1 > cur.y1 && z.y0 < T);
        if (evaluer(cur, but, dyn(cur) || zonesDyn) > 0) break;
      }
      const progres = (cur.y1 - B) / HAUTEUR_STRATE;
      const cible = S.cible[0] + (S.cible[1] - S.cible[0]) * progres;
      const relais = lanternesPlacees < 2 && cur.y1 > B + 25 * (lanternesPlacees + 1) - 3;
      let meilleur = null; const raisons = { nul: 0, chev: 0, oneway: 0, danger: 0, zero: 0 };
      for (let essai = 0; essai < 60 && (!meilleur || essai < 6); essai++) {
        const facile = essai >= 20 ? Math.min(1, (essai - 20) / 30) : 0; // repli progressif si rien ne passe
        const cand = fabriquer(S, cur, T, relais, facile, R, rnd);
        if (!cand) { raisons.nul++; continue; }
        if (chevauche(cand.s, n.solides.filter((s) => !s.mur && s !== cur && !s.oneway), { x: 0.3, y: 1.3 })) { raisons.chev++; continue; }
        if (chevauche(cand.s, n.solides.filter((s) => s.oneway), { x: 0, y: 1.2 })) { raisons.oneway++; continue; }
        if (chevauche(cand.s, n.dangers, { x: 0.1, y: 1.2 })) { raisons.danger++; continue; }
        const s = ajout(cand.s);
        const extras = [];
        if (cand.jet) { n.zones.push(cand.jet); extras.push(cand.jet); }
        if (cand.pique) n.dangers.push(cand.pique);
        const zonesDyn = n.zones.some((z) => z.cycle && z.y1 > cur.y1 && z.y0 < s.y1 + 1);
        const r = evaluer(cur, s, dyn(cur) || dyn(s) || zonesDyn);
        // retirer : on n'en garde qu'un
        n.solides.pop(); id--; modif++;
        if (cand.jet) n.zones.pop();
        if (cand.pique) n.dangers.pop();
        if (r <= 0) { raisons.zero++; continue; }
        const score = Math.abs(Math.log(r / cible));
        if (!meilleur || score < meilleur.score) meilleur = { cand, r, score };
      }
      if (!meilleur) throw new Error(`Strate ${i} : aucune plateforme atteignable au-dessus de y=${cur.y1} ${JSON.stringify(raisons)} cur=${JSON.stringify(cur)}`);
      const s = ajout(meilleur.cand.s);
      s.reussite = Math.round(meilleur.r * 1000) / 1000;
      if (meilleur.cand.jet) n.zones.push(meilleur.cand.jet);
      if (meilleur.cand.pique) n.dangers.push(meilleur.cand.pique);
      if (relais) { lanternesPlacees++; n.lanternes.push({ id: n.lanternes.length, x: r2((s.x0 + s.x1) / 2), y: s.y1, strate: i, type: 'relais', solide: s.id }); }
      plateformesStrate.push(s);
      cur = s; nb++;
    }
    journal(`Strate ${i + 1} (${S.cle}) : ${nb} plateformes, réussite moyenne ${(plateformesStrate.reduce((a, s) => a + s.reussite, 0) / Math.max(1, nb) * 100).toFixed(1)} %`);
  }
  for (const z of n.zones) for (const k of ['x0', 'x1', 'y0', 'y1']) z[k] = r2(z[k]);
  for (const d of n.dangers) for (const k of ['x0', 'x1', 'y0', 'y1']) d[k] = r2(d[k]);
  return n;
}

const TYPES_MELANGE = ['pierre', 'pourri', 'glace', 'metal', 'mobile', 'rythme', 'jet'];

function fabriquer(S, cur, T, relais, facile, R, rnd) {
  const ccx = (cur.x0 + cur.x1) / 2;
  let w = R(S.w[0], S.w[1]) * (1 + facile * 0.8);
  let dy = R(S.dy[0], S.dy[1]) * (1 - facile * 0.45);
  let type = S.mur === 'glace' ? 'glace' : S.cle === 'pompes' || S.cle === 'engrenages' ? 'metal' : (S.cle === 'etais' ? 'bois' : 'pierre');
  let effrite = false, move = null, rythme = null, jet = null, pique = null;
  let variante = null;
  if (S.melange && !relais) variante = TYPES_MELANGE[Math.floor(rnd() * TYPES_MELANGE.length)];
  if (!relais) {
    if ((S.effrite && rnd() < S.effrite) || variante === 'pourri') { type = 'pourri'; effrite = true; }
    if (variante === 'glace') type = 'glace';
    if (variante === 'metal') type = 'metal';
    const veutJet = (S.jets && rnd() < S.jets) || variante === 'jet';
    if (veutJet && facile < 0.5) dy = R(4.4, 6.0);
    if ((S.mobile && rnd() < S.mobile) || variante === 'mobile') {
      move = rnd() < 0.7 ? { dx: r2((rnd() < 0.5 ? -1 : 1) * R(0.8, 1.6)), dy: 0, period: r2(R(2.4, 3.8)), phase: r2(rnd()) }
        : { dx: 0, dy: r2(R(0.6, 1.2)), period: r2(R(2.4, 3.4)), phase: r2(rnd()) };
      type = 'metal';
    } else if ((S.rythme && rnd() < S.rythme) || variante === 'rythme') {
      rythme = { period: r2(R(2.2, 3.0)), duty: 0.55, phase: r2(rnd()) };
      type = 'metal';
    }
    if (veutJet && facile < 0.5) jet = true;
  } else { w = Math.max(w, 1.7); }
  dy = Math.min(dy, T - 1.0 - cur.y1);
  if (dy < 0.8) return null;
  let sens = rnd() < 0.5 ? -1 : 1;
  if (ccx > 1.5) sens = -1; else if (ccx < -1.5) sens = 1;
  const dx = R(0.6, 4.6) * (1 - facile * 0.6);
  const ax = move ? Math.abs(move.dx) : 0;
  const lim = 4 - w / 2 - ax;
  if (lim < 0) return null;
  let cx = ccx + sens * dx;
  if (rnd() < 0.15) cx = sens * lim;
  cx = Math.max(-lim, Math.min(lim, cx));
  const ep = type === 'pierre' ? 0.5 : 0.32;
  const y1 = cur.y1 + dy;
  const s = { x0: cx - w / 2, x1: cx + w / 2, y0: y1 - ep, y1, type, cling: type === 'pierre' || type === 'bois' || type === 'pourri' };
  if (effrite) s.effrite = true;
  if (move) s.move = move;
  if (rythme) s.rythme = rythme;
  if (relais) s.relais = true;
  if (!relais && S.piques && rnd() < S.piques) pique = { x0: s.x0 + 0.05, x1: s.x1 - 0.05, y0: s.y0 - 0.28, y1: s.y0 };
  if (jet) {
    const jx = (ccx + cx) / 2 + R(-0.4, 0.4);
    jet = { type: 'jet', x0: jx - 0.6, x1: jx + 0.6, y0: cur.y1 + 0.2, y1: y1 + 1.0, ax: 0, ay: 34,
      cycle: { period: r2(R(2.4, 3.2)), duty: 0.55, phase: r2(rnd()) } };
  }
  return { s, jet, pique };
}
