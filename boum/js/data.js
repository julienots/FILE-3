// Statistiques des trois héros originaux de Boum Arena.
export const HEROES = {
  bouldo: {
    name: 'BOULDO', role: 'Tank', color: '#9a8cc4', accent: '#7a6aa8',
    desc: 'Golem de pierre au grand cœur. Encaisse tout et frappe de près.',
    hp: 8000, speed: 2.75, range: 3.8, reload: 1.45, scale: 1.12, radius: 0.48,
    attack: { type: 'spread', pellets: 5, spread: 0.55, speed: 12, dmg: 330, charge: 0.055 },
    super: { type: 'charge', name: 'Coup de bélier', dmg: 1300, range: 5.5 },
    stats: { vie: 5, degats: 4, portee: 1 },
  },
  fleche: {
    name: 'FLÈCHE', role: "Tireuse d'élite", color: '#2fbf71', accent: '#1e8f55',
    desc: "Archère des buissons. Un carreau, un K.O., de l'autre bout de l'arène.",
    hp: 4300, speed: 3.15, range: 9, reload: 1.3, scale: 1, radius: 0.4,
    attack: { type: 'bolt', speed: 22, dmg: 1260, charge: 0.3 },
    super: { type: 'pierce', name: 'Carreau perçant', dmg: 1650, range: 10.5, speed: 24 },
    stats: { vie: 2, degats: 4, portee: 5 },
  },
  meche: {
    name: 'MÈCHE', role: 'Artificier', color: '#3d4f8f', accent: '#ff7a2f',
    desc: 'Petite bombe sur pattes. Lance par-dessus les murs et fait tout sauter.',
    hp: 4800, speed: 3.0, range: 6.8, reload: 1.6, scale: 1, radius: 0.45,
    attack: { type: 'lob', dmg: 880, radius: 1.25, charge: 0.25 },
    super: { type: 'bigbomb', name: 'Méga-bombe', dmg: 1700, radius: 2.3, range: 7.5 },
    stats: { vie: 3, degats: 5, portee: 3 },
  },
};
export const HERO_IDS = Object.keys(HEROES);
