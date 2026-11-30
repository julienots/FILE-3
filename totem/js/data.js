// Chefs et cartes de Totem Clash.
export const CHIEFS = {
  pompon: {
    name: 'CAPITAINE POMPON', clan: 'Peluches', role: 'Lapin en peluche · tir moyen', color: '#5ec8ff', accent: '#2f7fd6',
    desc: "Le plus vieux doudou de la chambre. Il a perdu une oreille au lavage et n'a jamais perdu une bataille.",
    hp: 3400, speed: 3.0, range: 6.5, reload: 1.2, radius: 0.45, scale: 1,
    attack: { type: 'bolt', speed: 16, dmg: 520 }, stats: { vie: 3, degats: 3, portee: 4 },
  },
  brikko: {
    name: 'BRIKKO', clan: 'Briques', role: 'Golem de briques · coup large', color: '#ff6a5a', accent: '#c93a35',
    desc: "Monté un mercredi pluvieux avec trois boîtes mélangées. Il lui manque une pièce, il cherche toujours laquelle.",
    hp: 4800, speed: 2.7, range: 3.4, reload: 1.3, radius: 0.5, scale: 1.1,
    attack: { type: 'spread', pellets: 5, spread: 0.6, speed: 11, dmg: 170 }, stats: { vie: 5, degats: 4, portee: 1 },
  },
  ressort: {
    name: 'RESSORT', clan: 'Coffre à jouets', role: 'Diable à ressort · bombes', color: '#b46cff', accent: '#7a3ad6',
    desc: "Il sort de sa boîte au pire moment, en riant. Personne ne sait qui remonte sa manivelle la nuit.",
    hp: 3600, speed: 2.9, range: 6, reload: 1.5, radius: 0.45, scale: 1,
    attack: { type: 'lob', dmg: 480, radius: 1.3 }, stats: { vie: 3, degats: 5, portee: 3 },
  },
};
export const CHIEF_IDS = Object.keys(CHIEFS);

export const CARDS = {
  pions: { name: 'Pions', cost: 3, kind: 'unit', count: 3, desc: 'Trois pions de jeu de société, petits mais nombreux.',
    unit: { hp: 340, dmg: 95, rate: 1.0, range: 0.5, speed: 2.3, radius: 0.3 } },
  nounours: { name: 'Nounours', cost: 5, kind: 'unit', count: 1, desc: 'Un gros ours tout mou qui encaisse les coups.',
    unit: { hp: 2600, dmg: 170, rate: 1.4, range: 0.6, speed: 1.6, radius: 0.55 } },
  toupie: { name: 'Toupie', cost: 3, kind: 'unit', count: 1, desc: 'Tourne, file et cogne fort.',
    unit: { hp: 720, dmg: 230, rate: 1.1, range: 0.5, speed: 3.4, radius: 0.4 } },
  avion: { name: 'Avion de papier', cost: 4, kind: 'unit', count: 1, desc: 'Vole au-dessus de tout et tire des trombones.',
    unit: { hp: 520, dmg: 130, rate: 1.0, range: 3.5, speed: 2.6, radius: 0.4, flying: true, air: true } },
  robot: { name: 'Robot à clé', cost: 4, kind: 'unit', count: 1, desc: 'Tire des étincelles, même sur ce qui vole.',
    unit: { hp: 900, dmg: 150, rate: 1.2, range: 4, speed: 1.9, radius: 0.45, air: true } },
  catapulte: { name: 'Catapulte', cost: 5, kind: 'unit', count: 1, desc: "Élastique tendu, elle ne vise que les tours.",
    unit: { hp: 1100, dmg: 380, rate: 2.2, range: 5.5, speed: 1.5, radius: 0.55, buildingsOnly: true } },
  bille: { name: 'Bille', cost: 3, kind: 'spell', desc: "Une grosse bille roule et renverse tout sur sa ligne.",
    spell: { type: 'roll', dmg: 420, bdmg: 160, radius: 0.7, length: 7, speed: 9 } },
  petard: { name: 'Pétard', cost: 4, kind: 'spell', desc: 'Boum de confettis : dégâts de zone.',
    spell: { type: 'blast', dmg: 560, bdmg: 220, radius: 2.2, delay: 0.6 } },
};
export const CARD_IDS = Object.keys(CARDS);
export const BUILDINGS = {
  cube: { hp: 2400, range: 6, dmg: 110, rate: 0.8, radius: 1.0 },
  totem: { hp: 4000, range: 7, dmg: 150, rate: 1.0, radius: 1.5 },
};
