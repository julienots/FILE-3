// IA de Ressac : negamax avec élagage alpha-bêta et approfondissement progressif.
import { N, CORAIL, coupsLegaux, jouer, anneau, prochaineMaree, inonde, lig, col } from './regles.js';

const GAGNE = 100000;
const D4 = [[-1, 0], [1, 0], [0, -1], [0, 1]];

export const NIVEAUX = {
  facile: { prof: 1, bruit: 90, temps: 300 },
  moyen: { prof: 2, bruit: 20, temps: 700 },
  difficile: { prof: 5, bruit: 0, temps: 1400 },
};

function hostiles(s, i, side) {
  // Nombre de côtés « fermés » autour du capitaine de `side`.
  let n = 0;
  const r0 = lig(i), c0 = col(i);
  for (const [dr, dc] of D4) {
    const r = r0 + dr, c = c0 + dc;
    if (r < 0 || c < 0 || r >= N || c >= N) { n++; continue; }
    const j = r * N + c;
    if (inonde(s, j) || s.cases[j] * side < 0) n++;
  }
  return n;
}

// Score du point de vue de `side`.
export function evaluer(s, side) {
  if (s.gagnant) {
    if (s.gagnant === 2) return 0;
    return s.gagnant === side ? GAGNE : -GAGNE;
  }
  const reste = prochaineMaree(s);
  const danger = reste === Infinity ? 0 : Math.max(0, 9 - reste) / 9;
  let sc = 0;
  for (let i = 0; i < N * N; i++) {
    const v = s.cases[i];
    if (!v) continue;
    const sg = v * side > 0 ? 1 : -1;
    const a = anneau(i);
    const menace = a === s.maree && reste !== Infinity;
    if (Math.abs(v) === 1) {
      sc += sg * (100 + 4 * a - (menace ? 90 * danger : 0));
    } else {
      const h = hostiles(s, i, v > 0 ? CORAIL : -CORAIL);
      sc += sg * (-[0, 4, 18, 70, 400][h] - (menace ? 1500 * danger : 0) + 3 * a);
    }
  }
  // Perles en main, et proximité des perles encore sur le sable.
  const ki = side === CORAIL ? 0 : 1;
  sc += 55 * (s.tenues[ki] - s.tenues[1 - ki]);
  return sc;
}

function ordonner(s, coups) {
  // Vagues et prises de perles d'abord, puis les coups qui finissent près d'un ennemi.
  const sc = coups.map((c) => {
    if (c.t === 'v') return 50;
    let x = s.perles[c.a] ? 40 : 0;
    const r0 = lig(c.a), c0 = col(c.a);
    for (const [dr, dc] of D4) {
      const r = r0 + dr, cc = c0 + dc;
      if (r >= 0 && cc >= 0 && r < N && cc < N && s.cases[r * N + cc] * s.trait < 0) x += 10;
    }
    return x;
  });
  return coups.map((c, i) => [sc[i], c]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
}

class Temps extends Error {}

export function choisirCoup(s, niveau = 'moyen', aleatoire = Math.random) {
  const cfg = NIVEAUX[niveau] || NIVEAUX.moyen;
  const coups = coupsLegaux(s);
  if (coups.length === 0) return null;
  if (coups.length === 1) return coups[0];
  const limite = performance.now() + cfg.temps;
  let noeuds = 0;

  function negamax(st, prof, alpha, beta, ply) {
    if (st.gagnant) {
      if (st.gagnant === 2) return 0;
      return st.gagnant === st.trait ? GAGNE - ply : -GAGNE + ply;
    }
    if (prof === 0) return evaluer(st, st.trait);
    if ((++noeuds & 1023) === 0 && performance.now() > limite) throw new Temps();
    let liste = coupsLegaux(st);
    if (liste.length === 0) return -GAGNE + ply;
    if (prof > 1) liste = ordonner(st, liste);
    let best = -Infinity;
    for (const c of liste) {
      const v = -negamax(jouer(st, c).s, prof - 1, -beta, -alpha, ply + 1);
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return best;
  }

  let racine = ordonner(s, coups);
  let meilleur = racine[0];
  for (let prof = 1; prof <= cfg.prof; prof++) {
    try {
      const notes = [];
      let alpha = -Infinity;
      for (const c of racine) {
        const v = -negamax(jouer(s, c).s, prof - 1, -Infinity, -alpha + 2 * cfg.bruit, 1);
        notes.push([v + (cfg.bruit ? (aleatoire() * 2 - 1) * cfg.bruit : 0), c]);
        if (v > alpha) alpha = v;
      }
      notes.sort((a, b) => b[0] - a[0]);
      racine = notes.map((x) => x[1]);
      meilleur = racine[0];
      if (notes[0][0] >= GAGNE - 100) break;
    } catch (e) {
      if (e instanceof Temps) break;
      throw e;
    }
  }
  return meilleur;
}
