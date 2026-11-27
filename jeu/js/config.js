// Hors Boucle — réglages communs.
// Palette liminale (5 couleurs) : mur jauni, moquette moutarde, piscine, corail, encre.
export const PALETTE = {
  mur: 0xF6E7A8,
  moq: 0xE2B93B,
  eau: 0x2FB8B3,
  cor: 0xF25C45,
  enc: 0x2A2522,
};

export const VERSION = '1.0.0';

// Passer à true dès que assets/super-essence-mot.png et assets/super-essence-point.png
// (pack officiel Super Essence Studio) sont copiés dans le dossier assets/.
// Le logo n'est jamais redessiné ni chargé depuis internet.
export const LOGO_DISPONIBLE = false;

export const GROUPE = {
  STATIQUE: 1,
  JOUEUR: 2,
  OBJET: 4,
  GLITCH: 8,
  CORRECTEUR: 16,
};

export const GRAVITE = -14;
export const DUREE_BOUCLE = 8 * 60; // secondes réelles avant réinitialisation
export const ENERGIE_MAX = 100;
