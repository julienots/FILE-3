// Nilo et les Sept Gouttes — réglages communs.
// Palette du jeu (5 couleurs) : vert pousse, ciel, abricot, crème, encre aubergine.
export const PALETTE = {
  vert: 0x5DBB63,
  ciel: 0x8ED6F2,
  abri: 0xF2913D,
  creme: 0xFFF3D6,
  encre: 0x3A2E45,
};

export const VERSION = '1.4.0';

// Passer à true dès que assets/super-essence-mot.png et assets/super-essence-point.png
// (pack officiel Super Essence Studio) sont copiés dans le dossier assets/.
// Le logo n'est jamais redessiné ni chargé depuis internet.
export const LOGO_DISPONIBLE = false;

// Physique (unités : 1 = une case du niveau, secondes).
export const PHY = {
  pas: 1 / 120,
  gravite: 62,
  graviteSautTenu: 38,     // gravité réduite tant que le saut est tenu en montée
  chuteMax: 22,
  marche: 6.2,
  course: 10.2,
  accelSol: 34,
  accelAir: 22,
  freinSol: 30,
  saut: 16,               // ≈ 3,4 cases en marchant, ≈ 4,5 en courant
  bonusCourse: 1.6,        // la vitesse horizontale donne un peu plus de hauteur
  coyote: 0.1,
  tampon: 0.12,
  rebondEcrase: 13,
  glisseMur: 3.2,
  sautMurX: 8.5,
  sautMurY: 14,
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
  eclair: { nom: 'Baie Éclair', veste: 0xe8b820, niveau: 2, desc: 'Pouvoir : fonce comme l’éclair, même en l’air, et traverse les ennemis.' },
  helice: { nom: 'Hélice-Érable', veste: 0xc9503a, niveau: 2, desc: 'Pouvoir en l’air : l’hélice te propulse. Garde-le appuyé pour redescendre tout doucement.' },
  boomerang: { nom: 'Feuille-Boomerang', veste: 0x3f8a3a, niveau: 2, desc: 'Pouvoir : lance une feuille qui revient et ramasse les graines au passage.' },
  bulle: { nom: 'Bulle-Savon', veste: 0xb07ad8, niveau: 2, desc: 'Pouvoir : enferme les ennemis dans une bulle. Saute sur une bulle pour rebondir.' },
  comete: { nom: 'Aile-Comète', veste: 0x3a2e7a, niveau: 2, legendaire: true, desc: 'Légendaire ! Triple saut sur des ailes de lumière. Pouvoir (avec une direction) : Nilo fonce en comète et explose en supernova.' },
  dragon: { nom: 'Œuf-Dragon', veste: 0xb83a20, niveau: 2, desc: 'Un bébé dragon vole avec toi et crache du feu tout seul. Pouvoir : grand souffle de flammes.' },
  foudre: { nom: 'Cœur-Tonnerre', veste: 0x3a5ab8, niveau: 2, desc: 'Pouvoir : la foudre tombe du ciel sur jusqu’à 5 ennemis à l’écran.' },
  vortex: { nom: 'Graine du Vide', veste: 0x4a2a7a, niveau: 2, desc: 'Pouvoir : lance un trou noir qui aspire ennemis et graines, puis implose.' },
  aimant: { nom: 'Noisette-Aimant', veste: 0x7a7f96, niveau: 2, desc: 'Les graines proches volent vers toi. Pouvoir : grande attraction.' },
};

export const POUVOIRS_SPECIAUX = ['feu', 'glace', 'plume', 'coque', 'ressort', 'eclair', 'helice', 'boomerang', 'bulle', 'aimant', 'dragon', 'foudre', 'vortex'];
export const OBJETS_POUVOIR = ['grand', ...POUVOIRS_SPECIAUX, 'etoile'];
