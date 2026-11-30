// Sauvegarde versionnée avec copie de secours. Toute lecture/écriture est protégée :
// en navigation privée ou stockage bloqué, le jeu fonctionne simplement sans mémoire.
import { VIES_DEPART } from './config.js';

const CLE = 'nilo.sauvegarde';
const CLE_SECOURS = 'nilo.sauvegarde.prev';
const CLE_OPTIONS = 'nilo.options';
const CLE_INTRO = 'superessence.intro.vue';
export const VERSION_SAUVEGARDE = 1;

function lire(cle) {
  try { const t = localStorage.getItem(cle); return t ? JSON.parse(t) : null; } catch (e) { return null; }
}
function ecrire(cle, v) {
  try { localStorage.setItem(cle, JSON.stringify(v)); return true; } catch (e) { return false; }
}

export function partieVide() {
  return {
    v: VERSION_SAUVEGARDE,
    monde: 0,          // monde affiché sur la carte
    noeud: 0,          // position de Nilo sur la carte
    debloque: 1,       // nombre de niveaux ouverts dans la progression linéaire (index global + 1)
    niveaux: {},       // id "m-n" -> { fini, gouttes:[b,b,b], record }
    vies: VIES_DEPART,
    graines: 0,
    pouvoir: 'petit',
    reserve: null,
    maisons: {},       // maisons-champi déjà visitées par monde (se recharge après un niveau)
    fin: false,
    dateMaj: 0,
  };
}

function valide(s) {
  return s && typeof s === 'object' && s.v >= 1 && Number.isInteger(s.monde) && s.monde >= 0 && s.monde < 7 &&
    Number.isInteger(s.debloque) && s.debloque >= 1 && s.niveaux && typeof s.niveaux === 'object' &&
    Number.isInteger(s.vies);
}

function migrer(s) {
  // Les futures versions ajouteront leurs conversions ici.
  const base = partieVide();
  for (const k of Object.keys(base)) if (!(k in s)) s[k] = base[k];
  if (s.vies < 1) s.vies = VIES_DEPART;
  return s;
}

export function chargerPartie() {
  for (const cle of [CLE, CLE_SECOURS]) {
    const s = lire(cle);
    if (valide(s)) return migrer(s);
  }
  return null;
}

export function sauverPartie(s) {
  s.dateMaj = Date.now();
  const avant = lire(CLE);
  if (valide(avant)) ecrire(CLE_SECOURS, avant);
  ecrire(CLE, s);
}

export function effacerPartie() {
  try { localStorage.removeItem(CLE); localStorage.removeItem(CLE_SECOURS); } catch (e) { /* rien */ }
}

export function optionsDefaut() {
  return { volMusique: 0.7, volEffets: 0.85, muet: false, qualite: 'auto', vibrations: true, tailleBoutons: 1 };
}
export function chargerOptions() {
  const o = lire(CLE_OPTIONS);
  return Object.assign(optionsDefaut(), o && typeof o === 'object' ? o : {});
}
export function sauverOptions(o) { ecrire(CLE_OPTIONS, o); }

export function introDejaVue() { return !!lire(CLE_INTRO); }
export function marquerIntroVue() { ecrire(CLE_INTRO, 1); }
