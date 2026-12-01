// Fil Vif : mesure de la charge, test de câble, santé de la batterie.
import { jouerIntro } from './splash.js';

const VERSION_DONNEES = 1;
const CLE_DONNEES = 'filvif.donnees';
const DUREE_TEST = 20; // secondes

const $ = (id) => document.getElementById(id);
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Données sauvegardées (versionnées, lecture protégée) ----------
function donneesVides() { return { v: VERSION_DONNEES, cables: [], son: true, signeInverse: null }; }
function chargerDonnees() {
  try {
    const d = JSON.parse(localStorage.getItem(CLE_DONNEES) || 'null');
    if (!d || typeof d !== 'object' || d.v !== VERSION_DONNEES || !Array.isArray(d.cables)) return donneesVides();
    d.cables = d.cables.filter((c) => c && typeof c.nom === 'string' && typeof c.w === 'number').slice(0, 50);
    return { ...donneesVides(), ...d };
  } catch (e) {
    return donneesVides();
  }
}
let donnees = donneesVides();
function sauver() {
  try { localStorage.setItem(CLE_DONNEES, JSON.stringify(donnees)); } catch (e) { /* stockage bloqué : on continue sans mémoire */ }
}

// ---------- Son (petit clic à chaque appui, coupable) ----------
let audio = null;
function clic(aigu = false) {
  if (!donnees.son) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const t = audio.currentTime;
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(aigu ? 880 : 520, t);
    o.frequency.exponentialRampToValueAtTime(aigu ? 1320 : 360, t + 0.08);
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g).connect(audio.destination);
    o.start(t);
    o.stop(t + 0.13);
  } catch (e) { /* audio indisponible */ }
}
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  clic();
  b.classList.remove('rebond');
  void b.offsetWidth;
  b.classList.add('rebond');
});

// ---------- Lecture de la batterie ----------
const DEMO = !window.Batterie;
let demoT = 0;
function lectureDemo() {
  demoT += 1;
  const branche = demoT % 60 < 50 ? 1 : 0;
  return {
    niveau: 54, branche, statut: branche ? 2 : 3, sante: 2, temperature: 36.4, tension: 4020,
    techno: 'Li-ion', maxCourant: 2000000, maxTension: 9000000, cycles: 312,
    courant: branche ? 1350000 + Math.round(Math.sin(demoT / 3) * 90000) : -420000,
    courantMoyen: 1300000, compteur: 2310000, economie: false, chaleur: 0, luminosite: 210,
    capaciteTheorique: 4500, modele: 'Téléphone de démonstration', android: 34,
  };
}
function lireBrut() {
  if (DEMO) return lectureDemo();
  try { return JSON.parse(window.Batterie.lire()); } catch (e) { return { erreur: String(e) }; }
}

// Courant en mA, positif = entre dans la batterie.
function courantMa(raw, b) {
  if (raw == null || raw === -2147483648 || raw === 2147483647) return null;
  let ma = Math.abs(raw) > 20000 ? raw / 1000 : raw; // certains téléphones donnent des mA au lieu de µA
  // Apprend la convention de signe du téléphone : débranché, le courant doit sortir.
  if (!b.branche && b.statut === 3 && Math.abs(ma) > 30) {
    const inverse = ma > 0;
    if (donnees.signeInverse !== inverse) { donnees.signeInverse = inverse; sauver(); }
  }
  if (donnees.signeInverse === true) ma = -ma;
  else if (donnees.signeInverse == null && b.branche && b.statut === 2 && ma < 0) ma = -ma;
  return ma;
}

function analyser(b) {
  const r = { ...b };
  r.ma = courantMa(b.courant, b);
  r.v = b.tension > 0 ? (b.tension > 100 ? b.tension / 1000 : b.tension) : null;
  r.w = r.ma != null && r.v ? (r.ma * r.v) / 1000 : null;
  r.source = ({ 1: 'Secteur', 2: 'USB PC', 4: 'Sans fil', 8: 'Socle' })[b.branche] || (b.branche ? 'Branché' : 'Aucune');
  r.annonceW = b.maxCourant > 0 && b.maxTension > 0 ? (b.maxCourant / 1e6) * (b.maxTension / 1e6) : null;
  if (r.annonceW != null && (r.annonceW < 0.5 || r.annonceW > 250)) r.annonceW = null;
  return r;
}

const fmt = (n, d = 1) => n.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });

// ---------- Diagnostic : ce qui ralentit la charge ----------
function causes(r) {
  const l = [];
  const ajoute = (etat, titre, texte) => l.push({ etat, titre, texte });
  const charge = r.branche > 0;

  if (!charge) {
    ajoute('info', 'Téléphone pas branché', 'Branche ton chargeur pour voir la vitesse de charge et ce qui la freine.');
  } else {
    if (r.branche === 2) ajoute('mal', 'Branché sur un ordinateur', "Un port USB d'ordinateur donne 2 à 5 fois moins qu'un chargeur secteur. Utilise une prise murale.");
    else if (r.branche === 4) ajoute('moyen', 'Charge sans fil', "Le sans-fil est plus lent et chauffe plus. Centre bien le téléphone sur le socle, sans coque épaisse.");

    if (r.statut === 4 || (r.statut === 3 && r.branche)) {
      if (r.ma != null && r.ma < -30) ajoute('mal', 'Le téléphone consomme plus qu\'il ne reçoit', 'Le chargeur ou le câble est trop faible pour ce que tu fais en ce moment. Ferme les applis lourdes ou change de câble/chargeur.');
      else ajoute('moyen', 'Charge en pause', 'Le téléphone a suspendu la charge : limite de charge activée (80-85 %), charge optimisée la nuit, ou batterie trop chaude.');
    } else if (r.ma != null && r.ma < -30) {
      ajoute('mal', 'Le téléphone consomme plus qu\'il ne reçoit', 'La batterie se vide malgré le câble : chargeur trop faible, mauvais câble ou appli très gourmande.');
    }

    if (r.annonceW != null && r.annonceW < 7.5 && r.branche !== 2) {
      ajoute('moyen', `Le chargeur n'annonce que ${fmt(r.annonceW)} W`, 'Le chargeur et le câble se sont mis d\'accord sur une puissance basse. Un câble usé ou bas de gamme empêche souvent la charge rapide.');
    }
    if (r.niveau >= 80) ajoute('info', `Batterie à ${r.niveau} % : ralentissement normal`, 'Au-delà de 80 %, tous les téléphones ralentissent exprès pour protéger la batterie.');

    if (r.w != null && r.w >= 0 && r.branche === 1 && r.niveau < 80 && r.temperature < 38 && r.statut === 2 && r.w < 6) {
      const bride = r.annonceW != null && r.annonceW >= 15 && r.w < r.annonceW * 0.4;
      ajoute(r.w < 3 ? 'mal' : 'moyen', `Seulement ${fmt(r.w)} W entrent dans la batterie`, bride
        ? `Le chargeur pourrait donner ${fmt(r.annonceW)} W : un câble de mauvaise qualité ou abîmé, ou une appli gourmande, freine la charge. Fais le test de câble.`
        : "C'est lent pour un chargeur secteur. Le câble ou le chargeur est probablement en cause : fais le test de câble.");
    }
  }

  if (r.temperature >= 42) ajoute('mal', `Téléphone très chaud (${fmt(r.temperature)} °C)`, 'Il bride fortement la charge pour se protéger. Enlève la coque, pose-le au frais, loin du soleil et des couvertures.');
  else if (r.temperature >= 37) ajoute('moyen', `Téléphone tiède (${fmt(r.temperature)} °C)`, 'La charge commence à être freinée par la chaleur. Évite de jouer ou de filmer pendant la charge.');
  if (r.chaleur >= 2) ajoute('mal', 'Protection contre la surchauffe active', "Android a réduit les performances et la charge à cause de la chaleur.");

  if (r.luminosite > 180) ajoute('moyen', 'Écran très lumineux', "L'écran est l'un des plus gros consommateurs : baisse la luminosité ou éteins l'écran pendant la charge.");
  if (charge) ajoute('info', 'Ce que tu fais en ce moment compte', 'Jeux, vidéo, GPS, appels vidéo et 5G mangent une partie du courant. Le plus rapide : écran éteint ou mode avion.');

  const ordre = { mal: 0, moyen: 1, info: 2 };
  l.sort((a, b2) => ordre[a.etat] - ordre[b2.etat]);
  if (!l.some((c) => c.etat !== 'info') && charge) {
    l.unshift({ etat: 'ok', titre: 'Rien de bloquant', texte: 'Le branchement, la chaleur et la puissance semblent corrects.' });
  }
  return l;
}

function verdictDirect(r) {
  if (!r.branche) return ['', 'Pas branché'];
  if (r.statut === 5 || (r.niveau >= 100)) return ['ok', 'Batterie pleine'];
  if (r.w == null) return ['moyen', 'Branché (puissance illisible sur ce téléphone)'];
  if (r.w < 0) return ['mal', 'Se décharge malgré le câble'];
  if (r.w >= 12) return ['ok', 'Charge rapide'];
  if (r.w >= 6) return ['ok', 'Charge normale'];
  if (r.w >= 3) return ['moyen', 'Charge plutôt lente'];
  return ['mal', 'Charge très lente'];
}

function etatVerdict(el, cls, texte) {
  el.className = 'verdict ' + cls;
  el.querySelector('b').textContent = texte;
}

// ---------- Affichage : Maintenant ----------
let derniere = null;
function afficherMaintenant(r) {
  const w = r.w;
  $('puissance').textContent = w == null ? '–' : `${fmt(Math.abs(w))} W`;
  const morceaux = [];
  if (r.ma != null) morceaux.push(`${Math.round(r.ma).toLocaleString('fr-FR')} mA`);
  if (r.v) morceaux.push(`${fmt(r.v, 2)} V`);
  $('puissance-detail').textContent = (w != null && w < 0 ? 'sort de la batterie · ' : r.branche ? 'entre dans la batterie · ' : 'consommation · ') + (morceaux.join(' · ') || 'courant illisible');
  const p = w == null ? 0 : Math.max(0, Math.min(100, (w / 25) * 100));
  const arc = $('jauge-arc');
  arc.style.strokeDasharray = `${p} 100`;
  arc.style.stroke = !r.branche || w == null ? 'var(--creme)' : w < 3 ? 'var(--corail)' : w < 6 ? 'var(--cuivre)' : 'var(--menthe)';
  const [cls, txt] = verdictDirect(r);
  etatVerdict($('verdict-direct'), cls, txt);
  $('v-niveau').textContent = r.niveau >= 0 ? `${r.niveau} %` : '–';
  $('v-source').textContent = r.source;
  $('v-temp').textContent = r.temperature > -100 ? `${fmt(r.temperature)} °C` : '–';
  $('v-annonce').textContent = r.branche && r.annonceW != null
    ? `Le chargeur et le câble ont négocié jusqu'à ${fmt(r.annonceW)} W. La valeur affichée est ce qui entre vraiment dans la batterie, après ce que consomme le téléphone.`
    : r.branche ? "La valeur affichée est ce qui entre vraiment dans la batterie, après ce que consomme le téléphone." : '';

  const ul = $('causes');
  ul.replaceChildren(...causes(r).map((c) => {
    const li = document.createElement('li');
    li.className = c.etat;
    li.innerHTML = '<span class="pastille-etat"></span><div><b></b><p></p></div>';
    li.querySelector('b').textContent = c.titre;
    li.querySelector('p').textContent = c.texte;
    return li;
  }));
}

// ---------- Affichage : Batterie ----------
const SANTE = { 1: ['', 'Inconnue'], 2: ['ok', 'Bonne'], 3: ['mal', 'Surchauffe'], 4: ['mal', 'Usée (à remplacer)'], 5: ['mal', 'Surtension'], 6: ['mal', 'Défaillance'], 7: ['moyen', 'Trop froide'] };
function afficherBatterie(r) {
  const [cls, txt] = SANTE[r.sante] || SANTE[1];
  let capa = null;
  if (r.compteur > 0 && r.niveau >= 15) capa = (r.compteur / 1000) / (r.niveau / 100);
  if (capa != null && (capa < 500 || capa > 30000)) capa = null;
  let pct = null;
  if (capa && r.capaciteTheorique > 0) pct = Math.min(100, Math.round((capa / r.capaciteTheorique) * 100));
  let titre = `Santé : ${txt}`;
  let c = cls;
  if (pct != null && r.sante === 2) {
    if (pct < 70) { c = 'mal'; titre = `Usée : environ ${pct} % de sa capacité d'origine`; }
    else if (pct < 82) { c = 'moyen'; titre = `Fatiguée : environ ${pct} % de sa capacité d'origine`; }
    else titre = `Bonne : environ ${pct} % de sa capacité d'origine`;
  }
  etatVerdict($('verdict-batterie'), c, titre);
  const lignes = [
    ['Santé (Android)', txt],
    ['Niveau', r.niveau >= 0 ? `${r.niveau} %` : '–'],
    ['Température', r.temperature > -100 ? `${fmt(r.temperature)} °C` : '–'],
    ['Tension', r.v ? `${fmt(r.v, 2)} V` : '–'],
    ['Capacité estimée', capa ? `${Math.round(capa).toLocaleString('fr-FR')} mAh` : 'non fournie'],
    ["Capacité d'origine", r.capaciteTheorique > 0 ? `${Math.round(r.capaciteTheorique).toLocaleString('fr-FR')} mAh` : 'non fournie'],
    ['Cycles de charge', r.cycles > 0 ? String(r.cycles) : 'non fourni'],
    ['Technologie', r.techno || '–'],
    ['Téléphone', r.modele || '–'],
  ];
  $('infos-batterie').replaceChildren(...lignes.flatMap(([k, v]) => {
    const dt = document.createElement('dt'); dt.textContent = k;
    const dd = document.createElement('dd'); dd.textContent = v;
    return [dt, dd];
  }));
}

// ---------- Boucle de mesure ----------
let minuterie = null;
function mesurer() {
  const b = lireBrut();
  if (b.erreur && b.niveau == null) {
    etatVerdict($('verdict-direct'), 'mal', 'Impossible de lire la batterie');
    return;
  }
  derniere = analyser(b);
  afficherMaintenant(derniere);
  afficherBatterie(derniere);
  if (test) test.echantillons.push({ w: derniere.w, branche: derniere.branche, ma: derniere.ma });
}
function demarrerMesures() { if (!minuterie) { mesurer(); minuterie = setInterval(mesurer, 1000); } }
function arreterMesures() { clearInterval(minuterie); minuterie = null; }
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { arreterMesures(); if (test) annulerTest('Test interrompu : l\'app est passée en arrière-plan.'); }
  else if (!$('app').classList.contains('cache')) demarrerMesures();
});

// ---------- Test de câble ----------
let test = null;
function majAnneau(s) {
  $('anneau-test').style.strokeDasharray = `${(s / DUREE_TEST) * 100} 100`;
  $('test-chiffre').textContent = `${Math.max(0, DUREE_TEST - s)} s`;
}
function annulerTest(msg) {
  test = null;
  $('btn-test').disabled = false;
  $('btn-test').textContent = 'Relancer le test';
  majAnneau(0);
  $('test-sous').textContent = 'prêt';
  const res = $('resultat');
  res.classList.remove('cache');
  res.innerHTML = '<div class="verdict moyen"><span class="pastille-etat"></span><b></b></div>';
  res.querySelector('b').textContent = msg;
}

async function lancerTest() {
  if (test) return;
  if (!derniere || !derniere.branche) { annulerTest('Branche d\'abord le câble à tester, puis relance.'); return; }
  test = { echantillons: [], debut: derniere };
  $('resultat').classList.add('cache');
  $('btn-test').disabled = true;
  $('btn-test').textContent = 'Mesure en cours…';
  $('test-sous').textContent = 'ne touche à rien';
  for (let s = 0; s <= DUREE_TEST; s++) {
    if (!test) return;
    majAnneau(s);
    if (s < DUREE_TEST) await attendre(1000);
  }
  if (!test) return;
  const t = test;
  test = null;
  $('btn-test').disabled = false;
  $('btn-test').textContent = 'Relancer le test';
  $('test-sous').textContent = 'terminé';
  clic(true);
  afficherResultat(evaluer(t));
}

function evaluer(t) {
  const ech = t.echantillons.filter((e) => e.w != null);
  const coupures = t.echantillons.filter((e) => !e.branche).length;
  const ws = ech.filter((e) => e.branche).map((e) => e.w);
  const r = t.debut;
  const res = { coupures, source: r.source, branche: r.branche, niveau: r.niveau, temp: r.temperature, annonceW: r.annonceW };
  if (!ws.length) { res.illisible = true; return res; }
  const moy = ws.reduce((a, b) => a + b, 0) / ws.length;
  const ecart = Math.sqrt(ws.reduce((a, b) => a + (b - moy) ** 2, 0) / ws.length);
  Object.assign(res, { moy, min: Math.min(...ws), max: Math.max(...ws), instable: moy > 1 && ecart / moy > 0.35 });
  let etat; let titre; const notes = [];
  if (coupures > 0) {
    etat = 'mal'; titre = 'Faux contact détecté';
    notes.push(`La charge s'est coupée ${coupures} fois pendant le test. Le câble, sa prise ou le port du téléphone est abîmé ou sale (souffle doucement dans le port, sans objet métallique).`);
  } else if (r.branche === 2) {
    etat = 'moyen'; titre = 'Port d\'ordinateur : impossible de juger le câble';
    notes.push('Un ordinateur limite la puissance. Refais le test sur un chargeur secteur.');
  } else {
    const seuils = r.branche === 4 ? [7, 4.5, 2.5] : [12, 7, 4];
    if (moy >= seuils[0]) { etat = 'ok'; titre = 'Excellent : charge rapide'; }
    else if (moy >= seuils[1]) { etat = 'ok'; titre = 'Bon câble'; }
    else if (moy >= seuils[2]) { etat = 'moyen'; titre = 'Moyen : charge un peu lente'; }
    else { etat = 'mal'; titre = 'Faible : charge lente'; }
    if (etat !== 'ok') notes.push('Si un autre câble fait mieux avec le même chargeur, ce câble est en cause. Sinon, c\'est plutôt le chargeur.');
    if (r.annonceW != null && r.annonceW >= 15 && moy < r.annonceW * 0.4 && r.niveau < 80 && r.temperature < 38) {
      notes.push(`Le chargeur pourrait donner ${fmt(r.annonceW)} W : le câble le bride probablement.`);
    }
    if (r.annonceW != null && r.annonceW < 7.5) notes.push(`Le chargeur n'a négocié que ${fmt(r.annonceW)} W : la charge rapide n'est pas activée (câble ou chargeur non compatible).`);
    if (res.instable) notes.push('La puissance varie beaucoup : le câble peut avoir un mauvais contact, ou une appli travaillait en arrière-plan.');
  }
  if (r.niveau >= 80) notes.push(`Batterie déjà à ${r.niveau} % : la charge ralentit d'elle-même, le résultat est sous-estimé.`);
  if (r.temperature >= 38) notes.push('Téléphone chaud : la charge était bridée, le résultat est sous-estimé.');
  Object.assign(res, { etat, titre, notes });
  return res;
}

let dernierResultat = null;
function afficherResultat(res) {
  const el = $('resultat');
  el.classList.remove('cache');
  if (res.illisible) {
    el.innerHTML = '<div class="verdict moyen"><span class="pastille-etat"></span><b>Ce téléphone ne donne pas le courant de charge : test impossible.</b></div>';
    return;
  }
  dernierResultat = res;
  el.innerHTML = `
    <div class="verdict ${res.etat}"><span class="pastille-etat"></span><b></b></div>
    <div class="mesures">
      <div class="chip"><small>Moyenne</small><b>${fmt(res.moy)} W</b></div>
      <div class="chip"><small>Mini</small><b>${fmt(res.min)} W</b></div>
      <div class="chip"><small>Maxi</small><b>${fmt(res.max)} W</b></div>
    </div>
    <div class="notes"></div>
    <button class="bouton b-creme" id="btn-sauver">Enregistrer ce câble</button>`;
  el.querySelector('.verdict b').textContent = res.titre;
  const notes = el.querySelector('.notes');
  for (const n of res.notes) { const p = document.createElement('p'); p.textContent = n; notes.append(p); }
  $('btn-sauver').addEventListener('click', ouvrirFenetre);
}

function ouvrirFenetre() {
  $('nom-cable').value = `Câble ${donnees.cables.length + 1}`;
  $('fenetre').classList.remove('cache');
  setTimeout(() => { $('nom-cable').focus(); $('nom-cable').select(); }, 50);
}
function fermerFenetre() { $('fenetre').classList.add('cache'); $('nom-cable').blur(); }
function enregistrerCable() {
  if (!dernierResultat) return fermerFenetre();
  const nom = $('nom-cable').value.trim().slice(0, 28) || `Câble ${donnees.cables.length + 1}`;
  donnees.cables.unshift({ nom, w: Math.round(dernierResultat.moy * 10) / 10, etat: dernierResultat.etat, titre: dernierResultat.titre, source: dernierResultat.source, date: Date.now(), coupures: dernierResultat.coupures });
  donnees.cables = donnees.cables.slice(0, 50);
  sauver();
  fermerFenetre();
  const b = $('btn-sauver');
  if (b) { b.textContent = 'Câble enregistré'; b.disabled = true; }
  afficherHistorique();
}

function afficherHistorique() {
  const ul = $('historique');
  if (!donnees.cables.length) {
    ul.innerHTML = '<li class="vide">Aucun câble testé pour l\'instant. Teste tes câbles un par un avec le même chargeur pour trouver le meilleur.</li>';
    return;
  }
  const meilleur = Math.max(...donnees.cables.map((c) => c.w));
  ul.replaceChildren(...donnees.cables.map((c, i) => {
    const li = document.createElement('li');
    li.className = c.etat;
    li.innerHTML = `<span class="pastille-etat"></span><div class="hist-texte"><b></b><small></small></div><span class="hist-w"></span>
      <button class="bouton-rond" aria-label="Supprimer"><svg viewBox="0 0 24 24" width="20" height="20"><use href="#ic-poubelle"/></svg></button>`;
    li.querySelector('b').textContent = c.nom + (c.w === meilleur && donnees.cables.length > 1 ? ' · le meilleur' : '');
    const d = new Date(c.date);
    li.querySelector('small').textContent = `${c.titre} · ${c.source} · ${d.toLocaleDateString('fr-FR')}`;
    li.querySelector('.hist-w').textContent = `${fmt(c.w)} W`;
    li.querySelector('button').addEventListener('click', () => { donnees.cables.splice(i, 1); sauver(); afficherHistorique(); });
    return li;
  }));
}

// ---------- Navigation ----------
let ongletActif = 'maintenant';
function montrerOnglet(nom) {
  ongletActif = nom;
  for (const s of document.querySelectorAll('.onglet')) s.classList.toggle('cache', s.id !== `onglet-${nom}`);
  for (const b of document.querySelectorAll('.onglet-btn')) {
    const actif = b.dataset.onglet === nom;
    b.classList.toggle('actif', actif);
    b.setAttribute('aria-selected', actif);
  }
  window.scrollTo(0, 0);
}
// Bouton retour Android : ferme la fenêtre, revient à « Maintenant », sinon quitte.
window.__retour = () => {
  if (!$('fenetre').classList.contains('cache')) { fermerFenetre(); return true; }
  if (!$('app').classList.contains('cache') && ongletActif !== 'maintenant') { montrerOnglet('maintenant'); return true; }
  return false;
};

function majBoutonSon() {
  $('ic-son-use').setAttribute('href', donnees.son ? '#ic-son' : '#ic-muet');
  $('btn-son').setAttribute('aria-label', donnees.son ? 'Couper le son' : 'Remettre le son');
}

// ---------- Démarrage : intro studio, puis chargement du projet ----------
const LORE = [
  'Dans chaque câble coule une petite rivière de cuivre.',
  'Un câble fatigué laisse filer le courant comme un seau percé.',
  'La chaleur est la grande ennemie des batteries : elle freine tout.',
  'Au-delà de 80 %, la rivière ralentit pour ne pas déborder.',
];

function setProgress(p) {
  const v = Math.max(0, Math.min(100, Math.round(p)));
  $('barre-remplissage').style.width = `${v}%`;
  document.querySelector('.barre').setAttribute('aria-valuenow', v);
}

async function demarrer() {
  await jouerIntro();
  let iLore = 0;
  $('lore').textContent = LORE[0];
  const tourLore = setInterval(() => {
    iLore = (iLore + 1) % LORE.length;
    $('lore').style.opacity = 0;
    setTimeout(() => { $('lore').textContent = LORE[iLore]; $('lore').style.opacity = 0.9; }, 400);
  }, 2600);

  // Étapes réelles : polices, données sauvegardées, première lecture de la batterie.
  const etapes = [
    async () => { try { await Promise.all([document.fonts.load("800 20px 'Baloo'"), document.fonts.load("400 16px 'Nunito'")]); } catch (e) { /* polices système */ } },
    async () => { donnees = chargerDonnees(); },
    async () => { mesurer(); },
    async () => { afficherHistorique(); majBoutonSon(); },
  ];
  for (let i = 0; i < etapes.length; i++) {
    await etapes[i]();
    setProgress(((i + 1) / etapes.length) * 100);
    await attendre(180);
  }
  $('btn-commencer').classList.remove('cache');
  $('btn-commencer').addEventListener('click', () => {
    clearInterval(tourLore);
    $('chargement').classList.add('cache');
    $('app').classList.remove('cache');
    $('demo').classList.toggle('cache', !DEMO);
    demarrerMesures();
  }, { once: true });
}

for (const b of document.querySelectorAll('.onglet-btn')) b.addEventListener('click', () => montrerOnglet(b.dataset.onglet));
$('btn-test').addEventListener('click', lancerTest);
$('btn-son').addEventListener('click', () => { donnees.son = !donnees.son; sauver(); majBoutonSon(); });
$('fenetre-annuler').addEventListener('click', fermerFenetre);
$('fenetre-ok').addEventListener('click', enregistrerCable);
$('nom-cable').addEventListener('keydown', (e) => { if (e.key === 'Enter') enregistrerCable(); });
demarrer();
