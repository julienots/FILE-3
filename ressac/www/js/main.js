// Ressac : interface, navigation, partie, sauvegarde.
import {
  N, CORAIL, BRUME, MAREES, FIN, nouvellePartie, cloner, destinations, coupsLegaux, vagueUtile, jouer,
  verifierBlocage, compter, prochaineMaree, anneau, inonde, etatValide, serialiser, idx, lig, col, camp,
} from './regles.js';
import { sons, reveiller, regler } from './audio.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Stockage local (toujours protégé) ----------
const stock = {
  lire(k, def) { try { const v = localStorage.getItem(k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } },
  ecrire(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } },
  effacer(k) { try { localStorage.removeItem(k); } catch (e) { /* rien */ } },
};
const CLE_PARTIE = 'ressac_partie_v1';
const prefs = Object.assign({ son: true, ambiance: true, vibre: true, aide: true }, stock.lire('ressac_prefs', {}));
const scores = Object.assign({ facile: 0, moyen: 0, difficile: 0, parties: 0 }, stock.lire('ressac_scores', {}));
regler(prefs.son, prefs.ambiance);

function vibrer(motif) { if (prefs.vibre && navigator.vibrate) { try { navigator.vibrate(motif); } catch (e) { /* rien */ } } }

const NOMS = { [CORAIL]: 'Corailleurs', [BRUME]: 'Brumiers' };
const NIVEAUX = {
  facile: { nom: 'Mousse', aide: 'Le Récif joue vite et commet des erreurs. Idéal pour apprendre.' },
  moyen: { nom: 'Matelot', aide: 'Le Récif voit deux coups à l\'avance et saisit les occasions.' },
  difficile: { nom: 'Amiral', aide: 'Le Récif calcule loin et ne pardonne pas un Capitaine exposé.' },
};

// ---------- Navigation ----------
let ecranActuel = 'studio';
const pile = [];
function montrer(id, empiler = true) {
  if (empiler && ecranActuel && ecranActuel !== id && !['studio', 'chargement'].includes(ecranActuel)) pile.push(ecranActuel);
  $$('.ecran').forEach((e) => e.classList.toggle('cache', e.id !== id));
  ecranActuel = id;
  if (id === 'menu') { pile.length = 0; majMenu(); }
  if (id === 'partie') requestAnimationFrame(dimensionner);
}
function retourEcran() {
  sons.tape();
  const prec = pile.pop() || 'menu';
  montrer(prec, false);
  if (prec === 'partie') majTout();
}
$$('[data-retour]').forEach((b) => b.addEventListener('click', retourEcran));

// Bouton retour Android : renvoie true si l'action a été gérée par le jeu.
window.__retour = () => {
  if (!$('#voile').classList.contains('cache')) {
    if (fenetreActuelle === 'pause') fermerFenetre();
    return true;
  }
  if (ecranActuel === 'partie') { ouvrirPause(); return true; }
  if (ecranActuel === 'menu' || ecranActuel === 'studio' || ecranActuel === 'chargement') return false;
  retourEcran();
  return true;
};

// Son au toucher des boutons.
document.addEventListener('click', (e) => {
  const b = e.target.closest('.bouton, .pastille');
  if (b && !b.disabled && !b.hasAttribute('data-retour')) sons.tape();
}, true);
document.addEventListener('pointerdown', () => reveiller(), { passive: true });

// ---------- Intro studio puis chargement ----------
const LORE = [
  'Au Ressac, la mer reprend toujours ce qu\'on lui laisse.',
  'Les Brumiers lisent les courants comme on lit une lettre.',
  'Un Corailleur ne recule pas : il bâtit derrière lui.',
  'Cinq perles dorment sous le sable. Chacune garde la voix de la mer.',
  'Quand la marée monte, garde ton Capitaine au sec.',
  'La Conque garde le nom de tous les ancêtres du clan.',
];

async function introStudio() {
  const el = $('#studio');
  const mot = $('#logo-mot'), point = $('#logo-point');
  const charger = (img, src) => new Promise((ok, ko) => { img.onload = ok; img.onerror = ko; img.src = src; });
  try {
    await Promise.all([charger(mot, 'assets/super-essence-mot.png'), charger(point, 'assets/super-essence-point.png')]);
    if (mot.decode) await Promise.all([mot.decode(), point.decode()]).catch(() => {});
  } catch (e) {
    return; // logo illisible : on passe directement au chargement
  }
  const reflet = $('#logo-reflet');
  reflet.style.webkitMaskImage = reflet.style.maskImage = 'url(assets/super-essence-mot.png)';
  const reduit = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const passable = stock.lire('se_intro_vue', false);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  el.classList.remove('joue', 'simple', 'sortie');
  void el.offsetWidth;
  el.classList.add(reduit ? 'simple' : 'joue');
  let passe = false;
  const toucher = () => { if (passable) passe = true; };
  el.addEventListener('pointerdown', toucher);
  const fin = performance.now() + 2350;
  while (performance.now() < fin && !passe) await attendre(40);
  el.removeEventListener('pointerdown', toucher);
  stock.ecrire('se_intro_vue', true);
  el.classList.add('sortie');
  await attendre(360);
}

async function chargement() {
  montrer('chargement', false);
  const rempli = $('#rempli'), pct = $('#pct'), barre = $('.barre'), astuce = $('#astuce'), go = $('#go');
  let li = Math.floor(Math.random() * LORE.length);
  astuce.textContent = LORE[li];
  const tourne = setInterval(() => {
    li = (li + 1) % LORE.length;
    astuce.style.opacity = 0;
    setTimeout(() => { astuce.textContent = LORE[li]; astuce.style.opacity = 0.8; }, 300);
  }, 2600);
  let fait = 0;
  const taches = [
    document.fonts ? document.fonts.load('800 40px "Baloo 2"') : Promise.resolve(),
    document.fonts ? document.fonts.load('700 16px "Nunito"') : Promise.resolve(),
    preparerIA(),
    new Promise((ok) => { const i = new Image(); i.onload = i.onerror = ok; i.src = 'icons/icone-192.png'; }),
    attendre(700), // laisse le temps de lire une phrase
  ];
  const maj = () => {
    const v = Math.round((fait / taches.length) * 100);
    rempli.style.width = v + '%'; pct.textContent = v + ' %'; barre.setAttribute('aria-valuenow', v);
  };
  maj();
  await Promise.all(taches.map((t) => Promise.resolve(t).catch(() => {}).then(() => { fait++; maj(); })));
  go.classList.add('montre');
  await new Promise((ok) => go.addEventListener('click', ok, { once: true }));
  clearInterval(tourne);
  reveiller();
  montrer('menu', false);
}

// ---------- IA (fil séparé, repli sur le fil principal) ----------
let travailleur = null, idDemande = 0, repliIA = null;
const attentes = new Map();
async function preparerIA() {
  try {
    travailleur = new Worker('js/ia-worker.js', { type: 'module' });
    travailleur.onmessage = (e) => { const f = attentes.get(e.data.id); if (f) { attentes.delete(e.data.id); f(e.data.coup); } };
    travailleur.onerror = () => { travailleur = null; };
  } catch (e) {
    travailleur = null;
  }
  if (!travailleur) repliIA = (await import('./ia.js')).choisirCoup;
}
async function demanderCoup(s, niveau) {
  const id = ++idDemande;
  if (travailleur) {
    const r = await Promise.race([
      new Promise((ok) => attentes.set(id, ok)),
      attendre(8000).then(() => 'delai'),
    ]);
    if (r !== 'delai') return { id, coup: r };
    travailleur = null;
  }
  if (!repliIA) repliIA = (await import('./ia.js')).choisirCoup;
  await attendre(30);
  return { id, coup: repliIA(s, niveau) };
}

// ---------- Menu ----------
function majMenu() {
  const sv = stock.lire(CLE_PARTIE, null);
  $('#b-reprendre').classList.toggle('cache', !(sv && etatValide(sv.etat) && !sv.etat.gagnant));
  const t = scores.facile + scores.moyen + scores.difficile;
  $('#score-menu').textContent = t ? `Victoires contre le Récif : ${scores.facile} Mousse · ${scores.moyen} Matelot · ${scores.difficile} Amiral` : '';
}
$('#b-solo').addEventListener('click', () => { majConfig(); montrer('config'); });
$('#b-duel').addEventListener('click', () => nouvelle('duel', 'moyen', CORAIL));
$('#b-regles').addEventListener('click', () => { construireRegles(); montrer('regles'); $('#regles').scrollTop = 0; });
$('#b-legende').addEventListener('click', () => { montrer('legende'); $('#legende').scrollTop = 0; });
$('#b-options').addEventListener('click', () => { majOptions(); montrer('options'); });
$('#b-confid').addEventListener('click', () => montrer('confidentialite'));
$('#b-reprendre').addEventListener('click', reprendre);

// ---------- Configuration solo ----------
let choixNiveau = stock.lire('ressac_niveau', 'facile');
let choixCamp = stock.lire('ressac_camp', CORAIL);
function majConfig() {
  $$('#choix-niveau .pastille').forEach((b) => b.classList.toggle('actif', b.dataset.v === choixNiveau));
  $$('#choix-camp .pastille').forEach((b) => b.classList.toggle('actif', +b.dataset.v === choixCamp));
  $('#aide-niveau').textContent = NIVEAUX[choixNiveau].aide;
}
$$('#choix-niveau .pastille').forEach((b) => b.addEventListener('click', () => { choixNiveau = b.dataset.v; stock.ecrire('ressac_niveau', choixNiveau); majConfig(); }));
$$('#choix-camp .pastille').forEach((b) => b.addEventListener('click', () => { choixCamp = +b.dataset.v; stock.ecrire('ressac_camp', choixCamp); majConfig(); }));
$('#b-lancer').addEventListener('click', () => nouvelle('ia', choixNiveau, choixCamp));

// ---------- Options ----------
function majOptions() {
  $('#o-son').checked = prefs.son; $('#o-ambiance').checked = prefs.ambiance;
  $('#o-vibre').checked = prefs.vibre; $('#o-aide').checked = prefs.aide;
}
for (const [id, cle] of [['#o-son', 'son'], ['#o-ambiance', 'ambiance'], ['#o-vibre', 'vibre'], ['#o-aide', 'aide']]) {
  $(id).addEventListener('change', (e) => {
    prefs[cle] = e.target.checked; stock.ecrire('ressac_prefs', prefs);
    regler(prefs.son, prefs.ambiance); if (prefs.ambiance) reveiller();
    sons.tape(); if (cle === 'vibre') vibrer(30);
  });
}
$('#b-intro').addEventListener('click', async () => { montrer('studio', false); $('#studio').classList.remove('cache'); await introStudio(); montrer('options', false); });

// ---------- Partie ----------
const P = {
  s: null, mode: 'ia', niveau: 'moyen', humain: CORAIL, hist: [], sel: -1, dests: new Map(),
  occupe: false, dernier: null, finie: false,
};
const plateau = $('#plateau');
let pions = new Array(N * N).fill(null);
let perlesEl = new Array(N * N).fill(null);
let casesEl = [];

function tourHumain() {
  if (!P.s || P.s.gagnant) return false;
  return P.mode === 'duel' || P.s.trait === P.humain;
}

function nouvelle(mode, niveau, humain) {
  P.s = nouvellePartie(); P.mode = mode; P.niveau = niveau; P.humain = humain;
  P.hist = []; P.sel = -1; P.dests = new Map(); P.occupe = false; P.dernier = null; P.finie = false;
  idDemande++;
  construirePlateau();
  montrer('partie');
  majTout();
  sauver();
  const premiere = !stock.lire('ressac_deja_joue', false);
  if (premiere) {
    stock.ecrire('ressac_deja_joue', true);
    ouvrirFenetre('conseil', `<h3>Bienvenue au Ressac</h3>
      <p>Encercle le <b>Capitaine</b> adverse (le pion à la conque) ou jette-le à la mer avec une <b>Vague</b>.</p>
      <p>Touche un de tes pions pour voir où il peut aller. Il peut sauter par-dessus les autres pions.</p>
      <p>Attention : au tour 10, puis au tour 20, la mer engloutit le bord du récif.</p>
      <button class="bouton principal" data-ferme>À l'abordage</button>
      <button class="bouton discret" data-regles>Lire toutes les règles</button>`);
  }
  if (!tourHumain()) jouerIA();
}

function reprendre() {
  const sv = stock.lire(CLE_PARTIE, null);
  const s = sv && etatValide(sv.etat);
  if (!s) { stock.effacer(CLE_PARTIE); majMenu(); return; }
  P.s = s; P.mode = sv.mode === 'duel' ? 'duel' : 'ia';
  P.niveau = NIVEAUX[sv.niveau] ? sv.niveau : 'moyen';
  P.humain = sv.humain === BRUME ? BRUME : CORAIL;
  P.hist = (Array.isArray(sv.hist) ? sv.hist : []).map(etatValide).filter(Boolean);
  P.sel = -1; P.dests = new Map(); P.occupe = false; P.dernier = sv.dernier || null; P.finie = false;
  idDemande++;
  construirePlateau();
  montrer('partie');
  majTout();
  if (!tourHumain()) jouerIA();
}

function sauver() {
  if (!P.s) return;
  if (P.s.gagnant) { stock.effacer(CLE_PARTIE); return; }
  stock.ecrire(CLE_PARTIE, {
    v: 1, etat: serialiser(P.s), mode: P.mode, niveau: P.niveau, humain: P.humain, dernier: P.dernier,
    hist: P.hist.slice(-40).map(serialiser),
  });
}

// ---------- Plateau : construction et dessin ----------
function poser(el, i) { el.style.setProperty('--r', lig(i)); el.style.setProperty('--c', col(i)); }

function construirePlateau() {
  plateau.innerHTML = '';
  casesEl = []; pions = new Array(N * N).fill(null); perlesEl = new Array(N * N).fill(null);
  for (let i = 0; i < N * N; i++) {
    const c = document.createElement('div');
    c.className = 'case' + (anneau(i) === 3 ? ' coeur' : '') + ((lig(i) + col(i)) % 2 ? ' a1' : '');
    poser(c, i);
    plateau.appendChild(c); casesEl.push(c);
  }
  synchroniser();
}

function creerPion(v) {
  const el = document.createElement('div');
  el.className = `pion c${camp(v)}` + (Math.abs(v) === 2 ? ' capitaine' : '');
  el.innerHTML = Math.abs(v) === 2 ? '<div class="jeton"><svg viewBox="0 0 24 24"><use href="#i-conque"/></svg></div>' : '<div class="jeton"></div>';
  el.dataset.v = v;
  return el;
}

// Met le DOM en accord avec l'état (sans animation).
function synchroniser() {
  const s = P.s;
  for (let i = 0; i < N * N; i++) {
    const v = s.cases[i];
    let el = pions[i];
    if (el && (!v || +el.dataset.v !== v)) { el.remove(); el = pions[i] = null; }
    if (v && !el) { el = pions[i] = creerPion(v); poser(el, i); plateau.appendChild(el); }
    if (el) poser(el, i);
    const p = perlesEl[i];
    if (s.perles[i] && !p) {
      const d = document.createElement('div'); d.className = 'perle'; d.innerHTML = '<svg viewBox="0 0 24 24"><use href="#i-perle"/></svg>';
      poser(d, i); plateau.appendChild(d); perlesEl[i] = d;
    } else if (!s.perles[i] && p) { p.remove(); perlesEl[i] = null; }
  }
}

function dimensionner() {
  const zone = $('.plateau-zone');
  if (!zone || !zone.clientHeight) return;
  const dispo = Math.min(zone.clientWidth, zone.clientHeight) - 24;
  const cel = Math.max(30, Math.min(84, Math.floor(dispo / N)));
  plateau.style.setProperty('--cellule', cel + 'px');
}
window.addEventListener('resize', () => { if (ecranActuel === 'partie') dimensionner(); });

function majTout() {
  if (!P.s) return;
  const s = P.s;
  const reste = prochaineMaree(s);
  const alerte = reste <= 6;
  for (let i = 0; i < N * N; i++) {
    const c = casesEl[i];
    c.classList.toggle('eau', inonde(s, i));
    c.classList.toggle('menace', reste !== Infinity && anneau(i) === s.maree && reste <= 8);
    c.classList.toggle('dernier', !!P.dernier && (P.dernier.de === i || P.dernier.a === i));
  }
  // Capitaines en danger
  for (let i = 0; i < N * N; i++) {
    const el = pions[i]; if (!el) continue;
    const v = s.cases[i];
    el.classList.toggle('choisi', i === P.sel);
    let danger = false;
    if (Math.abs(v) === 2) danger = (anneau(i) === s.maree && reste <= 4) || ferme(s, i) >= 3;
    el.classList.toggle('danger', danger);
  }
  // Cibles
  $$('.cible').forEach((e) => e.remove());
  if (P.sel >= 0 && prefs.aide) {
    for (const [a, chemin] of P.dests) {
      const d = document.createElement('div');
      d.className = 'cible' + (chemin.length > 2 || Math.abs(lig(a) - lig(P.sel)) > 1 || Math.abs(col(a) - col(P.sel)) > 1 ? ' saut' : '');
      poser(d, a); plateau.appendChild(d);
    }
  }
  // Marée
  const m = $('#maree');
  m.classList.toggle('alerte', alerte);
  const tours = Math.ceil(reste / 2);
  if (reste === Infinity) {
    const fin = Math.ceil((FIN - s.coup) / 2);
    $('#maree-txt').textContent = `Dernière marée passée · fin dans ${fin} tour${fin > 1 ? 's' : ''}`;
    $('#maree-jauge').style.width = Math.min(100, ((s.coup - MAREES[MAREES.length - 1]) / (FIN - MAREES[MAREES.length - 1])) * 100) + '%';
  } else {
    const prec = s.maree === 0 ? 0 : MAREES[s.maree - 1];
    const prochaine = MAREES[s.maree];
    $('#maree-txt').textContent = tours <= 1 ? 'La marée monte à la fin de ce tour !' : `Marée ${s.maree + 1} dans ${tours} tours`;
    $('#maree-jauge').style.width = ((s.coup - prec) / (prochaine - prec)) * 100 + '%';
  }
  // Bandeaux
  const n = compter(s);
  const haut = P.mode === 'ia' && P.humain === BRUME ? CORAIL : BRUME;
  const bas = -haut;
  dessinerBandeau($('#bandeau-haut'), haut, n);
  dessinerBandeau($('#bandeau-bas'), bas, n);
  // Bouton Vague
  const bv = $('#b-vague');
  const qui = s.trait;
  const nb = s.tenues[qui === CORAIL ? 0 : 1];
  const possible = tourHumain() && !P.occupe && P.sel >= 0 && nb > 0 && vagueUtile(s, P.sel);
  bv.disabled = !possible;
  bv.classList.toggle('pret', possible);
  bv.querySelector('span').textContent = nb > 0 && tourHumain() ? `Vague (${nb})` : 'Vague';
  $('#b-annuler').disabled = P.occupe || P.hist.length === 0 || !!s.gagnant || (P.mode === 'ia' && !P.hist.some((h) => h.trait === P.humain));
  // Consigne
  $('#consigne').textContent = consigne(alerte, reste);
}

function ferme(s, i) {
  const side = camp(s.cases[i]);
  let n = 0;
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const r = lig(i) + dr, c = col(i) + dc;
    if (r < 0 || c < 0 || r >= N || c >= N) { n++; continue; }
    const j = idx(r, c);
    if (inonde(s, j) || s.cases[j] * side < 0) n++;
  }
  return n;
}

function consigne(alerte, reste) {
  const s = P.s;
  if (s.gagnant) return '';
  if (!tourHumain()) return 'Le Récif réfléchit…';
  const qui = P.mode === 'duel' ? `${NOMS[s.trait]} : ` : '';
  if (alerte && reste <= 4) return `${qui}la marée arrive, quitte le bord pointillé !`;
  if (P.sel < 0) return `${qui}touche un de tes pions.`;
  const nb = s.tenues[s.trait === CORAIL ? 0 : 1];
  if (nb > 0 && vagueUtile(s, P.sel)) return `${qui}choisis une case, ou lève une Vague.`;
  return `${qui}choisis une case marquée.`;
}

function dessinerBandeau(el, side, n) {
  const s = P.s;
  const nb = s.tenues[side === CORAIL ? 0 : 1];
  const pieces = n[side === CORAIL ? 0 : 1];
  let nom = NOMS[side];
  let sous = '';
  if (P.mode === 'ia') sous = side === P.humain ? 'Toi' : `Le Récif · ${NIVEAUX[P.niveau].nom}`;
  else sous = side === CORAIL ? 'Joueur 1' : 'Joueur 2';
  const reflechit = P.mode === 'ia' && side !== P.humain && s.trait === side && !s.gagnant;
  el.classList.toggle('trait', s.trait === side && !s.gagnant);
  el.innerHTML = `
    <svg class="pion-mini" viewBox="0 0 30 30"><circle cx="15" cy="15" r="12" fill="${side === CORAIL ? '#E8674A' : '#9FD3C7'}" stroke="#1E1B18" stroke-width="3"/><circle cx="15" cy="15" r="5" fill="none" stroke="rgba(30,27,24,.4)" stroke-width="2.5"/></svg>
    <div class="nom">${nom}<small>${sous}${reflechit ? ' <span class="pense"><i></i><i></i><i></i></span>' : ''}</small></div>
    <div class="compte" title="Pions"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="${side === CORAIL ? '#E8674A' : '#9FD3C7'}" stroke="#1E1B18" stroke-width="2.2"/></svg>${pieces}</div>
    <div class="compte" title="Perles"><svg viewBox="0 0 24 24"><use href="#i-perle"/></svg>${nb}</div>`;
}

// ---------- Saisie ----------
plateau.addEventListener('pointerdown', (e) => {
  if (!tourHumain() || P.occupe) return;
  const r = plateau.getBoundingClientRect();
  const cel = parseFloat(getComputedStyle(plateau).getPropertyValue('--cellule')) || 44;
  const x = e.clientX - r.left - 4 - 8, y = e.clientY - r.top - 4 - 8;
  const c = Math.floor(x / cel), l = Math.floor(y / cel);
  if (c < 0 || l < 0 || c >= N || l >= N) return;
  toucherCase(idx(l, c));
});

function toucherCase(i) {
  const s = P.s;
  const v = s.cases[i];
  if (v && camp(v) === s.trait) {
    if (P.sel === i) { P.sel = -1; P.dests = new Map(); }
    else { P.sel = i; P.dests = destinations(s, i); sons.choisir(); vibrer(8); }
    majTout();
    return;
  }
  if (P.sel >= 0 && P.dests.has(i)) {
    jouerCoup({ t: 'm', de: P.sel, a: i, chemin: P.dests.get(i) });
    return;
  }
  if (P.sel >= 0) sons.erreur();
  P.sel = -1; P.dests = new Map();
  majTout();
}

$('#b-vague').addEventListener('click', () => {
  if (!tourHumain() || P.occupe || P.sel < 0) return;
  jouerCoup({ t: 'v', de: P.sel });
});

$('#b-annuler').addEventListener('click', () => {
  if (P.occupe || !P.hist.length) return;
  idDemande++;
  let s = P.hist.pop();
  if (P.mode === 'ia') { while (s && s.trait !== P.humain && P.hist.length) s = P.hist.pop(); }
  if (!s) return;
  P.s = s; P.sel = -1; P.dests = new Map(); P.dernier = null;
  synchroniser(); majTout(); sauver();
});

// ---------- Jouer un coup avec animation ----------
async function jouerCoup(coup) {
  if (P.occupe) return;
  P.occupe = true;
  const avant = P.s;
  const { s, ev } = jouer(avant, coup);
  P.hist.push(cloner(avant));
  P.sel = -1; P.dests = new Map();
  $$('.cible').forEach((e) => e.remove());
  majTout();
  await animer(avant, coup, ev);
  P.s = verifierBlocage(s);
  P.dernier = coup.t === 'm' ? { de: coup.de, a: coup.a } : null;
  synchroniser();
  majTout();
  sauver();
  P.occupe = false;
  if (P.s.gagnant) { finDePartie(); return; }
  if (P.mode === 'duel' && P.s.coup % 2 === 0) annoncer(`Tour ${P.s.coup / 2 + 1}`, 900);
  if (!tourHumain()) jouerIA();
  else majTout();
}

async function animer(avant, coup, ev) {
  if (coup.t === 'm') {
    const el = pions[coup.de];
    pions[coup.de] = null;
    const ch = coup.chemin;
    for (let k = 1; k < ch.length; k++) {
      const saut = Math.abs(lig(ch[k]) - lig(ch[k - 1])) > 1 || Math.abs(col(ch[k]) - col(ch[k - 1])) > 1;
      if (el) { el.classList.remove('saute'); void el.offsetWidth; if (saut) el.classList.add('saute'); poser(el, ch[k]); }
      saut ? sons.saut() : sons.pose();
      await attendre(saut ? 230 : 190);
    }
    if (el) { el.classList.remove('saute'); pions[coup.a] = el; }
    if (ev.perle >= 0 && perlesEl[ev.perle]) {
      const p = perlesEl[ev.perle]; perlesEl[ev.perle] = null;
      p.classList.add('prise'); sons.perle(); annoncer('Perle trouvée', 900);
      setTimeout(() => p.remove(), 500);
    }
  } else {
    sons.vague(); vibrer([20, 40, 30]);
    gerbe(coup.de, 16, '#E9F6F2');
    annoncer('Vague !', 900);
    for (const [de, a] of ev.pousses) {
      const el = pions[de]; pions[de] = null;
      if (el) { poser(el, a); pions[a] = el; }
    }
    for (const i of ev.emportes) {
      const el = pions[i]; pions[i] = null;
      if (el) { const dr = lig(i) - lig(coup.de), dc = col(i) - col(coup.de); el.style.setProperty('--r', lig(i) + dr); el.style.setProperty('--c', col(i) + dc); el.classList.add('noye'); setTimeout(() => el.remove(), 750); }
      gerbe(i, 10, '#9FD3C7');
    }
    await attendre(420);
  }
  if (ev.captures.length) {
    sons.prise(); vibrer(35);
    plateau.classList.remove('tremble'); void plateau.offsetWidth; plateau.classList.add('tremble');
    for (const i of ev.captures) {
      const el = pions[i]; pions[i] = null;
      gerbe(i, 12, avant.cases[i] > 0 ? '#E8674A' : '#9FD3C7');
      if (el) { el.classList.add('pris'); setTimeout(() => el.remove(), 400); }
    }
    await attendre(380);
  }
  if (ev.maree) {
    await attendre(150);
    sons.maree(); vibrer([60, 80, 120]);
    annoncer('La marée monte !', 1400);
    const vg = document.createElement('div'); vg.className = 'vague-maree'; plateau.appendChild(vg);
    setTimeout(() => vg.remove(), 1100);
    const s2 = cloner(avant); s2.maree++;
    for (let i = 0; i < N * N; i++) if (inonde(s2, i)) casesEl[i].classList.add('eau');
    for (let i = 0; i < N * N; i++) {
      if (!inonde(s2, i)) continue;
      if (perlesEl[i]) { perlesEl[i].remove(); perlesEl[i] = null; }
    }
    for (const i of ev.noyes) {
      const el = pions[i]; pions[i] = null;
      if (el) { el.classList.add('noye'); setTimeout(() => el.remove(), 750); }
    }
    await attendre(900);
  }
}

function gerbe(i, n, couleur) {
  const cel = parseFloat(getComputedStyle(plateau).getPropertyValue('--cellule')) || 44;
  const x = col(i) * cel + cel / 2 + 8 - 4, y = lig(i) * cel + cel / 2 + 8 - 4;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let k = 0; k < n; k++) {
    const g = document.createElement('div');
    g.className = 'gerbe'; g.style.background = couleur; g.style.left = x + 'px'; g.style.top = y + 'px';
    plateau.appendChild(g);
    const a = (k / n) * Math.PI * 2 + Math.random() * 0.5, d = cel * (0.5 + Math.random() * 0.6);
    const anim = g.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d - cel * 0.3}px) scale(.3)`, opacity: 0 },
    ], { duration: 450 + Math.random() * 200, easing: 'cubic-bezier(.2,.7,.4,1)' });
    anim.onfinish = () => g.remove();
  }
}

let annonceTimer = 0;
function annoncer(txt, ms = 1200) {
  const a = $('#annonce');
  a.textContent = txt;
  a.classList.remove('vue'); void a.offsetWidth; a.classList.add('vue');
  a.style.animationDuration = ms + 'ms';
  clearTimeout(annonceTimer);
  annonceTimer = setTimeout(() => a.classList.remove('vue'), ms);
}

async function jouerIA() {
  if (P.occupe || !P.s || P.s.gagnant) return;
  P.occupe = true;
  majTout();
  const depart = performance.now();
  const etat = P.s;
  const { id, coup } = await demanderCoup(travailleur ? serialiser(etat) : etat, P.niveau)
    .then((r) => r, () => ({ id: -1, coup: null }));
  const passe = performance.now() - depart;
  if (passe < 550) await attendre(550 - passe);
  if (id !== idDemande || P.s !== etat || ecranActuel !== 'partie' && ecranActuel !== 'regles') { P.occupe = false; return; }
  P.occupe = false;
  let c = coup;
  const legaux = coupsLegaux(etat);
  if (!c || !legaux.some((x) => x.t === c.t && x.de === c.de && x.a === c.a)) c = legaux[0];
  if (!c) { P.s = verifierBlocage(cloner(etat)); finDePartie(); return; }
  if (c.t === 'm') c = legaux.find((x) => x.t === 'm' && x.de === c.de && x.a === c.a);
  await jouerCoup(c);
}

// ---------- Fin de partie ----------
const RAISONS = {
  capitaine: 'Le Capitaine a été encerclé.',
  vague: 'Une Vague a jeté le Capitaine à la mer.',
  maree: 'La marée a emporté un Capitaine resté sur le bord.',
  'maree-double': 'La marée a emporté les deux Capitaines.',
  bloque: 'Le camp vaincu ne pouvait plus bouger.',
};
function finDePartie() {
  if (P.finie) return;
  P.finie = true;
  const s = P.s;
  const g = s.gagnant;
  const n = compter(s);
  let titre, texte = RAISONS[s.raison] || '';
  if (s.raison === 'fin') texte = `Trente tours ont passé : ${n[0]} Corailleurs contre ${n[1]} Brumiers${n[0] === n[1] ? `, et ${s.tenues[0]} perles contre ${s.tenues[1]}` : ''}.`;
  let gagne = false;
  if (g === 2) titre = 'Égalité';
  else if (P.mode === 'duel') titre = `Les ${NOMS[g]} gagnent !`;
  else { gagne = g === P.humain; titre = gagne ? 'Victoire !' : 'Le Récif l\'emporte'; }
  if (P.mode === 'ia') {
    scores.parties++;
    if (gagne) scores[P.niveau]++;
    stock.ecrire('ressac_scores', scores);
  }
  (gagne || P.mode === 'duel') && g !== 2 ? sons.victoire() : sons.defaite();
  vibrer(gagne ? [40, 60, 40, 60, 80] : 80);
  stock.effacer(CLE_PARTIE);
  setTimeout(() => {
    const couleur = g === CORAIL ? '#E8674A' : g === BRUME ? '#9FD3C7' : '#EED9AE';
    ouvrirFenetre('fin', `
      <svg class="medaille" viewBox="0 0 84 84"><circle cx="42" cy="42" r="36" fill="${couleur}" stroke="#1E1B18" stroke-width="5"/><use href="#i-conque" x="18" y="18" width="48" height="48" color="#1E1B18"/></svg>
      <h3>${titre}</h3><p>${texte}</p>
      <button class="bouton principal" data-rejouer>Rejouer</button>
      <button class="bouton" data-menu>Menu</button>`);
  }, 500);
}

// ---------- Fenêtres ----------
let fenetreActuelle = null;
function ouvrirFenetre(nom, html) {
  fenetreActuelle = nom;
  $('#fenetre').innerHTML = html;
  $('#voile').classList.remove('cache');
  const b = $('#fenetre .bouton'); if (b) b.focus({ preventScroll: true });
}
function fermerFenetre() { $('#voile').classList.add('cache'); fenetreActuelle = null; }
function ouvrirPause() {
  if (P.occupe && tourHumain()) return;
  ouvrirFenetre('pause', `<h3>Pause</h3>
    <button class="bouton principal" data-ferme>Reprendre</button>
    <button class="bouton" data-recommencer>Recommencer</button>
    <button class="bouton" data-regles>Règles</button>
    <button class="bouton discret" data-menu>Quitter vers le menu</button>`);
}
$('#b-menu-partie').addEventListener('click', ouvrirPause);
$('#fenetre').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.hasAttribute('data-ferme')) fermerFenetre();
  else if (b.hasAttribute('data-menu')) { fermerFenetre(); idDemande++; P.occupe = false; montrer('menu', false); }
  else if (b.hasAttribute('data-rejouer') || b.hasAttribute('data-recommencer')) { fermerFenetre(); nouvelle(P.mode, P.niveau, P.humain); }
  else if (b.hasAttribute('data-regles')) { fermerFenetre(); construireRegles(); montrer('regles'); $('#regles').scrollTop = 0; }
});

// ---------- Règles illustrées ----------
function mini(spec) {
  const w = document.createElement('div');
  w.className = 'plateau mini';
  const maree = spec.maree || 0;
  for (let i = 0; i < N * N; i++) {
    const c = document.createElement('div');
    c.className = 'case' + (anneau(i) === 3 ? ' coeur' : '') + ((lig(i) + col(i)) % 2 ? ' a1' : '') + (anneau(i) < maree ? ' eau' : '') + ((spec.menace && anneau(i) === maree) ? ' menace' : '');
    poser(c, i); w.appendChild(c);
  }
  for (const p of spec.perles || []) {
    const d = document.createElement('div'); d.className = 'perle'; d.innerHTML = '<svg viewBox="0 0 24 24"><use href="#i-perle"/></svg>'; poser(d, p); w.appendChild(d);
  }
  for (const [i, v] of Object.entries(spec.pions || {})) { const e = creerPion(v); poser(e, +i); if (+i === spec.choisi) e.classList.add('choisi'); w.appendChild(e); }
  for (const i of spec.cibles || []) { const d = document.createElement('div'); d.className = 'cible'; poser(d, i); w.appendChild(d); }
  for (const i of spec.sauts || []) { const d = document.createElement('div'); d.className = 'cible saut'; poser(d, i); w.appendChild(d); }
  for (const i of spec.pris || []) { if (w.children) { const e = [...w.querySelectorAll('.pion')].find((x) => x.style.getPropertyValue('--r') == lig(i) && x.style.getPropertyValue('--c') == col(i)); if (e) e.classList.add('danger'); } }
  return w;
}
let reglesFaites = false;
function construireRegles() {
  if (reglesFaites) return;
  reglesFaites = true;
  const zone = $('#regles-contenu');
  const depart = nouvellePartie();
  const pionsDepart = {}; depart.cases.forEach((v, i) => { if (v) pionsDepart[i] = v; });
  const sections = [
    { t: 'Le but', h: `<p>Deux clans s'affrontent sur un récif de 7 cases sur 7. Chacun a <b>6 pêcheurs</b> et <b>1 Capitaine</b> (le pion à la conque). Les <b class="t-corail">Corailleurs</b> commencent.</p>
      <p>Tu gagnes si tu <b>encercles</b> le Capitaine adverse, si tu le <b>jettes à la mer</b>, ou si la marée l'emporte.</p>`,
      m: { pions: pionsDepart, perles: depart.perles.reduce((a, v, i) => (v ? a.concat(i) : a), []) }, l: 'La mise en place, avec les cinq perles.' },
    { t: 'Se déplacer', h: `<p>À ton tour, déplace <b>un</b> de tes pions :</p>
      <ul><li>d'une case, dans les <b>8 directions</b>, vers une case libre ;</li>
      <li>ou en <b>sautant</b> par-dessus un pion voisin (ami ou ennemi) vers la case libre juste derrière. Tu peux enchaîner les sauts.</li></ul>
      <p>Sauter ne prend rien : c'est un moyen de traverser vite.</p>`,
      m: { pions: { [idx(3, 3)]: 1, [idx(2, 3)]: -1, [idx(2, 1)]: 1 }, choisi: idx(3, 3), cibles: [idx(2, 2), idx(2, 4), idx(3, 2), idx(3, 4), idx(4, 2), idx(4, 3), idx(4, 4)], sauts: [idx(1, 3)] },
      l: 'Points sombres : un pas. Points verts : un saut.' },
    { t: 'Prendre en tenaille', h: `<p>Un pêcheur ennemi est <b>capturé</b> quand ton coup le coince entre la pièce que tu viens de jouer et une autre de tes pièces, sur une même ligne ou colonne (pas en diagonale).</p>
      <p>Une case <b>engloutie</b> par la mer compte comme une de tes pièces. Se placer soi-même entre deux ennemis ne fait rien.</p>`,
      m: { pions: { [idx(3, 1)]: 1, [idx(3, 2)]: -1, [idx(4, 4)]: 1 }, choisi: idx(4, 4), cibles: [idx(3, 3)], pris: [idx(3, 2)] },
      l: 'Le corail vient en face : le pêcheur brumier au milieu est pris.' },
    { t: 'Le Capitaine', h: `<p>Le Capitaine se déplace comme un pêcheur, mais ne se prend pas en tenaille. Pour le capturer, il faut <b>fermer ses 4 côtés</b> (haut, bas, gauche, droite) avec tes pièces, le bord du récif ou l'eau.</p>
      <p>Dans un coin, deux pièces suffisent ! Garde-le à l'abri.</p>`,
      m: { pions: { [idx(3, 3)]: -2, [idx(2, 3)]: 1, [idx(3, 2)]: 1, [idx(4, 3)]: 1, [idx(5, 5)]: 1 }, choisi: idx(5, 5), cibles: [idx(3, 4)], pris: [idx(3, 3)] },
      l: 'Le dernier côté se ferme : la partie est gagnée.' },
    { t: 'Les perles et la Vague', h: `<p>Termine un coup sur une <b>perle</b> pour la ramasser. Chaque perle permet une <b>Vague</b>, une seule fois.</p>
      <p>Au lieu de bouger, choisis un de tes pions et touche <b>Vague</b> : chaque ennemi collé à lui (haut, bas, gauche, droite) recule d'une case. S'il est poussé hors du récif ou dans l'eau, <b>la mer l'emporte</b>, même un Capitaine !</p>`,
      m: { pions: { [idx(0, 2)]: -2, [idx(1, 2)]: 1, [idx(2, 3)]: -1, [idx(1, 1)]: -1 }, choisi: idx(1, 2), pris: [idx(0, 2)], perles: [idx(3, 3)] },
      l: 'Une Vague ici jette le Capitaine brumier à la mer.' },
    { t: 'La marée', h: `<p>À la fin du <b>tour 10</b>, la mer engloutit tout le bord du récif. À la fin du <b>tour 20</b>, l'anneau suivant disparaît aussi. Il ne reste alors que 3 cases sur 3.</p>
      <p>Tous les pions et les perles sur les cases englouties sont perdus. Les cases menacées clignotent en pointillés avant la marée.</p>`,
      m: { maree: 1, menace: true, pions: { [idx(2, 2)]: 1, [idx(4, 4)]: -1, [idx(3, 3)]: -2, [idx(1, 3)]: 2 } },
      l: 'Après la première marée : l\'anneau pointillé sera le prochain.' },
    { t: 'Fin de la partie', h: `<ul><li>Capitaine adverse encerclé, jeté à la mer ou noyé : <b>victoire</b>.</li>
      <li>Un camp qui ne peut plus bouger <b>perd</b>.</li>
      <li>Après 30 tours, le camp qui a le plus de pions gagne. En cas d'égalité, celui qui garde le plus de perles. Sinon, c'est un match nul.</li></ul>
      <p class="citation">Conseil : la marée ne prévient que deux fois. Avance vers le centre avant elle.</p>` },
  ];
  sections.forEach((sec, n) => {
    const d = document.createElement('section');
    d.className = 'regle';
    d.innerHTML = `<h3><b>${n + 1}</b>${sec.t}</h3>${sec.h}`;
    if (sec.m) { d.appendChild(mini(sec.m)); const l = document.createElement('p'); l.className = 'mini-legende'; l.textContent = sec.l; d.appendChild(l); }
    zone.appendChild(d);
  });
}

// ---------- Démarrage ----------
(async () => {
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !location.hostname.endsWith('.local')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  await introStudio();
  await chargement();
})();
