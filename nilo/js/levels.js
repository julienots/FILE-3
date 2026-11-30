// Les 7 mondes, leurs niveaux et le générateur qui assemble des séquences dessinées à la main.
// Un même niveau est toujours identique (graine fixe par niveau).
//
// Légende des cases (lignes du haut vers le bas, complétées vers le haut jusqu'à 15 lignes) :
//  #  sol           X  bloc dur        B  brique       Q  bloc-goutte (graine)   P  bloc-goutte (pouvoir)
//  L  bloc vie      H  bloc vie caché  !  bloc étoile   K  mur fissuré           =  plate-forme traversable
//  o  graine        *  goutte (3 retenues, les autres deviennent des graines)    ^  pics   R  ronces
//  S  champi-ressort  T  racine-tuyau  U  racine vers salle bonus  Y  racine avec plante-croc
//  M  plate-forme mobile horizontale   V  plate-forme mobile verticale   F  plate-forme qui tombe
//  f  barre de braises (sur un bloc dur)   z  écraseur   c  canon   C  drapeau de mi-parcours
//  e  marcheur   k  coccinelle   h  hérisson   b  volant (bourdon ou poisson)   r  rouillot   1  pomme vie
//  Z  boss       E  mât-fleur de fin   A  bloc légendaire (Aile-Comète, dans les salles bonus)

import { semer, alea } from './gfx.js';

export const HAUTEUR = 16;

export const MONDES = [
  {
    nom: 'Prairie Pépinière', theme: 'prairie', pouvoir: 'feu',
    ciel: ['#4fb3e6', '#d8f0f7'], soleil: '#fff1d6', brume: [32, 130],
    herbe: ['#4f9e45', '#3f8a3a', '#5fb453', '#6cc35c', '#478f3d', '#7ccf66'], terre: ['#8a5a3b', '#9a6744', '#7b4f33'],
    deco: ['arbre', 'champi', 'arbre'], colline: '#86b86c', montagne: '#8fa7b8', feuilles: ['#3d8a38', '#4fa84a', '#5a9a3f'],
    ennemis: ['e', 'e', 'k'], tempo: 132, gamme: 'majeur', note: 60,
    niveaux: ['Ronces Chantantes', 'Clairière des Glands', 'Racines Creuses', 'Pentes du Vieux Chêne', 'Fort du Rouillard'],
  },
  {
    nom: 'Dunes Caramel', theme: 'dunes', pouvoir: 'boomerang',
    ciel: ['#5cb4e4', '#fbe6c2'], soleil: '#ffe2b0', brume: [30, 120], lumiere: 2.9,
    herbe: ['#e7c27c', '#d9b06a', '#f2d496', '#caa060', '#f7e0ac', '#e0b870'], terre: ['#c98f5a', '#d9a06a', '#b07a4a'],
    deco: ['cactus', 'cactus', 'palmier'], colline: '#e7c27c', montagne: '#d9a06a', feuilles: ['#5a9a4a'],
    ennemis: ['e', 'h', 'k'], tempo: 120, gamme: 'arabe', note: 62,
    niveaux: ['Oasis Sucrée', 'Mer de Sable Chaud', 'Canyon Croquant', 'Tempête de Miettes', 'Pyramide Rouillée'],
  },
  {
    nom: 'Lagon Bulle', theme: 'lagon', pouvoir: 'bulle', eau: [1, 3],
    ciel: ['#3fb0e0', '#cff3f5'], soleil: '#fff6e0', brume: [30, 120],
    herbe: ['#f2dca0', '#e7cc8a', '#f7e8bc', '#dcc080', '#fff0c8', '#ecd496'], terre: ['#b9a074', '#c9b084', '#a08860'],
    deco: ['palmier', 'corail', 'palmier'], colline: '#7fc8a0', montagne: '#7fb0c0', feuilles: ['#4fa84a'],
    ennemis: ['e', 'k', 'b'], tempo: 112, gamme: 'mixo', note: 57,
    niveaux: ['Plage des Coquillages', 'Récif aux Mille Bulles', 'Pontons Flottants', 'Grotte Corail', 'Phare du Rouillard'],
  },
  {
    nom: 'Forêt Champignon', theme: 'foret', pouvoir: 'ressort',
    ciel: ['#6fbfa0', '#e8f5d8'], soleil: '#f8f0c8', brume: [24, 100],
    herbe: ['#3f8a5a', '#347a4a', '#4f9e65', '#5aad6f', '#2f6f45', '#64b878'], terre: ['#6a4a3a', '#7a5a48', '#5a3e30'],
    deco: ['champi', 'champi', 'arbre'], colline: '#5a9a70', montagne: '#6a8a80', feuilles: ['#2f7a45', '#3f8a5a'],
    ennemis: ['e', 'k', 'h'], tempo: 126, gamme: 'dorien', note: 59,
    niveaux: ['Sous les Chapeaux', 'Spores Rebondissantes', 'Le Grand Mycélium', 'Tronc Creux', 'Donjon des Morilles'],
  },
  {
    nom: 'Pics Givrés', theme: 'neige', pouvoir: 'glace', glace: true,
    ciel: ['#4f8fd0', '#dde9f5'], soleil: '#fff6ea', brume: [30, 120], solEnv: '#9ab0c8',
    herbe: ['#f1f6fb', '#dce8f3', '#ffffff', '#cfe0ef', '#e8f0f8', '#d6e4f0'], terre: ['#7a8a9a', '#8a9aaa', '#6a7a8a'],
    deco: ['sapin', 'sapin', 'sapin'], colline: '#e8f0f8', montagne: '#a8b8d0', feuilles: ['#2f6a4a'],
    ennemis: ['h', 'e', 'k'], tempo: 116, gamme: 'mineur', note: 64,
    niveaux: ['Glissade Matinale', 'Lac Gelé', 'Crêtes Venteuses', 'Grotte de Givre', 'Citadelle Gelée'],
  },
  {
    nom: 'Ciel des Ruches', theme: 'ciel', pouvoir: 'helice', vent: true,
    ciel: ['#f0a86a', '#fde2b8'], soleil: '#ffd29a', brume: [30, 130], solEnv: '#e8b890',
    herbe: ['#e9d7f0', '#dcc4e6', '#f4e8f8', '#cfb2dc', '#f8f0fa', '#e0caea'], terre: ['#d8b070', '#e8c080', '#c89a5a'],
    deco: ['ruche', 'nuage', 'ruche'], colline: '#f2c890', montagne: '#e0a890', feuilles: ['#f2c14e'],
    ennemis: ['b', 'e', 'k'], tempo: 138, gamme: 'lydien', note: 65,
    niveaux: ['Envol des Abeilles', 'Rayons de Miel', 'Courants d’Air', 'Nids Suspendus', 'Bastion Céleste'],
  },
  {
    nom: 'Usine du Roi Rouille', theme: 'usine', pouvoir: 'eclair',
    ciel: ['#5a4a60', '#d0a08a'], soleil: '#ffb880', brume: [22, 90], solEnv: '#5a4a50', lumiere: 2.2,
    herbe: ['#8b7f86', '#7a6f76', '#9a8e95', '#6f646b', '#a39aa0', '#857980'], terre: ['#5a4f56', '#6a5f66', '#4a3f46'],
    deco: ['cheminee', 'engrenage', 'cheminee'], colline: '#6a5a62', montagne: '#4a3e48', feuilles: ['#5a6a4a'],
    ennemis: ['r', 'e', 'h'], tempo: 144, gamme: 'phrygien', note: 55,
    niveaux: ['Tapis d’Engrenages', 'Fonderie Brûlante', 'Cheminées Noires', 'Cœur de la Machine', 'Trône du Roi Rouille'],
  },
];

export const FORTERESSE = {
  ciel: ['#2f2438', '#6a4a5a'], soleil: '#ffb070', brume: [18, 70], solEnv: '#3a2e45', lumiere: 1.9,
  herbe: ['#8f8a96', '#7f7a86', '#9f9aa6', '#6f6a76', '#aaa4b0', '#858090'], terre: ['#5a5560', '#6a6570', '#4a4550'],
  deco: ['colonne', 'colonne', 'colonne'], colline: '#4a3e50', montagne: '#3a2e40', feuilles: ['#4a3e50'], tempo: 100, gamme: 'mineur',
};

// ---------------------------------------------------------------------
// Séquences (chunks). d = difficulté minimale, t = étiquettes.
// ---------------------------------------------------------------------
const SOL = (w) => ['#'.repeat(w), '#'.repeat(w)];
const CH = {
  debut: { d: 0, r: ['..............', '..............', ...SOL(14)] },
  blocs: { d: 1, r: ['........Q.......', '................', '................', '....BPBQB.......', '................', '................', '...........e....', ...SOL(16)] },
  trou: { d: 1, r: ['......oooo....', '..............', '..............', '..............', '..............', '#####....#####', '#####....#####'] },
  escalier: { d: 1, r: ['..........*.....', '................', '................', '.........XX.....', '........XXX.....', '.......XXXX.....', '......XXXXX..e..', '.....XXXXXX.....', ...SOL(16)] },
  tuyaux: { d: 1, r: ['..........Y.......', '..................', '....T.............', '......e.......e...', ...SOL(18)] },
  bonus: { d: 1, t: 'bonus', r: ['..........ooo...', '................', '................', '......U.........', '................', '..............e.', ...SOL(16)] },
  mobile: { d: 2, r: ['........o.o.o.......', '....................', '.......M............', '....................', '....................', '#####..........#####', '#####..........#####'] },
  tombantes: { d: 2, r: ['........*...........', '....................', '.....F.....F........', '....................', '####............####', '####............####'] },
  semi: { d: 1, r: ['...........oo.....', '..................', '..........====....', '..................', '....ooooo.........', '....=====.........', '..................', '..e.........k.....', ...SOL(18)] },
  pics: { d: 2, r: ['......BBQBB.......', '..................', '..................', '......^^^.........', ...SOL(18)] },
  puits: { d: 2, r: ['...*........', '..X..X......', '..X..X......', '..X..X......', '..X..X......', '..X..X......', '..X..X......', '..X..X......', '..X..X......', '............', '............', ...SOL(12)] },
  pyramide: { d: 1, r: ['.........H..........', '..................', '..................', '......BBBQBBB.......', '....................', '....................', '...k..........e.....', ...SOL(20)] },
  ressorts: { d: 2, r: ['...........*......', '..........XXX.....', '..................', '..................', '......oo..........', '..................', '..................', '..................', '....S.......e.....', ...SOL(18)] },
  canons: { d: 3, r: ['......c.......c.....', '......X.......X.....', '......X...e...X.....', ...SOL(20)] },
  ronces: { d: 2, r: ['......ooooo.......', '.....=======......', '..................', '..................', '.....RRRRRRR......', ...SOL(18)] },
  fissure: { d: 2, r: ['......XXXXX.....', '......K..*X.....', '......K..oX.....', ...SOL(16)] },
  nuages: { d: 2, r: ['.....ooo....ooo.....', '....................', '.....===....===.....', '....................', '....................', '####............####', '####............####'] },
  vertical: { d: 2, r: ['..........XXXXXX', '...........o.o..', '................', '................', '................', '................', '................', '....V...........', '................', '####....########', '####....########'] },
  volants: { d: 2, r: ['.......b....b.....', '..................', '..................', '..................', '#####....#########', '#####....#########'] },
  piliers: { d: 3, r: ['......o....o....o.....', '......X....X....X.....', '......X....X....X.....', '####..X....X....X..###', '####..X....X....X..###'] },
  carapace: { d: 1, r: ['..........BBBB....', '..................', '..................', '...k.......e..e...', ...SOL(18)] },
  racines: { d: 2, r: ['....Y.......Y...', '................', '................', '................', '..........e.....', ...SOL(16)] },
  briques: { d: 2, r: ['...ooooooo......', '................', '...BBBLBBBB.....', '................', '................', '..e.......h.....', ...SOL(16)] },
  vie: { d: 2, r: ['.........1..........', '........XXX.........', '....................', '....................', '....XX.......XX.....', '....XX..e....XX.....', ...SOL(20)] },
  // Forteresses
  braises: { d: 2, t: 'fort', r: ['................', '................', '......f.........', '................', '................', '..........e.....', ...SOL(16)] },
  ecraseurs: { d: 2, t: 'fort', r: ['XXXXXXXXXXXXXXXXXX', '....z......z......', '..................', '..................', '..................', '..................', '..................', '..................', ...SOL(18)] },
  lave: { d: 2, t: 'fort', r: ['.......o.....o.......', '.....................', '.....................', '......XX....XX.......', '.....................', '####..XX....XX...####', '####..XX....XX...####'] },
  couloir: { d: 2, t: 'fort', r: ['XXXXXXXXXXXXXXXX', '................', '................', '.....f......f...', '................', '................', '.......^^.......', ...SOL(16)] },
  mipar: { d: 0, r: ['..........', '..........', '....C.....', ...SOL(10)] },
};

const FIN = ['.........................', '.........................', '..........XX.............', '.........XXX.............', '........XXXX.............', '.......XXXXX.............', '......XXXXXX.............', '.....XXXXXXX.............', '....XXXXXXXX.......E.....', ...SOL(25)];
const ARENE = [
  'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXX', '.............................X', '.............................X', '.............................X', '.............................X',
  '.............................X', '.............................X', '.............................X', '.....===............===......X', '.............................X',
  '....................Z........X', ...SOL(30)];
const BONUS = [
  'XXXXXXXXXXXXXXXXXXXXXX', 'X....................X', 'X....................X', 'X..oooooooooooooo....X', 'X..oooooooooooooo....X', 'X....................X',
  'X..oooooooooooooo....X', 'X..BBBBBBABBBBBBB....X', 'X....................X', 'X....................X', 'X.................u..X', 'X....................X', ...SOL(22)];

const NORMAUX = ['blocs', 'trou', 'escalier', 'tuyaux', 'mobile', 'tombantes', 'semi', 'pics', 'puits', 'pyramide', 'ressorts', 'canons', 'ronces', 'fissure', 'volants', 'piliers', 'carapace', 'racines', 'briques', 'vie', 'vertical'];
const FORTS = ['braises', 'ecraseurs', 'lave', 'couloir', 'pics', 'tombantes', 'puits', 'fissure', 'piliers', 'canons'];
const SPECIAUX = { 1: ['piliers', 'fissure'], 3: ['ressorts', 'racines', 'vertical'], 5: ['nuages', 'nuages', 'volants', 'mobile'], 6: ['canons', 'canons', 'ronces'] };

function normaliser(rows) {
  const w = Math.max(...rows.map((r) => r.length));
  const r = rows.map((l) => l.padEnd(w, '.'));
  while (r.length < HAUTEUR) r.unshift('.'.repeat(w));
  return r; // du haut vers le bas
}

export function idNiveau(m, n) { return `${m}-${n}`; }
export function indexGlobal(m, n) { return m * 5 + n; }

export function genererNiveau(m, n) {
  const monde = MONDES[m], fort = n === 4;
  semer(1000 + m * 37 + n * 101);
  const dmax = Math.min(3, 1 + Math.floor(m / 2) + (n >= 2 ? 1 : 0));
  const pool = (fort ? FORTS : NORMAUX).filter((k) => CH[k].d <= dmax);
  const nb = fort ? 6 + Math.floor(m / 2) : 7 + Math.floor(m * 0.7) + (n >= 2 ? 1 : 0);
  const choix = [];
  const speciaux = SPECIAUX[m] || [];
  for (let i = 0; i < nb; i++) {
    let k;
    if (!fort && speciaux.length && alea() < 0.35) k = speciaux[Math.floor(alea() * speciaux.length)];
    else k = pool[Math.floor(alea() * pool.length)];
    if (choix.length && choix[choix.length - 1] === k) k = pool[(pool.indexOf(k) + 1) % pool.length];
    if (m === 0 && n === 0 && i < 3) k = ['blocs', 'tuyaux', 'carapace'][i];
    choix.push(k);
  }
  if (!fort && !choix.includes('bonus')) choix.splice(1 + Math.floor(alea() * (nb - 2)), 0, 'bonus');
  choix.splice(Math.floor(choix.length / 2), 0, 'mipar');
  const blocs = [CH.debut.r, ...choix.map((k) => CH[k].r), fort ? ARENE : FIN];

  // Assemblage : colonnes de gauche à droite.
  const colonnes = [];
  for (const b of blocs) {
    const r = normaliser(b);
    for (let x = 0; x < r[0].length; x++) colonnes.push(r.map((l) => l[x]));
  }
  const W = colonnes.length;
  const grille = [];
  for (let y = 0; y < HAUTEUR; y++) {
    grille.push(new Array(W));
    for (let x = 0; x < W; x++) grille[y][x] = colonnes[x][HAUTEUR - 1 - y];
  }

  // Les gouttes : 3 parmi les candidates, réparties sur le niveau.
  const cand = [];
  for (let y = 0; y < HAUTEUR; y++) for (let x = 0; x < W; x++) if (grille[y][x] === '*') cand.push([x, y]);
  cand.sort((a, b) => a[0] - b[0]);
  const gardees = new Set();
  if (cand.length >= 3) for (const f of [0.15, 0.5, 0.85]) { let i = Math.min(cand.length - 1, Math.floor(f * cand.length)); while (gardees.has(i)) i = (i + 1) % cand.length; gardees.add(i); }
  else cand.forEach((_, i) => gardees.add(i));
  cand.forEach(([x, y], i) => { grille[y][x] = gardees.has(i) ? '*' : 'o'; });
  // S'il en manque, on en cache dans des endroits en hauteur.
  let manque = 3 - Math.min(3, cand.length), essais = 0;
  while (manque > 0 && essais++ < 500) {
    const x = 10 + Math.floor(alea() * (W - 40)), y = 7 + Math.floor(alea() * 5);
    if (grille[y][x] === '.' && grille[y - 1][x] === '.' && [...Array(y)].some((_, k) => grille[k][x] !== '.')) { grille[y][x] = '*'; manque--; }
  }

  // Variété des ennemis et des blocs selon le monde.
  let etoile = false;
  for (let y = 0; y < HAUTEUR; y++) for (let x = 0; x < W; x++) {
    const c = grille[y][x];
    if (c === 'e') grille[y][x] = monde.ennemis[Math.floor(alea() * monde.ennemis.length)];
    if (c === 'Q' && !etoile && alea() < 0.08) { grille[y][x] = '!'; etoile = true; }
  }

  // Salle bonus, construite à droite du niveau.
  let bonus = null;
  const entree = [];
  for (let y = 0; y < HAUTEUR; y++) for (let x = 0; x < W; x++) if (grille[y][x] === 'U') entree.push([x, y]);
  let total = W;
  if (entree.length) {
    const b = normaliser(BONUS), x0 = W + 8;
    for (let y = 0; y < HAUTEUR; y++) {
      for (let x = W; x < x0; x++) grille[y][x] = '.';
      for (let x = 0; x < b[0].length; x++) grille[y][x0 + x] = b[HAUTEUR - 1 - y][x];
    }
    total = x0 + b[0].length;
    bonus = { x0, x1: total, entree: entree[0] };
  }

  const eau = !fort && monde.eau && monde.eau.includes(n);
  return {
    m, n, id: idNiveau(m, n), fort, grille, largeur: W, total, bonus,
    nom: monde.niveaux[n], monde, eau, glace: !!monde.glace && !fort, vent: !!monde.vent && !fort,
    pouvoir: monde.pouvoir,
  };
}
