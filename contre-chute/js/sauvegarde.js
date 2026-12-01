// Sauvegarde locale versionnée, avec copie de secours et réparation si un fichier est corrompu.
const CLE = 'contrechute.sauvegarde';
const VERSION = 1;

export function defaut() {
  return {
    version: VERSION,
    reglages: { musique: 0.7, effets: 0.9, muet: false, sensibilite: 1, vibrations: true, mouvementReduit: false,
      trajectoireLongue: false, qualite: 'normale', langue: null, fantome: true, gaucher: false },
    parties: { normal: null, sans: null },
    records: { normal: 0, sans: 0 },
    strates: { normal: {}, sans: {} },
    fantomes: {},
    stats: { chutes: 0, metres: 0, temps: 0, victoires: 0 },
    jour: {},
    tuto: {},
    introVue: false,
  };
}

function lireBrut(cle) { try { return localStorage.getItem(cle); } catch (e) { return null; } }
function ecrireBrut(cle, v) { try { localStorage.setItem(cle, v); return true; } catch (e) { return false; } }

function valide(d) { return d && typeof d === 'object' && typeof d.version === 'number' && d.reglages && d.parties && d.stats; }

// Fusion profonde avec les valeurs par défaut : une clé manquante (vieille sauvegarde) est complétée.
function completer(d, ref) {
  for (const k in ref) {
    if (d[k] === undefined || d[k] === null && ref[k] !== null) { d[k] = ref[k]; continue; }
    if (ref[k] && typeof ref[k] === 'object' && !Array.isArray(ref[k]) && typeof d[k] === 'object') completer(d[k], ref[k]);
  }
  return d;
}

function migrer(d) {
  // Version 1 : rien à migrer. Les futures versions ajouteront leurs étapes ici.
  d.version = VERSION;
  return d;
}

export function charger() {
  for (const cle of [CLE, CLE + '.secours']) {
    const brut = lireBrut(cle);
    if (!brut) continue;
    try {
      const d = JSON.parse(brut);
      if (valide(d)) return completer(migrer(d), defaut());
    } catch (e) { /* fichier abîmé : on essaie la copie de secours */ }
  }
  return defaut();
}

let derniere = null;
export function enregistrer(d) {
  const brut = JSON.stringify(d);
  if (brut === derniere) return true;
  // L'ancienne version valide devient la copie de secours avant d'écrire la nouvelle.
  const ancienne = lireBrut(CLE);
  if (ancienne) ecrireBrut(CLE + '.secours', ancienne);
  const ok = ecrireBrut(CLE, brut);
  if (ok) derniere = brut;
  return ok;
}

export function effacer() { try { localStorage.removeItem(CLE); localStorage.removeItem(CLE + '.secours'); } catch (e) {} derniere = null; }

// Fantôme : positions échantillonnées encodées en Int16 puis base64 (≈ 4 octets par échantillon).
export function encoderFantome(pts) {
  const a = new Int16Array(pts.length * 2);
  pts.forEach(([x, y], i) => { a[i * 2] = Math.round(x * 100); a[i * 2 + 1] = Math.round(y * 100); });
  let s = ''; const b = new Uint8Array(a.buffer);
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s);
}
export function decoderFantome(txt) {
  try {
    const s = atob(txt), b = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    const a = new Int16Array(b.buffer), pts = [];
    for (let i = 0; i < a.length; i += 2) pts.push([a[i] / 100, a[i + 1] / 100]);
    return pts;
  } catch (e) { return null; }
}
