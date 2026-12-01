// Ressac : moteur de règles pur (aucun accès à l'écran). Utilisé par l'interface et par l'IA.
// Plateau 7x7, case i = ligne * 7 + colonne. Ligne 0 en haut (Brumiers), ligne 6 en bas (Corailleurs).
// Valeur d'une case : 0 vide, ±1 pêcheur, ±2 capitaine. Signe + : Corailleurs, signe − : Brumiers.

export const N = 7;
export const CORAIL = 1;
export const BRUME = -1;
export const MAREES = [20, 40]; // la mer engloutit un anneau après ces demi-coups
export const FIN = 60;          // fin de partie après 30 tours complets
export const VERSION_ETAT = 1;

const D8 = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const D4 = [[-1, 0], [1, 0], [0, -1], [0, 1]];

export const idx = (r, c) => r * N + c;
export const lig = (i) => (i / N) | 0;
export const col = (i) => i % N;
const dans = (r, c) => r >= 0 && c >= 0 && r < N && c < N;

export const PERLES_DEPART = [idx(1, 3), idx(3, 1), idx(3, 3), idx(3, 5), idx(5, 3)];

// Anneau 0 = bord extérieur, 3 = le Cœur du récif.
export function anneau(i) {
  const r = lig(i), c = col(i);
  return Math.min(r, c, N - 1 - r, N - 1 - c);
}
export const inonde = (s, i) => anneau(i) < s.maree;
export const camp = (v) => (v > 0 ? CORAIL : v < 0 ? BRUME : 0);
const k = (side) => (side === CORAIL ? 0 : 1);

export function nouvellePartie() {
  const cases = new Int8Array(N * N);
  const ligne = [1, 1, 1, 2, 1, 1, 1];
  for (let c = 0; c < N; c++) {
    cases[idx(N - 1, c)] = ligne[c];
    cases[idx(0, c)] = -ligne[c];
  }
  const perles = new Uint8Array(N * N);
  for (const p of PERLES_DEPART) perles[p] = 1;
  return { v: VERSION_ETAT, cases, perles, tenues: [0, 0], trait: CORAIL, coup: 0, maree: 0, gagnant: 0, raison: '' };
}

export function cloner(s) {
  return { v: s.v, cases: s.cases.slice(), perles: s.perles.slice(), tenues: s.tenues.slice(), trait: s.trait, coup: s.coup, maree: s.maree, gagnant: s.gagnant, raison: s.raison };
}

// Toutes les cases d'arrivée d'une pièce : pas d'une case (8 directions) ou suite de sauts.
// Renvoie une Map arrivée -> chemin (liste de cases, départ compris).
export function destinations(s, i) {
  const res = new Map();
  const cs = s.cases;
  const r0 = lig(i), c0 = col(i);
  for (const [dr, dc] of D8) {
    const r = r0 + dr, c = c0 + dc;
    if (!dans(r, c)) continue;
    const j = idx(r, c);
    if (cs[j] === 0 && !inonde(s, j)) res.set(j, [i, j]);
  }
  const file = [[i, [i]]];
  const vu = new Set([i]);
  while (file.length) {
    const [p, chemin] = file.shift();
    const pr = lig(p), pc = col(p);
    for (const [dr, dc] of D8) {
      const mr = pr + dr, mc = pc + dc, ar = pr + 2 * dr, ac = pc + 2 * dc;
      if (!dans(ar, ac)) continue;
      const m = idx(mr, mc), a = idx(ar, ac);
      if (m === i || cs[m] === 0) continue;              // on saute par-dessus une pièce, quelle qu'elle soit
      if (cs[a] !== 0 || a === i || vu.has(a) || inonde(s, a)) continue;
      vu.add(a);
      const nc = chemin.concat(a);
      if (!res.has(a)) res.set(a, nc);
      file.push([a, nc]);
    }
  }
  return res;
}

// Une Vague n'est jouable que si elle repousse au moins un ennemi.
export function vagueUtile(s, i) {
  const side = camp(s.cases[i]);
  const r0 = lig(i), c0 = col(i);
  for (const [dr, dc] of D4) {
    const r = r0 + dr, c = c0 + dc;
    if (dans(r, c) && s.cases[idx(r, c)] * side < 0) return true;
  }
  return false;
}

export function coupsLegaux(s) {
  const res = [];
  if (s.gagnant) return res;
  const side = s.trait;
  const cs = s.cases;
  const perle = s.tenues[k(side)] > 0;
  for (let i = 0; i < N * N; i++) {
    if (cs[i] * side <= 0) continue;
    for (const [a, chemin] of destinations(s, i)) res.push({ t: 'm', de: i, a, chemin });
    if (perle && vagueUtile(s, i)) res.push({ t: 'v', de: i });
  }
  return res;
}

function capitaineEncercle(s, i, side) {
  // Le capitaine de l'adversaire de `side` est-il entouré sur ses 4 côtés ?
  const r0 = lig(i), c0 = col(i);
  for (const [dr, dc] of D4) {
    const r = r0 + dr, c = c0 + dc;
    if (!dans(r, c)) continue;
    const j = idx(r, c);
    if (inonde(s, j)) continue;
    if (s.cases[j] * side > 0) continue;
    return false;
  }
  return true;
}

// Joue un coup (sans modifier `s`). Renvoie { s, ev } ; ev décrit ce qui s'est passé pour l'animation.
export function jouer(s0, coup) {
  const s = cloner(s0);
  const side = s.trait;
  const cs = s.cases;
  const ev = { captures: [], pousses: [], emportes: [], perle: -1, maree: false, noyes: [] };

  if (coup.t === 'm') {
    const a = coup.a;
    cs[a] = cs[coup.de];
    cs[coup.de] = 0;
    if (s.perles[a]) { s.perles[a] = 0; s.tenues[k(side)]++; ev.perle = a; }
    const r0 = lig(a), c0 = col(a);
    for (const [dr, dc] of D4) {
      const r1 = r0 + dr, c1 = c0 + dc;
      if (!dans(r1, c1)) continue;
      const n1 = idx(r1, c1);
      const v = cs[n1];
      if (v === -side) {
        // Pêcheur pris en tenaille entre la pièce jouée et une pièce alliée ou une case engloutie.
        const r2 = r1 + dr, c2 = c1 + dc;
        if (!dans(r2, c2)) continue;
        const b = idx(r2, c2);
        if (cs[b] * side > 0 || inonde(s, b)) { cs[n1] = 0; ev.captures.push(n1); }
      } else if (v === -2 * side) {
        if (capitaineEncercle(s, n1, side)) {
          cs[n1] = 0; ev.captures.push(n1);
          s.gagnant = side; s.raison = 'capitaine';
        }
      }
    }
  } else if (coup.t === 'v') {
    s.tenues[k(side)]--;
    const r0 = lig(coup.de), c0 = col(coup.de);
    for (const [dr, dc] of D4) {
      const r1 = r0 + dr, c1 = c0 + dc;
      if (!dans(r1, c1)) continue;
      const n1 = idx(r1, c1);
      const v = cs[n1];
      if (v * side >= 0) continue;
      const r2 = r1 + dr, c2 = c1 + dc;
      const b = dans(r2, c2) ? idx(r2, c2) : -1;
      if (b < 0 || inonde(s, b)) {
        cs[n1] = 0; ev.emportes.push(n1);
        if (v === -2 * side) { s.gagnant = side; s.raison = 'vague'; }
      } else if (cs[b] === 0) {
        cs[b] = v; cs[n1] = 0; ev.pousses.push([n1, b]);
      }
    }
  }

  s.coup++;
  s.trait = -side;

  if (!s.gagnant && MAREES.includes(s.coup)) {
    s.maree++;
    ev.maree = true;
    let capCorail = false, capBrume = false;
    for (let i = 0; i < N * N; i++) {
      if (!inonde(s, i)) continue;
      s.perles[i] = 0;
      if (cs[i]) {
        if (cs[i] === 2) capCorail = true;
        if (cs[i] === -2) capBrume = true;
        ev.noyes.push(i);
        cs[i] = 0;
      }
    }
    if (!s.gagnant) {
      if (capCorail && capBrume) { s.gagnant = 2; s.raison = 'maree-double'; }
      else if (capCorail) { s.gagnant = BRUME; s.raison = 'maree'; }
      else if (capBrume) { s.gagnant = CORAIL; s.raison = 'maree'; }
    }
  }

  if (!s.gagnant && s.coup >= FIN) {
    const n = compter(s);
    if (n[0] !== n[1]) s.gagnant = n[0] > n[1] ? CORAIL : BRUME;
    else if (s.tenues[0] !== s.tenues[1]) s.gagnant = s.tenues[0] > s.tenues[1] ? CORAIL : BRUME;
    else s.gagnant = 2;
    s.raison = 'fin';
  }
  return { s, ev };
}

// À appeler après chaque coup : un camp qui ne peut plus rien jouer a perdu.
export function verifierBlocage(s) {
  if (s.gagnant) return s;
  if (coupsLegaux(s).length === 0) { s.gagnant = -s.trait; s.raison = 'bloque'; }
  return s;
}

export function compter(s) {
  let a = 0, b = 0;
  for (let i = 0; i < N * N; i++) { if (s.cases[i] > 0) a++; else if (s.cases[i] < 0) b++; }
  return [a, b];
}

export function prochaineMaree(s) {
  for (const m of MAREES) if (m > s.coup) return m - s.coup;
  return Infinity;
}

// Vérifie un état relu depuis la sauvegarde.
export function etatValide(o) {
  try {
    if (!o || o.v !== VERSION_ETAT) return null;
    const cases = Int8Array.from(o.cases), perles = Uint8Array.from(o.perles);
    if (cases.length !== N * N || perles.length !== N * N) return null;
    if (![CORAIL, BRUME].includes(o.trait)) return null;
    if (!Array.isArray(o.tenues) || o.tenues.length !== 2) return null;
    for (const v of cases) if (v < -2 || v > 2) return null;
    return { v: VERSION_ETAT, cases, perles, tenues: o.tenues.map((x) => Math.max(0, x | 0)), trait: o.trait, coup: o.coup | 0, maree: Math.min(3, o.maree | 0), gagnant: o.gagnant | 0, raison: String(o.raison || '') };
  } catch (e) {
    return null;
  }
}

export function serialiser(s) {
  return { v: s.v, cases: Array.from(s.cases), perles: Array.from(s.perles), tenues: s.tenues.slice(), trait: s.trait, coup: s.coup, maree: s.maree, gagnant: s.gagnant, raison: s.raison };
}
