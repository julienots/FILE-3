// Intro Super Essence Studio (≈ 2,4 s) avec le logo officiel, jamais redessiné.
// Les fichiers officiels se déposent dans www/assets/ (super-essence-mot.png, super-essence-point.png).
// S'ils sont absents, l'intro est sautée proprement et l'appli passe au chargement de Nid.
(function () {
  var MOT = 'assets/super-essence-mot.png';
  var POINT = 'assets/super-essence-point.png';

  function attendre(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function charger(img, src) {
    return new Promise(function (ok, ko) {
      img.onload = function () { (img.decode ? img.decode() : Promise.resolve()).then(ok, ok); };
      img.onerror = ko;
      img.src = src;
    });
  }

  window.jouerIntro = function (dejaVue, marquerVue) {
    var el = document.getElementById('intro');
    var mot = document.getElementById('intro-mot');
    var point = document.getElementById('intro-point');
    return Promise.all([charger(mot, MOT), charger(point, POINT)]).then(function () {
      var reflet = document.getElementById('intro-reflet');
      reflet.style.webkitMaskImage = reflet.style.maskImage = 'url(' + MOT + ')';
      var reduit = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.classList.remove('cache');
      return new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); }).then(function () {
        el.classList.add(reduit ? 'simple' : 'joue');
        var passe = false;
        // Un toucher passe l'intro, mais seulement après un premier visionnage complet.
        var toucher = function () { if (dejaVue) passe = true; };
        el.addEventListener('pointerdown', toucher);
        var fin = performance.now() + 2350;
        function boucle() {
          if (performance.now() < fin && !passe) return attendre(50).then(boucle);
          el.removeEventListener('pointerdown', toucher);
          el.classList.add('sortie');
          return attendre(350).then(function () { el.classList.add('cache'); if (!passe) marquerVue(); });
        }
        return boucle();
      });
    }, function () { /* logo absent : pas d'intro */ });
  };
})();
