// Les 4 couches de la simulation. Chaque couche construit sa géométrie, ses objets,
// ses énigmes et ses dialogues, puis renvoie le point de départ.
// Repères : x vers la droite, z vers le « sud », y vers le haut. yaw 0 = regard vers -z.
import * as CANNON from '../vendor/cannon-es.js';
import { Miette, Correcteur } from './actors.js';
import { PALETTE as P } from './config.js';
import * as D from './deco.js';

const EST = -Math.PI / 2;
const OUEST = Math.PI / 2;
const SUD = Math.PI;
const NORD = 0;

// Zone de dialogue qui ne se déclenche qu'une fois par partie.
function parole(m, id, x, z, w, d, lignes, y0 = -1, h = 4) {
  m.zone(x, z, w, d, y0, h, (j) => j.dire(lignes), { id });
}

function checkpoint(m, id, x, z, w, d, pos, y0 = -1) {
  m.zone(x, z, w, d, y0, 4, (j) => j.definirCheckpoint(pos), { id: 'cp_' + id, unique: false });
}

// ---------------------------------------------------------------------------
// COUCHE 1 : LA MAISON
// ---------------------------------------------------------------------------
function maison(m, j) {
  // Chambre
  m.piece(0, 0, 5, 5, { ouvertures: [{ cote: 'e', a: 2.5, l: 1.1 }] });
  D.lit(m, 1.1, 3.9, 'z', 'tissu', 1);
  m.meuble(2.5, 0.4, 1.6, 0.7, 0, 0.75, 'bois');
  m.meuble(2.5, 0.25, 0.7, 0.08, 0.75, 0.45, 'encre');
  m.bloc(2.5, 0.3, 0.6, 0.02, 0.8, 0.35, 'neonEau', { collision: false });
  D.chaise(m, 2.5, 1.25, Math.PI);
  D.lampe(m, 3.05, 0.35, 0.75, 0.45);
  m.meuble(4.45, 4.3, 0.9, 1.1, 0, 1.95, 'corail');
  m.bloc(4.0, 4.0, 0.03, 0.05, 0.9, 0.3, 'metal', { collision: false });
  m.bloc(4.0, 4.6, 0.03, 0.05, 0.9, 0.3, 'metal', { collision: false });
  m.meuble(0.35, 1.8, 0.5, 0.5, 0, 0.55, 'bois');
  D.lampe(m, 0.35, 1.8, 0.55, 0.45);
  D.etagere(m, 4.78, 1.0, 1.2, 1.8, 'x', -1);
  D.tapis(m, 2.7, 2.4, 2.2, 1.6);
  D.cadreMural(m, 0.03, 1.7, 3.6, 0.8, 0.9, 'tableau', 'x');
  D.cadreMural(m, 2.5, 2.25, 0.03, 0.45, 0.45, 'horloge', 'z');
  D.plante(m, 0.45, 0.45, 1);
  m.objet('carton', 1.4, 0.3, 2.0);
  m.objet('carton', 3.4, 0.3, 1.6);
  m.objet('ballon', 0.8, 0.3, 2.6);
  m.noyau('telekinesie', 2.5, 1.35, 0.95);
  m.fragment('m_armoire', 4.45, 2.35, 4.3);

  // Couloir (long, vide, liminal) + placard bugué
  m.piece(5, 1.8, 17, 3.2, { ouvertures: [{ cote: 'o', a: 0.7, l: 1.1 }, { cote: 'e', a: 0.7, l: 1.1 }, { cote: 'n', a: 5, l: 1.2 }], pasNeon: 3 });
  m.murGlitch(10, 1.7, 1.2, 0.2, 0, 2.1);
  m.piece(9.0, 0.0, 11.0, 1.6, { ouvertures: [{ cote: 's', a: 1.0, l: 1.2 }], neons: false });
  m.neon(10, 2.7, 0.8, 0, 'neonEau');
  m.fragment('m_placard', 10, 1.0, 0.7);
  m.fragment('m_couloir', 12.5, 0.7, 2.5);
  m.objet('carton', 13.5, 0.3, 2.1);
  m.objet('carton', 14.6, 0.3, 2.8);
  m.objet('carton', 15.4, 0.3, 2.2);
  m.cible('c_salon', 16.2, 1.55, 1.84, 'z');
  // Le même portrait, encore et encore.
  for (const x of [6.8, 9.0, 11.6, 14.2]) D.cadreMural(m, x, 1.75, 3.18, 0.7, 0.85, 'tableau', 'z');
  for (const x of [7.6, 12.8]) D.cadreMural(m, x, 1.75, 1.82, 0.7, 0.85, 'tableau', 'z');
  m.porte('p_salon', 17.1, 2.5, 0.2, 2.1, 1.1, ['c_salon'], { mat: 'corail', dep: new CANNON.Vec3(0, 0, 1.15) });

  // Salon (double hauteur) avec mezzanine
  m.piece(17, -3, 27, 8, { h: 4.5, ouvertures: [{ cote: 'o', a: 5.5, l: 1.1 }, { cote: 'e', a: 8, l: 1.4 }], pasNeon: 3.6 });
  m.meuble(22, -2.1, 10, 1.8, 2.0, 0.2, 'bois');
  m.meuble(18.2, -1.15, 0.08, 0.08, 2.2, 0.9, 'encre');
  D.canape(m, 22.5, 0.4, 3.0, 1);
  D.tapis(m, 22.5, 2.6, 4.2, 3.0);
  D.table(m, 22.5, 2.6, 1.4, 0.8, 0.45);
  D.etagere(m, 26.6, 3.2, 2.6, 3.0, 'x', -1);
  D.tele(m, 17.45, 5.6, 1, 'x');
  m.bloc(22, 7.93, 1.1, 0.06, 0, 2.15, 'porteBois', { collision: false });
  for (const dx of [-0.62, 0.62]) m.bloc(22 + dx, 7.9, 0.14, 0.1, 0, 2.3, 'plinthe', { collision: false, bord: true });
  m.bloc(22, 7.9, 1.38, 0.1, 2.22, 0.14, 'plinthe', { collision: false, bord: true });
  D.plante(m, 17.6, 7.4, 1.3);
  D.plante(m, 26.4, 7.3, 1.1);
  D.lampe(m, 26.4, 6.2, 0, 1.6);
  D.cadreMural(m, 19.6, 2.0, 7.97, 1.4, 1.1, 'tableau', 'z');
  D.cadreMural(m, 24.6, 2.0, 7.97, 1.4, 1.1, 'tableau', 'z');
  D.cadreMural(m, 22, 3.7, -2.97, 0.6, 0.6, 'horloge', 'z');
  m.objet('caisse', 20.2, 0.45, 1.6);
  m.objet('carton', 24.5, 0.3, 2.0);
  m.objet('carton', 25.0, 0.3, 5.5);
  m.objet('chaise', 19.0, 0.5, 5.0);
  m.objet('ballon', 23.5, 0.3, 5.5);
  m.noyau('filaire', 25.6, 2.9, -2.1);
  m.fragment('m_mezzanine', 17.7, 2.6, -2.1);
  parole(m, 'd_mezz', 22, 0, 10, 4, ['La mezzanine est trop haute… mais en empilant des choses, peut-être ?'], -1, 2);
  parole(m, 'd_porte', 22, 6.8, 2.4, 1.6, ['La porte d\'entrée… est peinte sur le mur.', 'Il doit y avoir une autre sortie.']);

  // Cuisine : le sol n'est pas chargé au milieu
  m.piece(27, 2, 35, 9, { sol: null, ouvertures: [{ cote: 'o', a: 3, l: 1.4 }, { cote: 'e', a: 3, l: 1.2 }] });
  m.bloc(28.5, 5.5, 3, 7, -0.3, 0.3, 'carrelageBlanc');
  m.bloc(34, 5.5, 2, 7, -0.3, 0.3, 'carrelageBlanc');
  m.bloc(31.5, 5.5, 3, 7, -7, 0.2, 'grille', { collision: false });
  D.cuisine(m, 27.1, 2.38, 2.8, 1);
  D.frigo(m, 29.2, 8.6, -1);
  m.meuble(34.4, 8.4, 1.0, 1.0, 0, 0.9, 'murUni');
  m.bloc(34.4, 8.4, 1.04, 1.04, 0.9, 0.04, 'encre', { collision: false });
  D.cadreMural(m, 28.5, 2.0, 8.97, 0.45, 0.45, 'horloge', 'z');
  m.cache(31.5, 6.0, 3.1, 1.0, -0.3, 0.3);
  m.fragment('m_vide', 31.5, 0.7, 6.0);
  m.fragment('m_cuisine', 34.4, 1.3, 8.4);
  m.noyau('passemuraille', 34.0, 1.2, 4.0);
  m.murGlitch(35.1, 5, 0.2, 1.2, 0, 2.1);
  checkpoint(m, 'cuisine', 28.5, 5, 2.5, 4, { x: 28.3, y: 0, z: 5, yaw: EST });
  parole(m, 'd_cuisine', 28.5, 5, 2.5, 4, ['Le sol… n\'est pas chargé.', 'Avec la Vue Filaire, je verrais peut-être le code du décor.']);

  // Sortie : vestibule lumineux derrière le mur bugué
  m.piece(35.2, 4.2, 38, 5.8, { sol: 'carrelageBlanc', mur: 'murUni', neons: false, ouvertures: [{ cote: 'o', a: 0.8, l: 1.2 }] });
  m.neon(36.6, 2.7, 5, 0);
  m.zone(37.2, 5, 1.2, 1.6, -1, 4, (jj) => jj.terminerCouche());

  // Miette traverse le mur du couloir.
  const miette = new Miette(m, 7.5, 0, 2.5);
  m.acteurs.push(miette);
  m.zone(6.2, 2.5, 1, 1.4, -1, 4, (jj) => {
    miette.aller([[10, 2.5], [10, 0.7]], { vitesse: 1.4, glitch: true });
    jj.dire(['Miette ?', '… Elle vient de traverser le mur.', 'Ce mur grésille. Comme un écran mal réglé.']);
  }, { id: 'd_miette' });
  m.zone(21, 2.5, 1, 1.4, -1, 4, () => miette.teleporter(30.5, 0, 2.6), { id: 'miette_cuisine' });

  parole(m, 'd_debut', 2.5, 3, 5, 5, [
    '07:42. Mardi. Encore.',
    'Même réveil. Même lumière. Même poussière dans le même rayon.',
    'Glisse à gauche pour marcher, à droite pour regarder.',
  ]);
  parole(m, 'd_cible', 15, 2.5, 3, 1.4, ['La porte du salon est verrouillée. Cette cible au mur…', 'Si je lui lançais un carton dessus ?']);

  return { x: 3.4, y: 0, z: 3.3, yaw: NORD };
}

// ---------------------------------------------------------------------------
// COUCHE 2 : LE QUARTIER (crépuscule, maisons copiées-collées)
// ---------------------------------------------------------------------------
function quartier(m, j) {
  m.mortJoueur = -6;
  m.dalle(43, 0, 112, 8, 0, 'asphalte');
  m.dalle(43, 5.25, 112, 2.5, 0.12, 'beton');
  m.dalle(43, -5.25, 112, 2.5, 0.12, 'beton');
  m.dalle(43, 13.25, 112, 13.5, 0.05, 'herbe');
  m.dalle(43, -13.25, 112, 13.5, 0.05, 'herbe');
  for (let x = -10; x < 96; x += 6) m.bloc(x + 1.5, 0, 2.4, 0.25, 0, 0.012, 'murUni', { collision: false });

  // Limites du quartier : haies + mur invisible.
  m.bloc(43, -20.3, 112, 0.6, 0, 1.6, 'herbe');
  m.bloc(43, 20.3, 112, 0.6, 0, 1.6, 'herbe');
  m.bloc(-13, 0, 0.6, 41, 0, 1.6, 'herbe');
  m.bloc(43, -20.6, 112, 0.2, 0, 30, 'mur', { visuel: false });
  m.bloc(43, 20.6, 112, 0.2, 0, 30, 'mur', { visuel: false });
  m.bloc(-13.3, 0, 0.2, 41, 0, 30, 'mur', { visuel: false });
  m.bloc(99.3, 0, 0.2, 41, 0, 30, 'mur', { visuel: false });

  // Maisons « copiées-collées » des deux côtés (variantes de couleur et de fenêtres).
  [0, 44, 58, 72].forEach((x, i) => D.maison(m, x, -12, 1, i));
  [0, 14, 28, 56, 70].forEach((x, i) => D.maison(m, x, 12, -1, i + 1));
  for (let x = -6; x < 92; x += 12) for (const s of [-1, 1]) D.lampadaire(m, x, s * 6.2, s);
  D.voiture(m, 20, 3.1, Math.PI / 2, 'corail');
  D.voiture(m, 36, -3.1, Math.PI / 2, 'eau');
  D.borne(m, 8, 5.7);
  D.borne(m, 50, -5.7);
  for (const [x, z] of [[-9, 14], [-9, -15], [36, 16], [50, -17], [64, 17], [84, -12], [84, 12]]) D.arbre(m, x, z, 1.15);

  // A. Abribus : le Gel est sur le toit.
  m.meuble(14, -6.9, 4, 0.12, 0.12, 2.4, 'eau');
  m.meuble(12.05, -6.2, 0.1, 1.4, 0.12, 2.4, 'fenetreNoire');
  m.meuble(15.95, -6.2, 0.1, 1.4, 0.12, 2.4, 'fenetreNoire');
  m.meuble(14, -6.2, 4.4, 1.8, 2.52, 0.12, 'corail');
  m.meuble(14, -6.6, 2.4, 0.4, 0.12, 0.45, 'bois');
  m.noyau('gel', 14, 3.2, -6.2);
  m.fragment('q_abribus', 15.6, 3.0, -6.2);
  m.objet('caisse', 9.5, 0.6, -8.5);
  m.objet('caisse', 10.8, 0.6, -9.6);
  m.objet('carton', 8.5, 0.4, -10.0);
  m.objet('carton', 11.5, 0.4, -8.0);
  m.objet('carton', 9.8, 1.2, -8.5);
  parole(m, 'd_abribus', 12, -4, 6, 3, ['Un noyau de code sur le toit de l\'abribus.', 'Ces cartons de déménagement pourraient servir d\'escalier.']);

  // B. Transformateur : la Masse est en haut (il faut figer des objets en l'air).
  m.meuble(30, -9, 2.4, 2.0, 0, 3.0, 'eau');
  m.meuble(30, -9, 2.6, 2.2, 3.0, 0.1, 'encre');
  m.bloc(30, -9.0, 0.8, 0.05, 1.2, 0.8, 'neonCorail', { collision: false });
  m.objet('palette', 26, 0.3, -7.5);
  m.objet('caisse', 33.5, 0.6, -7.2);
  m.objet('carton', 27.2, 0.4, -10.8);
  m.noyau('masse', 30, 3.9, -9);
  m.fragment('q_transfo', 30.9, 3.5, -8.4);
  parole(m, 'd_transfo', 30, -5, 8, 3, ['Trop haut pour empiler.', 'Et si je figeais un objet en l\'air pour m\'en servir de marche ?']);

  // C. Garage : plaque de 150 kg.
  m.piece(39, 13, 45, 18, { h: 2.8, sol: 'beton', ouvertures: [{ cote: 'n', a: 3, l: 4.2, h: 2.6 }], pasNeon: 3 });
  m.bloc(42, 15.5, 6.4, 5.4, 2.8, 0.6, 'bardageEau');
  m.toit(42, 15.5, 6.4, 5.4, 3.4, 1.6, { pignon: 'bardageEau' });
  m.porte('p_garage', 42, 12.9, 4.2, 2.6, 0.2, ['plaque_garage'], { mat: 'murUni' });
  m.plaque('plaque_garage', 42, 8.6, 1.6, 1.6, 150, 0.05);
  m.bloc(43.6, 8.6, 0.06, 0.06, 0.05, 1.2, 'encre');
  m.bloc(43.6, 8.6, 0.05, 0.7, 1.0, 0.4, 'neonCorail', { collision: false });
  m.objet('caisse', 38.5, 0.6, 9.2);
  m.objet('carton', 45.5, 0.4, 9.0);
  m.objet('ballon', 44.8, 0.4, 10.0);
  m.noyau('copier', 42, 1.2, 16.2);
  m.fragment('q_garage', 44.2, 0.7, 17.2);
  parole(m, 'd_garage', 42, 9.5, 5, 3, ['« 150 kg minimum ». Une caisse ne suffira pas…', '… à moins de la rendre beaucoup plus lourde.']);

  // D. Correcteur qui patrouille au milieu de la rue.
  m.acteurs.push(new Correcteur(m, [[50, -2.5], [66, -2.5], [66, 2.5], [50, 2.5]], { limites: [47, 69, -4.5, 4.5] }));
  parole(m, 'd_correcteur', 46, 0, 2, 12, ['Ce cube qui flotte… un Correcteur.', 'S\'il me voit, il me renvoie au dernier point sûr. Je dois l\'éviter.']);
  checkpoint(m, 'rue', 46, 0, 2, 12, { x: 46, y: 0, z: 5, yaw: EST });

  // E. Portail de sortie : deux plaques à charger en même temps.
  m.bloc(80, -12.3, 0.4, 16.6, 0, 3.4, 'mur');
  m.bloc(80, 12.3, 0.4, 16.6, 0, 3.4, 'mur');
  m.bloc(80, 0, 0.4, 8.0, 3.4, 0.4, 'mur');
  m.porte('p_sortie', 80, 0, 0.3, 3.4, 7.98, ['plaque_a', 'plaque_b'], { mat: 'corail' });
  m.bloc(80, 0, 0.4, 41, 3.8, 26, 'mur', { visuel: false });
  m.plaque('plaque_a', 76, -2.4, 1.6, 1.6, 60, 0);
  m.plaque('plaque_b', 76, 2.4, 1.6, 1.6, 60, 0);
  m.bloc(79.4, 0, 0.06, 0.06, 0, 1.4, 'encre');
  m.bloc(79.4, 0, 0.05, 1.0, 1.4, 0.5, 'neonCorail', { collision: false });
  m.objet('caisse', 72, 0.6, 0);
  parole(m, 'd_portail', 74, 0, 3, 8, ['Deux plaques. Une seule caisse.', 'Il m\'en faudrait une deuxième… identique.']);
  checkpoint(m, 'portail', 74, 0, 3, 8, { x: 73, y: 0, z: 0, yaw: EST });

  // Arrêt de bus « Ligne 00 » : sortie de la couche.
  m.meuble(88, -5.8, 0.12, 0.12, 0, 2.6, 'encre');
  m.meuble(88, -5.8, 0.9, 0.06, 2.0, 0.6, 'corail');
  m.fragment('q_bus', 86, 0.8, 3);
  m.fragment('q_lampadaire', 66, 4.9, 6.2);
  m.fragment('q_jardin', 56, 0.7, -18);
  m.zone(90, 0, 6, 10, -1, 5, (jj) => jj.terminerCouche());

  const miette = new Miette(m, 3, 0.12, 5.2);
  m.acteurs.push(miette);
  m.zone(20, 0, 2, 12, -1, 4, () => miette.aller([[24, 5], [27, -6.5]], { vitesse: 2.2 }), { id: 'miette_q' });

  parole(m, 'd_q_debut', 0, 7, 6, 3, [
    'Dehors, c\'est le soir. Toujours le même soir.',
    'Toutes les maisons sont identiques. Copiées-collées.',
    'Quelque part, un bus de la ligne 00 doit m\'emmener plus loin.',
  ]);
  return { x: 0, y: 0, z: 8, yaw: NORD };
}

// ---------------------------------------------------------------------------
// COUCHE 3 : LES COULISSES (piscines vides, ventilateurs, pont fragile)
// ---------------------------------------------------------------------------
function coulisses(m, j) {
  m.mortJoueur = -9;
  const T = 'carrelageBlanc';
  // Hall A : piscine vide.
  m.piece(0, -6, 16, 6, { h: 6, sol: null, mur: T, ouvertures: [{ cote: 'e', a: 6, l: 2.4, h: 2.6, y0: 3 }], pasNeon: 4 });
  m.bloc(2.5, 0, 5, 12, -0.3, 0.3, T);
  m.bloc(15.5, 0, 1, 12, -0.3, 0.3, T);
  m.bloc(10, -5, 10, 2, -0.3, 0.3, T);
  m.bloc(10, 5, 10, 2, -0.3, 0.3, T);
  m.bloc(7.5, 0, 5, 8, -1.8, 0.3, 'carrelage');
  m.bloc(12.5, 0, 5, 8, -3.5, 0.3, 'carrelage');
  m.bloc(10, -4.1, 10, 0.2, -3.5, 3.5, 'carrelage');
  m.bloc(10, 4.1, 10, 0.2, -3.5, 3.5, 'carrelage');
  m.bloc(5.1, 0, 0.2, 8, -1.8, 1.8, 'carrelage');
  m.bloc(14.9, 0, 0.2, 8, -3.5, 3.5, 'carrelage');
  m.bloc(10, 0, 0.2, 8, -3.5, 2.0, 'carrelage');
  m.escalier(5.9, -3.2, 1.4, 1.6, -1.5, 0, 'x', -1, T);
  D.echelle(m, 5.3, 2.4, 0, -1.5, 'x');
  for (const z of [-2, 0, 2]) {
    m.bloc(7.6, z, 4.6, 0.25, -1.5, 0.012, 'encre', { collision: false });
    m.bloc(12.5, z, 4.6, 0.25, -3.2, 0.012, 'encre', { collision: false });
  }
  D.cadreMural(m, 8, 3.4, -5.97, 2.4, 1.2, 'panneau', 'z');
  D.cadreMural(m, 15.97, 1.6, -4.0, 1.6, 0.8, 'panneau', 'x');
  D.casiers(m, 0.3, -3.6, 5, 'z');
  D.plante(m, 0.6, 5.4, 1.2);
  // Plongeoir et chaise de maître-nageur.
  m.meuble(1.0, -5, 1.2, 1.2, 0, 3.0, 'eau');
  m.meuble(2.2, -5, 1.8, 0.5, 2.9, 0.12, 'corail');
  m.meuble(1.0, 5, 0.9, 0.9, 0, 1.8, 'corail');
  m.noyau('gravite', 8, -0.4, 0);
  m.noyau('ralenti', 13.6, -2.3, -2);
  m.fragment('c_petitbain', 6.3, -0.9, 3.4);
  m.fragment('c_grandbain', 14.2, -2.7, -3.5);
  m.fragment('c_plongeoir', 2.8, 3.6, -5);
  m.objet('ballon', 7.5, -1.0, 2.0);
  m.objet('ballon', 12.0, -2.8, 1.0);
  m.objet('bidon', 3.0, 0.5, 3.5);
  m.objet('chaise', 2.0, 0.5, -2.5);
  parole(m, 'd_c_debut', 2, 0, 3, 4, [
    'Une piscine vide. Des carreaux à perte de vue.',
    'Les coulisses de la simulation. Ici, rien n\'a été fini.',
    'La sortie est là-haut, dans le mur. Beaucoup trop haut.',
  ]);
  parole(m, 'd_gravite', 7.5, 0, 4, 8, ['Avec la Gravité, je pourrais flotter jusqu\'à cette ouverture.', 'Vise près de moi, puis laisse-toi monter.'], -3, 4);
  checkpoint(m, 'hallA', 2.5, 0, 4, 10, { x: 2, y: 0, z: 0, yaw: EST });
  // Un Correcteur arpente le bord sud du bassin (il ne quitte jamais cette bande).
  m.acteurs.push(new Correcteur(m, [[6, 5], [14.5, 5]], { limites: [5.5, 15.2, 4.4, 5.8], vitesse: 1.3 }));

  // Couloir des ventilateurs (en hauteur).
  m.piece(16, -1.2, 40, 1.2, { y: 3, h: 3, sol: T, mur: T, ouvertures: [{ cote: 'o', a: 1.2, l: 2.4, h: 2.6 }, { cote: 'e', a: 1.2, l: 2.4, h: 2.6 }], pasNeon: 4 });
  m.ventilo(23, 3.7, 0, 2.3, 4.2, 1.4);
  m.ventilo(29, 3.7, 0, 2.3, -5.0, 1.4);
  m.ventilo(35, 3.7, 0, 2.3, 5.8, 1.4);
  m.fragment('c_ventilo', 26, 3.6, 0.8);
  m.noyau('rembobinage', 38.5, 4.2, 0);
  checkpoint(m, 'couloir', 18, 0, 3, 2.4, { x: 17.5, y: 3, z: 0, yaw: EST }, 2);
  parole(m, 'd_ventilo', 19, 0, 2, 2.4, ['Des pales géantes. Elles tournent trop vite.', 'Avec le Ralenti, le monde rame. Pas moi.'], 2);

  // Hall C : le pont fragile au-dessus du vide.
  m.piece(40, -8, 60, 8, { y: 3, h: 6, sol: null, mur: T, ouvertures: [{ cote: 'o', a: 8, l: 2.4, h: 2.6 }], pasNeon: 4.5 });
  m.bloc(42, 0, 4, 16, 2.7, 0.3, T);
  m.bloc(58, 0, 4, 16, 2.7, 0.3, T);
  m.bloc(50, 0, 12, 16, -12, 0.2, 'carrelage', { collision: false });
  m.pontFragile('pont', 44.6, 0, 10, 'x', [43, 0, 1.6, 6], 3);
  m.fragment('c_pont', 50, 3.8, 0);
  m.fragment('c_alcove', 58.5, 3.6, -6.5);
  checkpoint(m, 'pont', 41.5, 0, 2.5, 6, { x: 41.5, y: 3, z: 0, yaw: EST }, 2);
  parole(m, 'd_pont', 43, 0, 1.6, 6, ['Le pont se décharge !', 'Rembobine-le, puis traverse avant qu\'il ne retombe.'], 2);
  m.zone(59.3, 0, 1.4, 3, 2, 4, (jj) => jj.terminerCouche());
  m.bloc(59.9, 0, 0.1, 2.4, 3, 2.4, 'neonEau', { collision: false });
  return { x: 2, y: 0, z: 0, yaw: EST };
}

// ---------------------------------------------------------------------------
// COUCHE 4 : LE NOYAU (plateformes au-dessus du vide)
// ---------------------------------------------------------------------------
function noyau(m, j) {
  m.mortJoueur = -10;
  const plat = (x0, z0, x1, z1, y = 0) => {
    m.bloc((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y - 0.5, 0.5, 'grille', { bord: true });
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    m.bloc(cx, z0 + 0.04, x1 - x0, 0.08, y, 0.03, 'neonEau', { collision: false });
    m.bloc(cx, z1 - 0.04, x1 - x0, 0.08, y, 0.03, 'neonEau', { collision: false });
    m.bloc(x0 + 0.04, cz, 0.08, z1 - z0, y, 0.03, 'neonEau', { collision: false });
    m.bloc(x1 - 0.04, cz, 0.08, z1 - z0, y, 0.03, 'neonEau', { collision: false });
    m.bloc(cx, cz, (x1 - x0) * 0.7, (z1 - z0) * 0.7, y - 1.6, 1.1, 'encre', { collision: false });
  };
  plat(-4, -4, 4, 4);
  plat(-4, -21, 4, -11);
  plat(-5, -29, 5, -21);
  m.bloc(0, -34.5, 1.6, 11, -0.4, 0.4, 'grille', { bord: true });
  plat(-8, -56, 8, -40);
  plat(11, -10, 15, -6);
  // Décor : colonnes de données au loin et grille du vide.
  m.bloc(0, -25, 120, 140, -30, 0.1, 'grille', { collision: false });
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const r = 26 + (i % 5) * 7;
    const x = Math.cos(a) * r, z = -25 + Math.sin(a) * r;
    if (Math.abs(x) < 18) continue; // jamais sur le chemin du joueur
    m.bloc(x, z, 0.35, 0.35, -30, 12 + (i * 7) % 25, i % 3 ? 'neonEau' : 'neonCorail', { collision: false });
  }

  m.noyau('sautlag', 0, 1.2, -2.6);
  m.fragment('n_depart', 3.3, 0.6, 3.3);
  m.fragment('n_ile', 13, 0.7, -8);
  parole(m, 'd_n_debut', 0, 1, 8, 6, [
    'Le Noyau. Le cœur de la simulation.',
    'Plus de murs. Juste du vide, et des morceaux de sol.',
  ]);
  parole(m, 'd_n_saut', 0, -3, 8, 2, ['Sept mètres de vide. Trop loin pour sauter.', 'Saute… puis déclenche le Saut Lag en plein vol.']);
  checkpoint(m, 'p0', 0, 0, 8, 8, { x: 0, y: 0, z: 1, yaw: NORD });

  // P1 : la porte qui exige un poids sur la plaque (Double).
  m.noyau('double', 2.6, 1.2, -18.5);
  m.plaque('plaque_double', -2.6, -12.6, 1.6, 1.6, 60, 0);
  m.bloc(-5, -21, 1.0, 0.4, 0, 4, 'grille');
  m.bloc(5, -21, 1.0, 0.4, 0, 4, 'grille');
  m.bloc(0, -21, 11, 0.4, 3.2, 0.8, 'grille');
  m.bloc(-3.5, -21, 2.0, 0.4, 0, 3.2, 'grille');
  m.bloc(3.5, -21, 2.0, 0.4, 0, 3.2, 'grille');
  m.porte('p_double', 0, -21, 5, 3.2, 0.3, ['plaque_double'], { mat: 'corail', vitesse: 1.6 });
  m.fragment('n_p1', -3.3, 0.6, -20);
  checkpoint(m, 'p1', 0, -14, 8, 4, { x: 0, y: 0, z: -12, yaw: NORD });
  parole(m, 'd_n_double', 0, -15, 8, 4, ['Une plaque, une porte, et trop de distance entre les deux.', 'Il faudrait être à deux endroits à la fois.']);

  // P2 : pare-feu à effacer.
  m.noyau('effacer', 0, 1.2, -26.5);
  m.pareFeu('pf_pont', 0, -29.6, 2.2, 0.4, 0, 3.2);
  m.fragment('n_passerelle', 0, 0.6, -35);
  checkpoint(m, 'p2', 0, -24, 8, 4, { x: 0, y: 0, z: -23, yaw: NORD });
  parole(m, 'd_n_parefeu', 0, -27, 8, 3, ['Un pare-feu bloque la passerelle.', 'Le code d\'Effacer pourrait le supprimer.']);

  // P3 : le gardien et la Porte.
  m.acteurs.push(new Correcteur(m, [[-6, -44], [6, -44], [6, -50], [-6, -50]], { limites: [-7.5, 7.5, -55.5, -40.5], vitesse: 2.0 }));
  m.pareFeu('pf_porte_g', -2.5, -52.5, 0.4, 3, 0, 3);
  m.pareFeu('pf_porte_d', 2.5, -52.5, 0.4, 3, 0, 3);
  m.fragment('n_p3a', 7, 0.6, -42);
  m.fragment('n_p3b', -7, 0.6, -54.6);
  m.meuble(-1.6, -55.5, 0.4, 0.4, 0, 3.6, 'murUni');
  m.meuble(1.6, -55.5, 0.4, 0.4, 0, 3.6, 'murUni');
  m.meuble(0, -55.5, 3.6, 0.4, 3.6, 0.4, 'murUni');
  m.bloc(0, -55.6, 2.8, 0.1, 0, 3.6, 'neon', { collision: false });
  checkpoint(m, 'p3', 0, -42, 4, 3, { x: 0, y: 0, z: -41.5, yaw: NORD });
  parole(m, 'd_n_gardien', 0, -42, 4, 3, ['La Porte. La vraie.', 'Un gardien patrouille devant. Gèle-le ou efface-le.']);
  m.zone(0, -55, 2.6, 0.8, -1, 4, (jj) => jj.choixFinal());

  const miette = new Miette(m, -2.5, 0, 2.5);
  m.acteurs.push(miette);
  m.zone(0, -40.5, 8, 1, -1, 4, () => miette.teleporter(-6, 0, -41.5), { id: 'miette_n' });
  return { x: 0, y: 0, z: 1.5, yaw: NORD };
}

export const COUCHES = [
  { nom: 'La Maison', ambiance: 0, brouillard: [P.mur, 6, 38], fond: P.mur, lumiere: [0xfff4d0, 0.9], hemi: [0xfff2c0, 0x7a5a20, 0.85], construire: maison },
  { nom: 'Le Quartier', ambiance: 1, brouillard: [0xf7a58f, 12, 75], fond: 0xf7a58f, lumiere: [0xffc9a8, 1.0], hemi: [0xffc0a0, 0x6a4a40, 0.8], construire: quartier },
  { nom: 'Les Coulisses', ambiance: 2, brouillard: [0x9fe3de, 8, 48], fond: 0x9fe3de, lumiere: [0xf4fffb, 0.85], hemi: [0xdafbf6, 0x2f7f7b, 0.9], construire: coulisses },
  { nom: 'Le Noyau', ambiance: 3, brouillard: [P.enc, 10, 60], fond: P.enc, lumiere: [0xbff3ef, 0.7], hemi: [0x8fe0dc, 0x3a1a12, 0.75], construire: noyau },
];

export const TOTAL_FRAGMENTS = 24;

export const LORE = [
  'Ilan se réveille toujours un mardi, à 7 h 42, rue des Tilleuls.',
  'Miette est la seule à ne pas suivre le script. Elle traverse les murs.',
  'Derrière le papier peint, des lignes de code défilent.',
  'Chaque soir, le Correcteur efface tout ce qui a changé.',
  'Les fragments de code, eux, restent. Ilan s\'en souvient.',
];
