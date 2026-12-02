// Sauvegarde versionnée, avec copie de secours. Toute lecture/écriture est protégée :
// en navigation privée ou stockage bloqué, le jeu fonctionne simplement sans mémoire.
const CLE = 'horschamp.sauvegarde';
const CLE_SECOURS = 'horschamp.sauvegarde.prev';
const CLE_OPTIONS = 'horschamp.options';
const CLE_INTRO = 'superessence.intro.vue';
export const VERSION_SAUVEGARDE = 1;

function lire(cle) {
  try {
    const t = localStorage.getItem(cle);
    return t ? JSON.parse(t) : null;
  } catch (e) {
    return null;
  }
}

function ecrire(cle, valeur) {
  try {
    localStorage.setItem(cle, JSON.stringify(valeur));
    return true;
  } catch (e) {
    return false;
  }
}

export function partieVide() {
  return {
    v: VERSION_SAUVEGARDE,
    episode: 0, // 0..4
    bandes: [], // identifiants des bandes trouvées
    fins: [], // fins vues
    prises: 0, // nombre total de « Coupez ! »
    pince: false, // peut couper l'Œil aux boîtiers
    dateMaj: 0,
  };
}

function migrer(s) {
  if (!s.v) s.v = 1;
  // Les futures versions ajouteront leurs conversions ici.
  return s;
}

function valide(s) {
  return (
    s && typeof s === 'object' &&
    Number.isInteger(s.episode) && s.episode >= 0 && s.episode <= 4 &&
    Array.isArray(s.bandes) && s.bandes.every((f) => typeof f === 'string') &&
    Array.isArray(s.fins) && Number.isFinite(s.prises)
  );
}

export function chargerPartie() {
  for (const cle of [CLE, CLE_SECOURS]) {
    const s = lire(cle);
    if (!s) continue;
    const m = migrer(s);
    if (valide(m)) return Object.assign(partieVide(), m);
  }
  return null;
}

export function sauverPartie(s) {
  s.dateMaj = Date.now();
  try {
    const precedent = localStorage.getItem(CLE);
    if (precedent) localStorage.setItem(CLE_SECOURS, precedent);
  } catch (e) { /* stockage indisponible */ }
  return ecrire(CLE, s);
}

export function effacerPartie() {
  try {
    localStorage.removeItem(CLE);
    localStorage.removeItem(CLE_SECOURS);
  } catch (e) { /* rien */ }
}

export function optionsDefaut() {
  return {
    sensi: 1,
    inverserY: false,
    volMusique: 0.6,
    volEffets: 0.8,
    muet: false,
    secousses: !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
    qualite: 'auto', // auto | basse | moyenne | haute
    vibration: true,
    texte: 1, // taille du texte : 1 ou 1.2
  };
}

export function chargerOptions() {
  const o = lire(CLE_OPTIONS);
  const d = optionsDefaut();
  if (!o || typeof o !== 'object') return d;
  for (const k of Object.keys(d)) if (typeof o[k] === typeof d[k]) d[k] = o[k];
  return d;
}

export function sauverOptions(o) {
  return ecrire(CLE_OPTIONS, o);
}

export function introDejaVue() {
  try { return localStorage.getItem(CLE_INTRO) === '1'; } catch (e) { return false; }
}

export function marquerIntroVue() {
  try { localStorage.setItem(CLE_INTRO, '1'); } catch (e) { /* rien */ }
}
