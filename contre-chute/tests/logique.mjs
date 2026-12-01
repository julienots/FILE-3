// Tests de logique (sans navigateur) : node tests/logique.mjs
import { Monde, P, DT } from '../js/physique.js';
import { NIVEAU } from '../js/niveau-data.js';

let ok = 0, ko = 0;
const test = (nom, f) => { try { f(); ok++; console.log('  ok  ' + nom); } catch (e) { ko++; console.log('  ÉCHEC  ' + nom + ' — ' + e.message); } };
const vrai = (c, m) => { if (!c) throw new Error(m || 'assertion'); };

function simulerBond(m, x, y, a, pw, max = 360) {
  m.etat.clear(); m.suie = null; m.placer(x, y);
  const r = a * Math.PI / 180; m.lancer(Math.cos(r), Math.sin(r), pw);
  for (let i = 0; i < max; i++) { m.step(); if (m.p.etat === 'sol' || m.p.etat === 'accroche') break; }
  m.vider();
  return m.p;
}

test('physique déterministe (même geste = même saut)', () => {
  const a = new Monde(NIVEAU), b = new Monde(NIVEAU);
  const ra = simulerBond(a, 0, 0, 63, 0.71), pa = [ra.x, ra.y, ra.etat];
  const rb = simulerBond(b, 0, 0, 63, 0.71), pb = [rb.x, rb.y, rb.etat];
  vrai(JSON.stringify(pa) === JSON.stringify(pb), `${pa} ≠ ${pb}`);
});

test('bond maximal ≈ 3,9 m de haut', () => {
  const n = { solides: [{ id: 0, x0: -40, x1: 40, y0: -1, y1: 0, type: 'pierre' }], dangers: [], zones: [], lanternes: [] };
  const m = new Monde(n); m.placer(0, 0); m.lancer(0, 1, 1);
  let haut = 0; for (let i = 0; i < 200; i++) { m.step(); haut = Math.max(haut, m.p.y); }
  vrai(haut > 3.7 && haut < 4.1, `hauteur ${haut.toFixed(2)}`);
});

test('chaque plateforme du parcours a été validée par simulation (réussite > 0)', () => {
  const route = NIVEAU.solides.filter((s) => s.reussite !== undefined);
  vrai(route.length > 250, `seulement ${route.length} plateformes`);
  vrai(route.every((s) => s.reussite > 0), 'une plateforme a une réussite nulle');
});

test('échantillon de la route rejoué : un bond réel atteint bien la plateforme suivante', () => {
  const route = NIVEAU.solides.filter((s) => s.reussite !== undefined && !s.move && !s.rythme);
  const m = new Monde(NIVEAU);
  let verifies = 0;
  for (let k = 0; k < route.length - 1 && verifies < 25; k += 11) {
    const dep = route[k], arr = NIVEAU.solides.find((s) => s.id === dep.id + 1 && s.reussite !== undefined);
    if (!arr || arr.move || arr.rythme || NIVEAU.zones.some((z) => z.y0 < arr.y1 + 1 && z.y1 > dep.y1)) continue;
    let trouve = false;
    for (const x of [dep.x0 + 0.3, (dep.x0 + dep.x1) / 2, dep.x1 - 0.3]) {
      for (let a = 14; a <= 166 && !trouve; a += 6) for (let pw = 0.2; pw <= 1.0001 && !trouve; pw += 0.08) {
        const p = simulerBond(m, x, dep.y1, a, pw); if (p.etat === 'sol' && p.sur === arr) trouve = true;
      }
      if (trouve) break;
    }
    vrai(trouve, `plateforme ${arr.id} inatteignable depuis ${dep.id}`);
    verifies++;
  }
  vrai(verifies >= 10, `seulement ${verifies} paires vérifiées`);
});

test('impossible de grimper un mur à l\'infini (2 accroches maximum)', () => {
  const n = { solides: [{ id: 0, x0: 3, x1: 4, y0: -1, y1: 0, type: 'pierre' }, { id: 3, x0: -4, x1: 4, y0: -61, y1: -60, type: 'pierre' },
    { id: 1, x0: -6, x1: -4, y0: -60, y1: 100, type: 'pierre', cling: true, mur: true },
    { id: 2, x0: 4, x1: 6, y0: -60, y1: 100, type: 'pierre', cling: true, mur: true }], dangers: [], zones: [], lanternes: [] };
  const m = new Monde(n); m.placer(3.6, 0);
  m.lancer(-1, 0.84, 1);
  let accroches = 0;
  for (let i = 0; i < 2000; i++) {
    m.step();
    for (const e of m.vider()) if (e.type === 'agrippe') accroches++;
    if (m.p.etat === 'accroche') m.lancer(-m.p.cote * 0.75, 0.66, 1);
    if (m.p.etat === 'sol' && m.p.y < -50) break;
  }
  vrai(accroches === 2, `${accroches} accroches`);
});

test('une chute de plus de 3 m est comptée', () => {
  const n = { solides: [{ id: 0, x0: -4, x1: 4, y0: -1, y1: 0, type: 'pierre' }, { id: 1, x0: -1, x1: 1, y0: 9.5, y1: 10, type: 'pierre' }], dangers: [], zones: [], lanternes: [] };
  const m = new Monde(n); m.placer(0.9, 10); m.pas(1);
  let chute = null; for (let i = 0; i < 400; i++) { m.step(); for (const e of m.vider()) if (e.type === 'chute') chute = e.d; }
  vrai(chute && Math.abs(chute - 10) < 0.05, `chute ${chute}`);
});

test('la plateforme pourrie cède puis se reforme', () => {
  const n = { solides: [{ id: 0, x0: -4, x1: 4, y0: -1, y1: 0, type: 'pierre' }, { id: 1, x0: -1, x1: 1, y0: 2.7, y1: 3, type: 'pourri', effrite: true }], dangers: [], zones: [], lanternes: [] };
  const m = new Monde(n); m.placer(0, 3);
  let types = [];
  for (let i = 0; i < 120 * 5; i++) { m.step(); for (const e of m.vider()) types.push(e.type); }
  vrai(types.includes('craque') && types.includes('effondre') && types.includes('reforme'), types.join(','));
  vrai(m.p.y === 0, 'le joueur doit être retombé au sol');
});

test('les pics étourdissent et repoussent', () => {
  const n = { solides: [{ id: 0, x0: -4, x1: 4, y0: -1, y1: 0, type: 'pierre' }], dangers: [{ x0: -0.5, x1: 0.5, y0: 1.5, y1: 1.8 }], zones: [], lanternes: [] };
  const m = new Monde(n); m.placer(0, 0); m.lancer(0, 1, 0.5);
  let pique = false; for (let i = 0; i < 200; i++) { m.step(); for (const e of m.vider()) if (e.type === 'pique') pique = true; }
  vrai(pique, 'pas de pique');
});

test('la grille à sens unique laisse passer par-dessous et retient par-dessus', () => {
  const n = { solides: [{ id: 0, x0: -4, x1: 4, y0: -1, y1: 0, type: 'pierre' }, { id: 1, x0: -4, x1: 4, y0: 2.75, y1: 3, type: 'grille', oneway: true }], dangers: [], zones: [], lanternes: [] };
  const m = new Monde(n); m.placer(0, 0); m.lancer(0, 1, 1);
  for (let i = 0; i < 300 && !(m.p.etat === 'sol' && m.p.y > 1); i++) m.step();
  vrai(m.p.etat === 'sol' && m.p.y === 3, `y=${m.p.y}`);
});

test('le niveau contient 8 strates, 24 lanternes et un phare au sommet', () => {
  vrai(NIVEAU.strates.length === 8, 'strates');
  vrai(NIVEAU.lanternes.length === 24, `${NIVEAU.lanternes.length} lanternes`);
  vrai(NIVEAU.solides.some((s) => s.phare && s.y1 === 600), 'phare');
});

test('mode Sans lanterne : les côtés des paliers disparaissent, le centre reste', () => {
  const m = new Monde(NIVEAU, { mode: 'sans' });
  vrai(!m.solides.some((s) => s.palier), 'paliers latéraux présents');
  vrai(m.solides.filter((s) => s.oneway).length === 7, 'centres de paliers');
});

// Sauvegarde : localStorage simulé
const memoire = new Map();
globalThis.localStorage = { getItem: (k) => memoire.has(k) ? memoire.get(k) : null, setItem: (k, v) => memoire.set(k, String(v)), removeItem: (k) => memoire.delete(k) };
globalThis.btoa = (s) => Buffer.from(s, 'binary').toString('base64');
globalThis.atob = (s) => Buffer.from(s, 'base64').toString('binary');
const S = await import('../js/sauvegarde.js');

test('sauvegarde : écriture puis relecture', () => {
  const d = S.defaut(); d.stats.chutes = 42; S.enregistrer(d);
  vrai(S.charger().stats.chutes === 42);
});
test('sauvegarde corrompue : la copie de secours est utilisée', () => {
  const d = S.defaut(); d.stats.chutes = 43; S.enregistrer(d);
  memoire.set('contrechute.sauvegarde', '{"version":1, "reglag');
  vrai(S.charger().stats.chutes === 42, 'secours non utilisé');
});
test('sauvegarde illisible partout : valeurs par défaut, aucun plantage', () => {
  memoire.set('contrechute.sauvegarde', 'n\'importe quoi'); memoire.set('contrechute.sauvegarde.secours', '[]');
  vrai(S.charger().stats.chutes === 0);
});
test('sauvegarde ancienne incomplète : complétée sans perte', () => {
  memoire.set('contrechute.sauvegarde', JSON.stringify({ version: 1, reglages: { musique: 0.2 }, parties: {}, stats: { chutes: 7 } }));
  const d = S.charger();
  vrai(d.stats.chutes === 7 && d.reglages.musique === 0.2 && d.reglages.effets === 0.9 && d.records.normal === 0);
});
test('fantôme : encodage puis décodage', () => {
  const pts = [[1.23, 4.56], [-3.9, 74.99]];
  const r = S.decoderFantome(S.encoderFantome(pts));
  vrai(r.length === 2 && Math.abs(r[1][1] - 74.99) < 0.01);
});

console.log(`\n${ok} réussis, ${ko} échoués`);
process.exit(ko ? 1 : 0);
