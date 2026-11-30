// Faux moteur Java pour tester l'interface dans un navigateur (jamais livré dans l'APK).
(function () {
  var R = '/storage/emulated/0/';
  var now = Date.now(), J = 86400000;
  function f(chemin, taille, cat, jours) {
    var p = chemin.split('/');
    return { chemin: R + chemin, nom: p[p.length - 1], taille: taille, date: now - (jours || 3) * J, cat: cat, dossier: p.slice(0, -1).join('/') };
  }
  var tel = [];
  for (var i = 0; i < 23; i++) tel.push(f('Download/facture-' + (2020 + i) + '-tres-long-nom-de-fichier-qui-depasse.pdf', 120000 + i * 900, 'documents', i));
  tel.push(f('Download/IMG_2024.jpg', 2400000, 'images'), f('Download/clip.mp4', 48000000, 'videos'), f('Download/jeu.apk', 88000000, 'applis'));
  var etat = {
    perms: { fichiers: false, usage: false, notifs: false, android: 34 },
    reglages: { autoNuit: false, inclurePhotos: false, seuilGrosMo: 50, joursCorbeille: 30, son: true, notifs: true, introVue: false, dormanteJours: 30, doublonsConnus: -1, doublonsPerte: 0 },
    journal: [], corbeille: []
  };
  function analyse() {
    return {
      total: 128e9, libre: 9.4e9, fichiers: 48211,
      categories: { images: { n: 8211, taille: 21e9 }, videos: { n: 312, taille: 38e9 }, audio: { n: 820, taille: 4.1e9 }, documents: { n: 1400, taille: 1.2e9 }, archives: { n: 40, taille: 2.2e9 }, applis: { n: 6, taille: 0.6e9 }, autres: { n: 900, taille: 3e9 } },
      gros: [f('Movies/vacances-montagne-2023.mp4', 2.1e9, 'videos', 300), f('Download/jeu.apk', 88e6, 'applis'), f('Music/album.flac', 61e6, 'audio', 80)],
      inutiles: [Object.assign(f('Download/film.mp4.crdownload', 30e6, 'autres'), { raison: 'Téléchargement interrompu' }), Object.assign(f('Notes/vide.txt', 0, 'documents'), { raison: 'Fichier vide' }), Object.assign(f('DCIM/.thumbnails/1.jpg', 40e3, 'images'), { raison: 'Miniature en cache, recréée automatiquement' })],
      tailleInutiles: 30.04e6, vides: [R + 'Bluetooth', R + 'Documents/Vieux/Projet'],
      telechargements: tel, captures: 214, photosAppareil: 1302,
      doublonsConnus: etat.reglages.doublonsConnus, doublonsPerte: etat.reglages.doublonsPerte,
      corbeille: etat.corbeille.length, date: now
    };
  }
  function repondre(id, type, o, delai) { setTimeout(function () { window.nidRetour(id, type, JSON.stringify(o)); }, delai || 30); }
  window.NidNatif = {
    permissions: function () { return JSON.stringify(etat.perms); },
    demanderFichiers: function () { etat.perms.fichiers = true; setTimeout(window.nidReprise, 50); },
    demanderUsage: function () { etat.perms.usage = true; setTimeout(window.nidReprise, 50); },
    demanderNotifs: function () { etat.perms.notifs = true; },
    reglages: function () { return JSON.stringify(etat.reglages); },
    enregistrerReglages: function (j) { Object.assign(etat.reglages, JSON.parse(j)); },
    journal: function () { return JSON.stringify(etat.journal); },
    corbeille: function () { return JSON.stringify(etat.corbeille); },
    vibrer: function () {}, ouvrirFichier: function () {}, desinstaller: function () {}, infosAppli: function () {}, quitter: function () {}, annuler: function () {},
    lancer: function (id, tache, p) {
      p = JSON.parse(p);
      if (tache === 'analyse') { repondre(id, 'progres', { etape: 'analyse', n: 1200, detail: 'DCIM' }, 20); repondre(id, 'fin', analyse(), 300); return; }
      if (tache === 'purge') return repondre(id, 'fin', { n: 0 });
      if (tache === 'ranger') {
        var corb = p.corbeille || [];
        corb.forEach(function (c, i) { etat.corbeille.push({ id: 'c' + i + now, origine: c, nom: c.split('/').pop(), taille: 1000, cat: 'autres', date: now - 5 * J }); });
        etat.journal.unshift({ id: 's' + Date.now(), titre: p.titre, date: Date.now(), deplacements: p.telechargements ? [[1, 2], [3, 4]] : [], corbeille: corb.map(function (c, i) { return 'c' + i; }) });
        repondre(id, 'progres', { etape: 'telechargements', n: 3, detail: 'facture.pdf' });
        return repondre(id, 'fin', { telechargements: p.telechargements ? 26 : 0, captures: p.captures ? 214 : 0, photos: 0, corbeille: corb.length, vides: (p.vides || []).length, erreurs: 0, session: etat.journal[0].id }, 200);
      }
      if (tache === 'doublons') {
        etat.reglages.doublonsConnus = 3; etat.reglages.doublonsPerte = 9e6;
        repondre(id, 'progres', { etape: 'doublons-compare', n: 40, detail: '100' });
        return repondre(id, 'fin', { nb: 3, perte: 9e6, groupes: [
          { taille: 3e6, fichiers: [f('DCIM/Camera/IMG_1.jpg', 3e6, 'images'), f('Download/IMG_1 (1).jpg', 3e6, 'images'), f('WhatsApp/Media/IMG-1.jpg', 3e6, 'images')] },
          { taille: 3e6, fichiers: [f('Documents/cv.pdf', 3e6, 'documents'), f('Download/cv.pdf', 3e6, 'documents')] }] }, 200);
      }
      if (tache === 'applis') {
        var px = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" rx="3" fill="#5E8FA8"/></svg>');
        return repondre(id, 'fin', { usage: etat.perms.usage, applis: [
          { paquet: 'a.b', nom: 'Appli de course à pied avec un nom très long', taille: 140e6, installee: now - 400 * J, derniere: now - 120 * J, icone: px },
          { paquet: 'c.d', nom: 'Banque', taille: 60e6, installee: now - 200 * J, derniere: now - 1 * J, icone: px },
          { paquet: 'e.f', nom: 'Jeu de cartes', taille: 400e6, installee: now - 100 * J, derniere: 0, icone: '' }] }, 150);
      }
      if (tache === 'annulerSession') { etat.journal = etat.journal.filter(function (s) { return s.id !== p.id; }); return repondre(id, 'fin', { remis: 26, rates: 0 }); }
      if (tache === 'restaurer') { etat.corbeille = etat.corbeille.filter(function (e) { return p.ids.indexOf(e.id) < 0; }); return repondre(id, 'fin', { n: p.ids.length }); }
      if (tache === 'viderCorbeille') { etat.corbeille = etat.corbeille.filter(function (e) { return p.ids.indexOf(e.id) < 0; }); return repondre(id, 'fin', { n: p.ids.length }); }
      repondre(id, 'erreur', { message: 'inconnu' });
    }
  };
})();
