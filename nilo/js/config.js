// Nilo et les Sept Gouttes — réglages communs.
// Palette du jeu (5 couleurs) : vert pousse, ciel, abricot, crème, encre aubergine.
export const PALETTE = {
  vert: 0x5DBB63,
  ciel: 0x8ED6F2,
  abri: 0xF2913D,
  creme: 0xFFF3D6,
  encre: 0x3A2E45,
};

export const VERSION = '1.0.0';

// Passer à true dès que assets/super-essence-mot.png et assets/super-essence-point.png
// (pack officiel Super Essence Studio) sont copiés dans le dossier assets/.
// Le logo n'est jamais redessiné ni chargé depuis internet.
export const LOGO_DISPONIBLE = false;

// Physique (unités : 1 = une case du niveau, secondes).
export const PHY = {
  pas: 1 / 120,
  gravite: 62,
  graviteSautTenu: 34,     // gravité réduite tant que le saut est tenu en montée
  chuteMax: 22,
  marche: 6.2,
  course: 10.2,
  accelSol: 34,
  accelAir: 22,
  freinSol: 30,
  saut: 17.2,
  bonusCourse: 1.6,        // la vitesse horizontale donne un peu plus de hauteur
  coyote: 0.1,
  tampon: 0.12,
  rebondEcrase: 13,
  glisseMur: 3.2,
  sautMurX: 8.5,
  sautMurY: 15.5,
  plongeon: 26,
  nage: 8.5,
  graviteEau: 13,
  chuteEau: 4,
};

export const TEMPS_NIVEAU = 300;
export const VIES_DEPART = 5;

// Les pouvoirs. « niveau » : 0 petit, 1 grand, 2 pouvoir spécial.
export const POUVOIRS = {
  petit: { nom: 'Petit Nilo', veste: 0x2f86a6, niveau: 0 },
  grand: { nom: 'Baie Vigueur', veste: 0x2f86a6, niveau: 1, desc: 'Nilo grandit, encaisse un coup et casse les briques.' },
  feu: { nom: 'Piment Braise', veste: 0xd9482b, niveau: 2, desc: 'Bouton Pouvoir : boules de feu qui rebondissent et brûlent les ronces.' },
  glace: { nom: 'Givrelle', veste: 0x9fdcf5, niveau: 2, desc: 'Boules de glace : les ennemis gèlent, l’eau devient un pont.' },
  plume: { nom: 'Plume-Pissenlit', veste: 0xf3ead0, niveau: 2, desc: 'Garde Saut appuyé pour planer, ressaute une fois en l’air.' },
  coque: { nom: 'Coque-Marron', veste: 0x8a5a33, niveau: 2, desc: 'Pouvoir en courant : roulade blindée qui brise les murs fissurés.' },
  ressort: { nom: 'Gland-Ressort', veste: 0x4f9e45, niveau: 2, desc: 'Garde Pouvoir pour charger un super saut. Plongeon = onde de choc.' },
};

export const OBJETS_POUVOIR = ['grand', 'feu', 'glace', 'plume', 'coque', 'ressort', 'etoile'];
