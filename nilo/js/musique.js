// Musiques de Nilo : 14 morceaux composés note par note, synthétisés puis
// « enregistrés » une fois (OfflineAudioContext) et joués en boucle sans coupure.
// Aucun fichier audio : les partitions sont ci-dessous.
//
// Notation des mélodies : une mesure par « | », chaque note « Nom+Octave:durée » en doubles-croches
// (4 = une noire). « r » = silence. Exemple : C5:4 E5:2 G5:2 r:8
// Accords : un par mesure (C, Am, F#m, Bb, G7, Em7, Cmaj7, Dsus4, Bdim, F6, Cadd9).

// ---------------------------------------------------------------------
// PARTITIONS
// ---------------------------------------------------------------------
export const MORCEAUX = {
  titre: {
    nom: 'Le Thème de Nilo', tempo: 112, lead: 'cuivre', lead2: 'flute', contre: 'cordes', nappe: 'cordes', basse: 'bassePincee', styleBasse: 'rebond', arp: 'harpe', styleArp: 'monte', batterie: 'pop',
    A: { acc: 'F C Dm Bb F C Bb C', mel: 'C5:4 F5:4 G5:2 A5:6 | G5:4 E5:4 C5:4 r:4 | D5:2 E5:2 F5:4 A5:4 D6:4 | C6:6 Bb5:2 A5:4 F5:4 | C5:4 F5:4 G5:2 A5:6 | C6:4 Bb5:2 A5:2 G5:8 | F5:2 G5:2 A5:4 Bb5:4 D6:4 | C6:12 r:4' },
    B: { acc: 'Dm Bb F C Dm Bb Gm C7', mel: 'A5:6 G5:2 F5:4 E5:4 | F5:6 D5:2 Bb4:8 | C5:4 F5:4 A5:4 C6:4 | Bb5:4 A5:4 G5:8 | A5:6 Bb5:2 C6:4 D6:4 | D6:4 C6:4 Bb5:4 F5:4 | G5:4 A5:4 Bb5:4 D6:4 | C6:8 E5:4 G5:4' },
  },
  carte: {
    nom: 'Le Chemin du Verger', tempo: 96, lead: 'flute', lead2: 'celesta', contre: 'marimba', nappe: 'nappe', basse: 'basseRonde', styleBasse: 'marche', arp: 'pince', styleArp: 'brise', batterie: 'balais', swing: 0.12,
    A: { acc: 'C Am F G C Am Dm7 G7', mel: 'E5:2 G5:2 C6:4 B5:2 A5:2 G5:4 | A5:2 G5:2 E5:4 C5:8 | F5:2 A5:2 C6:4 D6:2 C6:2 A5:4 | G5:8 r:4 D5:4 | E5:2 G5:2 C6:4 D6:2 E6:2 D6:4 | C6:4 A5:4 E5:4 G5:4 | F5:4 E5:2 D5:2 A5:4 C6:4 | B5:8 G5:4 r:4' },
    B: { acc: 'F G Em Am Dm G C C', mel: 'A5:4 C6:4 F6:6 E6:2 | D6:4 B5:4 G5:8 | G5:4 B5:4 E6:6 D6:2 | C6:4 A5:4 E5:8 | F5:4 A5:4 D6:4 C6:4 | B5:4 D6:4 G5:4 F5:4 | E5:6 D5:2 C5:4 G5:4 | C6:12 r:4' },
  },
  prairie: {
    nom: 'Prairie Pépinière', tempo: 140, lead: 'carre', lead2: 'pince', contre: 'flute', nappe: 'nappe', basse: 'bassePincee', styleBasse: 'rebond', arp: 'carreDoux', styleArp: 'monte', batterie: 'pop',
    A: { acc: 'G G C D G Em C D', mel: 'D5:2 G5:2 r:2 G5:2 A5:2 B5:4 G5:2 | D6:4 B5:2 G5:2 A5:4 r:4 | E5:2 G5:2 r:2 C6:2 B5:2 A5:2 G5:4 | F#5:2 A5:2 D6:4 C6:2 B5:2 A5:4 | D5:2 G5:2 r:2 G5:2 A5:2 B5:4 D6:2 | E6:4 D6:2 B5:2 G5:4 E5:4 | C6:2 B5:2 A5:2 G5:2 E5:2 G5:2 A5:4 | D5:2 F#5:2 A5:2 D6:2 r:8' },
    B: { acc: 'C D Bm Em C D G G', mel: 'E5:4 G5:4 C6:6 B5:2 | A5:4 F#5:4 D5:8 | D5:2 F#5:2 B5:4 A5:2 B5:2 D6:4 | E6:6 D6:2 B5:8 | C6:4 E6:4 D6:2 C6:2 B5:4 | A5:4 D6:4 F#5:4 A5:4 | G5:2 A5:2 B5:2 D6:2 G6:4 D6:4 | G6:8 r:8' },
  },
  dunes: {
    nom: 'Dunes Caramel', tempo: 116, lead: 'oud', lead2: 'flute', contre: 'oud', nappe: 'bourdon', basse: 'bassePincee', styleBasse: 'pulse', arp: 'oud', styleArp: 'brise', batterie: 'darbouka',
    A: { acc: 'D D Eb D Gm D Cm D', mel: 'D5:2 Eb5:2 F#5:4 G5:2 F#5:2 Eb5:4 | D5:4 A4:4 D5:8 | Eb5:2 F#5:2 G5:4 A5:2 G5:2 F#5:4 | Eb5:4 D5:12 | G5:2 A5:2 Bb5:4 A5:2 G5:2 F#5:4 | A5:4 F#5:4 D5:8 | C5:2 Eb5:2 G5:4 F#5:2 Eb5:2 D5:4 | Eb5:2 D5:2 C5:2 D5:10' },
    B: { acc: 'Gm Gm D D Cm Eb D D', mel: 'D6:6 C6:2 Bb5:4 A5:4 | Bb5:4 A5:2 G5:2 D5:8 | F#5:2 G5:2 A5:2 Bb5:2 A5:4 F#5:4 | A5:12 r:4 | G5:4 C6:4 Eb6:6 D6:2 | C6:4 Bb5:4 G5:8 | A5:2 Bb5:2 A5:2 G5:2 F#5:4 Eb5:4 | D5:12 r:4' },
  },
  lagon: {
    nom: 'Lagon Bulle', tempo: 112, lead: 'steel', lead2: 'marimba', contre: 'marimba', nappe: 'nappe', basse: 'basseRonde', styleBasse: 'calypso', arp: 'marimba', styleArp: 'brise', batterie: 'calypso',
    A: { acc: 'F Bb C F F Bb C7 F', mel: 'A5:3 A5:3 C6:2 A5:2 F5:2 G5:4 | Bb5:3 Bb5:3 D6:2 C6:2 Bb5:2 A5:4 | G5:3 E5:3 C5:2 E5:2 G5:2 Bb5:4 | A5:6 C6:2 A5:8 | F6:3 E6:3 D6:2 C6:2 A5:2 C6:4 | D6:3 C6:3 Bb5:2 F5:4 Bb5:4 | C6:2 Bb5:2 G5:2 E5:2 G5:2 Bb5:2 C6:4 | A5:4 F5:4 r:8' },
    B: { acc: 'Bb C Am Dm Gm C F C7', mel: 'D6:4 F6:4 D6:2 Bb5:6 | C6:4 E6:4 G6:8 | E6:3 C6:3 A5:2 C6:4 E6:4 | F6:6 E6:2 D6:8 | Bb5:3 D6:3 G6:2 F6:2 D6:2 Bb5:4 | C6:3 E6:3 G6:2 E6:2 C6:2 G5:4 | A5:4 C6:4 F6:8 | E6:4 D6:4 C6:4 Bb5:4' },
  },
  eau: {
    nom: 'Sous les Vagues', tempo: 84, mesure: 12, lead: 'celesta', lead2: 'flute', contre: 'cordes', nappe: 'cordes', basse: 'basseRonde', styleBasse: 'valse', arp: 'harpe', styleArp: 'valse', batterie: 'bulles',
    A: { acc: 'Eb Cm Ab Bb Eb Gm Ab Bb', mel: 'G5:6 Bb5:4 Eb6:2 | D6:6 C6:4 G5:2 | Ab5:6 C6:4 Eb6:2 | D6:8 Bb5:4 | G5:6 Bb5:4 G6:2 | F6:6 D6:4 Bb5:2 | C6:4 Bb5:4 Ab5:4 | G5:4 F5:4 Bb5:4' },
    B: { acc: 'Ab Bb Gm Cm Fm Bb Eb Eb', mel: 'Eb6:6 C6:4 Ab5:2 | D6:6 Bb5:4 F5:2 | G5:4 Bb5:4 D6:4 | Eb6:8 D6:4 | C6:6 Ab5:4 F5:2 | Bb5:4 D6:4 F6:4 | G6:8 F6:2 D6:2 | Eb6:12' },
  },
  foret: {
    nom: 'Forêt Champignon', tempo: 122, lead: 'pince', lead2: 'flute', contre: 'marimba', nappe: 'nappe', basse: 'bassePincee', styleBasse: 'funk', arp: 'pince', styleArp: 'brise', batterie: 'funk', swing: 0.1,
    A: { acc: 'Em7 A7 Em7 A7 G D Em7 Bm7', mel: 'B4:2 E5:2 r:2 G5:2 r:2 A5:2 B5:4 | C#6:2 B5:2 A5:2 G5:2 E5:4 r:4 | B4:2 E5:2 r:2 G5:2 r:2 B5:2 D6:4 | C#6:4 A5:4 E5:4 G5:4 | D6:2 B5:2 G5:2 B5:2 D6:4 E6:4 | F#6:2 E6:2 D6:2 A5:2 F#5:8 | G5:2 A5:2 B5:4 D6:2 B5:2 A5:4 | F#5:4 D5:4 B4:8' },
    B: { acc: 'Cmaj7 D Bm7 Em7 Cmaj7 D Em7 Em7', mel: 'E6:4 D6:2 B5:2 G5:4 E5:4 | F#5:2 A5:2 D6:4 C#6:2 D6:2 A5:4 | B5:4 A5:2 F#5:2 D5:4 F#5:4 | G5:6 A5:2 B5:8 | C6:2 B5:2 G5:2 E5:2 G5:2 B5:2 C6:4 | D6:2 C#6:2 A5:2 F#5:2 A5:2 C#6:2 D6:4 | E6:12 D6:2 B5:2 | E5:8 r:8' },
  },
  neige: {
    nom: 'Pics Givrés', tempo: 112, lead: 'cloche', lead2: 'flute', contre: 'celesta', nappe: 'cordes', basse: 'basseRonde', styleBasse: 'long', arp: 'celesta', styleArp: 'monte', batterie: 'grelots',
    A: { acc: 'Am F C G Am F Dm E', mel: 'E5:4 A5:4 C6:4 B5:4 | A5:6 G5:2 F5:4 C5:4 | E5:4 G5:4 C6:4 D6:4 | B5:12 r:4 | E6:4 D6:2 C6:2 B5:4 A5:4 | C6:4 A5:4 F5:8 | D5:2 F5:2 A5:4 D6:4 F6:4 | E6:8 G#5:4 B5:4' },
    B: { acc: 'F G Em Am Dm G E7 Am', mel: 'A5:4 C6:4 F6:6 E6:2 | D6:6 B5:2 G5:8 | G5:4 B5:4 E6:6 D6:2 | C6:6 B5:2 A5:8 | F5:4 A5:4 D6:4 F6:4 | E6:4 D6:4 B5:8 | G#5:4 B5:4 D6:4 E6:4 | A5:12 r:4' },
  },
  ciel: {
    nom: 'Ciel des Ruches', tempo: 148, lead: 'scie', lead2: 'cuivre', contre: 'cordes', nappe: 'nappe', basse: 'bassePincee', styleBasse: 'pulse', arp: 'carreDoux', styleArp: 'monte', batterie: 'pop',
    A: { acc: 'D E D E Bm E G A', mel: 'A5:4 D6:4 E6:2 F#6:6 | G#6:4 F#6:2 E6:2 B5:8 | A5:4 D6:4 E6:2 F#6:2 A6:4 | G#6:8 E6:8 | F#6:4 D6:4 B5:4 D6:4 | E6:4 B5:4 G#5:4 B5:4 | D6:4 B5:2 D6:2 G6:4 F#6:4 | E6:8 C#6:4 A5:4' },
    B: { acc: 'G A F#m Bm G A D D', mel: 'B5:2 D6:2 G6:4 F#6:2 E6:2 D6:4 | C#6:2 E6:2 A6:4 G#6:2 F#6:2 E6:4 | F#6:4 C#6:4 A5:4 C#6:4 | D6:8 B5:8 | G6:4 F#6:2 E6:2 D6:4 B5:4 | A5:2 C#6:2 E6:2 A6:2 G#6:4 E6:4 | F#6:12 E6:4 | D6:8 r:8' },
  },
  usine: {
    nom: 'Usine du Roi Rouille', tempo: 144, lead: 'scie', lead2: 'cuivre', contre: 'cuivre', nappe: 'orgue', basse: 'basseSale', styleBasse: 'pulse', arp: 'carreDoux', styleArp: 'monte', batterie: 'usine',
    A: { acc: 'Cm Cm Db Cm Ab Bb Db G', mel: 'C5:2 C5:2 Eb5:2 C5:2 G5:4 F5:4 | Eb5:2 F5:2 G5:2 Ab5:2 G5:4 r:4 | Db5:2 F5:2 Ab5:4 G5:2 F5:2 Db5:4 | C5:12 r:4 | Ab5:4 G5:2 F5:2 Eb5:4 C5:4 | Bb4:2 D5:2 F5:4 Bb5:4 F5:4 | Ab5:4 Db6:4 C6:2 Bb5:2 Ab5:4 | G5:4 B4:4 D5:4 G5:4' },
    B: { acc: 'Ab Eb Bb Cm Ab Bb Cm Cm', mel: 'C6:4 Eb6:4 Ab6:6 G6:2 | G6:4 Eb6:4 Bb5:8 | D6:4 F6:4 Bb6:6 Ab6:2 | G6:8 Eb6:8 | Ab6:4 G6:2 F6:2 Eb6:4 C6:4 | D6:4 F6:4 Bb5:4 D6:4 | C6:2 D6:2 Eb6:4 G6:4 Eb6:4 | C6:12 r:4' },
  },
  forteresse: {
    nom: 'Les Forteresses', tempo: 100, lead: 'orgue', lead2: 'cuivre', contre: 'cuivre', nappe: 'cordes', basse: 'basseRonde', styleBasse: 'long', arp: 'pince', styleArp: 'brise', batterie: 'marche',
    A: { acc: 'Dm Dm Bb A Dm Gm A A7', mel: 'D5:6 E5:2 F5:4 D5:4 | A5:8 G5:4 F5:4 | Bb5:6 A5:2 G5:4 F5:4 | E5:12 r:4 | D5:4 F5:4 A5:4 D6:4 | Bb5:6 A5:2 G5:8 | A5:4 C#6:4 E6:4 G5:4 | F5:4 E5:4 C#5:8' },
    B: { acc: 'Gm Dm Bb A Gm Dm E A', mel: 'G5:4 Bb5:4 D6:6 C6:2 | A5:8 F5:8 | F5:4 Bb5:4 D6:4 F6:4 | E6:12 r:4 | D6:4 C6:2 Bb5:2 A5:4 G5:4 | F5:4 A5:4 D6:8 | G#5:4 B5:4 D6:4 E6:4 | C#6:8 A5:8' },
  },
  boss: {
    nom: 'Duel contre le Rouillard', tempo: 166, lead: 'scie', lead2: 'cuivre', contre: 'cuivre', nappe: 'orgue', basse: 'basseSale', styleBasse: 'pulse', arp: 'carreDoux', styleArp: 'monte', batterie: 'boss',
    A: { acc: 'Em C D B Em C Am B7', mel: 'E5:2 E5:2 G5:2 E5:2 B5:4 A5:4 | G5:2 E5:2 C5:2 E5:2 G5:4 C6:4 | A5:2 F#5:2 D5:2 F#5:2 A5:4 D6:4 | D#6:8 B5:8 | E6:4 D6:2 B5:2 G5:4 E5:4 | C6:4 B5:2 G5:2 E5:4 G5:4 | A5:2 B5:2 C6:4 E6:4 C6:4 | B5:4 D#6:4 F#6:4 A6:4' },
    B: { acc: 'C D Em Em C D B B', mel: 'G6:6 F#6:2 E6:4 C6:4 | F#6:6 E6:2 D6:4 A5:4 | B5:4 E6:4 G6:4 B6:4 | A6:2 G6:2 F#6:2 E6:2 B5:8 | E6:4 G6:4 C7:6 B6:2 | A6:4 F#6:4 D6:8 | D#6:2 E6:2 F#6:2 G6:2 A6:4 B6:4 | B6:8 F#6:4 D#6:4' },
  },
  etoile: {
    nom: 'Pollen Étoile', tempo: 176, lead: 'carre', lead2: 'carre', contre: 'cloche', nappe: 'nappe', basse: 'bassePincee', styleBasse: 'rebond', arp: 'celesta', styleArp: 'monte', batterie: 'pop', court: true,
    A: { acc: 'C F G C Am F G G', mel: 'C6:2 E6:2 G6:2 E6:2 C6:2 E6:2 G6:4 | A6:2 F6:2 C6:2 F6:2 A6:2 C7:2 A6:4 | B6:2 G6:2 D6:2 G6:2 B6:2 D7:2 B6:4 | C7:8 G6:4 E6:4 | E6:2 A6:2 C7:2 A6:2 E6:2 A6:2 C7:4 | F6:2 A6:2 C7:2 A6:2 F6:2 A6:2 C7:4 | D7:2 B6:2 G6:2 D6:2 G6:2 B6:2 D7:4 | G6:4 A6:4 B6:4 D7:4' },
  },
  fin: {
    nom: 'Le Verger Refleuri', tempo: 88, lead: 'flute', lead2: 'cloche', contre: 'cordes', nappe: 'cordes', basse: 'basseRonde', styleBasse: 'long', arp: 'harpe', styleArp: 'monte', batterie: 'balais',
    A: null, B: null, reprend: 'titre',
  },
};

// Le morceau principal de chaque monde.
export const MUSIQUE_MONDE = ['prairie', 'dunes', 'lagon', 'foret', 'neige', 'ciel', 'usine'];

// ---------------------------------------------------------------------
// LECTURE DES PARTITIONS
// ---------------------------------------------------------------------
const NOTES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function midi(nom) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(nom);
  if (!m) throw new Error('Note illisible : ' + nom);
  return 12 * (+m[3] + 1) + NOTES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
const QUALITES = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus4: [0, 5, 7], dim: [0, 3, 6], 6: [0, 4, 7, 9], add9: [0, 4, 7, 14] };
export function accord(sym) {
  const m = /^([A-G])([#b]?)(.*)$/.exec(sym);
  const racine = NOTES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  const q = QUALITES[m[3]];
  if (!q) throw new Error('Accord inconnu : ' + sym);
  return { racine: (racine + 12) % 12, notes: q };
}
// Renvoie [{ pas, duree, note }] et vérifie que chaque mesure est complète.
export function lireMelodie(txt, mesure, nomErreur = '') {
  const out = []; let pas = 0;
  txt.split('|').forEach((bar, i) => {
    let somme = 0;
    for (const tok of bar.trim().split(/\s+/)) {
      if (!tok) continue;
      const [n, d] = tok.split(':'); const duree = +d;
      if (n !== 'r') out.push({ pas: pas + somme, duree, note: midi(n) });
      somme += duree;
    }
    if (somme !== mesure) throw new Error(`${nomErreur} mesure ${i + 1} : ${somme} au lieu de ${mesure}`);
    pas += mesure;
  });
  return out;
}

// ---------------------------------------------------------------------
// INSTRUMENTS (synthèse soustractive, FM et additive)
// ---------------------------------------------------------------------
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);

function adsr(p, t, a, d, s, r, dur, pic) {
  p.setValueAtTime(0.0001, t);
  p.linearRampToValueAtTime(pic, t + a);
  p.setTargetAtTime(pic * s, t + a, d / 3);
  const fin = t + Math.max(dur, a + 0.01);
  p.setTargetAtTime(0.0001, fin, r / 4);
  return fin + r * 1.5;
}
function osc(c, type, f, det = 0) { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; return o; }

function vibrato(c, o, f, t, dur, prof = 0.004, vit = 5.5) {
  if (dur < 0.3) return;
  const l = osc(c, 'sine', vit), g = c.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(f * prof, t + Math.min(0.45, dur * 0.6));
  l.connect(g); o.forEach((x) => g.connect(x.frequency));
  l.start(t); l.stop(t + dur + 0.5);
}

export const INSTR = {
  carre(c, sortie, t, dur, n, v) {
    const f = hz(n), a = osc(c, 'square', f), b = osc(c, 'square', f, 9), fi = c.createBiquadFilter(), g = c.createGain();
    fi.type = 'lowpass'; fi.Q.value = 2; fi.frequency.setValueAtTime(Math.min(9000, f * 9), t); fi.frequency.setTargetAtTime(Math.min(5000, f * 3), t + 0.01, 0.12);
    a.connect(fi); b.connect(fi); fi.connect(g); g.connect(sortie);
    const fin = adsr(g.gain, t, 0.008, 0.15, 0.6, 0.12, dur, 0.11 * v);
    vibrato(c, [a, b], f, t, dur); a.start(t); b.start(t); a.stop(fin); b.stop(fin);
  },
  carreDoux(c, sortie, t, dur, n, v) {
    const f = hz(n), a = osc(c, 'square', f), fi = c.createBiquadFilter(), g = c.createGain();
    fi.type = 'lowpass'; fi.frequency.setValueAtTime(f * 4, t); fi.frequency.setTargetAtTime(f * 1.5, t, 0.08);
    a.connect(fi).connect(g).connect(sortie);
    const fin = adsr(g.gain, t, 0.004, 0.1, 0.25, 0.08, dur * 0.6, 0.07 * v); a.start(t); a.stop(fin);
  },
  scie(c, sortie, t, dur, n, v) {
    const f = hz(n), os = [-12, 0, 12].map((d) => osc(c, 'sawtooth', f, d + (Math.random() - 0.5) * 4)), fi = c.createBiquadFilter(), g = c.createGain();
    fi.type = 'lowpass'; fi.Q.value = 3; fi.frequency.setValueAtTime(f * 2, t); fi.frequency.linearRampToValueAtTime(Math.min(9000, f * 8), t + 0.03); fi.frequency.setTargetAtTime(Math.min(6000, f * 4), t + 0.05, 0.2);
    os.forEach((o) => o.connect(fi)); fi.connect(g).connect(sortie);
    const fin = adsr(g.gain, t, 0.01, 0.2, 0.7, 0.18, dur, 0.06 * v);
    vibrato(c, os, f, t, dur, 0.005); os.forEach((o) => { o.start(t); o.stop(fin); });
  },
  cuivre(c, sortie, t, dur, n, v) {
    const f = hz(n), os = [-6, 6].map((d) => osc(c, 'sawtooth', f, d)), fi = c.createBiquadFilter(), g = c.createGain();
    fi.type = 'lowpass'; fi.Q.value = 1.2; fi.frequency.setValueAtTime(f * 0.8, t); fi.frequency.linearRampToValueAtTime(Math.min(7000, f * 6), t + 0.07); fi.frequency.setTargetAtTime(Math.min(5000, f * 3.2), t + 0.08, 0.25);
    os.forEach((o) => o.connect(fi)); fi.connect(g).connect(sortie);
    const fin = adsr(g.gain, t, 0.045, 0.25, 0.8, 0.16, dur, 0.085 * v);
    vibrato(c, os, f, t, dur, 0.003, 5); os.forEach((o) => { o.start(t); o.stop(fin); });
  },
  flute(c, sortie, t, dur, n, v, bruit) {
    const f = hz(n), a = osc(c, 'triangle', f), b = osc(c, 'sine', f * 2), gb = c.createGain(), g = c.createGain();
    gb.gain.value = 0.18; b.connect(gb); a.connect(g); gb.connect(g); g.connect(sortie);
    const s = c.createBufferSource(), bp = c.createBiquadFilter(), gs = c.createGain();
    s.buffer = bruit; bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 3; gs.gain.setValueAtTime(0.05 * v, t); gs.gain.setTargetAtTime(0.012 * v, t + 0.05, 0.1);
    s.connect(bp).connect(gs).connect(g);
    const fin = adsr(g.gain, t, 0.05, 0.2, 0.85, 0.15, dur, 0.2 * v);
    vibrato(c, [a, b], f, t, dur, 0.006, 5); a.start(t); b.start(t); s.start(t, Math.random()); a.stop(fin); b.stop(fin); s.stop(fin);
  },
  cloche(c, sortie, t, dur, n, v) {
    const f = hz(n), car = osc(c, 'sine', f), mod = osc(c, 'sine', f * 3.5), mg = c.createGain(), g = c.createGain();
    mg.gain.setValueAtTime(f * 3, t); mg.gain.setTargetAtTime(f * 0.3, t, 0.4);
    mod.connect(mg).connect(car.frequency); car.connect(g).connect(sortie);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16 * v, t + 0.003); const tau = Math.min(0.6, 0.2 + dur * 0.5); g.gain.setTargetAtTime(0.0001, t + 0.003, tau);
    const fin = t + tau * 6; car.start(t); mod.start(t); car.stop(fin); mod.stop(fin);
  },
  celesta(c, sortie, t, dur, n, v) {
    const f = hz(n), car = osc(c, 'sine', f), mod = osc(c, 'sine', f * 4), mg = c.createGain(), g = c.createGain(), o2 = osc(c, 'sine', f * 2), g2 = c.createGain();
    mg.gain.setValueAtTime(f * 1.6, t); mg.gain.setTargetAtTime(0, t, 0.12);
    mod.connect(mg).connect(car.frequency); car.connect(g); o2.connect(g2); g2.gain.value = 0.25; g2.connect(g); g.connect(sortie);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.14 * v, t + 0.002); const tau = Math.min(0.35, 0.1 + dur * 0.6); g.gain.setTargetAtTime(0.0001, t + 0.002, tau);
    const fin = t + tau * 6; [car, mod, o2].forEach((o) => { o.start(t); o.stop(fin); });
  },
  marimba(c, sortie, t, dur, n, v) {
    const f = hz(n), a = osc(c, 'sine', f), b = osc(c, 'sine', f * 3.98), gb = c.createGain(), g = c.createGain();
    gb.gain.setValueAtTime(0.35, t); gb.gain.setTargetAtTime(0, t, 0.03);
    b.connect(gb).connect(g); a.connect(g); g.connect(sortie);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.2 * v, t + 0.002); g.gain.setTargetAtTime(0.0001, t + 0.002, 0.16);
    const fin = t + 0.9; a.start(t); b.start(t); a.stop(fin); b.stop(fin);
  },
  steel(c, sortie, t, dur, n, v) {
    const f = hz(n), car = osc(c, 'sine', f), mod = osc(c, 'sine', f * 2.02), mg = c.createGain(), g = c.createGain(), h = osc(c, 'sine', f * 1.5), gh = c.createGain();
    mg.gain.setValueAtTime(f * 1.4, t); mg.gain.setTargetAtTime(f * 0.2, t, 0.15);
    car.frequency.setValueAtTime(f * 1.012, t); car.frequency.setTargetAtTime(f, t, 0.02);
    mod.connect(mg).connect(car.frequency); car.connect(g); h.connect(gh); gh.gain.setValueAtTime(0.12, t); gh.gain.setTargetAtTime(0, t, 0.1); gh.connect(g); g.connect(sortie);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.17 * v, t + 0.004); const tau = Math.min(0.32, 0.12 + dur * 0.5); g.gain.setTargetAtTime(0.0001, t + 0.004, tau);
    const fin = t + tau * 6; [car, mod, h].forEach((o) => { o.start(t); o.stop(fin); });
  },
  pince(c, sortie, t, dur, n, v) {
    const f = hz(n), a = osc(c, 'sawtooth', f), b = osc(c, 'square', f, 5), fi = c.createBiquadFilter(), g = c.createGain();
    fi.type = 'lowpass'; fi.Q.value = 4; fi.frequency.setValueAtTime(Math.min(10000, f * 10), t); fi.frequency.setTargetAtTime(f * 1.2, t, 0.09);
    a.connect(fi); b.connect(fi); fi.connect(g).connect(sortie);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09 * v, t + 0.003); const tau = Math.min(0.35, 0.1 + dur * 0.4); g.gain.setTargetAtTime(0.0001, t + 0.003, tau);
    const fin = t + tau * 6; a.start(t); b.start(t); a.stop(fin); b.stop(fin);
  },
  oud(c, sortie, t, dur, n, v) {
    const f = hz(n), a = osc(c, 'sawtooth', f), fi = c.createBiquadFilter(), bp = c.createBiquadFilter(), g = c.createGain();
    a.frequency.setValueAtTime(f * 0.985, t); a.frequency.setTargetAtTime(f, t, 0.02);
    fi.type = 'lowpass'; fi.frequency.setValueAtTime(f * 8, t); fi.frequency.setTargetAtTime(f * 2, t, 0.12);
    bp.type = 'peaking'; bp.frequency.value = 1200; bp.gain.value = 6; bp.Q.value = 1.5;
    a.connect(fi).connect(bp).connect(g).connect(sortie);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.13 * v, t + 0.003); const tau = Math.min(0.5, 0.15 + dur * 0.4); g.gain.setTargetAtTime(0.0001, t + 0.003, tau);
    const fin = t + tau * 6; a.start(t); a.stop(fin);
    if (dur > 0.4) vibrato(c, [a], f, t, dur, 0.008, 6);
  },
  orgue(c, sortie, t, dur, n, v) {
    const f = hz(n), g = c.createGain(), os = [[1, 1], [2, 0.6], [3, 0.35], [4, 0.25], [6, 0.12]].map(([h, a]) => { const o = osc(c, 'sine', f * h, (h - 1) * 2); const gg = c.createGain(); gg.gain.value = a; o.connect(gg).connect(g); return o; });
    g.connect(sortie);
    const fin = adsr(g.gain, t, 0.015, 0.1, 0.9, 0.12, dur, 0.06 * v);
    vibrato(c, os, f, t, dur, 0.002, 6.5); os.forEach((o) => { o.start(t); o.stop(fin); });
  },
  cordes(c, sortie, t, dur, n, v) {
    const f = hz(n), os = [-10, 0, 10].map((d) => osc(c, 'sawtooth', f, d)), fi = c.createBiquadFilter(), g = c.createGain();
    fi.type = 'lowpass'; fi.frequency.value = Math.min(4000, f * 4); fi.Q.value = 0.7;
    os.forEach((o) => o.connect(fi)); fi.connect(g).connect(sortie);
    const fin = adsr(g.gain, t, Math.min(0.3, dur * 0.4), 0.3, 0.85, 0.4, dur, 0.035 * v);
    vibrato(c, os, f, t, dur, 0.004, 5.2); os.forEach((o) => { o.start(t); o.stop(fin); });
  },
  nappe(c, sortie, t, dur, n, v) {
    const f = hz(n), os = [-14, 0, 14].map((d) => osc(c, 'sawtooth', f, d)), fi = c.createBiquadFilter(), g = c.createGain();
    fi.type = 'lowpass'; fi.frequency.setValueAtTime(500, t); fi.frequency.linearRampToValueAtTime(1400, t + dur * 0.5); fi.frequency.linearRampToValueAtTime(700, t + dur);
    os.forEach((o) => o.connect(fi)); fi.connect(g).connect(sortie);
    const fin = adsr(g.gain, t, Math.min(0.5, dur * 0.4), 0.4, 0.8, 0.6, dur, 0.028 * v); os.forEach((o) => { o.start(t); o.stop(fin); });
  },
  bourdon(c, sortie, t, dur, n, v) {
    const f = hz(n), a = osc(c, 'sawtooth', f), b = osc(c, 'sawtooth', f * 1.5, 3), fi = c.createBiquadFilter(), g = c.createGain();
    fi.type = 'lowpass'; fi.frequency.value = 700; a.connect(fi); b.connect(fi); fi.connect(g).connect(sortie);
    const fin = adsr(g.gain, t, 0.4, 0.3, 0.8, 0.6, dur, 0.03 * v); a.start(t); b.start(t); a.stop(fin); b.stop(fin);
  },
  harpe(c, sortie, t, dur, n, v) {
    const f = hz(n), a = osc(c, 'triangle', f), b = osc(c, 'sine', f * 2), g = c.createGain(), gb = c.createGain();
    gb.gain.value = 0.3; b.connect(gb).connect(g); a.connect(g); g.connect(sortie);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.11 * v, t + 0.003); const tau = Math.min(0.45, 0.12 + dur * 0.8); g.gain.setTargetAtTime(0.0001, t + 0.003, tau);
    const fin = t + tau * 6; a.start(t); b.start(t); a.stop(fin); b.stop(fin);
  },
  basseRonde(c, sortie, t, dur, n, v) {
    const f = hz(n), a = osc(c, 'triangle', f), b = osc(c, 'square', f), fi = c.createBiquadFilter(), g = c.createGain(), gb = c.createGain();
    fi.type = 'lowpass'; fi.frequency.value = 380; gb.gain.value = 0.3; b.connect(fi).connect(gb).connect(g); a.connect(g); g.connect(sortie);
    const fin = adsr(g.gain, t, 0.006, 0.2, 0.75, 0.08, dur * 0.92, 0.32 * v); a.start(t); b.start(t); a.stop(fin); b.stop(fin);
  },
  bassePincee(c, sortie, t, dur, n, v) {
    const f = hz(n), a = osc(c, 'sawtooth', f), s = osc(c, 'sine', f), fi = c.createBiquadFilter(), g = c.createGain();
    fi.type = 'lowpass'; fi.Q.value = 5; fi.frequency.setValueAtTime(f * 7, t); fi.frequency.setTargetAtTime(f * 1.6, t, 0.07);
    a.connect(fi).connect(g); s.connect(g); g.connect(sortie);
    const fin = adsr(g.gain, t, 0.004, 0.15, 0.55, 0.06, dur * 0.85, 0.2 * v); a.start(t); s.start(t); a.stop(fin); s.stop(fin);
  },
  basseSale(c, sortie, t, dur, n, v, bruit, courbe) {
    const f = hz(n), a = osc(c, 'sawtooth', f), b = osc(c, 'square', f / 2), ws = c.createWaveShaper(), fi = c.createBiquadFilter(), g = c.createGain(), pre = c.createGain();
    ws.curve = courbe; pre.gain.value = 2.5; fi.type = 'lowpass'; fi.frequency.setValueAtTime(2200, t); fi.frequency.setTargetAtTime(700, t, 0.08);
    a.connect(pre); b.connect(pre); pre.connect(ws).connect(fi).connect(g).connect(sortie);
    const fin = adsr(g.gain, t, 0.004, 0.12, 0.6, 0.05, dur * 0.8, 0.12 * v); a.start(t); b.start(t); a.stop(fin); b.stop(fin);
  },
};

// ---------------------------------------------------------------------
// PERCUSSIONS
// ---------------------------------------------------------------------
function bruitFiltre(c, sortie, bruit, t, type, f, q, vol, dec, deb = 0) {
  const s = c.createBufferSource(), fi = c.createBiquadFilter(), g = c.createGain();
  s.buffer = bruit; fi.type = type; fi.frequency.value = f; fi.Q.value = q;
  g.gain.setValueAtTime(0.0001, t + deb); g.gain.linearRampToValueAtTime(vol, t + deb + 0.002); g.gain.setTargetAtTime(0.0001, t + deb + 0.002, dec / 4);
  s.connect(fi).connect(g).connect(sortie); s.start(t + deb, Math.random() * 0.8); s.stop(t + deb + dec * 1.6 + 0.05);
}
function tonal(c, sortie, t, f0, f1, dec, vol, type = 'sine') {
  const o = osc(c, type, f0), g = c.createGain();
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dec * 0.6);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
  o.connect(g).connect(sortie); o.start(t); o.stop(t + dec + 0.02);
}
const PERC = {
  grosse(c, s, b, t, v) { tonal(c, s, t, 160, 42, 0.32, 0.9 * v); bruitFiltre(c, s, b, t, 'highpass', 3000, 0.7, 0.12 * v, 0.012); },
  caisse(c, s, b, t, v) { bruitFiltre(c, s, b, t, 'bandpass', 1900, 0.8, 0.45 * v, 0.17); tonal(c, s, t, 220, 160, 0.09, 0.3 * v, 'triangle'); },
  claque(c, s, b, t, v) { for (const d of [0, 0.011, 0.022]) bruitFiltre(c, s, b, t, 'bandpass', 1300, 1.2, 0.35 * v, d === 0.022 ? 0.16 : 0.012, d); },
  charley(c, s, b, t, v) { bruitFiltre(c, s, b, t, 'highpass', 7500, 0.7, 0.13 * v, 0.045); },
  ouvert(c, s, b, t, v) { bruitFiltre(c, s, b, t, 'highpass', 7000, 0.7, 0.12 * v, 0.28); },
  cymbale(c, s, b, t, v) { bruitFiltre(c, s, b, t, 'highpass', 4500, 0.5, 0.22 * v, 1.6); },
  shaker(c, s, b, t, v) { bruitFiltre(c, s, b, t, 'bandpass', 6500, 1.2, 0.08 * v, 0.06); },
  balai(c, s, b, t, v) { bruitFiltre(c, s, b, t, 'bandpass', 4000, 0.6, 0.1 * v, 0.12); },
  bord(c, s, b, t, v) { tonal(c, s, t, 1700, 1500, 0.04, 0.22 * v, 'triangle'); bruitFiltre(c, s, b, t, 'highpass', 3000, 1, 0.1 * v, 0.02); },
  congaH(c, s, b, t, v) { tonal(c, s, t, 360, 300, 0.2, 0.35 * v); },
  congaB(c, s, b, t, v) { tonal(c, s, t, 220, 180, 0.28, 0.4 * v); },
  doum(c, s, b, t, v) { tonal(c, s, t, 120, 70, 0.4, 0.75 * v); bruitFiltre(c, s, b, t, 'lowpass', 400, 1, 0.15 * v, 0.1); },
  tek(c, s, b, t, v) { bruitFiltre(c, s, b, t, 'bandpass', 3400, 2, 0.35 * v, 0.05); tonal(c, s, t, 800, 700, 0.05, 0.15 * v, 'triangle'); },
  metal(c, s, b, t, v) {
    const car = osc(c, 'sine', 620), mod = osc(c, 'sine', 620 * 1.41), mg = c.createGain(), g = c.createGain();
    mg.gain.value = 900; mod.connect(mg).connect(car.frequency); car.connect(g).connect(s);
    g.gain.setValueAtTime(0.16 * v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); car.start(t); mod.start(t); car.stop(t + 0.4); mod.stop(t + 0.4);
  },
  grelots(c, s, b, t, v) { for (const d of [0, 0.018, 0.035, 0.05]) bruitFiltre(c, s, b, t, 'bandpass', 9000, 3, 0.07 * v, 0.05, d); },
  triangle(c, s, b, t, v) { tonal(c, s, t, 3200, 3150, 1.1, 0.06 * v); tonal(c, s, t, 4300, 4250, 0.9, 0.03 * v); },
  tomH(c, s, b, t, v) { tonal(c, s, t, 260, 150, 0.3, 0.5 * v); },
  tomB(c, s, b, t, v) { tonal(c, s, t, 170, 90, 0.4, 0.55 * v); },
  bulle(c, s, b, t, v) { const f = 600 + Math.random() * 700; tonal(c, s, t, f, f * 2.2, 0.12, 0.06 * v); },
};

// Motifs de batterie (16 pas par mesure, ou 12 en valse). [instrument, pas..., volume]
const BATTERIES = {
  pop: { grosse: [[0, 8, 10], 1], caisse: [[4, 12], 0.9], charley: [[0, 2, 4, 6, 8, 10, 12, 14], 0.8], ouvert: [[14], 0.5, 2] },
  balais: { grosse: [[0, 8], 0.55], balai: [[0, 2, 4, 6, 8, 10, 12, 14], 0.6], bord: [[12], 0.6] },
  funk: { grosse: [[0, 6, 10], 1], caisse: [[4, 12], 0.9], caisseFant: [[7, 15], 0.25], charley: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], 0.55], ouvert: [[10], 0.4, 2] },
  calypso: { grosse: [[0, 4, 8, 12], 0.85], bord: [[3, 6, 11, 14], 0.7], shaker: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], 0.7], congaH: [[2, 7, 10, 15], 0.7], congaB: [[5, 13], 0.8] },
  darbouka: { doum: [[0, 8], 1], tek: [[4, 6, 12], 0.85], tekFant: [[2, 10, 14, 15], 0.35], shaker: [[0, 2, 4, 6, 8, 10, 12, 14], 0.5] },
  grelots: { grosse: [[0, 8], 0.6], caisse: [[12], 0.5], grelots: [[0, 2, 4, 6, 8, 10, 12, 14], 0.7], triangle: [[0], 0.7, 4] },
  marche: { grosse: [[0, 8], 0.9], caisse: [[0, 3, 4, 8, 11, 12, 14], 0.55], tomB: [[6], 0.6, 2], cymbale: [[0], 0.4, 4] },
  usine: { grosse: [[0, 4, 8, 12], 1], claque: [[4, 12], 0.8], metal: [[2, 10, 14], 0.7], charley: [[2, 6, 10, 14], 0.9], shaker: [[1, 3, 5, 7, 9, 11, 13, 15], 0.5] },
  boss: { grosse: [[0, 3, 6, 8, 11, 14], 1], caisse: [[4, 12], 1], charley: [[0, 2, 4, 6, 8, 10, 12, 14], 0.8], cymbale: [[0], 0.5, 4], tomH: [[15], 0.5, 2] },
  bulles: { bulle: [[0, 5, 9], 0.8], shaker: [[4, 8], 0.4] },
};

// Lignes de basse (degrés relatifs à la fondamentale : 0 fond., 7 quinte, 12 octave, 'q' quinte, 't' tierce).
const BASSES = {
  rebond: [[0, 0, 2], [3, 0, 2], [6, 7, 2], [8, 0, 2], [10, 12, 2], [12, 7, 2], [14, 0, 2]],
  marche: 'marche',
  pulse: [[0, 0, 2], [2, 0, 2], [4, 12, 2], [6, 0, 2], [8, 0, 2], [10, 0, 2], [12, 12, 2], [14, 7, 2]],
  long: [[0, 0, 7], [8, 7, 6], [14, 0, 2]],
  calypso: [[0, 0, 3], [3, 0, 3], [6, 7, 2], [8, 0, 3], [11, 't', 3], [14, 7, 2]],
  funk: [[0, 0, 2], [3, 12, 1], [6, 0, 2], [8, 7, 2], [10, 10, 1], [11, 0, 1], [14, 7, 2]],
  valse: [[0, 0, 4], [4, 7, 3], [8, 12, 3]],
};

// ---------------------------------------------------------------------
// ARRANGEMENT ET RENDU
// ---------------------------------------------------------------------
function voix(acc, octaveBase, prec) {
  // Accord placé autour de octaveBase, au plus près de l'accord précédent.
  const notes = acc.notes.map((i) => acc.racine + i);
  let meilleur = null, score = 1e9;
  for (let inv = 0; inv < notes.length; inv++) {
    const v = notes.map((n, k) => n + (k < inv ? 12 : 0)).map((n) => n + octaveBase);
    const sc = prec ? v.reduce((s, n, k) => s + Math.abs(n - (prec[k] || prec[0])), 0) : Math.abs(v[0] - octaveBase - 4);
    if (sc < score) { score = sc; meilleur = v; }
  }
  return meilleur;
}

export async function rendreMorceau(id, debutSeul = false, signal = null, taux = 32000) {
  let M = MORCEAUX[id];
  if (M.reprend) M = { ...MORCEAUX[M.reprend], ...Object.fromEntries(Object.entries(M).filter(([k, v]) => v != null && k !== 'reprend')) };
  const mesure = M.mesure || 16, pasS = 60 / M.tempo / 4;
  const sections = M.B ? ['A', 'A', 'B', 'B'] : ['A', 'A'];
  const parties = sections.map((s, i) => ({ s, passe: i })).slice(0, debutSeul ? 1 : 99);
  const nbMesures = parties.length * 8, duree = nbMesures * mesure * pasS, queue = 2.5;
  const c = new OfflineAudioContext(2, Math.ceil((duree + queue) * taux), taux);

  // Bruit, courbe de saturation, réverbération (réponse impulsionnelle générée).
  const bruit = c.createBuffer(1, taux, taux); { const d = bruit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const courbe = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; courbe[i] = Math.tanh(x * 3); }
  const ir = c.createBuffer(2, Math.floor(taux * 2.2), taux);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < d.length; i++) { const k = i / d.length; lp = lp * 0.55 + (Math.random() * 2 - 1) * 0.45; d[i] = lp * Math.pow(1 - k, 3.2) * (i < taux * 0.008 ? i / (taux * 0.008) : 1); } }

  const maitre = c.createGain(); maitre.gain.value = 0.9;
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3.5; comp.attack.value = 0.01; comp.release.value = 0.2;
  const grave = c.createBiquadFilter(); grave.type = 'lowshelf'; grave.frequency.value = 120; grave.gain.value = 2;
  const brillant = c.createBiquadFilter(); brillant.type = 'highshelf'; brillant.frequency.value = 6000; brillant.gain.value = 2;
  maitre.connect(grave).connect(brillant).connect(comp).connect(c.destination);
  const rev = c.createConvolver(); rev.buffer = ir; const revG = c.createGain(); revG.gain.value = 0.32; rev.connect(revG).connect(maitre);
  const echo = c.createDelay(1); echo.delayTime.value = pasS * 3; const echoFb = c.createGain(); echoFb.gain.value = 0.32;
  const echoF = c.createBiquadFilter(); echoF.type = 'lowpass'; echoF.frequency.value = 3000; const echoPan = c.createStereoPanner(); echoPan.pan.value = 0.5;
  echo.connect(echoF).connect(echoFb).connect(echo); echoF.connect(echoPan).connect(maitre); echoPan.connect(rev);

  const piste = (vol, pan, envRev, envEcho = 0) => {
    const g = c.createGain(); g.gain.value = vol; const p = c.createStereoPanner(); p.pan.value = pan;
    g.connect(p).connect(maitre);
    if (envRev) { const s = c.createGain(); s.gain.value = envRev; p.connect(s).connect(rev); }
    if (envEcho) { const s = c.createGain(); s.gain.value = envEcho; p.connect(s).connect(echo); }
    return g;
  };
  const P = {
    lead: piste(1, 0.05, 0.28, 0.3), contre: piste(0.75, -0.35, 0.35), nappe: piste(0.9, 0, 0.5), basse: piste(1, 0, 0.05),
    arp: piste(0.7, 0.35, 0.3, 0.15), batterie: piste(0.85, 0, 0.1), perc: piste(0.7, -0.25, 0.15),
  };

  // Les notes sont créées au fil du rendu (par fenêtres d'une demi-seconde) : le moteur audio
  // ne traite ainsi que les notes proches, ce qui rend le calcul des dizaines de fois plus rapide.
  const evts = [];
  const joue = (nomInstr, piste, t, dur, n, v) => evts.push([t, () => INSTR[nomInstr](c, piste, Math.max(t, c.currentTime), dur, n, v, bruit, courbe)]);
  const frappe = (nom, piste, t, v) => evts.push([t, () => PERC[nom](c, piste, bruit, Math.max(t, c.currentTime), v)]);
  const humain = (v) => v * (0.92 + Math.random() * 0.16);
  const swing = (pas) => (pas % 2 === 1 ? (M.swing || 0) * pasS * 2 : 0);

  let precVoix = null;
  parties.forEach(({ s, passe }, ip) => {
    const sec = M[s];
    const accs = sec.acc.split(/\s+/).map(accord);
    const mel = lireMelodie(sec.mel, mesure, id + ' ' + s);
    const t0 = ip * 8 * mesure * pasS;
    const pleine = passe >= 1;
    const instrLead = passe % 2 === 1 ? (M.lead2 || M.lead) : M.lead;
    const montee = s === 'B' && passe === 3 && !M.court ? 12 : 0;

    // Mélodie et contre-chant
    for (const nt of mel) {
      const t = t0 + nt.pas * pasS + swing(nt.pas), d = nt.duree * pasS;
      const n = nt.note + (montee && nt.note < 84 ? 0 : 0);
      joue(instrLead, P.lead, t, d * 0.96, n, humain(1));
      if (passe === 3 && !M.court) joue(M.contre, P.contre, t, d * 0.96, n - 12, humain(0.6));
      if (pleine && M.contre && nt.duree >= 4) {
        const a = accs[Math.floor(nt.pas / mesure)];
        const cands = []; for (let o = -2; o <= 1; o++) for (const i of a.notes) cands.push(12 * (Math.floor(n / 12) + o) + a.racine + i);
        const h = cands.filter((x) => x <= n - 3 && x >= n - 9).sort((x, y) => y - x)[0];
        if (h) joue(M.contre, P.contre, t, d * 0.95, h, humain(0.55));
      }
    }

    accs.forEach((a, b) => {
      const tb = t0 + b * mesure * pasS, dm = mesure * pasS;
      // Nappe d'accords
      const v = voix(a, 55, precVoix); precVoix = v;
      if (M.nappe) v.forEach((n) => joue(M.nappe, P.nappe, tb, dm * 0.98, n, pleine ? 0.9 : 0.7));
      // Basse
      const fond = 36 + a.racine + (a.racine > 5 ? -12 : 0) + 12;
      if (BASSES[M.styleBasse] === 'marche') {
        const suiv = accs[(b + 1) % accs.length], cible = 36 + suiv.racine + (suiv.racine > 5 ? 0 : 12);
        [[0, fond], [4, fond + a.notes[1]], [8, fond + 7], [12, cible - 1]].forEach(([p, n]) => joue(M.basse, P.basse, tb + p * pasS + swing(p), 4 * pasS, n, humain(0.95)));
      } else {
        for (const [p, deg, dd] of BASSES[M.styleBasse]) {
          if (p >= mesure) continue;
          const n = fond + (deg === 't' ? a.notes[1] : deg);
          joue(M.basse, P.basse, tb + p * pasS + swing(p), dd * pasS, n, humain(p === 0 ? 1 : 0.85));
        }
      }
      // Arpèges
      if (M.arp && (pleine || s === 'B')) {
        const tons = [...v, ...v.map((n) => n + 12)];
        if (M.styleArp === 'monte') for (let p = 0; p < mesure; p++) joue(M.arp, P.arp, tb + p * pasS, pasS * 0.9, tons[p % tons.length] + 12, humain(p % 4 === 0 ? 0.9 : 0.6));
        else if (M.styleArp === 'valse') for (let p = 0; p < mesure; p += 2) joue(M.arp, P.arp, tb + p * pasS, pasS * 2, tons[(p / 2) % tons.length] + 12, humain(0.7));
        else for (let p = 0; p < mesure; p += 2) joue(M.arp, P.arp, tb + p * pasS + swing(p), pasS * 1.8, tons[[0, 2, 1, 3, 2, 1, 0, 2][(p / 2) % 8]] + 12, humain(0.65));
      }
      // Batterie
      const bat = BATTERIES[M.batterie];
      if (bat) {
        const fill = b === 7 && (passe === 1 || passe === 3) && M.batterie !== 'bulles' && M.batterie !== 'balais';
        for (const [nomP, def] of Object.entries(bat)) {
          const [pas, vol, chaque] = def;
          if (chaque && b % chaque !== 0) continue;
          if (!pleine && passe === 0 && b < 4 && nomP !== 'grosse' && nomP !== 'charley' && nomP !== 'balai' && nomP !== 'shaker' && nomP !== 'bulle' && nomP !== 'grelots') continue;
          const reel = nomP.replace('Fant', '');
          for (const p of pas) {
            if (p >= mesure || (fill && p >= mesure / 2 && reel !== 'grosse')) continue;
            frappe(reel, reel === 'congaH' || reel === 'congaB' || reel === 'tek' ? P.perc : P.batterie, tb + p * pasS + swing(p), humain(vol));
          }
        }
        if (fill) for (let p = mesure / 2; p < mesure; p++) frappe(p % 4 === 3 ? 'tomH' : 'caisse', P.batterie, tb + p * pasS, 0.35 + (p - mesure / 2) * 0.07);
        if (b === 0 && (passe === 0 || passe === 2) && M.batterie !== 'bulles') frappe('cymbale', P.batterie, tb, 0.8);
      }
    });
  });

  evts.sort((a, b) => a[0] - b[0]);
  const W = 1.5, total = (duree + queue);
  let ie = 0;
  // Si le rendu est annulé (une musique plus urgente est demandée), on ne crée plus de notes : la fin se calcule à vide en un instant.
  const lot = (fin) => { while (ie < evts.length && evts[ie][0] < fin) { if (!(signal && signal.annule)) evts[ie][1](); ie++; } };
  lot(W);
  // Chaque fenêtre programme la suivante ; une fois annulé, plus de pause : la fin se calcule d'un trait.
  const fenetre = (w) => {
    if (w >= total - 0.05) return;
    c.suspend(w).then(() => { lot(w + W); if (!(signal && signal.annule)) fenetre(w + W); c.resume(); });
  };
  fenetre(W);
  const rendu = await c.startRendering();
  // Boucle parfaite : la queue de réverbération est reportée au début.
  const n = Math.round(duree * taux), sortie = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate: taux });
  for (let ch = 0; ch < 2; ch++) {
    const src = rendu.getChannelData(ch), dst = sortie.getChannelData(ch);
    dst.set(src.subarray(0, n));
    for (let i = n; i < src.length; i++) dst[i - n] += src[i];
  }
  let pic = 0;
  for (let ch = 0; ch < 2; ch++) { const d = sortie.getChannelData(ch); for (let i = 0; i < n; i++) pic = Math.max(pic, Math.abs(d[i])); }
  const k = 0.89 / Math.max(pic, 0.05);
  for (let ch = 0; ch < 2; ch++) { const d = sortie.getChannelData(ch); for (let i = 0; i < n; i++) d[i] *= k; }
  return sortie;
}
