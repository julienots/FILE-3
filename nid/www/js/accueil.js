// Écran d'accueil de Nid : toutes les applis rangées automatiquement dans des dossiers.
// Rien de caché : chaque action d'un appui long existe aussi par un bouton (Toutes les applis > options).
(function () {
  var $ = Nid.$, $$ = Nid.$$, E = Nid.echapper, I = Nid.icone;
  var N = window.NidNatif;
  var JOUR = 86400000;

  var liste = { applis: [], usage: false, defaut: [] };
  var choix = {};
  var parCle = {};
  var majEnCours = false;

  function lireJSON(fn, defaut) { try { return JSON.parse(N[fn]()) || defaut; } catch (e) { return defaut; } }

  function chargerChoix() {
    choix = lireJSON('accueilChoix', {});
    choix.dossiers = choix.dossiers || {};
    choix.masquees = choix.masquees || [];
    if (choix.endormies === undefined) choix.endormies = true;
    if (choix.frequentes === undefined) choix.frequentes = true;
    if (!choix.colonnes) choix.colonnes = 3;
  }
  function enregistrerChoix() { if (N) N.enregistrerAccueilChoix(JSON.stringify(choix)); }

  // ---------- Rangement ----------

  function dormante(a) {
    return liste.usage && !a.systeme && a.derniere >= 0 && a.derniere < Date.now() - 30 * JOUR && a.installee < Date.now() - 30 * JOUR;
  }
  function dossierDe(a) {
    if (choix.dossiers[a.cle]) return choix.dossiers[a.cle];
    if (choix.endormies && dormante(a) && dockCles().indexOf(a.cle) < 0) return 'endormies';
    return a.cat || 'divers';
  }
  function visibles() {
    return liste.applis.filter(function (a) { return choix.masquees.indexOf(a.cle) < 0; });
  }
  function trierNom(l) {
    return l.sort(function (a, b) { return a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' }); });
  }
  function dockCles() {
    if (choix.dock) return choix.dock.filter(function (c) { return parCle[c]; }).slice(0, 5);
    // Par défaut : téléphone, messages, appareil photo, navigateur.
    var cles = [];
    (liste.defaut || []).forEach(function (p) {
      var a = liste.applis.filter(function (x) { return x.paquet === p; })[0];
      if (a && cles.indexOf(a.cle) < 0) cles.push(a.cle);
    });
    return cles.slice(0, 5);
  }

  // ---------- Affichage ----------

  function icone(a) {
    return a.icone ? '<img src="' + a.icone + '" alt="">' : '<b class="sans-icone">' + E((a.nom || '?').charAt(0)) + '</b>';
  }
  function tuile(a) {
    return '<button class="appli" data-appli="' + E(a.cle) + '" type="button">' + icone(a) + '<span>' + E(a.nom) + '</span></button>';
  }

  function rendre() {
    parCle = {};
    liste.applis.forEach(function (a) { parCle[a.cle] = a; });
    document.body.style.setProperty('--colD', choix.colonnes);
    var vis = visibles();

    // Les plus utilisées
    var freq = $('#frequentes');
    var dock = dockCles();
    if (choix.frequentes && liste.usage) {
      var top = vis.filter(function (a) { return a.temps > 0 && dock.indexOf(a.cle) < 0; })
        .sort(function (a, b) { return b.temps - a.temps; }).slice(0, 4);
      if (top.length) {
        freq.innerHTML = '<h2 class="m-titre">Les plus utilisées</h2><div class="grille-applis">' + top.map(tuile).join('') + '</div>';
        freq.classList.remove('cache');
      } else freq.classList.add('cache');
    } else freq.classList.add('cache');

    // Dossiers
    var groupes = {};
    vis.forEach(function (a) { var d = dossierDe(a); (groupes[d] = groupes[d] || []).push(a); });
    var html = '';
    Nid.DOSSIERS.forEach(function (d) {
      var g = groupes[d.id];
      if (!g || !g.length) return;
      trierNom(g);
      // Les quatre applis les plus utilisées du dossier en vitrine.
      var vitrine = g.slice().sort(function (a, b) { return (b.temps || 0) - (a.temps || 0); }).slice(0, 4);
      var mini = '';
      for (var i = 0; i < 4; i++) mini += vitrine[i] ? (vitrine[i].icone ? '<img src="' + vitrine[i].icone + '" alt="">' : '<i></i>') : '<i></i>';
      html += '<button class="dossier" data-dossier="' + d.id + '" type="button" aria-label="Dossier ' + E(d.nom) + ', ' + g.length + ' applis">' +
        '<span class="boite" style="background:' + d.couleur + '">' + mini + '<span class="compte">' + g.length + '</span><span class="emb">' + I(d.ico) + '</span></span>' +
        '<b>' + E(d.nom) + '</b></button>';
    });
    if (!vis.length) html = '<div class="m-titre" style="grid-column:1/-1;justify-content:center">La pie fait l\'inventaire de tes applis…</div>';
    $('#dossiers').innerHTML = html;
    $('#b-toutes span').textContent = 'Toutes les applis (' + vis.length + ')';

    // Dock
    var d2 = dock.map(function (c) { return parCle[c]; }).filter(Boolean);
    $('#dock').innerHTML = d2.length ? d2.map(tuile).join('') : '<div class="vide-dock">Garde tes applis préférées ici : options d\'une appli, puis « Ajouter au dock ».</div>';
    lierApplis(document.getElementById('maison'));
    lierApplis(document.getElementById('dock'));
    $$('[data-dossier]').forEach(function (b) {
      b.onclick = function () { ouvrirDossier(b.dataset.dossier); };
    });
  }

  // Toucher : ouvrir. Appui long : options (vibration pour le signaler).
  function lierApplis(racine) {
    $$('[data-appli]', racine).forEach(function (b) {
      var minuteur = 0, long = false, x0 = 0, y0 = 0;
      b.addEventListener('pointerdown', function (e) {
        long = false; x0 = e.clientX; y0 = e.clientY;
        b.classList.add('appui');
        minuteur = setTimeout(function () { long = true; b.classList.remove('appui'); Nid.vibrer(25); options(b.dataset.appli); }, 480);
      });
      var annuler = function () { clearTimeout(minuteur); b.classList.remove('appui'); };
      b.addEventListener('pointermove', function (e) { if (Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) > 12) annuler(); });
      b.addEventListener('pointerup', annuler);
      b.addEventListener('pointercancel', annuler);
      b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      b.onclick = function () { if (long) { long = false; return; } ouvrirAppli(b.dataset.appli); };
    });
  }

  function ouvrirAppli(cle) {
    var ok = N ? N.ouvrirAppli(cle) : false;
    if (!ok) { Nid.toast('Impossible d\'ouvrir cette appli. Elle a peut-être été désinstallée.'); maj(); return; }
    // On referme après le départ, pour retrouver l'accueil propre au retour.
    setTimeout(function () { fermerFeuille(); fermerRecherche(); }, 400);
  }

  // ---------- Feuilles ----------

  function ouvrirFeuille(html, lien) {
    var f = $('#feuille');
    f.innerHTML = '<div class="poignee"></div>' + html;
    f.classList.remove('cache');
    $('#feuille-fond').classList.remove('cache');
    f.scrollTop = 0;
    $$('[data-fermer]', f).forEach(function (b) { b.onclick = fermerFeuille; });
    lierApplis(f);
    if (lien) lien(f);
  }
  function fermerFeuille() {
    $('#feuille').classList.add('cache');
    $('#feuille-fond').classList.add('cache');
  }
  function feuilleOuverte() { return !$('#feuille').classList.contains('cache'); }
  $('#feuille-fond').onclick = fermerFeuille;

  function ouvrirDossier(id) {
    var d = Nid.dossier(id);
    var g = trierNom(visibles().filter(function (a) { return dossierDe(a) === id; }));
    ouvrirFeuille('<div class="f-tete"><span class="pastille" style="background:' + d.couleur + '">' + I(d.ico) + '</span><h2>' + E(d.nom) + '</h2><span class="badge neutre">' + g.length + '</span></div>' +
      (id === 'endormies' ? '<p class="sous" style="margin-top:8px">Pas ouvertes depuis plus de 30 jours. Ouvre-en une et elle retrouve son dossier.</p>' : '') +
      '<div class="grille-applis">' + g.map(tuile).join('') + '</div>' +
      '<p class="astuce-f">Appui long sur une appli pour la changer de dossier, la mettre dans le dock ou la masquer.</p>');
  }

  function options(cle) {
    var a = parCle[cle];
    if (!a) return;
    var dock = dockCles();
    var dansDock = dock.indexOf(cle) >= 0;
    var actuel = dossierDe(a);
    var html = '<div class="f-tete">' + icone(a) + '<div style="flex:1;min-width:0"><h2 style="font-size:21px">' + E(a.nom) + '</h2><p class="sous" style="margin:2px 0 0">Dans « ' + E(Nid.dossier(actuel).nom) + ' »' +
      (liste.usage && a.derniere > 0 ? ' · ouverte ' + Nid.depuis(a.derniere) : '') + '</p></div></div>' +
      '<div class="actions">' +
      '<button class="btn btn-terre" id="o-ouvrir" type="button">Ouvrir</button>' +
      '<button class="btn btn-clair petit" id="o-dock" type="button">' + (dansDock ? 'Retirer du dock' : (dock.length >= 5 ? 'Dock plein (5 applis)' : 'Ajouter au dock')) + '</button>' +
      '</div><h3 style="margin:18px 0 0;font-size:17px">Ranger dans</h3><div class="choix-dossiers">';
    Nid.DOSSIERS.forEach(function (d) {
      if (d.id === 'endormies') return;
      html += '<button type="button" data-vers="' + d.id + '" class="' + (actuel === d.id ? 'actif' : '') + '"><i style="background:' + d.couleur + '">' + I(d.ico) + '</i>' + E(d.nom) + '</button>';
    });
    html += '</div>' + (choix.dossiers[cle] ? '<button class="lien" id="o-auto" type="button" style="width:100%">Laisser la pie choisir le dossier</button>' : '') +
      '<div class="actions">' +
      '<button class="btn btn-clair petit" id="o-masquer" type="button">Masquer de l\'accueil</button>' +
      '<button class="btn btn-clair petit" id="o-infos" type="button">Infos de l\'appli</button>' +
      (a.systeme ? '' : '<button class="btn btn-clair petit" id="o-retirer" type="button">' + I('i-corbeille') + 'Désinstaller</button>') +
      '</div>';
    ouvrirFeuille(html, function (f) {
      $('#o-ouvrir', f).onclick = function () { ouvrirAppli(cle); };
      var od = $('#o-dock', f);
      if (!dansDock && dock.length >= 5) od.disabled = true;
      od.onclick = function () {
        var d = dockCles();
        if (dansDock) d = d.filter(function (c) { return c !== cle; }); else d.push(cle);
        choix.dock = d;
        enregistrerChoix(); rendre(); fermerFeuille();
        Nid.toast(dansDock ? 'Retirée du dock.' : 'Ajoutée au dock.');
      };
      $$('[data-vers]', f).forEach(function (b) {
        b.onclick = function () {
          choix.dossiers[cle] = b.dataset.vers;
          enregistrerChoix(); rendre(); fermerFeuille();
          Nid.toast(a.nom + ' rangée dans « ' + Nid.dossier(b.dataset.vers).nom + ' ».');
        };
      });
      var auto = $('#o-auto', f);
      if (auto) auto.onclick = function () { delete choix.dossiers[cle]; enregistrerChoix(); rendre(); fermerFeuille(); };
      $('#o-masquer', f).onclick = function () {
        choix.masquees.push(cle);
        if (choix.dock) choix.dock = choix.dock.filter(function (c) { return c !== cle; });
        enregistrerChoix(); rendre(); fermerFeuille();
        Nid.toast(a.nom + ' est masquée. Retrouve-la dans Toutes les applis.', 'Annuler', function () {
          choix.masquees = choix.masquees.filter(function (c) { return c !== cle; });
          enregistrerChoix(); rendre();
        });
      };
      $('#o-infos', f).onclick = function () { Nid.appel('infosAppli', a.paquet); fermerFeuille(); };
      var r = $('#o-retirer', f);
      if (r) r.onclick = function () { Nid.appel('desinstaller', a.paquet); fermerFeuille(); };
    });
  }

  function toutes() {
    var vis = trierNom(visibles());
    var html = '<div class="f-tete"><span class="pastille" style="background:var(--mousse)">' + I('i-grille') + '</span><h2>Toutes les applis</h2><span class="badge neutre">' + vis.length + '</span></div>';
    var lettre = '';
    vis.forEach(function (a) {
      var l = a.nom.charAt(0).toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      if (!/[A-Z]/.test(l)) l = '#';
      if (l !== lettre) { lettre = l; html += '<div class="lettre">' + l + '</div>'; }
      html += rangee(a, false);
    });
    var masq = liste.applis.filter(function (a) { return choix.masquees.indexOf(a.cle) >= 0; });
    if (masq.length) {
      html += '<div class="lettre">Masquées</div>';
      trierNom(masq).forEach(function (a) { html += rangee(a, true); });
    }
    ouvrirFeuille(html, function (f) {
      $$('[data-ouvrir-r]', f).forEach(function (b) { b.onclick = function () { ouvrirAppli(b.dataset.ouvrirR); }; });
      $$('[data-opt]', f).forEach(function (b) { b.onclick = function () { options(b.dataset.opt); }; });
      $$('[data-montrer]', f).forEach(function (b) {
        b.onclick = function () {
          var c = b.dataset.montrer;
          choix.masquees = choix.masquees.filter(function (x) { return x !== c; });
          enregistrerChoix(); rendre(); toutes();
        };
      });
    });
  }
  function rangee(a, masquee) {
    return '<div class="rangee"><button class="ouvrir" data-ouvrir-r="' + E(a.cle) + '" type="button">' + icone(a) +
      '<span style="min-width:0"><b>' + E(a.nom) + '</b><small>' + E(Nid.dossier(dossierDe(a)).nom) + '</small></span></button>' +
      (masquee ? '<button class="btn btn-clair petit" data-montrer="' + E(a.cle) + '" type="button">Afficher</button>'
        : '<button class="opt" data-opt="' + E(a.cle) + '" type="button" aria-label="Options de ' + E(a.nom) + '">' + I('i-options') + '</button>') + '</div>';
  }

  function reglages() {
    var estAccueil = N && N.estAccueil ? N.estAccueil() : false;
    var perms = Nid.permissions();
    function inter(cle, titre, texte, actif) {
      return '<div class="reglage"><span class="info"><b>' + titre + '</b><span>' + texte + '</span></span>' +
        '<button class="interrupteur' + (choix[cle] ? ' on' : '') + '" data-inter="' + cle + '" type="button" role="switch" aria-checked="' + !!choix[cle] + '" aria-label="' + titre + '"' + (actif === false ? ' disabled' : '') + '><i></i></button></div>';
    }
    var html = '<h2>Réglages de l\'accueil</h2><p class="sous">' + (estAccueil ? 'Nid est ton écran d\'accueil.' : 'Nid n\'est pas encore ton écran d\'accueil.') + '</p>' +
      '<div class="liste">' +
      inter('endormies', 'Applis endormies à part', 'Celles pas ouvertes depuis 30 jours vont dans « Endormies ».', perms.usage) +
      inter('frequentes', 'Les plus utilisées en haut', 'Tes 4 applis favorites du moment.', perms.usage) +
      '<div class="reglage colonne"><span class="info"><b>Dossiers par ligne</b></span><div class="choix">' +
      [3, 4].map(function (n) { return '<button class="puce' + (choix.colonnes === n ? ' actif' : '') + '" data-col="' + n + '" type="button">' + n + ' dossiers</button>'; }).join('') +
      '</div></div></div>' +
      (perms.usage ? '' : '<button class="btn btn-foret large" id="g-usage" type="button" style="margin-top:12px">Autoriser l\'accès à l\'utilisation</button><p class="astuce-f">Nécessaire pour repérer les applis endormies et les plus utilisées.</p>') +
      '<div class="actions">' +
      '<button class="btn btn-clair petit" id="g-auto" type="button">' + I('i-annuler') + 'Tout remettre en rangement automatique</button>' +
      '<button class="btn btn-mousse" id="g-nid" type="button">' + I('i-balai') + 'Ouvrir Nid pour ranger mes fichiers</button>' +
      '<button class="btn btn-clair petit" id="g-ecran" type="button">' + I('i-maison') + 'Changer d\'écran d\'accueil</button>' +
      '</div>';
    ouvrirFeuille(html, function (f) {
      $$('[data-inter]', f).forEach(function (b) {
        b.onclick = function () { choix[b.dataset.inter] = !choix[b.dataset.inter]; enregistrerChoix(); rendre(); reglages(); };
      });
      $$('[data-col]', f).forEach(function (b) {
        b.onclick = function () { choix.colonnes = parseInt(b.dataset.col, 10); enregistrerChoix(); rendre(); reglages(); };
      });
      var u = $('#g-usage', f);
      if (u) u.onclick = function () { Nid.appel('demanderUsage'); };
      $('#g-auto', f).onclick = function () {
        var avant = JSON.stringify(choix);
        choix.dossiers = {}; choix.masquees = [];
        enregistrerChoix(); rendre(); fermerFeuille();
        Nid.toast('La pie a tout rangé à sa façon.', 'Annuler', function () { choix = JSON.parse(avant); enregistrerChoix(); rendre(); });
      };
      $('#g-nid', f).onclick = function () { fermerFeuille(); Nid.appel('ouvrirNid'); };
      $('#g-ecran', f).onclick = function () { Nid.appel('choisirAccueil'); };
    });
  }

  // ---------- Recherche ----------

  function normal(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function ouvrirRecherche() {
    var v = $('#vue-recherche');
    v.classList.remove('cache');
    var c = $('#r-champ');
    c.value = '';
    chercher();
    Nid.appel('clavier');
    setTimeout(function () { c.focus(); }, 30);
  }
  function fermerRecherche() {
    $('#vue-recherche').classList.add('cache');
    $('#r-champ').blur();
  }
  function chercher() {
    var q = normal($('#r-champ').value.trim());
    var r = trierNom(liste.applis.filter(function (a) { return !q || normal(a.nom).indexOf(q) >= 0; }));
    if (q) r.sort(function (a, b) { return (normal(a.nom).indexOf(q) === 0 ? 0 : 1) - (normal(b.nom).indexOf(q) === 0 ? 0 : 1); });
    var box = $('#r-resultats');
    box.innerHTML = r.length ? r.slice(0, 60).map(tuile).join('') : '<div class="rien">Aucune appli ne s\'appelle comme ça.</div>';
    lierApplis(box);
    return r;
  }
  $('#r-champ').addEventListener('input', chercher);
  $('#r-champ').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { var r = chercher(); if (r.length) ouvrirAppli(r[0].cle); }
  });
  $('#r-fermer').onclick = fermerRecherche;
  $('#b-chercher').onclick = ouvrirRecherche;
  $('#b-toutes').onclick = toutes;
  $('#b-reglages').onclick = reglages;
  $('#b-nid').onclick = function () { Nid.appel('ouvrirNid'); };

  // ---------- Heure ----------

  function heure() {
    var d = new Date();
    $('#heure').textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    var jours = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
    var mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    $('#date').textContent = jours[d.getDay()] + ' ' + d.getDate() + ' ' + mois[d.getMonth()];
  }
  heure();
  setInterval(heure, 5000);

  // ---------- Mise à jour de la liste ----------

  function maj() {
    if (majEnCours) return;
    majEnCours = true;
    Nid.tache('accueil', {}).then(function (r) {
      liste = r;
      rendre();
    }, function () { /* on garde la liste précédente */ }).then(function () { majEnCours = false; });
  }

  // Appels du code Java
  window.nidReprise = function () { chargerChoix(); maj(); };
  window.nidPaquets = function () { maj(); };
  window.nidMaison = function () { fermerFeuille(); fermerRecherche(); $('#maison').scrollTo({ top: 0, behavior: 'smooth' }); };
  window.nidArriere = function () {
    if (!$('#vue-recherche').classList.contains('cache')) { fermerRecherche(); return true; }
    if (feuilleOuverte()) { fermerFeuille(); return true; }
    return true;
  };

  // Démarrage : affichage immédiat de la dernière liste, puis inventaire à jour.
  Nid.sonActif = Nid.reglages().son !== false;
  chargerChoix();
  var cache = lireJSON('accueilCache', {});
  if (cache && cache.applis) liste = cache;
  rendre();
  maj();
  if (!choix.bienvenue) {
    choix.bienvenue = true;
    enregistrerChoix();
    ouvrirFeuille('<div class="vide-etat" style="padding-top:0"><svg viewBox="0 0 200 170"><use href="#emb-nid"/></svg><h2>Tes applis sont rangées</h2>' +
      '<p>La pie a classé chaque appli dans un dossier : Messages, Photos, Jeux, Argent… Si une appli n\'est pas au bon endroit, appuie longtemps dessus et choisis son dossier.</p></div>' +
      '<div class="actions"><button class="btn btn-terre" data-fermer type="button">C\'est parti</button></div>');
  }
})();
