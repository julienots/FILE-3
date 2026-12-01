// Contre-Chute : boucle principale, états du jeu, interface.
import { Monde, DT, P } from './physique.js';
import { t, choisirLangue, langueAuto } from './textes.js';
import { charger, enregistrer, effacer, defaut, encoderFantome, decoderFantome } from './sauvegarde.js';
import { Audio } from './audio.js';
import { Entree } from './entree.js';

const $ = (id) => document.getElementById(id);
const H_STRATE = 75;
const ROMAINS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const sauvegarde = charger();
const R = sauvegarde.reglages;
choisirLangue(R.langue || langueAuto());
const audio = new Audio(R);

let NIVEAU = null, Rendu = null, rendu = null;
const etat = {
  ecran: 'intro', mode: null, monde: null, partie: null, pause: false, acc: 0, dernier: 0,
  visee: null, vitrine: null, finale: 0, pileRetour: [], fantome: null, fantomeCle: null, tempsAide: 0,
};

// ---------- utilitaires d'interface ----------
function traduire() { document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); }); }
function montrer(id) { $(id).classList.remove('cache'); }
function cacher(id) { $(id).classList.add('cache'); }
const fmtTemps = (s) => { s = Math.max(0, s); const m = Math.floor(s / 60), h = Math.floor(m / 60);
  const ss = String(Math.floor(s % 60)).padStart(2, '0'); return h ? `${h}:${String(m % 60).padStart(2, '0')}:${ss}` : `${m}:${ss}`; };
const fmtTempsPrecis = (s) => `${fmtTemps(s)}.${String(Math.floor((s % 1) * 10))}`;
const fmtM = (m) => `${Math.round(m)} m`;
function sauver() { enregistrer(sauvegarde); }
function clic() { audio.init(); audio.clic(); }
document.addEventListener('click', (e) => { if (e.target.closest('button')) clic(); }, true);

// ---------- 1. Intro Super Essence Studio ----------
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
async function intro() {
  const el = $('intro'), mot = $('intro-mot'), point = $('intro-point');
  const chargerImg = async (img, src) => { img.src = src; if (img.decode) await img.decode(); };
  try { await Promise.all([chargerImg(mot, 'assets/super-essence-mot.png'), chargerImg(point, 'assets/super-essence-point.png')]); }
  catch (e) { el.classList.add('cache'); return; }
  const reflet = $('intro-reflet');
  reflet.style.webkitMaskImage = reflet.style.maskImage = 'url(assets/super-essence-mot.png)';
  const reduit = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const passable = sauvegarde.introVue;
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  el.classList.add(reduit ? 'simple' : 'joue');
  let passe = false;
  const toucher = () => { if (passable) passe = true; };
  el.addEventListener('pointerdown', toucher);
  const fin = performance.now() + 2350;
  while (performance.now() < fin && !passe) await attendre(40);
  el.removeEventListener('pointerdown', toucher);
  el.classList.add('sortie'); await attendre(350); el.classList.add('cache');
  sauvegarde.introVue = true; sauver();
}

// ---------- 2. Chargement réel ----------
function progression(p) {
  const v = Math.round(Math.max(0, Math.min(100, p)));
  $('remplissage').style.width = v + '%'; $('pct').textContent = v + ' %';
  document.querySelector('.barre').setAttribute('aria-valuenow', v);
}
async function chargement() {
  montrer('chargement');
  const lore = t('lore'); let i = 0;
  $('lore').textContent = lore[0];
  const tourne = setInterval(() => { i = (i + 1) % lore.length; $('lore').style.opacity = 0;
    setTimeout(() => { $('lore').textContent = lore[i]; $('lore').style.opacity = 1; }, 400); }, 3200);
  progression(5);
  const [mRendu, mNiveau] = await Promise.all([
    import('./rendu.js').then((m) => { progression(45); return m; }),
    import('./niveau-data.js').then((m) => { progression(25); return m; }),
  ]);
  if (document.fonts) { try { await Promise.race([document.fonts.ready, attendre(1500)]); } catch (e) {} }
  progression(60);
  Rendu = mRendu.Rendu; NIVEAU = mNiveau.NIVEAU;
  await attendre(30);
  try {
    rendu = new Rendu($('jeu'), R);
  } catch (e) {
    $('lore').textContent = 'WebGL indisponible sur cet appareil.'; clearInterval(tourne); return false;
  }
  progression(72); await attendre(30);
  rendu.construire(NIVEAU, 'normal');
  rendu.perteContexte((perdu) => { $('contexte').classList.toggle('cache', !perdu); });
  progression(90); await attendre(30);
  preparerVitrine();
  rendu.dessiner(etat.vitrine, 0.016, { visee: null });
  progression(100);
  clearInterval(tourne);
  montrer('jouer');
  await new Promise((r) => $('jouer').addEventListener('click', r, { once: true }));
  audio.init();
  $('chargement').classList.add('sortie'); await attendre(450); cacher('chargement');
  return true;
}

function preparerVitrine() {
  const m = new Monde(NIVEAU, { mode: 'normal' });
  const p = sauvegarde.parties.normal;
  if (p) { m.placer(p.x, p.y); m.tick = p.tick || 0; } else m.placer(0, 0);
  etat.vitrine = m;
}

// ---------- 3. Menu titre ----------
function menuTitre() {
  etat.ecran = 'titre'; etat.mode = null; etat.monde = null;
  cacher('hud'); entree.actif = false;
  const p = sauvegarde.parties.normal;
  $('b-continuer').textContent = p ? `${t('continuer')} · ${fmtM(p.y)}` : t('commencer');
  $('b-nouvelle').classList.toggle('cache', !p);
  $('s-record').textContent = `${t('record')} ${fmtM(sauvegarde.records.normal)}`;
  $('s-chutes').textContent = `${sauvegarde.stats.chutes.toLocaleString()} ${t('chutesTot')}`;
  preparerVitrine();
  montrer('titre');
  audio.ambiance(Math.min(7, Math.floor(etat.vitrine.p.y / H_STRATE)), 0, false);
}

// ---------- 4. Partie ----------
function nouvellePartie(mode) {
  return { mode, x: 0, y: 0, tick: 0, temps: 0, chutes: 0, metres: 0, pire: 0, retours: {}, lanternes: [0], aides: false,
    strateMax: 0, entree: { i: 0, temps: 0, chutes: 0, tick: 0, valide: true }, suie: null, lances: 0, atterrissages: 0 };
}

function demarrer(mode, reprendre) {
  cacher('titre'); cacher('depart'); cacher('fin');
  etat.mode = mode;
  const modeMonde = mode === 'sans' ? 'sans' : 'normal';
  if (rendu.modeConstruit !== modeMonde) { reconstruire(modeMonde); }
  const m = new Monde(NIVEAU, { mode: modeMonde });
  let p;
  if (mode === 'jour') {
    p = nouvellePartie('jour');
    const sect = troncon();
    p.depart = sect.a; p.but = sect.c; p.lanternes = [sect.a.id];
    const [x, y] = posLanterne(sect.a);
    p.x = x; p.y = y; p.strateMax = sect.a.strate; p.entree.i = sect.a.strate; p.entree.valide = false;
    const j = sauvegarde.jour[cleJour()] || (sauvegarde.jour[cleJour()] = { meilleur: null, essais: 0 });
    j.essais++; sauver();
  } else {
    p = reprendre && sauvegarde.parties[mode] ? sauvegarde.parties[mode] : nouvellePartie(mode);
    if (reprendre) p.entree.valide = false;
    sauvegarde.parties[mode] = p;
  }
  m.tick = p.tick || 0;
  m.placer(p.x, p.y);
  if (p.suie != null) m.demarrerSuie(p.suie);
  etat.monde = m; etat.partie = p; etat.pause = false; etat.acc = 0; etat.finale = 0; etat.enreg = [];
  for (const l of rendu.lanternes) rendu.allumerLanterne(l.l.id, p.lanternes.includes(l.l.id));
  rendu.cam.y = p.y + 2.6; rendu.cam.recul = 0;
  $('h-temps').classList.toggle('cache', mode !== 'jour');
  montrer('hud'); etat.ecran = 'jeu'; entree.actif = true;
  majHud(true);
  aide(p.lances === 0 && mode !== 'jour' ? 'aideViser' : null, p.lances === 0 ? 0 : 3);
  sauver();
}

function reconstruire(mode) {
  // Le mode Sans lanterne retire les côtés des paliers : on reconstruit la scène.
  const canvas = $('jeu');
  rendu.renderer.dispose();
  rendu = new Rendu(canvas, R);
  rendu.construire(NIVEAU, mode);
  rendu.modeConstruit = mode;
  rendu.perteContexte((perdu) => { $('contexte').classList.toggle('cache', !perdu); });
}

function posLanterne(l) { return l.type === 'palier' ? [0, l.y] : [l.x, l.y]; }
const strateDe = (y) => Math.max(0, Math.min(NIVEAU.strates.length - 1, Math.floor(y / H_STRATE)));

// Tronçon du jour : départ à une lanterne tirée au sort d'après la date, arrivée deux lanternes plus haut.
function cleJour() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function troncon() {
  let h = 2166136261; for (const c of cleJour()) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  const ls = NIVEAU.lanternes, choix = ls.filter((l) => l.strate >= 1 && l.id + 2 < ls.length);
  const a = choix[(h >>> 0) % choix.length];
  return { a, c: ls[a.id + 2] };
}

function pasFixe() {
  const m = etat.monde, p = etat.partie;
  m.step();
  p.temps += DT; p.tick = m.tick;
  for (const e of m.vider()) evenement(e);
  verifierLanternes();
  // fantôme : un échantillon tous les 6 pas
  if (m.tick % 6 === 0 && etat.enreg) etat.enreg.push([m.p.x, m.p.y - p.entree.i * H_STRATE]);
  // suie de la strate VII
  const iSuie = NIVEAU.strates.findIndex((s) => s.cle === 'suie');
  if (!m.suie && iSuie >= 0 && m.p.y > iSuie * H_STRATE + 1 && m.p.y < (iSuie + 1) * H_STRATE && etat.mode !== 'jour') {
    m.demarrerSuie(iSuie * H_STRATE - 6); aide('aideSuie', 4, true);
  }
  if (m.suie && m.p.y >= (iSuie + 1) * H_STRATE) { m.suie = null; p.suie = null; }
  if (m.suie) p.suie = m.suie.niveau;
  // tronçon du jour : retomber sous le départ ramène au départ
  if (etat.mode === 'jour' && m.p.etat === 'sol' && m.p.y < p.depart.y - 0.5) {
    const [x, y] = posLanterne(p.depart); m.placer(x, y); p.chutes++; audio.asphyxie();
  }
  if (m.p.etat === 'sol' && m.p.sur && m.p.sur.phare && !etat.finale) victoire();
}

function evenement(e) {
  const p = etat.partie, m = etat.monde;
  switch (e.type) {
    case 'lance': audio.lance(e.v); p.lances++; if (p.lances === 1) aide(null); break;
    case 'pas': audio.pas(); break;
    case 'atterrit': {
      const f = Math.min(1, -e.vy / 20);
      audio.atterrit(f, e.s.type); rendu.impactSol(e.x, e.y, f);
      p.atterrissages++;
      if (p.atterrissages === 3 && !sauvegarde.tuto.pas) { sauvegarde.tuto.pas = 1; aide('aidePas', 4); }
      else if (p.atterrissages === 8 && !sauvegarde.tuto.mur) { sauvegarde.tuto.mur = 1; aide('aideMur', 5); }
      if (f > 0.7) rendu.secouer(f * 0.5);
      break;
    }
    case 'chute': {
      p.chutes++; p.metres += e.d; p.pire = Math.max(p.pire, e.d);
      sauvegarde.stats.chutes++; sauvegarde.stats.metres += e.d;
      flottant(`−${Math.round(e.d)} m`);
      if (e.d > 10) { audio.chuteLourde(e.d); rendu.secouer(Math.min(1, e.d / 25)); }
      if (!sauvegarde.tuto.chute) { sauvegarde.tuto.chute = 1; aide('aideChute', 4); }
      sauver();
      break;
    }
    case 'agrippe': audio.agrippe(); rendu.particules.gerbe(e.x + e.cote * 0.25, e.y + 0.6, 'poussiere', 6, 0.3); break;
    case 'lache': audio.lache(); break;
    case 'rebond':
      audio.rebond(e.v, e.glace);
      if (m.p.grips >= P.GRIPS_MAX && !sauvegarde.tuto.grips) { sauvegarde.tuto.grips = 1; aide('aideGrips', 4); }
      break;
    case 'tete': audio.tete(); rendu.secouer(0.15); break;
    case 'craque': audio.craque(); break;
    case 'effondre': {
      audio.effondre();
      const s = e.s; for (let x = s.x0; x < s.x1; x += 0.25) rendu.particules.emettre(x, s.y0, 0, 'eclat', (Math.random() - 0.5) * 2, Math.random() * 2);
      break;
    }
    case 'reforme': break;
    case 'pique': audio.pique(); rendu.secouer(0.35); rendu.particules.gerbe(e.x, e.y + 0.5, 'braise', 10, 0.6); break;
    case 'asphyxie': asphyxie(); break;
  }
}

function verifierLanternes() {
  const m = etat.monde, p = etat.partie, pp = m.p;
  const i = strateDe(pp.y);
  // entrée dans une nouvelle strate
  if (i > p.strateMax && etat.mode !== 'jour') {
    terminerStrate(p.strateMax);
    p.strateMax = i;
    p.entree = { i, temps: p.temps, chutes: p.chutes, tick: m.tick, valide: true };
    etat.enreg = [];
    toast(`${t('strate')} ${ROMAINS[i]} · ${t('noms')[i]}`, t('regles')[i]);
    audio.strate();
    if (etat.mode !== 'jour' && pp.y > (sauvegarde.records[etat.mode] || 0)) sauvegarde.records[etat.mode] = pp.y;
  }
  for (const l of NIVEAU.lanternes) {
    if (l.strate !== i || p.lanternes.includes(l.id)) continue;
    let ok = false;
    if (l.type === 'palier') ok = pp.y >= l.y + 0.5 || (pp.etat === 'sol' && Math.abs(pp.y - l.y) < 0.05);
    else ok = pp.etat === 'sol' && pp.sur && pp.sur.id === l.solide;
    if (!ok) continue;
    p.lanternes.push(l.id); rendu.allumerLanterne(l.id, true);
    if (l.type === 'relais' || l.strate === 0) { audio.lanterne(); if (l.type === 'relais') toast(t('lanterneAllumee')); }
    if (etat.mode === 'jour' && l.id === p.but.id) finJour();
    sauvegarderPartie();
  }
  if (etat.mode === 'jour' && !p.fini) {
    const b = p.but; const [bx, by] = posLanterne(b);
    if (pp.etat === 'sol' && Math.abs(pp.y - by) < 0.05 && (b.type === 'palier' || (pp.sur && pp.sur.id === b.solide))) finJour();
  }
  if (etat.mode !== 'jour' && pp.y > (sauvegarde.records[etat.mode] || 0) + 1 && pp.etat === 'sol') sauvegarde.records[etat.mode] = pp.y;
}

function terminerStrate(i) {
  const p = etat.partie; if (!p.entree || p.entree.i !== i) return;
  const duree = p.temps - p.entree.temps, chutes = p.chutes - p.entree.chutes;
  const tab = sauvegarde.strates[etat.mode] || (sauvegarde.strates[etat.mode] = {});
  const prec = tab[i];
  if (!prec || duree < prec.temps) {
    tab[i] = { temps: duree, chutes };
    if (p.entree.valide && etat.enreg && etat.enreg.length < 40000) sauvegarde.fantomes[`${etat.mode}${i}`] = encoderFantome(etat.enreg);
  }
}

function asphyxie() {
  const m = etat.monde, p = etat.partie;
  const i = strateDe(m.p.y);
  const lit = NIVEAU.lanternes.filter((l) => l.strate === i && p.lanternes.includes(l.id) && (etat.mode !== 'sans' || l.type === 'palier'));
  const l = lit.sort((a, b) => b.y - a.y)[0] || NIVEAU.lanternes.find((x) => x.strate === i && x.type === 'palier');
  const [x, y] = posLanterne(l);
  const d = Math.max(0, m.p.appuiY - y);
  m.placer(x, y);
  m.suie.niveau = y - 8;
  p.chutes++; p.metres += d; sauvegarde.stats.chutes++;
  audio.asphyxie(); rendu.secouer(0.6);
  toast(t('asphyxie'));
  sauvegarderPartie();
}

function retourLanterne() {
  const m = etat.monde, p = etat.partie, l = lanterneRetour();
  if (!l) return;
  const i = l.strate;
  p.retours[i] = (p.retours[i] || 0) + 1;
  const [x, y] = posLanterne(l);
  m.placer(x, y);
  rendu.particules.gerbe(x, y + 0.5, 'braise', 30);
  audio.lanterne();
  sauvegarderPartie();
}
function lanterneRetour() {
  const m = etat.monde, p = etat.partie;
  if (!m || etat.mode !== 'normal' || m.p.etat !== 'sol') return null;
  const i = strateDe(m.p.y);
  if ((p.retours[i] || 0) >= 3) return null;
  const ls = NIVEAU.lanternes.filter((l) => l.type === 'relais' && l.strate === i && p.lanternes.includes(l.id) && l.y > m.p.y + 8);
  return ls.sort((a, b) => b.y - a.y)[0] || null;
}

function victoire() {
  etat.finale = 1; entree.actif = false;
  const p = etat.partie;
  terminerStrate(7);
  rendu.allumerPhare(); audio.victoire();
  if (etat.mode !== 'jour') {
    sauvegarde.stats.victoires++; sauvegarde.records[etat.mode] = NIVEAU.sommet;
    sauvegarde.parties[etat.mode] = null;
  }
  sauver();
  setTimeout(() => ecranFin(t('victoire'), t('victoireTexte'), p), 4200);
}

function finJour() {
  const p = etat.partie; if (p.fini) return;
  p.fini = true; entree.actif = false;
  const j = sauvegarde.jour[cleJour()];
  const record = !j.meilleur || p.temps < j.meilleur;
  if (record) j.meilleur = p.temps;
  sauver(); audio.lanterne();
  setTimeout(() => ecranFin(t('finJour'), `${t('meilleurJour')} : ${fmtTempsPrecis(j.meilleur)}`, p, record), 900);
}

function ecranFin(titre, texte, p, record) {
  etat.ecran = 'fin'; cacher('hud');
  $('f-titre').textContent = titre; $('f-texte').textContent = texte;
  const nbRetours = Object.values(p.retours || {}).reduce((a, b) => a + b, 0);
  const lignes = [
    [t('statTemps'), etat.mode === 'jour' ? fmtTempsPrecis(p.temps) : fmtTemps(p.temps), record],
    [t('statChutes'), p.chutes], [t('statMetres'), fmtM(p.metres)], [t('statPire'), fmtM(p.pire)],
  ];
  if (etat.mode === 'normal') lignes.push([t('statRetours'), nbRetours]);
  lignes.push([t('statAides'), p.aides ? t('trajLongue') : t('aucune')]);
  $('f-stats').innerHTML = lignes.map(([a, b, r]) => `<tr class="${r ? 'record' : ''}"><td>${a}</td><td>${b}</td></tr>`).join('');
  montrer('fin');
}

function sauvegarderPartie() {
  const p = etat.partie, m = etat.monde;
  if (!p || etat.mode === 'jour' || etat.finale) { sauver(); return; }
  if (m.p.etat === 'sol') { p.x = m.p.x; p.y = m.p.y; }
  p.tick = m.tick;
  sauvegarde.stats.temps = (sauvegarde.stats.temps || 0);
  sauver();
}

// ---------- HUD ----------
const hudCache = {};
function majTexte(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
function majHud(force) {
  const m = etat.monde, p = etat.partie; if (!m) return;
  if (force) for (const k in hudCache) delete hudCache[k];
  const i = strateDe(m.p.y);
  majTexte('h-alt', fmtM(Math.max(0, m.p.y)));
  majTexte('h-strate', `${t('strate')} ${ROMAINS[i]} · ${t('noms')[i]}`);
  majTexte('h-chutes', String(p.chutes));
  if (etat.mode === 'jour') majTexte('h-temps', fmtTempsPrecis(p.temps));
  const l = lanterneRetour();
  $('b-revenir').classList.toggle('cache', !l);
  if (l) majTexte('b-revenir', `${t('revenir')} · ${3 - (p.retours[l.strate] || 0)} ${t('restants')}`);
  const s = m.suie;
  const proche = s ? m.p.y - s.niveau : 99;
  $('h-suie').classList.toggle('cache', !(s && proche < 8));
  if (s && proche < 8) majTexte('h-suie', `${t('suieProche')} · ${Math.max(0, proche).toFixed(1)} m`);
}

let minuteurAide = null;
function aide(cle, duree = 0, force) {
  const el = $('h-aide');
  clearTimeout(minuteurAide);
  if (!cle) { el.classList.remove('vu'); return; }
  if (!force && sauvegarde.tuto['vu_' + cle] && cle !== 'aideViser') return;
  sauvegarde.tuto['vu_' + cle] = 1;
  el.textContent = t(cle); el.classList.add('vu');
  if (duree) minuteurAide = setTimeout(() => el.classList.remove('vu'), duree * 1000);
}
let minuteurToast = null;
function toast(texte, sous) {
  const el = $('h-toast');
  el.innerHTML = ''; el.append(texte);
  if (sous) { const s = document.createElement('small'); s.textContent = sous; el.append(s); }
  el.classList.add('vu'); clearTimeout(minuteurToast);
  minuteurToast = setTimeout(() => el.classList.remove('vu'), 2600);
}
function flottant(texte) {
  const [x, y] = rendu.sortieEcran(etat.monde);
  const el = document.createElement('div'); el.className = 'flottant'; el.textContent = texte;
  el.style.left = x + 'px'; el.style.top = (y - 30) + 'px';
  $('h-flottants').append(el); setTimeout(() => el.remove(), 1700);
}

// ---------- Entrée ----------
const entree = new Entree($('toucher'), $('calque'), {
  lancer(v) {
    const m = etat.monde; if (!m || etat.pause || etat.ecran !== 'jeu') return;
    audio.init();
    if (m.peutLancer()) m.lancer(v.dx, v.dy, v.puissance);
  },
  pas(xEcran) {
    const m = etat.monde; if (!m || etat.pause || etat.ecran !== 'jeu') return;
    audio.init();
    const [px] = rendu.sortieEcran(m);
    m.pas(xEcran < px ? -1 : 1);
  },
});
entree.sensibilite = R.sensibilite;

// ---------- Pause, réglages, écrans ----------
function pause(oui) {
  if (etat.ecran !== 'jeu') return;
  etat.pause = oui;
  if (oui) { sauvegarderPartie(); montrer('pause'); $('b-abandon').classList.toggle('cache', etat.mode !== 'jour'); entree.annuler(); }
  else { cacher('pause'); etat.dernier = performance.now(); }
}
$('b-pause').addEventListener('click', () => pause(true));
$('b-reprendre').addEventListener('click', () => pause(false));
$('b-menu').addEventListener('click', () => { sauvegarderPartie(); cacher('pause'); menuTitre(); });
$('b-abandon').addEventListener('click', () => { cacher('pause'); menuTitre(); });
$('b-revenir').addEventListener('click', retourLanterne);
$('b-continuer').addEventListener('click', () => demarrer('normal', !!sauvegarde.parties.normal));
$('b-nouvelle').addEventListener('click', () => confirmer(t('confirmerNouvelle'), () => { sauvegarde.parties.normal = null; demarrer('normal', false); }));
$('b-sans').addEventListener('click', () => {
  const p = sauvegarde.parties.sans;
  ouvrirDepart(t('sans'), t('verrouSans'), `${t('record')} ${fmtM(sauvegarde.records.sans)}${p ? ` · ${t('continuer')} ${fmtM(p.y)}` : ''}`, () => demarrer('sans', !!p));
});
$('b-jour').addEventListener('click', () => {
  const j = sauvegarde.jour[cleJour()];
  const s = troncon();
  ouvrirDepart(t('jour'), t('jourTexte'),
    `${t('strate')} ${ROMAINS[s.a.strate]} · ${fmtM(s.a.y)} → ${fmtM(s.c.y)}${j && j.meilleur ? ` · ${t('meilleur')} ${fmtTempsPrecis(j.meilleur)}` : ''}${j ? ` · ${j.essais} ${t('essais')}` : ''}`,
    () => demarrer('jour'));
});
$('b-strates').addEventListener('click', () => { remplirStrates(); ouvrir('ecran-strates'); });
$('b-reglages').addEventListener('click', () => ouvrir('reglages'));
$('b-p-reglages').addEventListener('click', () => ouvrir('reglages'));
$('f-ok').addEventListener('click', () => { cacher('fin'); if (rendu.phareAllume) reconstruire(rendu.modeConstruit || 'normal'); menuTitre(); });
document.querySelectorAll('[data-retour]').forEach((b) => b.addEventListener('click', fermer));

let actionDepart = null;
function ouvrirDepart(titre, texte, info, action) {
  $('d-titre').textContent = titre; $('d-texte').textContent = texte; $('d-info').textContent = info;
  actionDepart = action; ouvrir('depart');
}
$('d-partir').addEventListener('click', () => { etat.pileRetour = []; cacher('depart'); actionDepart && actionDepart(); });

function ouvrir(id) { etat.pileRetour.push(id); montrer(id); if (id === 'reglages') remplirReglages(); }
function fermer() { const id = etat.pileRetour.pop(); if (id) cacher(id); if (id === 'reglages') { sauver(); traduire(); if (etat.ecran === 'titre') menuTitre(); else majHud(true); } }

let actionConfirmer = null;
function confirmer(texte, action) { $('c-texte').textContent = texte; actionConfirmer = action; montrer('confirmer'); }
$('c-oui').addEventListener('click', () => { cacher('confirmer'); actionConfirmer && actionConfirmer(); });
$('c-non').addEventListener('click', () => cacher('confirmer'));

function remplirStrates() {
  const tab = sauvegarde.strates.normal || {}, max = sauvegarde.records.normal;
  $('liste-strates').innerHTML = NIVEAU.strates.map((s, i) => {
    const r = tab[i], ouverte = max >= s.y0;
    return `<div class="st ${r ? 'fait' : ''} ${ouverte ? '' : 'verrou'}"><div class="n">${ROMAINS[i]}</div>
      <div><h3>${t('noms')[i]}</h3><p>${t('regles')[i]}</p></div>
      <div class="r">${r ? `<b>${fmtTemps(r.temps)}</b>${r.chutes} ${t('chutesTot')}` : (ouverte ? t('nonFranchie') : '')}</div></div>`;
  }).join('');
}

function remplirReglages() {
  $('r-musique').value = R.musique; $('r-effets').value = R.effets; $('r-muet').checked = R.muet;
  $('r-sens').value = R.sensibilite; $('r-vib').checked = R.vibrations; $('r-fantome').checked = R.fantome;
  $('r-traj').checked = R.trajectoireLongue; $('r-mouv').checked = R.mouvementReduit; $('r-qualite').checked = R.qualite === 'haute';
  $('r-gaucher').checked = R.gaucher; $('r-langue').value = R.langue || langueAuto();
}
const lier = (id, f) => $(id).addEventListener('input', (e) => { f(e.target); audio.volumes(); });
lier('r-musique', (e) => { R.musique = +e.value; });
lier('r-effets', (e) => { R.effets = +e.value; });
lier('r-muet', (e) => { R.muet = e.checked; });
lier('r-sens', (e) => { R.sensibilite = +e.value; entree.sensibilite = R.sensibilite; });
lier('r-vib', (e) => { R.vibrations = e.checked; });
lier('r-fantome', (e) => { R.fantome = e.checked; });
lier('r-traj', (e) => { R.trajectoireLongue = e.checked; });
lier('r-mouv', (e) => { R.mouvementReduit = e.checked; });
lier('r-qualite', (e) => { R.qualite = e.checked ? 'haute' : 'normale'; rendu && rendu.redimensionner(); });
lier('r-gaucher', (e) => { R.gaucher = e.checked; document.body.classList.toggle('gaucher', R.gaucher); });
lier('r-langue', (e) => { R.langue = e.value; choisirLangue(R.langue); traduire(); });
$('b-effacer').addEventListener('click', () => confirmer(t('confirmerEffacer'), () => {
  const reg = { ...R }; effacer(); Object.assign(sauvegarde, defaut()); Object.assign(sauvegarde.reglages, reg);
  sauver(); fermer(); menuTitre();
}));

// Retour Android (appelé par l'application) et touche Échap : ferme, met en pause ou laisse quitter.
window.contreChuteRetour = () => {
  if (!$('confirmer').classList.contains('cache')) { cacher('confirmer'); return true; }
  if (etat.pileRetour.length) { fermer(); return true; }
  if (etat.ecran === 'jeu') { if (etat.pause) pause(false); else pause(true); return true; }
  if (etat.ecran === 'fin') { $('f-ok').click(); return true; }
  return false;
};
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') window.contreChuteRetour(); });

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (etat.ecran === 'jeu' && !etat.pause && !etat.finale) pause(true); sauvegarderPartie(); audio.suspendre(); }
  else audio.reprendre();
});
window.addEventListener('pagehide', sauvegarderPartie);
window.addEventListener('resize', () => { rendu && rendu.redimensionner(); entree.redimensionner(); });

// ---------- Boucle ----------
let moyenneImage = 16, degrade = false, compteur = 0;
function boucle(maintenant) {
  requestAnimationFrame(boucle);
  if (!rendu) return;
  const dt = Math.min(0.1, (maintenant - (etat.dernier || maintenant)) / 1000);
  etat.dernier = maintenant;
  // repli automatique de résolution si l'appareil peine
  moyenneImage = moyenneImage * 0.97 + dt * 1000 * 0.03;
  if (!degrade && ++compteur > 240 && moyenneImage > 24) { degrade = true; rendu.renderer.setPixelRatio(1); rendu.redimensionner = ((f) => () => { f.call(rendu); rendu.renderer.setPixelRatio(1); })(rendu.redimensionner); }
  if (etat.ecran === 'jeu' && etat.monde) {
    const m = etat.monde;
    if (!etat.pause) {
      etat.acc += dt;
      let n = 0;
      while (etat.acc >= DT && n++ < 14) { pasFixe(); etat.acc -= DT; if (etat.ecran !== 'jeu') break; }
      if (n >= 14) etat.acc = 0;
    }
    const v = entree.visee();
    const peut = m.peutLancer() && !etat.pause;
    if (v && v.valide && peut && R.trajectoireLongue && etat.partie) etat.partie.aides = true;
    entree.dessiner(v, peut);
    audio.niveauBoucle('visee', v && v.valide && peut ? 0.025 + v.puissance * 0.03 : 0, 160 + (v ? v.puissance : 0) * 260);
    ambianceZones(m);
    let fant = null;
    if (R.fantome && etat.mode !== 'jour') {
      const p = etat.partie, cle = `${etat.mode}${p.entree.i}`;
      if (etat.fantomeCle !== cle) { etat.fantomeCle = cle; etat.fantome = sauvegarde.fantomes[cle] ? decoderFantome(sauvegarde.fantomes[cle]) : null; }
      if (etat.fantome && p.entree.valide) { const k = Math.floor((m.tick - p.entree.tick) / 6); const q = etat.fantome[Math.min(k, etat.fantome.length - 1)]; if (q) fant = [q[0], q[1] + p.entree.i * H_STRATE]; }
    }
    rendu.dessiner(m, dt, { visee: v && peut ? v : null, dureeTrajectoire: R.trajectoireLongue ? 0.5 : 0.25, fantome: fant, finale: etat.finale });
    majHud();
    if (m.tick % 600 === 0) sauvegarderPartie();
  } else if (etat.vitrine) {
    const m = etat.vitrine;
    for (let i = 0; i < Math.round(dt / DT); i++) m.step();
    m.vider();
    entree.dessiner(null);
    rendu.dessiner(m, dt, { visee: null });
  }
}

function ambianceZones(m) {
  const p = m.p, i = strateDe(p.y);
  let vent = 0, jet = 0;
  for (const z of NIVEAU.zones) {
    if (Math.abs((z.y0 + z.y1) / 2 - p.y) > 9) continue;
    const ph = ((m.t / z.cycle.period + z.cycle.phase) % 1 + 1) % 1, actif = ph < z.cycle.duty;
    if (!actif) continue;
    const d = Math.max(0, Math.min(Math.abs(p.y - z.y0), Math.abs(p.y - z.y1)));
    const dedans = p.y > z.y0 && p.y < z.y1;
    const k = dedans ? 1 : Math.max(0, 1 - d / 6);
    if (z.type === 'vent') vent = Math.max(vent, k); else jet = Math.max(jet, k);
  }
  audio.niveauBoucle('vent', vent * 0.22, 500 + vent * 500);
  audio.niveauBoucle('jet', jet * 0.12);
  const s = m.suie; audio.niveauBoucle('suie', s ? Math.max(0, Math.min(0.5, 0.5 - (p.y - s.niveau) / 20)) : 0);
  audio.ambiance(i, p.y / NIVEAU.sommet, !!s);
}

// ---------- Démarrage ----------
(async function demarrage() {
  traduire();
  document.body.classList.toggle('gaucher', R.gaucher);
  requestAnimationFrame(boucle);
  await intro();
  const ok = await chargement();
  if (!ok) return;
  rendu.modeConstruit = 'normal';
  menuTitre();
})();

if ('serviceWorker' in navigator && location.protocol === 'https:' && !location.hostname.endsWith('.local')) navigator.serviceWorker.register('sw.js').catch(() => {});

// Accès réservé aux tests automatiques (?test dans l'adresse) : téléporter, lire l'état.
if (location.search.includes('test')) {
  window.__cc = {
    etat, NIVEAU: () => NIVEAU,
    teleporter(y) {
      const s = NIVEAU.solides.filter((q) => q.reussite !== undefined && q.y1 >= y && !q.move && !q.rythme && !q.effrite).sort((a, b) => a.y1 - b.y1)[0];
      etat.monde.placer((s.x0 + s.x1) / 2, s.y1); etat.partie.strateMax = Math.max(etat.partie.strateMax, strateDe(s.y1));
      rendu.cam.y = s.y1 + 4.2; return s.y1;
    },
    victoire: () => { const s = NIVEAU.solides.find((q) => q.phare); etat.monde.placer(0, s.y1); },
  };
}
