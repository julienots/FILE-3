// Nid : interface. Le moteur (Java) fait le travail ; ici on montre, on propose, on confirme.
(function () {
  var $ = Nid.$, $$ = Nid.$$, E = Nid.echapper, I = Nid.icone;

  var CATS = {
    images: { nom: 'Images', ico: 'i-photo' },
    videos: { nom: 'Vidéos', ico: 'i-video' },
    audio: { nom: 'Musique et sons', ico: 'i-son' },
    documents: { nom: 'Documents', ico: 'i-doc' },
    archives: { nom: 'Archives', ico: 'i-archive' },
    applis: { nom: 'Installeurs d\'applis', ico: 'i-appli' },
    autres: { nom: 'Autres', ico: 'i-autre' }
  };
  var DOSSIER_TEL = { images: 'Images', videos: 'Vidéos', audio: 'Musique et sons', documents: 'Documents', archives: 'Archives', applis: 'Applis', autres: 'Autres' };

  var LORE = [
    "Dans la goutte de Nid, une pie ne perd jamais rien : chaque chose a sa branche.",
    "La pie de Nid trie à l'aube, quand le téléphone dort et que la batterie se remplit.",
    "Rien n'est jeté d'un coup de bec : tout passe d'abord par le panier du fond du nid.",
    "Les brindilles du nid sont tressées par mois, comme un calendrier qu'on peut toucher.",
    "Ce qui brille deux fois n'est qu'une seule chose : la pie le sait, elle garde l'original."
  ];

  var etat = {
    reglages: {}, perms: {}, analyse: null, analyseProgres: null, analyseErreur: null,
    doublons: null, applis: null, applisTri: 'dormantes', pile: ['accueil'], onglet: 'accueil',
    filtreGros: 'tout', selection: {}
  };

  // Une seule tâche à la fois côté moteur : on les enchaîne.
  var fileTaches = Promise.resolve();
  function enchainer(nom, params, progres) {
    var p = fileTaches.then(function () { return Nid.tache(nom, params, progres); });
    fileTaches = p.catch(function () {});
    return p;
  }

  // ================================================================
  //  DÉMARRAGE
  // ================================================================

  function demarrer() {
    etat.reglages = Nid.reglages();
    Nid.sonActif = etat.reglages.son !== false;
    var intro = window.jouerIntro ? window.jouerIntro(!!etat.reglages.introVue, function () { Nid.enregistrer({ introVue: true }); }) : Promise.resolve();
    intro.then(chargement);
  }

  function chargement() {
    var ecran = $('#chargement');
    ecran.classList.remove('cache');
    var barre = $('#ch-barre'), lore = $('#ch-lore');
    var iLore = Math.floor(Math.random() * LORE.length);
    function changerLore() {
      lore.style.opacity = 0;
      setTimeout(function () { lore.textContent = LORE[iLore++ % LORE.length]; lore.style.opacity = 1; }, 300);
    }
    changerLore();
    var minuteurLore = setInterval(changerLore, 3200);
    function setProgress(p) {
      barre.style.width = p + '%';
      barre.parentNode.setAttribute('aria-valuenow', Math.round(p));
    }
    var etapes = [
      function () { return document.fonts && document.fonts.load ? Promise.all([document.fonts.load('800 20px "Baloo 2"'), document.fonts.load('700 16px Nunito')]).catch(function () {}) : null; },
      function () { etat.reglages = Nid.reglages(); },
      function () { etat.perms = Nid.permissions(); },
      function () { Nid.journal(); Nid.corbeille(); },
      function () { if (etat.perms.fichiers) return enchainer('purge').catch(function () {}); },
      function () { return new Promise(function (r) { setTimeout(r, 250); }); }
    ];
    var i = 0;
    function suite() {
      if (i >= etapes.length) { setProgress(100); pret(); return; }
      Promise.resolve(etapes[i]()).then(function () { i++; setProgress(i / etapes.length * 100); suite(); });
    }
    function pret() {
      var go = $('#ch-go');
      go.classList.remove('cache');
      go.classList.add('rebond');
      go.onclick = function () {
        clearInterval(minuteurLore);
        ecran.classList.add('cache');
        $('#app').classList.remove('cache');
        entrer();
      };
    }
    suite();
  }

  function entrer() {
    etat.perms = Nid.permissions();
    if (!etat.perms.fichiers) { afficherRacine('acces'); return; }
    afficherRacine('accueil');
    analyser();
  }

  // ================================================================
  //  NAVIGATION
  // ================================================================

  function afficherRacine(nom) {
    etat.pile = [nom];
    etat.onglet = nom;
    $('#nav').classList.toggle('cache', nom === 'acces');
    $$('#nav button').forEach(function (b) { b.classList.toggle('actif', b.dataset.onglet === nom); });
    rendre(false);
  }
  function ouvrir(nom) { etat.pile.push(nom); rendre(false); }
  function retour() { if (etat.pile.length > 1) { etat.pile.pop(); rendre(true); return true; } return false; }
  function courante() { return etat.pile[etat.pile.length - 1]; }

  function rendre(arriere) {
    var nom = courante();
    // Chaque liste a sa propre sélection : rien ne passe d'un écran à l'autre.
    if (etat.vueSel !== nom) { etat.selection = {}; etat.selInit = null; etat.vueSel = nom; }
    var conteneur = $('#vues');
    var ancienne = $('.vue', conteneur);
    var defil = ancienne && ancienne.dataset.nom === nom ? ancienne.scrollTop : 0;
    var v = document.createElement('div');
    v.className = 'vue' + (arriere ? ' arriere' : '');
    v.dataset.nom = nom;
    v.innerHTML = (VUES[nom] || VUES.accueil)();
    conteneur.innerHTML = '';
    conteneur.appendChild(v);
    if (defil) { v.style.animation = 'none'; v.scrollTop = defil; }
    var lien = LIENS[nom];
    if (lien) lien(v);
    $$('[data-retour]', v).forEach(function (b) { b.onclick = retour; });
  }
  function rafraichir() { rendre(false); var v = $('.vue'); if (v) v.style.animation = 'none'; }

  $$('#nav button').forEach(function (b) {
    b.onclick = function () { if (etat.pile.length === 1 && etat.onglet === b.dataset.onglet) return; afficherRacine(b.dataset.onglet); };
  });

  window.nidArriere = function () {
    if (!$('#travail').classList.contains('cache')) return true;
    if (!$('#feuille').classList.contains('cache')) { fermerFeuille(); return true; }
    if (retour()) return true;
    if (etat.onglet !== 'accueil' && etat.onglet !== 'acces') { afficherRacine('accueil'); return true; }
    return false;
  };

  window.nidReprise = function () {
    if ($('#app').classList.contains('cache')) return;
    var avant = etat.perms;
    etat.perms = Nid.permissions();
    if (etat.onglet === 'acces' && etat.perms.fichiers) { afficherRacine('accueil'); analyser(); return; }
    if (!etat.perms.fichiers && etat.onglet !== 'acces') { afficherRacine('acces'); return; }
    var nom = courante();
    if (nom === 'applis' && (etat.applis || avant.usage !== etat.perms.usage)) chargerApplis();
    else if (nom === 'reglages' || nom === 'corbeille' || nom === 'lanceur' || nom === 'accueil') rafraichir();
  };

  function entete(titre, sous, avecRetour) {
    return '<header class="entete"><div class="ligne">' +
      (avecRetour ? '<button class="retour" data-retour type="button" aria-label="Retour">' + I('i-retour') + '</button>' : '') +
      '<div><h1>' + titre + '</h1>' + (sous ? '<p>' + sous + '</p>' : '') + '</div></div></header>';
  }

  // ================================================================
  //  ANALYSE
  // ================================================================

  function analyser() {
    if (etat.analyseEnCours) return etat.analyseEnCours;
    etat.analyseProgres = { n: 0 };
    etat.analyseErreur = null;
    if (courante() === 'accueil') rafraichir();
    etat.analyseEnCours = enchainer('analyse', {}, function (p) {
      etat.analyseProgres = p;
      var t = $('#analyse-texte');
      if (t) t.textContent = 'La pie fait le tour… ' + Nid.pluriel(p.n, 'fichier vu', 'fichiers vus');
    }).then(function (a) {
      etat.analyse = a;
    }, function (e) {
      etat.analyseErreur = e && e.message ? e.message : "L'inspection n'a pas pu se terminer.";
    }).then(function () {
      etat.analyseEnCours = null;
      etat.analyseProgres = null;
      var v = courante();
      if (['accueil', 'telechargements', 'captures', 'photos', 'gros', 'inutiles', 'vides'].indexOf(v) >= 0) rafraichir();
    });
    return etat.analyseEnCours;
  }

  function score(a) {
    if (!a) return null;
    var p = 0;
    p += Math.min(25, a.telechargements.length * 1.5);
    p += Math.min(15, a.captures / 4);
    p += Math.min(15, a.inutiles.length / 3 + a.tailleInutiles / (100 * 1048576) * 5);
    p += Math.min(10, a.vides.length);
    if (a.doublonsConnus > 0) p += Math.min(20, a.doublonsConnus / 2);
    p += Math.min(5, a.gros.length / 4);
    if (a.total && a.libre / a.total < 0.1) p += 10;
    return Math.max(0, Math.round(100 - p));
  }

  function phraseScore(s) {
    if (s >= 95) return ['Nid impeccable', 'Tout est à sa place. La pie est fière de toi.'];
    if (s >= 80) return ['Presque parfait', 'Quelques brindilles traînent encore.'];
    if (s >= 55) return ['Un peu de bazar', 'Un geste et tout retrouve sa place.'];
    return ['Gros bazar', 'Pas de panique : la pie s\'en occupe.'];
  }

  // ================================================================
  //  VUES
  // ================================================================

  var VUES = {}, LIENS = {};

  // ---------- Accès aux fichiers ----------
  VUES.acces = function () {
    var a11 = etat.perms.android >= 30;
    return '<div class="acces">' +
      '<div class="haut"><svg viewBox="0 0 200 170" aria-hidden="true"><use href="#emb-nid"/></svg>' +
      '<h1>Laisse entrer la pie</h1>' +
      '<p class="intro-t">Pour ranger ton téléphone, Nid doit pouvoir voir et déplacer tes fichiers.</p></div>' +
      '<ul class="promesses">' +
      '<li>' + I('i-cadenas') + '<span>Rien ne quitte ton téléphone. Nid n\'a même pas accès à internet.</span></li>' +
      '<li>' + I('i-annuler') + '<span>Chaque rangement s\'annule d\'un geste, depuis l\'historique.</span></li>' +
      '<li>' + I('i-corbeille') + '<span>Rien n\'est effacé d\'un coup : tout passe par la corbeille de Nid pendant ' + (etat.reglages.joursCorbeille || 30) + ' jours.</span></li>' +
      '<li>' + I('i-dossier') + '<span>Les données des applis (dossier Android) ne sont jamais touchées.</span></li>' +
      '</ul>' +
      '<button id="b-acces" class="btn btn-terre large" type="button">Autoriser l\'accès aux fichiers</button>' +
      '<p class="etapes">' + (a11 ? 'Dans la page qui s\'ouvre, active « Autoriser la gestion de tous les fichiers », puis reviens ici.' : 'Android va te demander l\'accès à tes photos et fichiers.') + '</p>' +
      '</div>';
  };
  LIENS.acces = function (v) {
    $('#b-acces', v).onclick = function () { Nid.appel('demanderFichiers'); };
  };

  // ---------- Accueil ----------
  VUES.accueil = function () {
    var a = etat.analyse;
    var s = score(a);
    var html = '<header class="entete"><div class="score-zone">';
    if (a) {
      var couleur = s >= 80 ? 'var(--mousse)' : s >= 55 ? '#E3B24A' : 'var(--terre)';
      var c = 2 * Math.PI * 46;
      html += '<div class="anneau"><svg viewBox="0 0 112 112"><circle cx="56" cy="56" r="46" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="14"/>' +
        '<circle cx="56" cy="56" r="46" fill="none" stroke="#1C2620" stroke-width="18" stroke-dasharray="' + (c * s / 100) + ' ' + c + '" stroke-linecap="round"/>' +
        '<circle cx="56" cy="56" r="46" fill="none" stroke="' + couleur + '" stroke-width="11" stroke-dasharray="' + (c * s / 100) + ' ' + c + '" stroke-linecap="round"/></svg>' +
        '<div class="val"><div>' + s + '<small>sur 100</small></div></div></div>';
      var ph = phraseScore(s);
      html += '<div class="score-texte"><h1>' + ph[0] + '</h1><p>' + ph[1] + '</p></div>';
    } else {
      html += '<svg viewBox="0 0 120 100" style="width:104px;height:88px;flex:none" class="tr-pie"><use href="#pie"/></svg>' +
        '<div class="score-texte"><h1>' + (etat.analyseErreur ? 'Inspection arrêtée' : 'Inspection du nid') + '</h1><p id="analyse-texte">' +
        (etat.analyseErreur ? E(etat.analyseErreur) : 'La pie fait le tour… ' + Nid.pluriel(etat.analyseProgres ? etat.analyseProgres.n : 0, 'fichier vu', 'fichiers vus')) + '</p></div>';
    }
    html += '</div></header>';

    if (!a) {
      if (etat.analyseErreur) html += '<div class="vide-etat"><button id="b-relancer" class="btn btn-terre" type="button">Relancer l\'inspection</button></div>';
      else html += '<div class="chargement-l"><span class="point-anim"></span>Ça prend quelques secondes la première fois.</div>';
      return html;
    }

    // Stockage
    var utilise = a.total - a.libre;
    html += '<div class="stockage"><div class="titre-l"><span>Stockage</span><span>' + Nid.taille(utilise) + ' sur ' + Nid.taille(a.total) + ' · ' + Nid.taille(a.libre) + ' libres</span></div><div class="pile">';
    var cles = Object.keys(CATS);
    var somme = 0;
    cles.forEach(function (k) { somme += a.categories[k].taille; });
    cles.forEach(function (k) {
      var pc = a.total ? a.categories[k].taille / a.total * 100 : 0;
      if (pc > 0.4) html += '<i class="c-' + k + '" style="width:' + pc.toFixed(2) + '%"></i>';
    });
    var systeme = Math.max(0, utilise - somme);
    if (a.total && systeme / a.total > 0.004) html += '<i style="width:' + (systeme / a.total * 100).toFixed(2) + '%;background:#8C8572"></i>';
    html += '</div><div class="legende">';
    cles.forEach(function (k) {
      if (a.categories[k].taille > 0) html += '<span><b class="c-' + k + '"></b>' + CATS[k].nom.replace(/ d'applis| et sons/, '') + ' ' + Nid.taille(a.categories[k].taille) + '</span>';
    });
    html += '<span><b style="background:#8C8572"></b>Applis et système ' + Nid.taille(systeme) + '</span></div></div>';

    // Gros bouton
    var plan = planRangement(a);
    html += '<div class="gros-bouton"><button id="b-tout" class="btn btn-terre" type="button"' + (plan.total ? '' : ' disabled') + '>' + I('i-balai') + (plan.total ? 'Tout ranger' : 'Rien à ranger') + '</button>' +
      '<p class="astuce">' + (plan.total ? Nid.pluriel(plan.total, 'chose', 'choses') + ' à remettre en place · tout s\'annule' : 'Dernière inspection : ' + heure(a.date)) + '</p></div>';

    // Outils
    function outil(id, ico, couleur, titre, detail, n, classe) {
      var badge = n === null ? '<span class="badge neutre">' + I('i-fleche').replace('<svg', '<svg style="width:18px;height:18px"') + '</span>'
        : n > 0 ? '<span class="badge">' + (n > 999 ? '999+' : n) + '</span>' : '<span class="badge ok">' + I('i-coche') + '</span>';
      return '<button class="outil ' + (classe || '') + '" data-ouvrir="' + id + '" type="button"><span class="pastille" style="background:' + couleur + '">' + I(ico) + '</span>' +
        '<span class="txt"><b>' + titre + '</b><span>' + detail + '</span></span>' + badge + '</button>';
    }
    var nTel = a.telechargements.length;
    var tailleInut = a.tailleInutiles;
    html += '<h2 class="section-titre">À ranger</h2><div class="outils">';
    html += outil('lanceur', 'i-maison', '#7BAE5E', 'Écran d\'accueil rangé', window.NidNatif && NidNatif.estAccueil && NidNatif.estAccueil() ? 'Actif : tes applis sont en dossiers' : 'Tes applis classées en dossiers', null, 'chaud');
    html += outil('telechargements', 'i-telechargement', '#E3B24A', 'Téléchargements', nTel ? 'En vrac dans Download · ' + Nid.pluriel(nTel, 'fichier', 'fichiers') : 'Tout est classé par type', nTel, nTel > 10 ? 'chaud' : '');
    html += outil('captures', 'i-capture', '#5E8FA8', 'Captures d\'écran', a.captures ? 'À classer par mois' : 'Classées par mois', a.captures, '');
    html += outil('photos', 'i-photo', '#7BAE5E', 'Photos de l\'appareil', a.photosAppareil ? Nid.pluriel(a.photosAppareil, 'photo ou vidéo', 'photos et vidéos') + ' en vrac' : 'Classées par mois', etat.reglages.inclurePhotos ? a.photosAppareil : null, 'calme');
    html += '</div><h2 class="section-titre">À nettoyer</h2><div class="outils">';
    html += outil('doublons', 'i-doublon', '#D8643A', 'Doublons', a.doublonsConnus < 0 ? 'Fichiers en double, à chercher' : a.doublonsConnus ? Nid.taille(a.doublonsPerte) + ' gaspillés' : 'Aucun doublon trouvé', a.doublonsConnus < 0 ? null : a.doublonsConnus, a.doublonsConnus > 0 ? 'chaud' : '');
    html += outil('inutiles', 'i-balai', '#E3B24A', 'Fichiers inutiles', a.inutiles.length ? Nid.taille(tailleInut) + ' à récupérer' : 'Rien d\'inutile', a.inutiles.length, '');
    html += outil('gros', 'i-gros', '#9C6B3E', 'Gros fichiers', a.gros.length ? 'Plus de ' + (etat.reglages.seuilGrosMo || 50) + ' Mo chacun' : 'Aucun fichier énorme', a.gros.length ? a.gros.length : 0, 'calme');
    html += outil('vides', 'i-dossier', '#B9AE97', 'Dossiers vides', a.vides.length ? 'Coquilles vides à retirer' : 'Aucun dossier vide', a.vides.length, 'calme');
    html += '</div><h2 class="section-titre">Le reste</h2><div class="outils">';
    html += outil('applis', 'i-appli', '#2F6B5A', 'Applis dormantes', 'Celles que tu n\'ouvres plus', null, '');
    html += outil('corbeille', 'i-corbeille', '#B9AE97', 'Corbeille de Nid', a.corbeille ? Nid.pluriel(a.corbeille, 'élément', 'éléments') + ' récupérables' : 'Vide', a.corbeille ? a.corbeille : null, 'calme');
    html += '</div><p class="pied">' + Nid.nombre(a.fichiers) + ' fichiers inspectés · ' + heure(a.date) + '</p>';
    return html;
  };
  LIENS.accueil = function (v) {
    var b = $('#b-relancer', v);
    if (b) b.onclick = function () { analyser(); };
    var t = $('#b-tout', v);
    if (t) t.onclick = feuilleToutRanger;
    $$('[data-ouvrir]', v).forEach(function (o) { o.onclick = function () { ouvrir(o.dataset.ouvrir); }; });
  };

  function heure(ms) {
    var d = new Date(ms);
    var j = new Date().toDateString() === d.toDateString() ? "aujourd'hui" : Nid.date(ms);
    return j + ' à ' + d.getHours() + 'h' + String(d.getMinutes()).padStart(2, '0');
  }

  function planRangement(a) {
    var p = {
      telechargements: a.telechargements.length,
      captures: a.captures,
      photos: etat.reglages.inclurePhotos ? a.photosAppareil : 0,
      inutiles: a.inutiles.length,
      vides: a.vides.length
    };
    p.total = p.telechargements + p.captures + p.photos + p.inutiles + p.vides;
    return p;
  }

  // ---------- Tout ranger ----------
  function feuilleToutRanger() {
    var a = etat.analyse;
    var p = planRangement(a);
    var lignes = [
      ['telechargements', 'i-telechargement', 'Classer ' + Nid.pluriel(p.telechargements, 'téléchargement', 'téléchargements'), 'Dans Download, un dossier par type'],
      ['captures', 'i-capture', 'Classer ' + Nid.pluriel(p.captures, 'capture', 'captures') + ' d\'écran', 'Un dossier par mois'],
      ['photos', 'i-photo', 'Classer ' + Nid.pluriel(p.photos, 'photo', 'photos') + ' de l\'appareil', 'Un dossier par mois dans DCIM/Camera'],
      ['inutiles', 'i-balai', 'Retirer ' + Nid.pluriel(p.inutiles, 'fichier inutile', 'fichiers inutiles'), Nid.taille(a.tailleInutiles) + ' récupérés, via la corbeille'],
      ['vides', 'i-dossier', 'Supprimer ' + Nid.pluriel(p.vides, 'dossier vide', 'dossiers vides'), 'Ils ne contiennent rien du tout']
    ].filter(function (l) { return p[l[0]] > 0; });
    var choix = {};
    lignes.forEach(function (l) { choix[l[0]] = true; });
    var html = '<div class="poignee"></div><h2>Tout ranger</h2><p class="sous">Voilà ce que la pie va faire. Décoche ce que tu veux garder tel quel.</p><div class="liste">';
    lignes.forEach(function (l) {
      html += '<div class="elem"><span class="ico" style="background:var(--papier-2)">' + I(l[1]) + '</span><span class="info"><b>' + l[2] + '</b><span>' + l[3] + '</span></span>' +
        '<button class="case on" data-choix="' + l[0] + '" type="button" aria-label="Inclure">' + '<i>' + I('i-coche') + '</i></button></div>';
    });
    html += '</div><div class="actions"><button id="f-go" class="btn btn-terre" type="button">' + I('i-balai') + 'Ranger maintenant</button>' +
      '<button class="btn btn-clair petit" data-fermer type="button">Plus tard</button></div>' +
      '<p class="astuce">Tout s\'annule depuis l\'historique. Les fichiers retirés restent ' + (etat.reglages.joursCorbeille || 30) + ' jours dans la corbeille de Nid.</p>';
    ouvrirFeuille(html, function (f) {
      $$('[data-choix]', f).forEach(function (b) {
        b.onclick = function () {
          choix[b.dataset.choix] = !choix[b.dataset.choix];
          b.classList.toggle('on', choix[b.dataset.choix]);
          $('#f-go', f).disabled = !Object.keys(choix).some(function (k) { return choix[k]; });
        };
      });
      $('#f-go', f).onclick = function () {
        fermerFeuille();
        var params = { titre: 'Grand rangement' };
        if (choix.telechargements) params.telechargements = true;
        if (choix.captures) params.captures = true;
        if (choix.photos) params.photos = true;
        if (choix.inutiles) params.corbeille = a.inutiles.map(function (x) { return x.chemin; });
        if (choix.vides) params.vides = a.vides;
        lancerRangement(params, 'Grand rangement');
      };
    });
  }

  var TEXTES_ETAPES = {
    analyse: 'Inspection', telechargements: 'Classe les téléchargements', captures: 'Classe les captures',
    photos: 'Classe les photos', corbeille: 'Met de côté dans la corbeille', 'doublons-liste': 'Fait l\'inventaire',
    'doublons-compare': 'Compare les fichiers un à un', applis: 'Fait le tour des applis'
  };

  /** Affiche l'écran de travail, lance la tâche, affiche le résultat. */
  function travail(titre, nom, params) {
    var t = $('#travail');
    $('#tr-titre').textContent = titre;
    $('#tr-detail').textContent = etat.analyseEnCours ? 'La pie finit son inspection…' : 'C\'est parti…';
    $('#tr-barre').style.width = '4%';
    t.classList.remove('cache');
    var stop = $('#tr-stop');
    stop.disabled = false;
    stop.onclick = function () { stop.disabled = true; Nid.arreter(); };
    var pas = 4;
    return enchainer(nom, params, function (p) {
      var txt = TEXTES_ETAPES[p.etape] || 'Au travail';
      if (p.etape === 'doublons-compare') {
        var tot = parseInt(p.detail, 10) || 1;
        $('#tr-barre').style.width = Math.min(100, 10 + p.n / tot * 90) + '%';
        $('#tr-detail').textContent = txt + ' : ' + Nid.nombre(p.n) + ' sur ' + Nid.nombre(tot);
      } else {
        pas = Math.min(92, pas + (95 - pas) * 0.06);
        $('#tr-barre').style.width = pas + '%';
        $('#tr-detail').textContent = txt + ' · ' + Nid.nombre(p.n) + (p.detail ? ' · ' + p.detail : '');
      }
    }).then(function (r) {
      $('#tr-barre').style.width = '100%';
      return new Promise(function (ok) { setTimeout(function () { t.classList.add('cache'); ok(r); }, 250); });
    }, function (e) {
      t.classList.add('cache');
      throw e;
    });
  }

  function lancerRangement(params, titre) {
    travail('La pie range', 'ranger', params).then(function (r) {
      Nid.fanfare();
      Nid.vibrer(30);
      var lignes = [];
      if (r.telechargements) lignes.push(Nid.pluriel(r.telechargements, 'téléchargement classé', 'téléchargements classés'));
      if (r.captures) lignes.push(Nid.pluriel(r.captures, 'capture classée', 'captures classées'));
      if (r.photos) lignes.push(Nid.pluriel(r.photos, 'photo classée', 'photos classées'));
      if (r.corbeille) lignes.push(Nid.pluriel(r.corbeille, 'fichier mis de côté', 'fichiers mis de côté'));
      if (r.vides) lignes.push(Nid.pluriel(r.vides, 'dossier vide retiré', 'dossiers vides retirés'));
      var total = r.telechargements + r.captures + r.photos + r.corbeille + r.vides;
      var html = '<div class="poignee"></div><div class="vide-etat" style="padding-top:4px"><svg viewBox="0 0 200 170"><use href="#emb-nid"/></svg>' +
        '<h2>' + (total ? 'C\'est rangé !' : 'Rien n\'a bougé') + '</h2><p>' + (lignes.length ? lignes.join(' · ') : 'Les fichiers récents (moins d\'une minute) sont laissés tranquilles.') + '</p>' +
        (r.erreurs ? '<p style="color:var(--terre-2)">' + Nid.pluriel(r.erreurs, 'fichier n\'a pas pu bouger', 'fichiers n\'ont pas pu bouger') + ' (protégé ou en cours d\'utilisation).</p>' : '') +
        '</div><div class="actions"><button class="btn btn-mousse" data-fermer type="button">' + I('i-coche') + 'Parfait</button>' +
        (r.session ? '<button id="f-annuler" class="btn btn-clair petit" type="button">' + I('i-annuler') + 'Annuler ce rangement</button>' : '') + '</div>';
      ouvrirFeuille(html, function (f) {
        var b = $('#f-annuler', f);
        if (b) b.onclick = function () { fermerFeuille(); annulerSession(r.session); };
      });
      apresChangement();
    }, erreurTache);
  }

  function erreurTache(e) {
    if (e && e.code === 'annule') { Nid.toast('Arrêté. Ce qui a déjà été fait reste dans l\'historique.'); apresChangement(); return; }
    if (e && e.code === 'acces') { etat.perms = Nid.permissions(); afficherRacine('acces'); return; }
    Nid.toast((e && e.message) || 'Un souci est survenu.');
  }

  function apresChangement() {
    etat.selection = {};
    analyser();
  }

  function annulerSession(id) {
    travail('La pie remet tout en place', 'annulerSession', { id: id }).then(function (r) {
      Nid.toast(r.remis ? (r.remis > 1 ? Nid.nombre(r.remis) + ' fichiers remis à leur place d\'origine.' : 'Un fichier remis à sa place d\'origine.') : 'Rien à remettre en place.');
      etat.doublons = null;
      if (courante() === 'historique') rafraichir();
      apresChangement();
    }, erreurTache);
  }

  // ---------- Feuille du bas ----------
  function ouvrirFeuille(html, lien) {
    var f = $('#feuille');
    f.innerHTML = html;
    f.classList.remove('cache');
    $('#feuille-fond').classList.remove('cache');
    f.scrollTop = 0;
    $$('[data-fermer]', f).forEach(function (b) { b.onclick = fermerFeuille; });
    if (lien) lien(f);
  }
  function fermerFeuille() {
    $('#feuille').classList.add('cache');
    $('#feuille-fond').classList.add('cache');
  }
  $('#feuille-fond').onclick = fermerFeuille;

  function confirmer(titre, texte, bouton, fn, danger) {
    ouvrirFeuille('<div class="poignee"></div><h2>' + titre + '</h2><p class="sous">' + texte + '</p><div class="actions">' +
      '<button id="f-ok" class="btn ' + (danger ? 'btn-terre' : 'btn-mousse') + '" type="button">' + bouton + '</button>' +
      '<button class="btn btn-clair petit" data-fermer type="button">Non, laisser</button></div>', function (f) {
      $('#f-ok', f).onclick = function () { fermerFeuille(); fn(); };
    });
  }

  // ================================================================
  //  LISTES À COCHER (gros fichiers, inutiles, doublons, vides, corbeille)
  // ================================================================

  var LIMITE = 150;

  function ligneFichier(f, opts) {
    var cat = CATS[f.cat] || CATS.autres;
    var coche = !!etat.selection[f.chemin];
    var detail = opts.detail ? opts.detail(f) : (E(f.dossier) + ' · ' + Nid.date(f.date));
    return '<div class="elem' + (opts.garde && opts.garde(f) ? ' garde-l' : '') + '">' +
      '<span class="ico c-' + (f.cat || 'autres') + '">' + I(opts.ico || cat.ico) + '</span>' +
      '<span class="info" ' + (opts.ouvrable === false ? '' : 'data-voir="' + E(f.chemin) + '"') + '><b>' + E(f.nom) + '</b><span>' + detail + '</span></span>' +
      (f.taille !== undefined ? '<span class="cote">' + Nid.taille(f.taille) + '</span>' : '') +
      (opts.cocher === false ? '' : '<button class="case' + (coche ? ' on' : '') + '" data-case="' + E(f.chemin) + '" type="button" aria-label="Choisir"><i>' + I('i-coche') + '</i></button>') +
      '</div>';
  }

  function selectionnes() { return Object.keys(etat.selection).filter(function (k) { return etat.selection[k]; }); }

  function lierListe(v, tailles, majBouton, verif) {
    $$('[data-case]', v).forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset['case'];
        var nouveau = !etat.selection[k];
        if (verif && !verif(k, nouveau)) return;
        etat.selection[k] = nouveau;
        b.classList.toggle('on', nouveau);
        majBouton();
      };
    });
    $$('[data-voir]', v).forEach(function (s) { s.onclick = function () { Nid.appel('ouvrirFichier', s.dataset.voir); }; });
  }

  function tailleSelection(liste) {
    var t = 0;
    liste.forEach(function (f) { if (etat.selection[f.chemin]) t += f.taille || 0; });
    return t;
  }

  function videEtat(titre, texte, bouton) {
    return '<div class="vide-etat"><svg viewBox="0 0 120 100"><use href="#pie"/></svg><h2>' + titre + '</h2><p>' + texte + '</p>' + (bouton || '') + '</div>';
  }

  function attenteAnalyse() {
    if (etat.analyse) return '';
    return etat.analyseErreur ? videEtat('Inspection arrêtée', E(etat.analyseErreur), '<button class="btn btn-terre" data-relancer type="button">Relancer</button>')
      : '<div class="chargement-l"><span class="point-anim"></span>La pie termine son inspection…</div>';
  }
  function lierRelance(v) { var b = $('[data-relancer]', v); if (b) b.onclick = function () { analyser(); rafraichir(); }; }

  function corbeilleChemins(chemins, titre) {
    travail('La pie met de côté', 'ranger', { titre: titre, corbeille: chemins }).then(function (r) {
      Nid.fanfare();
      var msg = Nid.pluriel(r.corbeille, 'fichier mis', 'fichiers mis') + ' dans la corbeille de Nid' + (r.erreurs ? ' · ' + r.erreurs + ' bloqué(s)' : '') + '.';
      if (r.session) Nid.toast(msg, 'Annuler', function () { annulerSession(r.session); }); else Nid.toast(msg);
      if (etat.doublons) {
        var sortis = {};
        chemins.forEach(function (c) { sortis[c] = 1; });
        etat.doublons.groupes = etat.doublons.groupes.map(function (g) {
          return { taille: g.taille, fichiers: g.fichiers.filter(function (f) { return !sortis[f.chemin]; }) };
        }).filter(function (g) { return g.fichiers.length > 1; });
      }
      apresChangement();
      rafraichir();
    }, erreurTache);
  }

  // ---------- Téléchargements ----------
  VUES.telechargements = function () {
    var a = etat.analyse;
    var html = entete('Téléchargements', 'Chaque fichier rejoint le dossier de son type', true);
    if (!a) return html + attenteAnalyse();
    var l = a.telechargements;
    if (!l.length) return html + videEtat('Download est rangé', 'Tous tes téléchargements sont classés : Images, Documents, Vidéos, Musique, Archives, Applis.');
    var groupes = {};
    l.forEach(function (f) { (groupes[f.cat] = groupes[f.cat] || []).push(f); });
    html += '<div class="resume"><svg class="pie-mini" viewBox="0 0 120 100"><use href="#pie"/></svg><p><b>' + Nid.pluriel(l.length, 'fichier en vrac', 'fichiers en vrac') + '</b>La pie va les classer dans ' + Nid.pluriel(Object.keys(groupes).length, 'dossier', 'dossiers') + ' du dossier Download.</p></div>';
    Object.keys(CATS).forEach(function (k) {
      var g = groupes[k];
      if (!g) return;
      html += '<div class="groupe"><div class="groupe-t"><span>Vers Download/' + DOSSIER_TEL[k] + '</span><span>' + g.length + '</span></div><div class="liste">';
      g.slice(0, 40).forEach(function (f) { html += ligneFichier(f, { cocher: false, detail: function (x) { return Nid.date(x.date); } }); });
      if (g.length > 40) html += '<div class="elem"><span class="info"><span>et ' + (g.length - 40) + ' autres</span></span></div>';
      html += '</div></div>';
    });
    html += '<div class="barre-action"><button id="b-go" class="btn btn-terre" type="button">' + I('i-balai') + 'Classer les ' + l.length + ' fichiers</button></div>';
    return html;
  };
  LIENS.telechargements = function (v) {
    lierRelance(v);
    $$('[data-voir]', v).forEach(function (s) { s.onclick = function () { Nid.appel('ouvrirFichier', s.dataset.voir); }; });
    var b = $('#b-go', v);
    if (b) b.onclick = function () { lancerRangement({ titre: 'Téléchargements classés', telechargements: true }); };
  };

  // ---------- Captures et photos ----------
  function vueParMois(titre, sous, n, cle, texteVide, avert) {
    var html = entete(titre, sous, true);
    if (!etat.analyse) return html + attenteAnalyse();
    if (!n) return html + videEtat('Déjà rangé', texteVide);
    var mois = new Date().toISOString().slice(0, 7);
    html += '<div class="resume"><svg class="pie-mini" viewBox="0 0 120 100"><use href="#pie"/></svg><p><b>' + Nid.pluriel(n, 'fichier en vrac', 'fichiers en vrac') + '</b>Chacun rejoindra le dossier de son mois, par exemple « ' + mois + ' ».</p></div>';
    if (avert) html += '<div class="resume" style="background:#F8DCCB"><p>' + avert + '</p></div>';
    html += '<div class="barre-action"><button id="b-go" class="btn btn-terre" type="button">' + I('i-balai') + 'Classer par mois</button></div>';
    return html;
  }
  VUES.captures = function () {
    return vueParMois('Captures d\'écran', 'Un dossier par mois, plus facile à retrouver', etat.analyse ? etat.analyse.captures : 0, 'captures',
      'Tes captures d\'écran sont classées par mois.');
  };
  LIENS.captures = function (v) {
    lierRelance(v);
    var b = $('#b-go', v);
    if (b) b.onclick = function () { lancerRangement({ titre: 'Captures classées', captures: true }); };
  };
  VUES.photos = function () {
    return vueParMois('Photos de l\'appareil', 'DCIM/Camera, classé par mois', etat.analyse ? etat.analyse.photosAppareil : 0, 'photos',
      'Les photos de l\'appareil sont classées par mois.',
      'Ta galerie affichera un album par mois. Si tu préfères un seul grand album, ne classe pas les photos (Réglages > Photos de l\'appareil).');
  };
  LIENS.photos = function (v) {
    lierRelance(v);
    var b = $('#b-go', v);
    if (b) b.onclick = function () { lancerRangement({ titre: 'Photos classées', photos: true }); };
  };

  // ---------- Fichiers inutiles ----------
  VUES.inutiles = function () {
    var a = etat.analyse;
    var html = entete('Fichiers inutiles', 'Restes de téléchargements, fichiers vides, caches', true);
    if (!a) return html + attenteAnalyse();
    var l = a.inutiles;
    if (!l.length) return html + videEtat('Rien d\'inutile', 'Pas de téléchargement interrompu, pas de fichier vide, pas d\'installeur oublié.');
    if (!etat.selInit || etat.selInit !== 'inutiles' + a.date) { etat.selection = {}; l.forEach(function (f) { etat.selection[f.chemin] = true; }); etat.selInit = 'inutiles' + a.date; }
    var groupes = {};
    l.forEach(function (f) { (groupes[f.raison] = groupes[f.raison] || []).push(f); });
    Object.keys(groupes).forEach(function (r) {
      var g = groupes[r];
      var t = 0; g.forEach(function (f) { t += f.taille; });
      html += '<div class="groupe"><div class="groupe-t"><span>' + E(r) + '</span><span>' + Nid.taille(t) + '</span></div><div class="liste">';
      g.slice(0, LIMITE).forEach(function (f) { html += ligneFichier(f, {}); });
      if (g.length > LIMITE) html += '<div class="elem"><span class="info"><span>et ' + (g.length - LIMITE) + ' autres, inclus dans le nettoyage</span></span></div>';
      html += '</div></div>';
    });
    html += '<div class="barre-action"><button id="b-go" class="btn btn-terre" type="button"></button></div>';
    return html;
  };
  LIENS.inutiles = function (v) {
    lierRelance(v);
    if (!etat.analyse || !etat.analyse.inutiles.length) return;
    var l = etat.analyse.inutiles;
    var b = $('#b-go', v);
    function maj() {
      var n = selectionnes().length;
      b.innerHTML = I('i-balai') + (n ? 'Nettoyer ' + n + ' · ' + Nid.taille(tailleSelection(l)) : 'Choisis des fichiers');
      b.disabled = !n;
    }
    lierListe(v, l, maj);
    maj();
    b.onclick = function () { corbeilleChemins(selectionnes(), 'Nettoyage'); };
  };

  // ---------- Gros fichiers ----------
  VUES.gros = function () {
    var a = etat.analyse;
    var html = entete('Gros fichiers', 'Plus de ' + (etat.reglages.seuilGrosMo || 50) + ' Mo · touche un nom pour l\'ouvrir', true);
    if (!a) return html + attenteAnalyse();
    if (!a.gros.length) return html + videEtat('Aucun fichier énorme', 'Rien ne dépasse ' + (etat.reglages.seuilGrosMo || 50) + ' Mo. Tu peux changer ce seuil dans les réglages.');
    var cats = {};
    a.gros.forEach(function (f) { cats[f.cat] = 1; });
    html += '<div class="puces"><button class="puce' + (etat.filtreGros === 'tout' ? ' actif' : '') + '" data-filtre="tout" type="button">Tout</button>';
    Object.keys(CATS).forEach(function (k) {
      if (cats[k]) html += '<button class="puce' + (etat.filtreGros === k ? ' actif' : '') + '" data-filtre="' + k + '" type="button">' + CATS[k].nom + '</button>';
    });
    html += '</div><div class="liste">';
    a.gros.filter(function (f) { return etat.filtreGros === 'tout' || f.cat === etat.filtreGros; })
      .forEach(function (f) { html += ligneFichier(f, {}); });
    html += '</div><div class="barre-action"><button id="b-go" class="btn btn-terre" type="button"></button></div>';
    return html;
  };
  LIENS.gros = function (v) {
    lierRelance(v);
    if (!etat.analyse || !etat.analyse.gros.length) return;
    $$('[data-filtre]', v).forEach(function (p) { p.onclick = function () { etat.filtreGros = p.dataset.filtre; rafraichir(); }; });
    var b = $('#b-go', v);
    var l = etat.analyse.gros;
    function maj() {
      var n = selectionnes().length;
      b.innerHTML = I('i-corbeille') + (n ? 'Mettre ' + n + ' à la corbeille · ' + Nid.taille(tailleSelection(l)) : 'Coche ce que tu n\'utilises plus');
      b.disabled = !n;
    }
    lierListe(v, l, maj);
    maj();
    b.onclick = function () {
      var c = selectionnes();
      confirmer('Mettre de côté ?', Nid.pluriel(c.length, 'fichier', 'fichiers') + ' (' + Nid.taille(tailleSelection(l)) + ') ira dans la corbeille de Nid. Tu pourras le récupérer pendant ' + (etat.reglages.joursCorbeille || 30) + ' jours.',
        'Oui, à la corbeille', function () { corbeilleChemins(c, 'Gros fichiers retirés'); }, true);
    };
  };

  // ---------- Dossiers vides ----------
  VUES.vides = function () {
    var a = etat.analyse;
    var html = entete('Dossiers vides', 'Des coquilles qui encombrent tes dossiers', true);
    if (!a) return html + attenteAnalyse();
    if (!a.vides.length) return html + videEtat('Aucun dossier vide', 'Chaque dossier contient quelque chose.');
    if (etat.selInit !== 'vides' + a.date) { etat.selection = {}; a.vides.forEach(function (c) { etat.selection[c] = true; }); etat.selInit = 'vides' + a.date; }
    html += '<div class="liste">';
    a.vides.slice(0, 300).forEach(function (c) {
      var morceaux = c.split('/');
      html += ligneFichier({ chemin: c, nom: morceaux[morceaux.length - 1], cat: 'archives', dossier: '' }, {
        ico: 'i-dossier', ouvrable: false, detail: function () { return E(c.replace(/^\/storage\/emulated\/0\//, '')); }
      });
    });
    html += '</div><div class="barre-action"><button id="b-go" class="btn btn-terre" type="button"></button></div>';
    return html;
  };
  LIENS.vides = function (v) {
    lierRelance(v);
    if (!etat.analyse || !etat.analyse.vides.length) return;
    var b = $('#b-go', v);
    function maj() {
      var n = selectionnes().length;
      b.innerHTML = I('i-dossier') + (n ? 'Supprimer ' + Nid.pluriel(n, 'dossier vide', 'dossiers vides') : 'Choisis des dossiers');
      b.disabled = !n;
    }
    lierListe(v, [], maj);
    maj();
    b.onclick = function () { lancerRangement({ titre: 'Dossiers vides retirés', vides: selectionnes() }); };
  };

  // ---------- Doublons ----------
  VUES.doublons = function () {
    var html = entete('Doublons', 'Le même fichier, en plusieurs exemplaires', true);
    var d = etat.doublons;
    if (!d) {
      return html + videEtat('Chercher les doublons', 'La pie compare tes fichiers octet par octet : deux fichiers ne sont « en double » que s\'ils sont strictement identiques. Ça peut prendre une minute.',
        '<button id="b-chercher" class="btn btn-terre" type="button">' + I('i-loupe') + 'Lancer la recherche</button>');
    }
    if (!d.groupes.length) return html + videEtat('Aucun doublon', 'Chaque fichier est unique. Bravo.', '<button id="b-chercher" class="btn btn-clair petit" type="button">Chercher à nouveau</button>');
    if (etat.selInit !== 'doublons' + d.date) {
      etat.selection = {};
      d.groupes.forEach(function (g) { g.fichiers.forEach(function (f, i) { if (i > 0) etat.selection[f.chemin] = true; }); });
      etat.selInit = 'doublons' + d.date;
    }
    var perte = 0;
    d.groupes.forEach(function (g) { perte += g.taille * (g.fichiers.length - 1); });
    html += '<div class="resume"><svg class="pie-mini" viewBox="0 0 120 100"><use href="#pie"/></svg><p><b>' + Nid.taille(perte) + ' en double</b>La pie garde l\'original présumé (en vert) et propose de retirer les copies.</p></div>';
    var montres = d.groupes.slice(0, 120);
    montres.forEach(function (g, gi) {
      html += '<div class="groupe"><div class="groupe-t"><span>' + g.fichiers.length + ' exemplaires</span><span>' + Nid.taille(g.taille) + ' chacun</span></div><div class="liste">';
      g.fichiers.forEach(function (f, i) {
        html += ligneFichier(f, {
          garde: function () { return !etat.selection[f.chemin]; },
          detail: function (x) { return (!etat.selection[x.chemin] ? '<span class="garde">À garder</span> · ' : '') + E(x.dossier); }
        });
      });
      html += '</div></div>';
    });
    if (d.groupes.length > montres.length) html += '<p class="astuce">Les ' + (d.groupes.length - montres.length) + ' groupes suivants apparaîtront après ce nettoyage.</p>';
    html += '<div class="barre-action"><button id="b-go" class="btn btn-terre" type="button"></button></div>';
    return html;
  };
  LIENS.doublons = function (v) {
    var c = $('#b-chercher', v);
    if (c) c.onclick = function () {
      travail('La pie cherche les doublons', 'doublons', {}).then(function (r) {
        r.date = Date.now();
        etat.doublons = r;
        if (etat.analyse) { etat.analyse.doublonsConnus = r.nb; etat.analyse.doublonsPerte = r.perte; }
        rafraichir();
      }, erreurTache);
    };
    var d = etat.doublons;
    if (!d || !d.groupes.length) return;
    var b = $('#b-go', v);
    var tous = [];
    d.groupes.forEach(function (g) { tous = tous.concat(g.fichiers); });
    function maj() {
      var n = selectionnes().length;
      b.innerHTML = I('i-corbeille') + (n ? 'Retirer ' + Nid.pluriel(n, 'copie', 'copies') + ' · ' + Nid.taille(tailleSelection(tous)) : 'Coche les copies à retirer');
      b.disabled = !n;
    }
    lierListe(v, tous, function () { maj(); rafraichirGardes(v); }, function (chemin, nouveau) {
      if (!nouveau) return true;
      // Toujours garder au moins un exemplaire de chaque groupe.
      var g = d.groupes.filter(function (x) { return x.fichiers.some(function (f) { return f.chemin === chemin; }); })[0];
      var restants = g.fichiers.filter(function (f) { return !etat.selection[f.chemin] && f.chemin !== chemin; }).length;
      if (!restants) { Nid.toast('Il faut garder au moins un exemplaire.'); return false; }
      return true;
    });
    maj();
    b.onclick = function () { corbeilleChemins(selectionnes(), 'Doublons retirés'); };
  };
  function rafraichirGardes(v) {
    $$('.elem', v).forEach(function (el) {
      var c = $('[data-case]', el);
      if (!c) return;
      var garde = !etat.selection[c.dataset['case']];
      el.classList.toggle('garde-l', garde);
      var s = $('.info span', el);
      var g = $('.garde', s);
      if (garde && !g) s.innerHTML = '<span class="garde">À garder</span> · ' + s.innerHTML;
      if (!garde && g) s.innerHTML = s.innerHTML.replace(/^<span class="garde">À garder<\/span> · /, '');
    });
  }

  // ---------- Applis ----------
  function chargerApplis() {
    etat.applisChargement = true;
    if (courante() === 'applis') rafraichir();
    enchainer('applis', {}, function (p) {
      var t = $('#applis-txt');
      if (t) t.textContent = 'Inventaire des applis… ' + p.n;
    }).then(function (r) {
      etat.applis = r;
    }, function (e) {
      etat.applis = { applis: [], usage: false, erreur: (e && e.message) || 'Inventaire impossible.' };
    }).then(function () {
      etat.applisChargement = false;
      if (courante() === 'applis') rafraichir();
    });
  }
  VUES.applis = function () {
    var html = entete('Applis dormantes', 'Les désinstaller libère de la place', true);
    var r = etat.applis;
    if (!r || etat.applisChargement && !r) {
      if (!etat.applisChargement) setTimeout(chargerApplis, 0);
      return html + '<div class="chargement-l"><span class="point-anim"></span><span id="applis-txt">Inventaire des applis…</span></div>';
    }
    if (r.erreur) return html + videEtat('Oups', E(r.erreur), '<button class="btn btn-terre" id="b-recharger" type="button">Réessayer</button>');
    if (!r.usage) {
      html += '<div class="resume" style="background:#F8DCCB"><p><b>Qui dort vraiment ?</b>Autorise l\'accès à l\'utilisation pour savoir quand chaque appli a été ouverte pour la dernière fois.</p></div>' +
        '<button id="b-usage" class="btn btn-foret large" type="button" style="margin-bottom:14px">Autoriser l\'accès à l\'utilisation</button>';
    }
    var jours = etat.reglages.dormanteJours || 30;
    var l = r.applis.slice();
    var limite = Date.now() - jours * 86400000;
    var dormantes = r.usage ? l.filter(function (x) { return x.derniere >= 0 && x.derniere < limite && x.installee < limite; }) : [];
    var tri = etat.applisTri;
    if (!r.usage && tri === 'dormantes') tri = 'lourdes';
    html += '<div class="puces">' +
      (r.usage ? '<button class="puce' + (tri === 'dormantes' ? ' actif' : '') + '" data-tri="dormantes" type="button">Dormantes (' + dormantes.length + ')</button>' : '') +
      '<button class="puce' + (tri === 'lourdes' ? ' actif' : '') + '" data-tri="lourdes" type="button">Les plus lourdes</button>' +
      '<button class="puce' + (tri === 'anciennes' ? ' actif' : '') + '" data-tri="anciennes" type="button">Installées il y a longtemps</button></div>';
    if (tri === 'dormantes') { l = dormantes; l.sort(function (a, b) { return a.derniere - b.derniere; }); }
    else if (tri === 'lourdes') l.sort(function (a, b) { return b.taille - a.taille; });
    else l.sort(function (a, b) { return a.installee - b.installee; });
    if (!l.length) return html + videEtat('Aucune appli endormie', 'Tu as ouvert chacune de tes applis ces ' + jours + ' derniers jours.');
    html += '<div class="liste">';
    l.forEach(function (x) {
      var d = r.usage ? (x.derniere > 0 ? 'Ouverte ' + Nid.depuis(x.derniere) : 'Pas ouverte depuis un an') : 'Installée ' + Nid.depuis(x.installee);
      html += '<div class="elem"><span class="ico img">' + (x.icone ? '<img src="' + x.icone + '" alt="">' : I('i-appli')) + '</span>' +
        '<span class="info" data-infos="' + E(x.paquet) + '"><b>' + E(x.nom) + '</b><span>' + d + ' · ' + Nid.taille(x.taille) + '</span></span>' +
        '<button class="btn btn-clair petit" data-desinstaller="' + E(x.paquet) + '" type="button">Retirer</button></div>';
    });
    html += '</div><p class="astuce">La taille indiquée est celle de l\'appli, sans ses données. Touche un nom pour voir le détail dans Android.</p>';
    return html;
  };
  LIENS.applis = function (v) {
    var b = $('#b-usage', v);
    if (b) b.onclick = function () { Nid.appel('demanderUsage'); };
    var rb = $('#b-recharger', v);
    if (rb) rb.onclick = chargerApplis;
    $$('[data-tri]', v).forEach(function (p) { p.onclick = function () { etat.applisTri = p.dataset.tri; rafraichir(); }; });
    $$('[data-desinstaller]', v).forEach(function (d) { d.onclick = function () { Nid.appel('desinstaller', d.dataset.desinstaller); }; });
    $$('[data-infos]', v).forEach(function (d) { d.onclick = function () { Nid.appel('infosAppli', d.dataset.infos); }; });
  };

  // ---------- Écran d'accueil rangé ----------
  function chargerLanceur() {
    etat.lanceurChargement = true;
    if (courante() === 'lanceur') rafraichir();
    enchainer('accueil', {}).then(function (r) { etat.lanceur = r; }, function () { etat.lanceur = { applis: [] }; })
      .then(function () { etat.lanceurChargement = false; if (courante() === 'lanceur') rafraichir(); });
  }
  VUES.lanceur = function () {
    var actif = window.NidNatif && NidNatif.estAccueil ? NidNatif.estAccueil() : false;
    var html = entete('Écran d\'accueil rangé', 'Fini les icônes en vrac', true);
    html += '<div class="resume"><svg class="pie-mini" viewBox="0 0 120 100"><use href="#pie"/></svg><p><b>' +
      (actif ? 'Nid est ton écran d\'accueil' : 'La pie range tes applis') + '</b>' +
      (actif ? 'Appuie sur le bouton Accueil pour voir tes dossiers. Appui long sur une appli pour la déplacer.'
        : 'Nid remplace ton écran d\'accueil par le sien : chaque appli rangée dans un dossier, ton fond d\'écran gardé.') + '</p></div>';
    var r = etat.lanceur;
    if (!r) {
      if (!etat.lanceurChargement) setTimeout(chargerLanceur, 0);
      html += '<div class="chargement-l"><span class="point-anim"></span>La pie trie tes applis…</div>';
    } else {
      var choix = {};
      try { choix = JSON.parse(NidNatif.accueilChoix()); } catch (e) { /* rien */ }
      var dos = choix.dossiers || {};
      var groupes = {};
      r.applis.forEach(function (a) { var d = dos[a.cle] || a.cat; (groupes[d] = groupes[d] || []).push(a); });
      html += '<h2 class="section-titre">Aperçu de tes dossiers</h2><div class="liste">';
      Nid.DOSSIERS.forEach(function (d) {
        var g = groupes[d.id];
        if (!g) return;
        html += '<div class="elem"><span class="ico" style="background:' + d.couleur + '">' + I(d.ico) + '</span><span class="info"><b>' + d.nom + '</b><span>' +
          E(g.slice(0, 4).map(function (a) { return a.nom; }).join(', ')) + (g.length > 4 ? '…' : '') + '</span></span><span class="badge neutre">' + g.length + '</span></div>';
      });
      html += '</div>';
    }
    html += '<div class="barre-action"><button id="b-accueil" class="btn ' + (actif ? 'btn-clair' : 'btn-terre') + '" type="button">' + I('i-maison') +
      (actif ? 'Changer d\'écran d\'accueil' : 'Faire de Nid mon écran d\'accueil') + '</button>' +
      '<p class="astuce">' + (actif ? 'Tu peux revenir à ton ancien écran d\'accueil à tout moment.' : 'Dans la liste, choisis « Nid Accueil ». Tu pourras revenir à l\'ancien à tout moment.') + '</p></div>';
    return html;
  };
  LIENS.lanceur = function (v) {
    $('#b-accueil', v).onclick = function () { Nid.appel('choisirAccueil'); };
  };

  // ---------- Corbeille ----------
  VUES.corbeille = function () {
    var html = entete('Corbeille de Nid', 'Supprimée pour de bon après ' + (etat.reglages.joursCorbeille || 30) + ' jours', true);
    var l = Nid.corbeille().slice().reverse();
    etat.corbeilleListe = l;
    if (!l.length) return html + videEtat('Corbeille vide', 'Ce que tu retires avec Nid attend ici avant de partir pour de bon. Rien ne t\'échappe.');
    var t = 0; l.forEach(function (e) { t += e.taille; });
    html += '<div class="resume"><svg class="pie-mini" viewBox="0 0 120 100"><use href="#pie"/></svg><p><b>' + Nid.pluriel(l.length, 'élément', 'éléments') + ' · ' + Nid.taille(t) + '</b>Coche pour remettre en place ou supprimer pour de bon.</p></div>';
    html += '<div class="puces"><button class="puce" id="b-toutsel" type="button">Tout cocher</button><button class="puce" id="b-rien" type="button">Tout décocher</button></div><div class="liste">';
    var jours = etat.reglages.joursCorbeille || 30;
    l.slice(0, 400).forEach(function (e) {
      var reste = Math.max(0, jours - Math.floor((Date.now() - e.date) / 86400000));
      html += ligneFichier({ chemin: e.id, nom: e.nom, cat: e.cat, taille: e.taille }, {
        ouvrable: false,
        detail: function () { return E(e.origine.replace(/^\/storage\/emulated\/0\//, '').replace(/\/[^/]*$/, '') || 'Stockage') + ' · encore ' + reste + ' j'; }
      });
    });
    html += '</div><div class="barre-action" style="display:flex;gap:10px"><button id="b-remettre" class="btn btn-mousse" type="button" style="flex:1"></button><button id="b-detruire" class="btn btn-clair" type="button" style="flex:none;width:auto">' + I('i-corbeille') + '</button></div>';
    return html;
  };
  LIENS.corbeille = function (v) {
    var l = etat.corbeilleListe || [];
    if (!l.length) return;
    var br = $('#b-remettre', v), bd = $('#b-detruire', v);
    bd.setAttribute('aria-label', 'Supprimer pour de bon');
    function maj() {
      var n = selectionnes().length;
      br.innerHTML = I('i-annuler') + (n ? 'Remettre ' + n : 'Remettre');
      br.disabled = bd.disabled = !n;
    }
    lierListe(v, [], maj);
    maj();
    $('#b-toutsel', v).onclick = function () { l.forEach(function (e) { etat.selection[e.id] = true; }); rafraichir(); };
    $('#b-rien', v).onclick = function () { etat.selection = {}; rafraichir(); };
    br.onclick = function () {
      travail('La pie remet en place', 'restaurer', { ids: selectionnes() }).then(function (r) {
        Nid.toast(r.n > 1 ? Nid.nombre(r.n) + ' fichiers remis à leur place.' : (r.n ? 'Un fichier remis à sa place.' : 'Rien n\'a pu être remis.'));
        apresChangement(); rafraichir();
      }, erreurTache);
    };
    bd.onclick = function () {
      var ids = selectionnes();
      confirmer('Supprimer pour de bon ?', Nid.pluriel(ids.length, 'élément sera effacé', 'éléments seront effacés') + ' définitivement. Impossible de revenir en arrière.', 'Effacer définitivement', function () {
        travail('La pie fait place nette', 'viderCorbeille', { ids: ids }).then(function (r) {
          Nid.toast(Nid.pluriel(r.n, 'élément effacé', 'éléments effacés') + '.');
          apresChangement(); rafraichir();
        }, erreurTache);
      }, true);
    };
  };

  // ---------- Historique ----------
  VUES.historique = function () {
    var html = entete('Historique', 'Chaque rangement peut être annulé', false);
    var s = Nid.journal();
    if (!s.length) return html + videEtat('Aucun rangement pour l\'instant', 'Tes rangements apparaîtront ici, avec un bouton pour tout remettre comme avant.');
    html += '<div class="liste">';
    s.forEach(function (x) {
      var dep = (x.deplacements || []).length, cor = (x.corbeille || []).length;
      var parties = [];
      if (dep) parties.push(Nid.pluriel(dep, 'déplacement', 'déplacements'));
      if (cor) parties.push(Nid.pluriel(cor, 'à la corbeille', 'à la corbeille'));
      html += '<div class="session"><span class="ico" style="background:' + (x.titre.indexOf('automatique') >= 0 ? 'var(--foret-2);color:var(--papier)' : 'var(--papier-2)') + '">' + I(x.titre.indexOf('automatique') >= 0 ? 'i-lune' : 'i-balai') + '</span>' +
        '<span class="info"><b>' + E(x.titre) + '</b><span>' + heure(x.date) + (parties.length ? ' · ' + parties.join(' · ') : '') + '</span></span>' +
        '<button class="btn btn-clair petit" data-annuler="' + E(x.id) + '" type="button" aria-label="Annuler ce rangement">' + I('i-annuler') + '</button></div>';
    });
    html += '</div><p class="astuce">Annuler remet chaque fichier à sa place d\'origine et ressort ceux de la corbeille.</p>';
    return html;
  };
  LIENS.historique = function (v) {
    $$('[data-annuler]', v).forEach(function (b) {
      b.onclick = function () {
        confirmer('Annuler ce rangement ?', 'Tous les fichiers de ce rangement retourneront exactement là où ils étaient.', 'Oui, tout remettre', function () { annulerSession(b.dataset.annuler); });
      };
    });
  };

  // ---------- Réglages ----------
  VUES.reglages = function () {
    var r = etat.reglages = Nid.reglages();
    var p = etat.perms = Nid.permissions();
    function inter(cle, titre, texte) {
      return '<div class="reglage"><span class="info"><b>' + titre + '</b><span>' + texte + '</span></span>' +
        '<button class="interrupteur' + (r[cle] ? ' on' : '') + '" data-inter="' + cle + '" type="button" role="switch" aria-checked="' + !!r[cle] + '" aria-label="' + titre + '"><i></i></button></div>';
    }
    function choix(cle, titre, texte, valeurs, unite) {
      var h = '<div class="reglage colonne"><span class="info"><b>' + titre + '</b><span>' + texte + '</span></span><div class="choix">';
      valeurs.forEach(function (v) { h += '<button class="puce' + (r[cle] === v ? ' actif' : '') + '" data-choix-r="' + cle + '" data-val="' + v + '" type="button">' + v + ' ' + unite + '</button>'; });
      return h + '</div></div>';
    }
    function perm(ok, titre, texte, action) {
      return '<div class="reglage"><span class="info"><b>' + titre + '</b><span>' + texte + '</span></span>' +
        (ok ? '<span class="badge ok">' + I('i-coche') + '</span>' : '<button class="btn btn-foret petit" data-perm="' + action + '" type="button">Autoriser</button>') + '</div>';
    }
    var html = entete('Réglages', 'Ta pie, tes règles', false);
    html += '<h2 class="section-titre">Rangement automatique</h2><div class="liste">' +
      inter('autoNuit', 'Ranger chaque nuit', 'Quand le téléphone charge : téléchargements, captures, et vieille corbeille vidée.') +
      inter('notifs', 'Me prévenir', 'Une petite notification après chaque rangement automatique.') +
      inter('inclurePhotos', 'Photos de l\'appareil', 'Classer aussi DCIM/Camera par mois (un album par mois dans la galerie).') +
      '</div><h2 class="section-titre">Seuils</h2><div class="liste">' +
      choix('seuilGrosMo', 'Gros fichier à partir de', 'Pour la liste des gros fichiers.', [25, 50, 100, 250], 'Mo') +
      choix('joursCorbeille', 'Garder la corbeille', 'Après ce délai, les fichiers retirés partent pour de bon.', [7, 30, 90], 'jours') +
      choix('dormanteJours', 'Appli dormante après', 'Sans être ouverte pendant…', [30, 60, 90], 'jours') +
      '</div><h2 class="section-titre">Confort</h2><div class="liste">' +
      inter('son', 'Sons', 'Un petit « toc » à chaque appui.') +
      '</div><h2 class="section-titre">Autorisations</h2><div class="liste">' +
      perm(p.fichiers, 'Accès aux fichiers', 'Indispensable pour ranger.', 'demanderFichiers') +
      perm(p.usage, 'Accès à l\'utilisation', 'Pour repérer les applis dormantes.', 'demanderUsage') +
      perm(p.notifs, 'Notifications', 'Pour le résumé du rangement de la nuit.', 'demanderNotifs') +
      '</div><p class="pied">Nid 1.0.0 · Super Essence Studio<br><button class="lien" id="b-confid" type="button">Confidentialité</button></p>';
    return html;
  };
  LIENS.reglages = function (v) {
    $$('[data-inter]', v).forEach(function (b) {
      b.onclick = function () {
        var cle = b.dataset.inter, o = {};
        o[cle] = !etat.reglages[cle];
        Nid.enregistrer(o);
        etat.reglages[cle] = o[cle];
        if (cle === 'son') Nid.sonActif = o[cle];
        if (cle === 'autoNuit' && o[cle]) {
          Nid.toast('C\'est noté : la pie rangera pendant que ton téléphone charge.');
          if (!etat.perms.notifs && etat.reglages.notifs) Nid.appel('demanderNotifs');
        }
        if (cle === 'inclurePhotos' && etat.analyse) etat.analyse = etat.analyse; // l'accueil recalculera le plan
        rafraichir();
      };
    });
    $$('[data-choix-r]', v).forEach(function (b) {
      b.onclick = function () {
        var o = {};
        o[b.dataset.choixR] = parseInt(b.dataset.val, 10);
        Nid.enregistrer(o);
        if (b.dataset.choixR === 'seuilGrosMo') etat.analyse && analyser();
        rafraichir();
      };
    });
    $$('[data-perm]', v).forEach(function (b) { b.onclick = function () { Nid.appel(b.dataset.perm); }; });
    $('#b-confid', v).onclick = function () {
      ouvrirFeuille('<div class="poignee"></div><h2>Confidentialité</h2><p class="sous">Nid ne collecte rien.</p>' +
        '<ul class="promesses"><li>' + I('i-cadenas') + '<span>Aucune permission internet : aucune donnée ne peut quitter ton téléphone.</span></li>' +
        '<li>' + I('i-dossier') + '<span>L\'accès aux fichiers sert uniquement à les inspecter, les classer et les mettre dans la corbeille de Nid (dossier caché .Nid).</span></li>' +
        '<li>' + I('i-appli') + '<span>La liste des applis et leur date d\'utilisation restent sur le téléphone.</span></li>' +
        '<li>' + I('i-histoire') + '<span>Le journal des rangements est gardé dans la mémoire privée de l\'appli et disparaît si tu la désinstalles.</span></li></ul>' +
        '<div class="actions"><button class="btn btn-mousse" data-fermer type="button">Compris</button></div>');
    };
  };

  // C'est parti.
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
