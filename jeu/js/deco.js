// Décor détaillé : maisons de banlieue, jardins, rue, mobilier intérieur, piscine.
// Tout est construit en formes simples fusionnées (peu d'appels de dessin).

// ---------------------------------------------------------------------------
// Extérieur
// ---------------------------------------------------------------------------

// Maison de banlieue. face = +1 : façade vers +z ; -1 : vers -z. v : variante (0..3).
export function maison(m, x, z, face, v = 0) {
  const w = 8, d = 6, h = 3.3, fond = 0.45;
  const bard = v % 2 ? 'bardageEau' : 'bardage';
  const zf = z + face * d / 2;
  // Soubassement, murs, toit, cheminée.
  m.bloc(x, z, w + 0.2, d + 0.2, 0, fond, 'brique');
  m.bloc(x, z, w, d, fond, h, bard);
  m.toit(x, z, w, d, fond + h, 2.1, { pignon: bard });
  const cx = x + (v % 2 ? -1 : 1) * w * 0.28, cz = z - face * d * 0.2;
  m.bloc(cx, cz, 0.7, 0.7, fond + h, 3.0, 'brique', { collision: false });
  m.bloc(cx, cz, 0.85, 0.85, fond + h + 3.0, 0.12, 'encre', { collision: false });
  // Gouttières.
  for (const s of [-1, 1]) m.bloc(x, z + s * (d / 2 + 0.5), w + 0.9, 0.1, fond + h - 0.25, 0.1, 'encre', { collision: false });

  // Porte d'entrée avec encadrement, perron, auvent, lampe.
  const p = (dx, dz, w2, d2, y0, h2, mat, o) => m.bloc(x + dx, zf + face * dz, w2, d2, y0, h2, mat, o);
  p(0, 0.03, 1.05, 0.06, fond, 2.15, 'porteBois', { collision: false });
  p(-0.6, 0.06, 0.14, 0.1, fond, 2.3, 'plinthe', { collision: false });
  p(0.6, 0.06, 0.14, 0.1, fond, 2.3, 'plinthe', { collision: false });
  p(0, 0.06, 1.34, 0.1, fond + 2.2, 0.14, 'plinthe', { collision: false });
  p(0, 0.7, 2.4, 1.4, 0, fond, 'beton');
  p(0, 1.55, 2.0, 0.5, 0, fond / 2, 'beton');
  p(0, 0.75, 2.8, 1.6, fond + 2.55, 0.12, v % 2 ? 'corail' : 'eau', { collision: false, bord: true });
  for (const s of [-1, 1]) p(s * 1.25, 1.4, 0.14, 0.14, fond, 2.55, 'plinthe', { collision: false, bord: true });
  p(0.85, 0.12, 0.16, 0.16, fond + 1.75, 0.24, 'ampoule', { collision: false });
  m.halo(x + 0.85, 0.07, zf + face * 1.2, 3.2);

  // Fenêtres de façade (éclairées, sombres, ou avec une silhouette).
  const fen = ['fenetre', 'fenetreOmbre', 'fenetreNoire', 'fenetre'];
  for (const [i, dx] of [[0, -2.6], [1, 2.6]]) {
    const mat = fen[(v + i * 2) % 4];
    p(dx, 0.03, 1.4, 0.05, fond + 0.9, 1.4, mat, { collision: false });
    p(dx, 0.12, 1.7, 0.18, fond + 0.78, 0.1, 'plinthe', { collision: false, bord: true });
    for (const s of [-1, 1]) p(dx + s * 0.95, 0.05, 0.42, 0.06, fond + 0.85, 1.5, v % 2 ? 'corail' : 'eau', { collision: false, bord: true });
  }
  // Fenêtres latérales.
  for (const s of [-1, 1]) {
    m.bloc(x + s * (w / 2 + 0.03), z, 0.05, 1.3, fond + 1.0, 1.2, fen[(v + 1 + (s > 0 ? 1 : 0)) % 4], { collision: false });
    m.bloc(x + s * (w / 2 + 0.1), z, 0.16, 1.55, fond + 0.88, 0.1, 'plinthe', { collision: false });
  }

  // Jardin : allée, boîte aux lettres, clôture basse, buissons, arbre.
  const zr = z + face * (d / 2 + 3.4); // bord du trottoir
  m.bloc(x, (zf + zr) / 2, 1.3, Math.abs(zr - zf) - 1.6, 0.03, 0.05, 'beton', { collision: false });
  m.bloc(x + 1.6, zr - face * 0.5, 0.1, 0.1, 0.05, 1.0, 'encre');
  m.bloc(x + 1.6, zr - face * 0.5, 0.35, 0.55, 1.0, 0.32, v % 2 ? 'eau' : 'corail', { bord: true });
  for (const s of [-1, 1]) {
    const x0 = x + s * 1.1, x1 = x + s * (w / 2 + 1.2);
    const L = Math.abs(x1 - x0);
    m.bloc((x0 + x1) / 2, zr - face * 0.25, L, 0.06, 0.4, 0.1, 'plinthe', { bord: true });
    m.bloc((x0 + x1) / 2, zr - face * 0.25, L, 0.06, 0.72, 0.1, 'plinthe', { collision: false });
    for (let k = 0; k <= Math.floor(L / 0.5); k++) m.bloc(Math.min(x0, x1) + k * 0.5, zr - face * 0.25, 0.09, 0.09, 0.05, 0.95, 'plinthe', { collision: false });
    m.boule(x + s * 2.6, 0.55, zf + face * 0.75, 0.6, 'feuillage', 1);
    m.boule(x + s * 3.5, 0.45, zf + face * 0.7, 0.5, 'feuillage', 1);
  }
  arbre(m, x + (v % 2 ? 3.4 : -3.4), zf + face * 2.4, 0.9 + (v % 3) * 0.12);
}

export function arbre(m, x, z, k = 1) {
  m.cylindre(x, z, 0.18 * k, 0, 2.2 * k, 'ecorce', { rHaut: 0.12 * k, collision: true });
  m.boule(x, 2.6 * k, z, 1.15 * k, 'feuillage', 1);
  m.boule(x + 0.6 * k, 2.2 * k, z + 0.3 * k, 0.8 * k, 'feuillage', 1);
  m.boule(x - 0.5 * k, 3.1 * k, z - 0.3 * k, 0.75 * k, 'feuillage', 1);
}

export function voiture(m, x, z, ry, couleur = 'eau') {
  const s = Math.abs(Math.sin(ry)) > 0.5;
  const [w, d] = s ? [4.2, 1.9] : [1.9, 4.2];
  m.bloc(x, z, w, d, 0.32, 0.75, couleur, { bord: true });
  const [cw, cd] = s ? [2.3, 1.7] : [1.7, 2.3];
  m.bloc(x, z, cw, cd, 1.07, 0.62, 'fenetreNoire', { collision: true });
  m.bloc(x, z, cw + 0.06, cd + 0.06, 1.69, 0.08, couleur, { collision: false, bord: true });
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
      const wx = s ? a * 1.35 : b * 0.92, wz = s ? b * 0.92 : a * 1.35;
      m.forme(m.geoCylindreCouche(0.34, 0.26), 'encre', x + wx, 0.34, z + wz, s ? Math.PI / 2 : 0);
    }
  }
  // Phares éteints à l'avant, feux rouges à l'arrière.
  for (const k of [-0.55, 0.55]) {
    if (s) {
      m.bloc(x + w / 2 + 0.01, z + k, 0.04, 0.35, 0.75, 0.18, 'plinthe', { collision: false });
      m.bloc(x - w / 2 - 0.01, z + k, 0.04, 0.35, 0.75, 0.16, 'neonCorail', { collision: false });
    } else {
      m.bloc(x + k, z + d / 2 + 0.01, 0.35, 0.04, 0.75, 0.18, 'plinthe', { collision: false });
      m.bloc(x + k, z - d / 2 - 0.01, 0.35, 0.04, 0.75, 0.16, 'neonCorail', { collision: false });
    }
  }
}

export function borne(m, x, z) {
  m.cylindre(x, z, 0.16, 0, 0.6, 'corail', { collision: true });
  m.cylindre(x, z, 0.19, 0.6, 0.12, 'corail', { rHaut: 0.1 });
  m.bloc(x, z, 0.5, 0.12, 0.35, 0.12, 'corail', { collision: false });
}

export function lampadaire(m, x, z, s) {
  m.cylindre(x, z, 0.08, 0, 4.3, 'encre', { collision: true, cotes: 8 });
  m.bloc(x, z - s * 0.55, 0.12, 1.2, 4.25, 0.1, 'encre', { collision: false });
  m.bloc(x, z - s * 0.95, 0.55, 0.4, 4.05, 0.22, 'encre', { collision: false });
  m.bloc(x, z - s * 0.95, 0.45, 0.32, 3.98, 0.08, 'ampoule', { collision: false });
  m.halo(x, 0.14, z - s * 0.95, 5.5);
}

// ---------------------------------------------------------------------------
// Intérieur
// ---------------------------------------------------------------------------
export function lit(m, x, z, axe = 'z', couleur = 'tissu', sens = -1) {
  const [w, d] = axe === 'z' ? [1.6, 2.1] : [2.1, 1.6];
  m.meuble(x, z, w, d, 0, 0.3, 'bois');
  m.bloc(x, z, w - 0.1, d - 0.1, 0.3, 0.22, 'murUni', { collision: true });
  const s = axe === 'z' ? [0, -0.25 * sens] : [-0.25 * sens, 0];
  m.bloc(x + s[0], z + s[1], axe === 'z' ? w - 0.04 : d * 0.75, axe === 'z' ? d * 0.75 : w - 0.04, 0.52, 0.08, couleur, { collision: false, bord: true });
  const tete = axe === 'z' ? [0, sens * d / 2] : [sens * w / 2, 0];
  m.bloc(x + tete[0] * 0.78, z + tete[1] * 0.78, axe === 'z' ? w * 0.75 : 0.35, axe === 'z' ? 0.35 : w * 0.75, 0.52, 0.14, 'plinthe', { collision: false, bord: true });
  m.meuble(x + tete[0], z + tete[1], axe === 'z' ? w + 0.1 : 0.1, axe === 'z' ? 0.1 : w + 0.1, 0, 1.15, 'bois');
}

export function etagere(m, x, z, w, h, orient = 'z', sens = 1) {
  const [ww, dd] = orient === 'z' ? [w, 0.4] : [0.4, w];
  m.meuble(x, z, ww, dd, 0, h, 'bois');
  if (orient === 'z') m.bloc(x, z + 0.205 * sens, w - 0.12, 0.02, 0.08, h - 0.16, 'livres', { collision: false });
  else m.bloc(x + 0.205 * sens, z, 0.02, w - 0.12, 0.08, h - 0.16, 'livres', { collision: false });
}

export function canape(m, x, z, w, face = 1) {
  m.meuble(x, z, w, 1.0, 0, 0.45, 'tissu');
  m.meuble(x, z - face * 0.4, w, 0.25, 0.45, 0.55, 'tissu');
  for (const s of [-1, 1]) m.meuble(x + s * (w / 2 - 0.12), z, 0.24, 1.0, 0.45, 0.25, 'tissu');
  for (const s of [-0.5, 0.5]) m.bloc(x + s * (w - 0.6) / 1.1, z + face * 0.05, (w - 0.6) / 2.1, 0.75, 0.45, 0.14, 'eau', { collision: false, bord: true });
}

export function tele(m, x, z, face = 1, orient = 'z') {
  if (orient === 'z') {
    m.meuble(x, z, 1.6, 0.45, 0, 0.5, 'bois');
    m.meuble(x, z, 1.1, 0.12, 0.5, 0.68, 'encre');
    m.bloc(x, z + face * 0.065, 0.95, 0.02, 0.57, 0.54, 'ecran', { collision: false });
  } else {
    m.meuble(x, z, 0.45, 1.6, 0, 0.5, 'bois');
    m.meuble(x, z, 0.12, 1.1, 0.5, 0.68, 'encre');
    m.bloc(x + face * 0.065, z, 0.02, 0.95, 0.57, 0.54, 'ecran', { collision: false });
  }
}

export function table(m, x, z, w, d, h = 0.75) {
  m.bloc(x, z, w, d, h - 0.06, 0.06, 'bois', { bord: true });
  for (const a of [-1, 1]) for (const b of [-1, 1]) m.bloc(x + a * (w / 2 - 0.08), z + b * (d / 2 - 0.08), 0.07, 0.07, 0, h - 0.06, 'bois', { collision: false });
  m.bloc(x, z, w - 0.2, d - 0.2, 0, h - 0.06, 'mur', { visuel: false });
}

export function chaise(m, x, z, ry = 0) {
  const dx = Math.sin(ry) * 0.2, dz = Math.cos(ry) * 0.2;
  m.bloc(x, z, 0.45, 0.45, 0.42, 0.06, 'eau', { bord: true, collision: false });
  m.bloc(x - dx, z - dz, Math.abs(dz) > 0.1 ? 0.45 : 0.05, Math.abs(dx) > 0.1 ? 0.45 : 0.05, 0.48, 0.5, 'eau', { bord: true, collision: false });
  for (const a of [-1, 1]) for (const b of [-1, 1]) m.bloc(x + a * 0.18, z + b * 0.18, 0.04, 0.04, 0, 0.42, 'encre', { collision: false });
}

export function plante(m, x, z, k = 1) {
  m.cylindre(x, z, 0.2 * k, 0, 0.35 * k, 'corail', { rHaut: 0.25 * k, collision: true, bord: true });
  m.boule(x, 0.62 * k, z, 0.36 * k, 'feuillage', 1);
  m.boule(x + 0.15, 0.85 * k, z - 0.05, 0.22 * k, 'feuillage', 0);
}

export function lampe(m, x, z, y0 = 0, h = 1.5) {
  m.cylindre(x, z, 0.16, y0, 0.05, 'encre');
  m.cylindre(x, z, 0.025, y0, h, 'encre', { cotes: 6 });
  m.cylindre(x, z, 0.28, y0 + h - 0.1, 0.32, 'ampoule', { rHaut: 0.15, cotes: 12 });
  m.halo(x, 0.02, z, 2.2);
}

// Décor plat posé contre un mur (tableau, horloge, panneau…).
export function cadreMural(m, x, y, z, w, h, mat, orient = 'z') {
  if (orient === 'z') m.bloc(x, z, w, 0.04, y - h / 2, h, mat, { collision: false, bord: true });
  else m.bloc(x, z, 0.04, w, y - h / 2, h, mat, { collision: false, bord: true });
}

export function tapis(m, x, z, w, d) { m.bloc(x, z, w, d, 0, 0.015, 'tapis', { collision: false }); }

export function cuisine(m, x0, z, longueur, face = 1) {
  // Plan de travail le long d'un mur, évier, plaques de cuisson.
  m.meuble(x0 + longueur / 2, z, longueur, 0.65, 0, 0.86, 'murUni');
  m.bloc(x0 + longueur / 2, z, longueur + 0.04, 0.7, 0.86, 0.05, 'encre', { collision: false });
  m.bloc(x0 + 0.7, z, 0.6, 0.45, 0.88, 0.04, 'metal', { collision: false });
  m.bloc(x0 + 0.7, z - face * 0.25, 0.05, 0.05, 0.9, 0.35, 'metal', { collision: false });
  for (const [a, b] of [[-0.15, -0.12], [0.15, -0.12], [-0.15, 0.12], [0.15, 0.12]]) m.cylindre(x0 + longueur - 0.7 + a, z + b, 0.08, 0.91, 0.01, 'neonCorail');
  for (let i = 0.4; i < longueur; i += 0.6) m.bloc(x0 + i, z + face * 0.33, 0.04, 0.02, 0.6, 0.12, 'metal', { collision: false });
}

export function frigo(m, x, z, face = 1) {
  m.meuble(x, z, 0.75, 0.7, 0, 1.9, 'murUni');
  m.bloc(x, z + face * 0.355, 0.72, 0.01, 1.2, 0.02, 'encre', { collision: false });
  m.bloc(x + 0.28, z + face * 0.37, 0.04, 0.04, 1.3, 0.4, 'metal', { collision: false });
  m.bloc(x + 0.28, z + face * 0.37, 0.04, 0.04, 0.65, 0.4, 'metal', { collision: false });
}

// ---------------------------------------------------------------------------
// Piscine
// ---------------------------------------------------------------------------
export function echelle(m, x, z, yHaut, yBas, orient = 'x') {
  for (const s of [-0.28, 0.28]) {
    const px = orient === 'x' ? x : x + s, pz = orient === 'x' ? z + s : z;
    m.cylindre(px, pz, 0.035, yBas, yHaut - yBas + 0.9, 'metal', { cotes: 6 });
  }
  for (let y = yBas + 0.3; y < yHaut; y += 0.35) m.bloc(x, z, orient === 'x' ? 0.06 : 0.56, orient === 'x' ? 0.56 : 0.06, y, 0.04, 'metal', { collision: false });
}

export function casiers(m, x, z, n, orient = 'x') {
  for (let i = 0; i < n; i++) {
    const px = orient === 'x' ? x + i * 0.62 : x, pz = orient === 'x' ? z : z + i * 0.62;
    m.meuble(px, pz, orient === 'x' ? 0.6 : 0.5, orient === 'x' ? 0.5 : 0.6, 0, 1.9, i % 3 === 1 ? 'corail' : 'eau');
  }
}
