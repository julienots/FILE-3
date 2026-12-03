// Nilo et les Sept Gouttes — démarrage, écrans et boucle de jeu.
import { THREE, creerMoteur, reglerTaille, R } from './gfx.js';
import { VERSION, PHY, POUVOIRS, POUVOIRS_SPECIAUX, TEMPS_NIVEAU, VIES_DEPART } from './config.js';
import { chargerPartie, sauverPartie, effacerPartie, partieVide, chargerOptions, sauverOptions } from './save.js';
import { jouerIntro } from './splash.js';
import { Son } from './audio.js';
import { Entrees } from './input.js';
import { MONDES, genererNiveau, idNiveau, indexGlobal } from './levels.js';
import { Niveau } from './niveau.js';
import { Joueur } from './joueur.js';
import { creerEntite, Objet } from './entites.js';
import { Carte, NOEUDS } from './carte.js';
import { MUSIQUE_MONDE } from './musique.js';
import { Evenements } from './evenements.js';
import { PostFX } from './postfx.js';

const $ = (id) => document.getElementById(id);
const tactileDispo = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
if (!tactileDispo) document.body.classList.add('souris');
addEventListener('touchstart', () => document.body.classList.remove('souris'), { passive: true });

// ---------------------------------------------------------------------
// État global
// ---------------------------------------------------------------------
const options = chargerOptions();
const qualiteDepart = () => (options.qualite !== 'auto' ? options.qualite : tactileDispo ? 'moyenne' : 'haute');
let qualite = qualiteDepart();
const son = new Son(options);
const entrees = new Entrees();
entrees.vibrer = options.vibrations;
entrees.brancherTactile($('tactile'));
const canvas = $('vue');
let rd;
try { rd = creerMoteur(canvas, qualite); } catch (e) {
  $('lore').textContent = 'Ton appareil ne peut pas afficher la 3D (WebGL indisponible).';
  throw e;
}
const carte = new Carte(rd, qualite);
const postfx = new PostFX(rd);
postfx.configurer(qualite);
const rendre = (scene, cam) => postfx.rendre(scene, cam);
let save = chargerPartie();
let etat = 'chargement';        // chargement | titre | carte | niveau
let pause = false;
let jeu = null;                 // session de niveau
let camActive = carte.cam;
document.documentElement.style.setProperty('--tb', options.tailleBoutons);
$('version').textContent = 'v' + VERSION;

function montrer(id, oui = true) { $(id).classList.toggle('cache', !oui); }
function toast(html, ms) { const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = html; $('toasts').appendChild(t); setTimeout(() => t.remove(), ms || 2600); }
function voile(noir) { $('voile').classList.toggle('noir', noir); }
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
function sauver() { if (save) sauverPartie(save); }

// Icône SVG d'un objet (réserve, cadeaux).
function iconeObjet(t) {
  const c = { grand: '#d8362e', feu: '#e0301e', glace: '#bfeaff', plume: '#fffbea', coque: '#8a4a23', ressort: '#9a6a3e', etoile: '#ffe46a', vie: '#7fd14a', eclair: '#ffd23a', comete: '#3a2e7a', dragon: '#fff2dc', foudre: '#9fc8ff', vortex: '#0a0612', helice: '#e8d0b0', boomerang: '#4fa84a', bulle: '#f0e0ff', aimant: '#a0703e' }[t] || '#ccc';
  const extra = {
    feu: '<path d="M-2 -12 q8 4 2 10" stroke="#3f8a3a" stroke-width="3" fill="none"/>',
    glace: '<path d="M0 -10 L0 10 M-9 -5 L9 5 M-9 5 L9 -5" stroke="#5fb8e8" stroke-width="2.5"/>',
    plume: '<g stroke="#c9b98a" stroke-width="1.5">' + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<line x1="0" y1="0" x2="${Math.cos(i * 0.785) * 10}" y2="${Math.sin(i * 0.785) * 10}"/>`).join('') + '</g>',
    coque: '<ellipse cy="6" rx="8" ry="3" fill="#e8d0a0"/>',
    ressort: '<path d="M-6 8 h12 M-6 11 h12" stroke="#d8b46a" stroke-width="2.5"/>',
    etoile: '<circle cx="-3" cy="-1" r="1.6" fill="#3A2E45"/><circle cx="3" cy="-1" r="1.6" fill="#3A2E45"/>',
    grand: '<circle cx="3" cy="-4" r="2.5" fill="#fff"/><ellipse cx="4" cy="-12" rx="4" ry="2" fill="#5DBB63"/>',
    comete: '<circle r="5" fill="#fff2c0"/><path d="M-9 2 Q-4 -10 -2 -2 M9 2 Q4 -10 2 -2" stroke="#ff8a3a" stroke-width="3" fill="none"/><circle r="8" fill="none" stroke="#5ad8ff" stroke-width="1.5"/>',
    dragon: '<circle cx="4" cy="-3" r="2.2" fill="#e0502a"/><circle cx="-4" cy="3" r="2" fill="#e0502a"/><path d="M-6 -1 q6 4 12 0" stroke="#ff7a20" stroke-width="2" fill="none"/>',
    foudre: '<path d="M2 -9 L-5 1 L0 1 L-3 9 L5 -2 L0 -2Z" fill="#ffffff" stroke="#3A2E45" stroke-width="1.5"/>',
    vortex: '<ellipse rx="9" ry="3.5" fill="none" stroke="#b06aff" stroke-width="2.5"/><circle r="3.5" fill="#000"/>',
    eclair: '<path d="M2 -8 L-4 1 L0 1 L-2 8 L5 -2 L1 -2Z" fill="#fff6c0" stroke="#3A2E45" stroke-width="1.5"/>',
    helice: '<ellipse cx="-5" cy="-2" rx="5" ry="2" fill="#c9503a"/><ellipse cx="5" cy="-2" rx="5" ry="2" fill="#c9503a"/><circle r="2" fill="#8a5a33"/>',
    boomerang: '<path d="M-6 4 Q0 -10 6 4 Q0 -3 -6 4Z" fill="#3f8a3a"/>',
    bulle: '<circle cx="-3" cy="-4" r="2.5" fill="#fff"/><circle r="10" fill="none" stroke="#c98ae0" stroke-width="1.5"/>',
    aimant: '<path d="M-5 -6 V1 A5 5 0 0 0 5 1 V-6" stroke="#c93f3f" stroke-width="3.5" fill="none"/>',
  }[t] || '';
  return `<svg viewBox="-14 -15 28 30"><circle r="10" fill="${c}" stroke="#3A2E45" stroke-width="3"/>${extra}</svg>`;
}

// ---------------------------------------------------------------------
// Taille, orientation, visibilité
// ---------------------------------------------------------------------
function redim() {
  reglerTaille(rd, camActive, qualite);
  postfx.redim();
  carte.cam.aspect = innerWidth / innerHeight; carte.cam.updateProjectionMatrix();
  if (jeu) { jeu.niv.cam.aspect = innerWidth / innerHeight; jeu.niv.cam.updateProjectionMatrix(); }
  const portrait = tactileDispo && innerHeight > innerWidth * 1.05;
  montrer('tourner', portrait && etat !== 'chargement');
  if (portrait && etat === 'niveau' && !pause) ouvrirPause();
}
addEventListener('resize', redim);
addEventListener('orientationchange', () => setTimeout(redim, 200));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { son.suspendre(); if (etat === 'niveau' && !pause) ouvrirPause(); entrees.vider(); }
  else son.reprendre();
});
redim();

// ---------------------------------------------------------------------
// Chargement
// ---------------------------------------------------------------------
const LORE = [
  'Les mondes de Nilo sont nés d’une goutte d’Essence tombée de la Veilleuse.',
  'Sept petites Gouttes y font pousser toute chose, des racines jusqu’aux nuages.',
  'Le Roi Rouille, une vieille machine qui a peur de grandir, les a volées.',
  'Sans elles, les feuilles se changent lentement en ferraille.',
  'Nilo, petit aviateur du verger, a ciré ses lunettes et noué son écharpe.',
  'Chaque monde cache trois gouttes. Les trouver toutes demande de l’audace.',
];
async function demarrer() {
  son.prechauffer(['titre', 'carte']);
  await jouerIntro();
  let li = 0; $('lore').textContent = LORE[0];
  const tLore = setInterval(() => { li = (li + 1) % LORE.length; $('lore').textContent = LORE[li]; }, 2200);
  const prog = (p) => { $('barre-remplissage').style.width = p + '%'; };
  prog(8); await attendre(60);
  try { await document.fonts.ready; } catch (e) { /* rien */ }
  prog(25); await attendre(30);
  carte.charger(save ? save.monde : 0, save || partieVide());
  prog(55); await attendre(30);
  rd.compile(carte.scene, carte.cam);
  rd.render(carte.scene, carte.cam);
  prog(75); await attendre(30);
  // Pré-construit un niveau pour compiler les matériaux à l'avance.
  const essai = new Niveau(genererNiveau(0, 0), rd, qualite);
  rd.compile(essai.scene, essai.cam); essai.dispose();
  prog(100);
  clearInterval(tLore);
  $('lore').textContent = LORE[0];
  montrer('btn-jouer');
  $('btn-jouer').focus();
  await new Promise((r) => {
    const go = () => { removeEventListener('keydown', go); r(); };
    $('btn-jouer').addEventListener('click', go, { once: true });
    addEventListener('keydown', go);
  });
  son.init();
  son.jouer('clic');
  montrer('chargement', false);
  allerTitre();
}

// ---------------------------------------------------------------------
// Titre
// ---------------------------------------------------------------------
function allerTitre() {
  etat = 'titre'; pause = false;
  if (jeu) { jeu.niv.dispose(); jeu = null; }
  if (!carte.scene) carte.charger(save ? save.monde : 0, save || partieVide());
  camActive = carte.cam; redim();
  ['hud', 'hud-carte', 'p-pause', 'p-options', 'p-resultat'].forEach((i) => montrer(i, false));
  montrer('titre');
  $('btn-continuer').classList.toggle('cache', !save);
  $('btn-nouvelle').className = save ? 'bouton b-creme' : 'bouton b-abri';
  son.musique('titre');
}
$('btn-continuer').onclick = () => { son.jouer('clic'); allerCarte(save.monde); };
$('btn-nouvelle').onclick = () => {
  son.jouer('clic');
  const lancer = () => { effacerPartie(); save = partieVide(); sauver(); allerCarte(0); };
  if (save && Object.keys(save.niveaux).length) confirmer('Nouvelle partie', 'Ta progression actuelle sera effacée.', lancer); else lancer();
};
$('btn-aide').onclick = () => { son.jouer('clic'); montrer('p-aide'); };
$('btn-fermer-aide').onclick = () => { son.jouer('clic'); montrer('p-aide', false); };

let retourOptions = null;
function ouvrirOptions(retour) {
  retourOptions = retour;
  $('o-musique').value = options.volMusique; $('o-effets').value = options.volEffets; $('o-muet').checked = options.muet;
  $('o-qualite').value = options.qualite; $('o-vibrations').checked = options.vibrations; $('o-taille').value = String(options.tailleBoutons);
  montrer('p-options');
}
$('btn-options-titre').onclick = () => { son.jouer('clic'); ouvrirOptions(null); };
$('o-musique').oninput = (e) => { options.volMusique = +e.target.value; son.appliquerVolumes(); sauverOptions(options); };
$('o-effets').oninput = (e) => { options.volEffets = +e.target.value; son.appliquerVolumes(); son.jouer('graine'); sauverOptions(options); };
$('o-muet').onchange = (e) => { options.muet = e.target.checked; son.appliquerVolumes(); sauverOptions(options); };
$('o-vibrations').onchange = (e) => { options.vibrations = e.target.checked; entrees.vibrer = options.vibrations; sauverOptions(options); };
$('o-taille').onchange = (e) => { options.tailleBoutons = +e.target.value; document.documentElement.style.setProperty('--tb', options.tailleBoutons); sauverOptions(options); };
$('o-qualite').onchange = (e) => { options.qualite = e.target.value; sauverOptions(options); appliquerQualite(qualiteDepart()); };
$('btn-fermer-options').onclick = () => { son.jouer('clic'); montrer('p-options', false); if (retourOptions) retourOptions(); };
$('btn-effacer').onclick = () => confirmer('Effacer la sauvegarde', 'Tous les niveaux, gouttes et vies seront remis à zéro.', () => { effacerPartie(); save = null; montrer('p-options', false); allerTitre(); });

function confirmer(titre, texte, oui) {
  $('conf-titre').textContent = titre; $('conf-texte').textContent = texte; montrer('p-confirmer');
  $('conf-oui').onclick = () => { son.jouer('clic'); montrer('p-confirmer', false); oui(); };
  $('conf-non').onclick = () => { son.jouer('clic'); montrer('p-confirmer', false); };
}

function appliquerQualite(q) {
  qualite = q; carte.qualite = q; postfx.configurer(q);
  if (jeu) jeu.niv.amb.soleil.castShadow = q !== 'basse';
  if (carte.amb) carte.amb.soleil.castShadow = q !== 'basse';
  redim();
}

// ---------------------------------------------------------------------
// Carte du monde
// ---------------------------------------------------------------------
function totalGouttes() { let t = 0; for (const r of Object.values(save.niveaux)) t += (r.gouttes || []).filter(Boolean).length; return t; }
function mondeDebloque(m) { return m === 0 || save.debloque > indexGlobal(m, 0); }

function allerCarte(m, noeud) {
  if (!save) save = partieVide();
  etat = 'carte'; pause = false;
  if (jeu) { jeu.niv.dispose(); jeu = null; }
  save.monde = m; if (noeud != null) save.noeud = noeud;
  carte.charger(m, save);
  camActive = carte.cam; redim();
  ['titre', 'hud', 'p-pause', 'p-resultat', 'p-gameover', 'carton', 'p-fin'].forEach((i) => montrer(i, false));
  montrer('hud-carte');
  const th = MONDES[m];
  son.musique('carte');
  son.prechauffer([MUSIQUE_MONDE[m]]);
  majHudCarte();
  sauver();
  voile(false);
}

function majHudCarte() {
  const m = carte.m;
  $('carte-monde').textContent = `Monde ${m + 1} · ${MONDES[m].nom}`;
  $('carte-vies').textContent = save.vies; $('carte-graines').textContent = save.graines; $('carte-gouttes').textContent = totalGouttes() + ' / 105';
  $('carte-reserve').innerHTML = save.reserve ? iconeObjet(save.reserve) : ''; $('carte-reserve').classList.toggle('plein', !!save.reserve);
  const box = $('mondes'); box.innerHTML = '';
  MONDES.forEach((w, i) => {
    const b = document.createElement('button'); b.textContent = i + 1; b.disabled = !mondeDebloque(i); b.className = i === m ? 'actuel' : '';
    b.setAttribute('aria-label', 'Monde ' + (i + 1) + ' : ' + w.nom);
    b.onclick = () => { if (i !== m) { son.jouer('clic'); allerCarte(i, 0); } }; box.appendChild(b);
  });
  const nd = carte.noeudCourant(), e = carte.etatNoeud(carte.idx);
  let nom = '', info = '';
  if (nd.type === 'maison') { nom = 'Maison-Champi'; info = e === 'ouvert' ? 'Un cadeau t’attend pour ta réserve.' : 'Revient après ton prochain niveau.'; }
  else {
    const r = save.niveaux[idNiveau(m, nd.n)] || {};
    nom = (nd.type === 'fort' ? 'Forteresse · ' : `${m + 1}-${nd.n + 1} · `) + MONDES[m].niveaux[nd.n];
    info = [0, 1, 2].map((k) => `<svg width="15" height="18"><use href="#i-goutte${r.gouttes && r.gouttes[k] ? '' : '-vide'}"/></svg>`).join('') + (r.record ? ` · Record ${formatTemps(r.record)}` : e === 'ouvert' ? ' · Nouveau' : '');
  }
  $('cartel-nom').textContent = nom; $('cartel-info').innerHTML = info;
  $('btn-entrer').disabled = e === 'ferme' || (nd.type === 'maison' && e !== 'ouvert');
  $('carte-g').disabled = carte.idx === 0 && m === 0;
  $('carte-d').disabled = !(carte.peutAller(carte.idx + 1) || (carte.idx === NOEUDS.length - 1 && m < 6 && mondeDebloque(m + 1)));
}

function carteBouger(d) {
  if (carte.marche) return;
  const m = carte.m, i = carte.idx + d;
  if (i < 0) { if (m > 0) { son.jouer('clic'); allerCarte(m - 1, NOEUDS.length - 1); } return; }
  if (i >= NOEUDS.length) { if (m < 6 && mondeDebloque(m + 1)) { son.jouer('clic'); allerCarte(m + 1, 0); } else son.jouer('refus'); return; }
  if (carte.aller(i)) son.jouer('pas'); else son.jouer('refus');
}
function carteEntrer() {
  if (carte.marche) return;
  const nd = carte.noeudCourant(), e = carte.etatNoeud(carte.idx);
  if (e === 'ferme') { son.jouer('refus'); return; }
  if (nd.type === 'maison') { if (e === 'ouvert') ouvrirMaison(); else son.jouer('refus'); return; }
  save.noeud = carte.idx; sauver();
  lancerNiveau(carte.m, nd.n);
}
$('carte-g').onclick = () => carteBouger(-1);
$('carte-d').onclick = () => carteBouger(1);
$('btn-entrer').onclick = () => { son.jouer('clic'); carteEntrer(); };
$('btn-menu-carte').onclick = () => { son.jouer('pause'); ouvrirPause(); };
canvas.addEventListener('click', (e) => {
  if (etat !== 'carte' || pause) return;
  const i = carte.clic(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  if (i < 0) return;
  if (i === carte.idx) carteEntrer();
  else if (carte.aller(i)) son.jouer('pas'); else son.jouer('refus');
});

function ouvrirMaison() {
  const pool = ['grand', ...POUVOIRS_SPECIAUX, 'etoile', 'comete'];
  const choix = []; while (choix.length < 3) { const p = pool[Math.floor(Math.random() * pool.length)]; if (!choix.includes(p)) choix.push(p); }
  const box = $('cadeaux'); box.innerHTML = '';
  for (const p of choix) {
    const b = document.createElement('button'); b.className = 'cadeau';
    const nom = p === 'etoile' ? 'Pollen Étoile' : POUVOIRS[p].nom + (POUVOIRS[p].legendaire ? ' (légendaire)' : ''), desc = p === 'etoile' ? 'Invincible pendant 10 secondes.' : POUVOIRS[p].desc;
    b.innerHTML = iconeObjet(p) + `<b>${nom}</b><span>${desc}</span>`;
    b.onclick = () => { son.jouer('pouvoir'); save.reserve = p; save.maisons[carte.m] = true; sauver(); montrer('p-maison', false); carte.colorerNoeuds(); majHudCarte(); toast(`<b>${nom}</b> rangé dans ta réserve`); };
    box.appendChild(b);
  }
  montrer('p-maison');
}
$('btn-maison-fermer').onclick = () => { son.jouer('clic'); montrer('p-maison', false); };

// ---------------------------------------------------------------------
// Niveau
// ---------------------------------------------------------------------
function musiqueNiveau() {
  if (!jeu) return;
  const d = jeu.niv.data, th = d.monde;
  if (jeu.j && jeu.j.etoile > 0) return son.musique('etoile');
  if (jeu.boss) return son.musique('boss');
  if (d.fort) return son.musique('forteresse');
  if (d.eau) return son.musique('eau');
  son.musique(MUSIQUE_MONDE[d.m]);
}

async function lancerNiveau(m, n, depuisCp) {
  if (etat === 'transition') return;
  etat = 'transition'; montrer('carton', false);
  voile(true); await attendre(350);
  if (jeu) jeu.niv.dispose();
  const data = genererNiveau(m, n);
  const niv = new Niveau(data, rd, qualite);
  niv.amb.soleil.castShadow = qualite !== 'basse';
  for (const [c, x, y] of niv.aFaire) { const e = creerEntite(niv, c, x, y); if (e) niv.entites.push(e); }
  const j = new Joueur(niv, entrees, save.pouvoir || 'petit');
  const cp = depuisCp && jeu && jeu.cp && jeu.id === data.id ? jeu.cp : null;
  const gouttesGardees = depuisCp && jeu && jeu.id === data.id ? jeu.gouttes.slice() : [false, false, false];
  jeu = { id: data.id, m, n, niv, j, temps: TEMPS_NIVEAU, cp, gouttes: gouttesGardees, grainesNiveau: 0, fin: null, mortT: -1, boss: false, vent: 0, ventT: 0, alerte: false, acc: 0 };
  // Les gouttes déjà prises avant le drapeau restent prises.
  niv.gouttes.forEach((g) => { if (jeu.gouttes[g.i]) { g.prise = true; g.mesh.visible = false; } });
  jeu.evenements = new Evenements(niv, j);
  if (cp) { j.placer(cp.x, cp.y); niv.entites.forEach((e) => { if (e.x < cp.x + 1 && e.pris === false && e.contact) { e.pris = true; } }); }
  else j.placer(2.5, 2);
  niv.majCamera(0, j, true);
  camActive = niv.cam; redim();
  etat = 'niveau'; pause = false;
  ['hud-carte', 'titre', 'p-pause', 'p-resultat'].forEach((i) => montrer(i, false));
  montrer('hud'); montrer('boss-barre', false);
  majHud();
  entrees.vider();
  $('carton-monde').textContent = data.fort ? `MONDE ${m + 1} · FORTERESSE` : `MONDE ${m + 1}-${n + 1}`;
  $('carton-nom').textContent = data.nom;
  $('carton-vies').innerHTML = `<svg width="22" height="24"><use href="#i-nilo"/></svg> × ${save.vies}`;
  montrer('carton');
  jeu.gel = 1.4;
  musiqueNiveau();
  son.prechauffer(data.fort ? ['etoile', 'boss'] : ['etoile']);
  voile(false);
  $('btn-action').style.visibility = ['feu', 'glace', 'coque', 'ressort'].includes(j.pouvoir) ? 'visible' : 'visible';
  if (m === 0 && n === 0 && !save.niveaux['0-0']) setTimeout(() => toast(tactileDispo ? 'Garde une flèche pour courir. Le gros bouton vert fait sauter.' : 'Flèches pour marcher, Maj pour courir, Espace pour sauter.', 4200), 2200);
}

function majHud() {
  if (!jeu) return;
  $('hud-vies').textContent = save.vies;
  $('hud-graines').textContent = save.graines;
  $('hud-gouttes').innerHTML = jeu.gouttes.map((g) => `<svg width="17" height="20"><use href="#i-goutte${g ? '' : '-vide'}"/></svg>`).join('');
  $('hud-temps').textContent = Math.max(0, Math.ceil(jeu.temps));
  $('hud-temps-p').classList.toggle('urgent', jeu.temps < 60);
  $('hud-reserve').innerHTML = save.reserve ? iconeObjet(save.reserve) : '';
  $('hud-reserve').classList.toggle('plein', !!save.reserve);
  const p = jeu.j.pouvoir;
  $('btn-action').textContent = { feu: 'FEU', glace: 'GLACE', coque: 'ROULER', ressort: 'CHARGE', plume: 'COURIR', grand: 'COURIR', petit: 'COURIR', eclair: 'ÉCLAIR', comete: 'COMÈTE', dragon: 'SOUFFLE', foudre: 'FOUDRE', vortex: 'VIDE', helice: 'HÉLICE', boomerang: 'FEUILLE', bulle: 'BULLE', aimant: 'AIMANT' }[p] || 'COURIR';
}

function utiliserReserve() {
  if (!jeu || !save.reserve || jeu.j.mort || jeu.fin) return;
  const r = save.reserve; save.reserve = null;
  const ob = new Objet(jeu.niv, jeu.j.x, jeu.niv.camPos.y + 5, r, false);
  ob.mobile = true; ob.dir = 0; jeu.niv.entites.push(ob);
  son.jouer('sort'); majHud();
}
$('hud-reserve').addEventListener('pointerdown', (e) => { e.preventDefault(); utiliserReserve(); });

function gagnerGraines(n, x, y) {
  save.graines += n; jeu && (jeu.grainesNiveau += n);
  while (save.graines >= 100) { save.graines -= 100; save.vies = Math.min(99, save.vies + 1); son.jouer('vie'); toast('<b>+1 vie</b> (100 graines)'); }
}

function traiterEvenements() {
  const n = jeu.niv, j = jeu.j;
  for (const ev of n.evts) {
    switch (ev[0]) {
      case 'son': son.jouer(ev[1]); break;
      case 'graine':
        gagnerGraines(1); son.jouer('graine'); n.etincelles(ev[1], ev[2], '#ffd84a', ev[3] ? 8 : 4);
        if (ev[3]) n.particule(ev[1], ev[2] + 0.5, 0.3, 0, 9, '#F7C948', 0.5, 2.5, 26, 0.6);
        break;
      case 'goutte': jeu.gouttes[ev[1]] = true; son.jouer('goutte'); toast(`<b>Goutte ${jeu.gouttes.filter(Boolean).length} / 3</b>`); break;
      case 'sortie': {
        let c = ev[1];
        if (c === 'graine') { gagnerGraines(1); son.jouer('graine'); n.particule(ev[2], ev[3] + 0.3, 0.3, 0, 12, '#F7C948', 0.45, 2.6, 30, 0.6); n.etincelles(ev[2], ev[3] + 1.5); break; }
        if (c === 'pouvoir') {
          if (j.pouvoir === 'petit') c = 'grand';
          else { const autres = POUVOIRS_SPECIAUX; const h = Math.abs(Math.sin(ev[2] * 12.9898 + jeu.m * 78.233)); c = h < 0.6 ? n.data.pouvoir : autres[Math.floor(h * 97) % autres.length]; }
        }
        n.entites.push(new Objet(n, ev[2], ev[3], c, true)); son.jouer('sort');
        break;
      }
      case 'pouvoir': if (ev[1] === 'comete') { son.jouer('legendaire'); n.secousse = 0.3; toast('<b>POUVOIR LÉGENDAIRE</b>', 3000); }
        if (POUVOIRS[ev[1]] && POUVOIRS[ev[1]].niveau === 2) toast(`<b>${POUVOIRS[ev[1]].nom}</b><br>${POUVOIRS[ev[1]].desc}`, 3600); majHud(); break;
      case 'reserve': if (!save.reserve) { save.reserve = ev[1]; toast('Rangé dans ta réserve'); } else gagnerGraines(5); majHud(); break;
      case 'vie': save.vies = Math.min(99, save.vies + 1); son.jouer('vie'); toast('<b>+1 vie</b>'); majHud(); break;
      case 'etoile': son.jouer('pouvoir'); musiqueNiveau(); jeu.etoileOn = true; break;
      case 'checkpoint': jeu.cp = { x: ev[1], y: ev[2] }; son.jouer('drapeau'); toast('Drapeau de mi-parcours'); break;
      case 'ennemi': break;
      case 'mort': son.arreterMusique(); son.jouer('mort'); jeu.mortT = 0; break;
      case 'boss': $('boss-pv').style.width = Math.max(0, ev[1] * 100) + '%'; break;
      case 'bossVaincu': son.arreterMusique(); son.jouer('fin'); montrer('boss-barre', false); n.secousse = 0.6; break;
      case 'goutteRoyale': son.jouer('goutte'); finirNiveau(true); break;
      case 'evenement': son.jouer('evenement'); toast(`<b>ÉVÉNEMENT</b><br>${ev[2]}`, 3200); n.secousse = 0.15; break;
      case 'evenementFin': toast('Événement terminé'); break;
    }
  }
  n.evts.length = 0;
}

function pasPhysique(dt) {
  const n = jeu.niv, j = jeu.j;
  // Plates-formes d'abord, pour que Nilo soit porté correctement.
  for (const e of n.entites) if (!e.mort && e.dx !== undefined && !e.ennemi) e.update(dt, j);
  j.update(dt);
  for (const e of n.entites) {
    if (e.mort || (e.dx !== undefined && !e.ennemi)) continue;
    if (!e.actif && Math.abs(e.x - n.camPos.x) < 19) e.actif = true;
    if (e.actif) e.update(dt, j);
  }
  if (!j.mort && !j.auto) {
    for (const e of n.entites) {
      if (e.mort || !e.actif) continue;
      if (e.toucheJoueur) { if (e.toucheJoueur(j)) j.blesser(); continue; }
      if (e.contact && n.chevauche(j, e.x, e.y, e.w, e.h)) e.contact(j);
      if (j.mort) break;
    }
  }
  entrees.appuis = {};
}

function majNiveau(dt) {
  const n = jeu.niv, j = jeu.j;
  if (jeu.gel > 0) { jeu.gel -= dt; if (jeu.gel <= 0) montrer('carton', false); n.majVisuel(dt, j); n.majCamera(dt, j); j.majVisuel(dt, 0); return; }
  if (entrees.appuye('pause')) { ouvrirPause(); return; }
  if (entrees.appuye('reserve')) utiliserReserve();

  // Vent du Ciel des Ruches
  if (n.data.vent) {
    jeu.ventT += dt; const cycle = jeu.ventT % 8;
    const dirV = Math.floor(jeu.ventT / 8) % 2 ? -1 : 1;
    n.ventForce = (cycle > 5 ? dirV * 9 : 0) + (n.ventEvenement || 0);
    if (n.ventForce && Math.random() < dt * 30) n.particule(n.camPos.x - dirV * 14, n.camPos.y + R(-5, 6), R(-2, 2), dirV * R(12, 18), R(-1, 1), R(0, 1) < 0.5 ? '#f2c14e' : '#fffbea', 1.6, 0.5, 0);
  } else n.ventForce = n.ventEvenement || 0;

  // Physique à pas fixe
  jeu.acc += dt;
  let pas = 0;
  while (jeu.acc >= PHY.pas && pas < 8) { pasPhysique(PHY.pas); jeu.acc -= PHY.pas; pas++; }
  if (pas === 8) jeu.acc = 0;
  if (jeu.evenements) jeu.evenements.update(dt);
  traiterEvenements();
  if (!jeu) return;

  // Fin de l'étoile
  if (jeu.etoileOn && j.etoile <= 0) { jeu.etoileOn = false; musiqueNiveau(); }

  // Arène du boss
  if (n.arene && !n.arene.fermee && j.x > n.arene.x0 + 4 && !j.mort) {
    n.arene.fermee = true; jeu.boss = true;
    for (let y = 2; y < 12; y++) { n.set(n.arene.x0, y, 2); const b = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1.2), new THREE.MeshStandardMaterial({ color: '#5a5560', roughness: 0.8 })); b.position.set(n.arene.x0 + 0.5, y + 0.5, 0); b.castShadow = true; n.scene.add(b); }
    n.secousse = 0.5; son.jouer('impact');
    $('boss-nom').textContent = jeu.m === 6 ? 'Roi Rouille' : `Rouillard de ${MONDES[jeu.m].nom}`; $('boss-pv').style.width = '100%';
    montrer('boss-barre'); musiqueNiveau();
  }

  // Mât-fleur de fin
  if (!jeu.fin && !n.data.fort && j.x >= n.finX + 0.2 && j.x < n.largeurJeu + 1 && !j.auto && !j.mort) {
    jeu.fin = { t: 0 };
    const hauteur = Math.max(0, Math.min(1, (j.y - 2) / 8));
    const bonus = Math.round(hauteur * 20) + (hauteur > 0.95 ? 10 : 0);
    gagnerGraines(bonus); if (hauteur > 0.95) { save.vies++; son.jouer('vie'); toast('<b>Sommet du mât : +1 vie</b>'); }
    else toast(`<b>+${bonus} graines</b>`);
    j.auto = { type: 'mat', etape: 0, t: 0, x: n.finX + 0.5 };
    son.arreterMusique(); son.jouer('drapeau'); setTimeout(() => son.jouer('fin'), 900);
  }
  if (jeu.fin) { jeu.fin.t += dt; if (jeu.fin.t > 4.2 && !jeu.fin.fait) { jeu.fin.fait = true; finirNiveau(false); return; } }

  // Chrono
  if (!j.mort && !jeu.fin && !(n.arene && n.arene.boss && n.arene.boss.vaincu)) {
    jeu.temps -= dt;
    if (jeu.temps < 100 && !jeu.alerte) { jeu.alerte = true; son.jouer('chrono'); son.vitesse = 1.18; toast('<b>Vite, le temps file !</b>'); }
    if (jeu.temps <= 0) { jeu.temps = 0; j.mourir(); }
  }

  // Mort
  if (jeu.mortT >= 0) { jeu.mortT += dt; if (jeu.mortT > 2.6) { perdreVie(); return; } }

  n.majVisuel(dt, j);
  if (!j.mort) n.majCamera(dt, j);
  if ((jeu.hudT = (jeu.hudT || 0) + dt) > 0.1) { jeu.hudT = 0; majHud(); }
  n.entites = n.entites.filter((e) => !e.mort);
}

function perdreVie() {
  son.vitesse = 1;
  save.vies--; save.pouvoir = 'petit';
  if (save.vies <= 0) {
    save.vies = VIES_DEPART; sauver();
    montrer('hud', false); montrer('p-gameover'); etat = 'gameover';
    son.musique('eau');
    return;
  }
  sauver();
  lancerNiveau(jeu.m, jeu.n, true);
}
$('btn-go-carte').onclick = () => { son.jouer('clic'); montrer('p-gameover', false); allerCarte(save.monde); };

function formatTemps(s) { const m = Math.floor(s / 60), r = Math.floor(s % 60); return `${m}:${String(r).padStart(2, '0')}`; }

function finirNiveau(boss) {
  if (!jeu || jeu.termine) return;
  jeu.termine = true; son.vitesse = 1;
  const { m, n, id } = jeu, duree = TEMPS_NIVEAU - jeu.temps;
  const r = save.niveaux[id] || { fini: false, gouttes: [false, false, false], record: 0 };
  const avant = r.gouttes.slice();
  r.gouttes = r.gouttes.map((g, i) => g || jeu.gouttes[i]);
  const nouveauRecord = !r.record || duree < r.record;
  if (nouveauRecord) r.record = Math.round(duree * 10) / 10;
  r.fini = true; save.niveaux[id] = r;
  save.debloque = Math.max(save.debloque, indexGlobal(m, n) + 2);
  save.pouvoir = jeu.j.pouvoir; save.maisons = {};
  sauver();
  const fini = m === 6 && n === 4;
  if (fini) save.fin = true;
  setTimeout(() => {
    montrer('hud', false); montrer('boss-barre', false);
    $('res-titre').textContent = boss ? (fini ? 'Le Roi Rouille est vaincu !' : 'Forteresse libérée') : 'Niveau terminé';
    $('res-gouttes').innerHTML = r.gouttes.map((g, i) => `<svg class="${g && !avant[i] ? 'pop' : ''}" style="animation-delay:${0.2 + i * 0.25}s"><use href="#i-goutte${g ? '' : '-vide'}"/></svg>`).join('');
    $('res-graines').textContent = '+' + jeu.grainesNiveau;
    $('res-temps').textContent = formatTemps(duree);
    $('res-record').textContent = formatTemps(r.record);
    montrer('res-nouveau', nouveauRecord && avant !== null && Object.keys(save.niveaux).length > 0);
    montrer('p-resultat'); etat = 'resultat';
    son.musique('carte');
    $('btn-res-continuer').focus();
    $('btn-res-continuer').onclick = () => {
      son.jouer('clic'); montrer('p-resultat', false);
      if (fini) return montrerFin();
      allerCarte(m, NOEUDS.findIndex((q) => q.n === n));
    };
  }, boss ? 600 : 200);
}

function montrerFin() {
  etat = 'fin'; montrer('p-fin');
  $('fin-stats').textContent = `Gouttes trouvées : ${totalGouttes()} sur 105.` + (totalGouttes() < 105 ? ' Il en reste à dénicher !' : ' Tu les as toutes, bravo !');
  son.musique('fin');
}
$('btn-fin').onclick = () => { son.jouer('clic'); montrer('p-fin', false); allerCarte(6, 5); };

// ---------------------------------------------------------------------
// Pause
// ---------------------------------------------------------------------
function ouvrirPause() {
  if (pause) return;
  pause = true; entrees.vider(); son.jouer('pause');
  const enNiveau = etat === 'niveau';
  montrer('btn-recommencer', enNiveau);
  $('btn-quitter').textContent = enNiveau ? 'Retour à la carte' : 'Retour au titre';
  $('pause-info').innerHTML = enNiveau ? `Monde ${jeu.m + 1} · ${jeu.niv.data.nom}<br>Pouvoir : ${jeu.j.pouvoir === 'petit' ? 'aucun' : POUVOIRS[jeu.j.pouvoir].nom}` : `${totalGouttes()} gouttes sur 105`;
  montrer('p-pause');
}
function fermerPause() { pause = false; montrer('p-pause', false); entrees.vider(); son.reprendre(); }
$('btn-pause').addEventListener('pointerdown', (e) => { e.preventDefault(); ouvrirPause(); });
$('btn-reprendre').onclick = () => { son.jouer('clic'); fermerPause(); };
$('btn-recommencer').onclick = () => { son.jouer('clic'); fermerPause(); son.vitesse = 1; save.pouvoir = jeu.j.pouvoir === 'petit' ? 'petit' : save.pouvoir; lancerNiveau(jeu.m, jeu.n); };
$('btn-quitter').onclick = () => {
  son.jouer('clic'); const enNiveau = etat === 'niveau'; fermerPause(); son.vitesse = 1;
  if (enNiveau) allerCarte(jeu.m); else allerTitre();
};
$('btn-options-pause').onclick = () => { son.jouer('clic'); montrer('p-pause', false); ouvrirOptions(() => montrer('p-pause')); };

// ---------------------------------------------------------------------
// Boucle principale
// ---------------------------------------------------------------------
let dernier = performance.now(), fpsT = 0, fpsN = 0, fpsBas = 0, resReduite = false;
function boucle(maintenant) {
  requestAnimationFrame(boucle);
  let dt = (maintenant - dernier) / 1000; dernier = maintenant;
  if (dt > 0.1) dt = 0.1;
  entrees.maj(dt);
  // Qualité automatique : si l'appareil peine, on baisse.
  fpsT += dt; fpsN++;
  if (fpsT > 2) { const fps = fpsN / fpsT; fpsT = 0; fpsN = 0; if (options.qualite === 'auto' && (etat === 'niveau' || etat === 'carte') && !pause) { if (fps < 40) fpsBas++; else fpsBas = 0; if (fpsBas >= 2 && qualite !== 'basse') { if (!resReduite) { resReduite = true; rd.setPixelRatio(rd.getPixelRatio() * 0.75); postfx.redim(); } else appliquerQualite(qualite === 'haute' ? 'moyenne' : 'basse'); fpsBas = 0; } } }
  try {
    if (etat === 'titre') { carte.update(dt, true); rendre(carte.scene, carte.cam); if (entrees.appuye('valider') || entrees.appuye('saut')) $(save ? 'btn-continuer' : 'btn-nouvelle').click(); }
    else if (etat === 'carte') {
      const maisonOuverte = !$('p-maison').classList.contains('cache');
      if (!pause && !maisonOuverte) {
        if (entrees.appuye('gauche')) carteBouger(-1);
        if (entrees.appuye('droite')) carteBouger(1);
        if (entrees.appuye('saut') || entrees.appuye('valider')) carteEntrer();
        if (entrees.appuye('pause')) ouvrirPause();
      } else if (pause && entrees.appuye('pause')) fermerPause();
      carte.update(dt, false);
      if (carte.arrive) { carte.arrive = false; save.noeud = carte.idx; majHudCarte(); }
      rendre(carte.scene, carte.cam);
    } else if (etat === 'niveau' && jeu) {
      if (!pause) majNiveau(dt);
      else if (entrees.appuye('pause')) fermerPause();
      if (jeu) rendre(jeu.niv.scene, jeu.niv.cam);
    } else if ((etat === 'resultat' || etat === 'gameover') && jeu) rendre(jeu.niv.scene, jeu.niv.cam);
    else if (etat === 'resultat' || etat === 'gameover' || etat === 'fin') { carte.scene && rendre(carte.scene, carte.cam); }
  } catch (err) {
    console.error(err);
  }
}
requestAnimationFrame(boucle);
demarrer();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
window.__nilo = { son, get jeu() { return jeu; }, get etat() { return etat; }, get save() { return save; }, lancerNiveau, allerCarte, carte, entrees };
