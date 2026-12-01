// Outils communs : pont vers le moteur Java, formats, son, vibration, petites fonctions DOM.
(function () {
  var N = window.NidNatif;
  var attentes = {};
  var compteur = 0;

  // Retour du moteur : nidRetour(id, type, json)
  window.nidRetour = function (id, type, json) {
    var a = attentes[id];
    var donnees = {};
    try { donnees = JSON.parse(json); } catch (e) { /* rien */ }
    if (id === 'systeme') { if (donnees.message) Nid.toast(donnees.message); return; }
    if (!a) return;
    if (type === 'progres') { if (a.progres) a.progres(donnees); return; }
    delete attentes[id];
    if (type === 'fin') a.ok(donnees); else a.ko(donnees);
  };

  function lire(nom, defaut) {
    try { return JSON.parse(N[nom]()); } catch (e) { return defaut; }
  }

  var Nid = window.Nid = {
    natif: !!N,
    tache: function (nom, params, progres) {
      return new Promise(function (ok, ko) {
        if (!N) { ko({ message: "Le moteur de Nid n'est pas disponible ici." }); return; }
        var id = 't' + (++compteur);
        attentes[id] = { ok: ok, ko: ko, progres: progres };
        N.lancer(id, nom, JSON.stringify(params || {}));
      });
    },
    arreter: function () { if (N) N.annuler(); },
    permissions: function () { return lire('permissions', { fichiers: false, usage: false, notifs: true, android: 0 }); },
    reglages: function () { return lire('reglages', {}); },
    enregistrer: function (o) { if (N) N.enregistrerReglages(JSON.stringify(o)); },
    journal: function () { return lire('journal', []); },
    corbeille: function () { return lire('corbeille', []); },
    appel: function (nom, arg) { if (N && N[nom]) { if (arg === undefined) N[nom](); else N[nom](arg); } },

    // ---------- Formats ----------
    taille: function (o) {
      if (!o || o < 0) return '0 o';
      var u = ['o', 'Ko', 'Mo', 'Go', 'To'], i = 0;
      while (o >= 1000 && i < u.length - 1) { o /= 1024; i++; }
      return (o >= 100 || i === 0 ? Math.round(o) : o.toFixed(1).replace('.', ',')) + ' ' + u[i];
    },
    nombre: function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); },
    pluriel: function (n, un, plusieurs) { return Nid.nombre(n) + ' ' + (n > 1 ? plusieurs : un); },
    date: function (ms) {
      if (!ms) return '';
      var d = new Date(ms);
      var mois = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
      return d.getDate() + ' ' + mois[d.getMonth()] + ' ' + d.getFullYear();
    },
    depuis: function (ms) {
      if (!ms) return 'jamais';
      var j = Math.floor((Date.now() - ms) / 86400000);
      if (j < 1) return "aujourd'hui";
      if (j < 2) return 'hier';
      if (j < 31) return 'il y a ' + j + ' jours';
      var m = Math.floor(j / 30.4);
      if (m < 12) return 'il y a ' + m + ' mois';
      var a = Math.floor(m / 12);
      return 'il y a ' + (a > 1 ? a + ' ans' : 'un an');
    },
    echapper: function (s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    },

    // ---------- Son et toucher ----------
    sonActif: true,
    ctx: null,
    tok: function (aigu) {
      if (!Nid.sonActif) return;
      try {
        if (!Nid.ctx) Nid.ctx = new (window.AudioContext || window.webkitAudioContext)();
        var c = Nid.ctx;
        if (c.state === 'suspended') c.resume();
        var t = c.currentTime;
        var o = c.createOscillator(), g = c.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(aigu ? 880 : 520, t);
        o.frequency.exponentialRampToValueAtTime(aigu ? 1320 : 300, t + 0.07);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.16, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
        o.connect(g); g.connect(c.destination);
        o.start(t); o.stop(t + 0.12);
      } catch (e) { /* pas de son, pas grave */ }
    },
    fanfare: function () {
      if (!Nid.sonActif) return;
      [0, 90, 180].forEach(function (d, i) { setTimeout(function () { Nid.tok(i === 2); }, d); });
    },
    vibrer: function (ms) { if (N) N.vibrer(ms || 12); },

    // ---------- DOM ----------
    $: function (s, r) { return (r || document).querySelector(s); },
    $$: function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); },
    icone: function (id) { return '<svg aria-hidden="true"><use href="#' + id + '"/></svg>'; },
    toastMinuteur: 0,
    toast: function (texte, action, fn) {
      var t = document.getElementById('toast');
      t.innerHTML = '<span>' + Nid.echapper(texte) + '</span>' + (action ? '<button class="btn btn-terre" type="button">' + Nid.echapper(action) + '</button>' : '');
      t.classList.remove('cache');
      if (action) t.querySelector('button').onclick = function () { t.classList.add('cache'); fn(); };
      clearTimeout(Nid.toastMinuteur);
      Nid.toastMinuteur = setTimeout(function () { t.classList.add('cache'); }, action ? 7000 : 3200);
    }
  };

  // Dossiers de l'écran d'accueil, dans l'ordre d'affichage.
  Nid.DOSSIERS = [
    { id: 'messages', nom: 'Messages', ico: 'i-bulle', couleur: '#5E8FA8' },
    { id: 'reseaux', nom: 'Réseaux', ico: 'i-coeur', couleur: '#D8643A' },
    { id: 'photos', nom: 'Photos', ico: 'i-photo', couleur: '#7BAE5E' },
    { id: 'videos', nom: 'Vidéos', ico: 'i-video', couleur: '#A9461F' },
    { id: 'musique', nom: 'Musique', ico: 'i-son', couleur: '#E3B24A' },
    { id: 'jeux', nom: 'Jeux', ico: 'i-manette', couleur: '#2F6B5A' },
    { id: 'achats', nom: 'Achats', ico: 'i-sac', couleur: '#C98A5A' },
    { id: 'argent', nom: 'Argent', ico: 'i-piece', couleur: '#9C6B3E' },
    { id: 'deplacements', nom: 'Déplacements', ico: 'i-boussole', couleur: '#6F9C8C' },
    { id: 'infos', nom: 'Infos et météo', ico: 'i-journal', couleur: '#8C8572' },
    { id: 'travail', nom: 'Travail et école', ico: 'i-mallette', couleur: '#4A6B8A' },
    { id: 'outils', nom: 'Outils', ico: 'i-cle', couleur: '#B9AE97' },
    { id: 'divers', nom: 'Divers', ico: 'i-autre', couleur: '#D9C9A6' },
    { id: 'endormies', nom: 'Endormies', ico: 'i-lune', couleur: '#4A564E' }
  ];
  Nid.dossier = function (id) {
    for (var i = 0; i < Nid.DOSSIERS.length; i++) if (Nid.DOSSIERS[i].id === id) return Nid.DOSSIERS[i];
    return Nid.DOSSIERS[12];
  };

  // Son + rebond + vibration à chaque appui sur un bouton.
  document.addEventListener('pointerdown', function (e) {
    var b = e.target.closest && e.target.closest('button, .outil');
    if (!b || b.disabled) return;
    Nid.tok(b.classList.contains('btn-terre'));
    Nid.vibrer(8);
  }, true);
})();
