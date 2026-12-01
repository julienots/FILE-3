import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROWS, W, H, toWorld, toTile, createLevel } from '../js/layout.js';

// ---------- Tâche 1 : carte du tapis ----------
test('le tapis fait 15 x 27, lignes régulières', () => {
  assert.equal(W, 15); assert.equal(H, 27); assert.equal(ROWS.length, 27);
  for (const r of ROWS) assert.equal(r.length, 15);
});
test('symétrie centrale exacte', () => {
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) assert.equal(ROWS[r][c], ROWS[H - 1 - r][W - 1 - c], `${c},${r}`);
});
test('3 bâtiments par camp : 1 Totem au fond, 2 Tours-Cubes', () => {
  const L = createLevel();
  for (const t of [0, 1]) {
    const mine = L.buildings.filter((b) => b.team === t);
    assert.equal(mine.length, 3);
    assert.equal(mine.filter((b) => b.kind === 'totem').length, 1);
    assert.equal(mine.filter((b) => b.kind === 'cube').length, 2);
  }
  const t0 = L.buildings.find((b) => b.team === 0 && b.kind === 'totem');
  const t1 = L.buildings.find((b) => b.team === 1 && b.kind === 'totem');
  assert.ok(t0.z > 9 && Math.abs(t0.x) < 1e-9); assert.ok(Math.abs(t1.x + t0.x) < 1e-9 && Math.abs(t1.z + t0.z) < 1e-9);
});
test('la rivière bloque la marche, les 3 ponts la laissent passer', () => {
  const L = createLevel();
  for (let c = 0; c < W; c++) assert.equal(L.blocksGround(c, 13), ![1, 2, 6, 7, 8, 12, 13].includes(c), `col ${c}`);
});
test('les bâtiments bloquent la marche, hors carte bloqué', () => {
  const L = createLevel();
  const t = toTile(0, 11); assert.equal(L.blocksGround(t.c, t.r), true);
  assert.equal(L.blocksGround(-1, 5), true); assert.equal(L.blocksGround(7, 20), false);
});
test('toWorld / toTile inverses', () => { const p = toWorld(3, 19); assert.deepEqual(toTile(p.x, p.z), { c: 3, r: 19 }); });

// ---------- Tâches 2 à 5 : simulation ----------
import { CARDS, CHIEFS } from '../js/data.js';
import { createClash } from '../js/clash.js';
const DECK = ['pions', 'nounours', 'toupie', 'avion', 'robot', 'catapulte', 'bille', 'petard'];
const quiet = (o = {}) => createClash({ chiefs: ['pompon', 'brikko'], decks: [DECK.slice(), DECK.slice()], ai: [false, false], seed: 1, shuffle: false, ...o });
const step = (m, s, dt = 1 / 30) => { for (let t = 0; t < s - 1e-9; t += dt) m.update(dt); };
const park = (m) => { m.place(m.chiefs[0], -6.5, 12.5); m.place(m.chiefs[1], 6.5, -12.5); };

test('piles : départ 5, +1 toutes les 2,8 s, plafond 10', () => {
  const m = quiet(); park(m);
  assert.equal(m.players[0].energy, 5);
  step(m, 2.8);
  assert.ok(Math.abs(m.players[0].energy - 6) < 0.02);
  step(m, 30);
  assert.equal(m.players[0].energy, 10);
});
test('main de 4 cartes + file de 4, dans l\'ordre du deck sans mélange', () => {
  const m = quiet();
  assert.deepEqual(m.players[0].hand, DECK.slice(0, 4));
  assert.deepEqual(m.players[0].queue, DECK.slice(4));
});
test('carte trop chère : refusée, main et piles inchangées', () => {
  const m = quiet(); park(m);
  m.players[0].energy = 4;
  assert.equal(m.playCard(0, 1, 0, 6), false); // Nounours coûte 5
  assert.equal(m.players[0].energy, 4);
  assert.deepEqual(m.players[0].hand, DECK.slice(0, 4));
});
test('pose interdite chez l\'adversaire, sur la rivière ou un obstacle', () => {
  const m = quiet(); park(m);
  m.players[0].energy = 10;
  assert.equal(m.playCard(0, 0, 0, -6), false);
  assert.equal(m.playCard(0, 0, 3, 0), false); // rivière (ligne 13, colonne 10)
  assert.equal(m.playCard(0, 0, -5.5, 8.5), false); // sur sa propre tour
  assert.equal(m.playCard(1, 0, 0, 6), false);
  assert.equal(m.players[0].energy, 10);
});
test('jouer une carte : coût payé, carte remplacée par la tête de file, remise en fin de file', () => {
  const m = quiet(); park(m);
  assert.ok(m.playCard(0, 0, 0, 6));
  assert.equal(m.players[0].energy, 5 - CARDS.pions.cost);
  assert.deepEqual(m.players[0].hand, ['robot', 'nounours', 'toupie', 'avion']);
  assert.deepEqual(m.players[0].queue, ['catapulte', 'bille', 'petard', 'pions']);
});
test('Pions = 3 unités, qui apparaissent après la chute (1 s)', () => {
  const m = quiet(); park(m);
  m.playCard(0, 0, 0, 6);
  assert.equal(m.units.length, 3);
  assert.ok(m.units.every((u) => u.deployT > 0));
  step(m, 1.1);
  assert.ok(m.units.every((u) => u.deployT <= 0));
});
test('une unité traverse un pont et va attaquer une tour adverse', () => {
  const m = quiet(); park(m);
  m.players[0].energy = 10;
  m.playCard(0, 2, -5.5, 5); // Toupie couloir gauche
  const u = m.units[0];
  const tower = m.buildings.find((b) => b.team === 1 && b.kind === 'cube' && b.x < 0);
  const hp = tower.hp;
  step(m, 12);
  assert.ok(u.z < -6, `z=${u.z}`);
  assert.ok(tower.hp < hp, 'la tour a pris des coups');
});
test('une unité attaque l\'ennemi à sa portée', () => {
  const m = quiet(); park(m);
  m.players[0].energy = 10; m.players[1].energy = 10;
  m.playCard(0, 1, 0, 4);            // Nounours bleu
  m.playCard(1, 1, 0, -3);           // Nounours rouge
  step(m, 1.1);
  const [a, b] = m.units;
  m.place(a, 0, 2); m.place(b, 0, 1);
  step(m, 2);
  assert.ok(a.hp < a.maxHp && b.hp < b.maxHp);
});
test('la mêlée ne touche pas les volants, le robot oui', () => {
  const m = quiet(); park(m);
  m.players[0].energy = 10; m.players[1].energy = 10;
  m.playCard(1, 3, 0, -2);           // Avion rouge (volant)
  m.playCard(0, 2, 0, 3);            // Toupie bleue (mêlée)
  step(m, 1.1);
  const plane = m.units.find((u) => u.card === 'avion'), top = m.units.find((u) => u.card === 'toupie');
  m.place(plane, 0, 1.4); m.place(top, 0, 1.5);
  plane.speed = 0; top.speed = 0;
  step(m, 3);
  assert.equal(plane.hp, plane.maxHp, 'la toupie ne peut pas toucher l\'avion');
  m.players[0].energy = 10;
  m.playCard(0, 0, 1, 3);            // main : robot est-il là ? (après la toupie, la file donne 'catapulte'…)
});
test('le robot (distance) touche un volant', () => {
  const m = quiet({ decks: [['robot', 'pions', 'toupie', 'nounours', 'avion', 'catapulte', 'bille', 'petard'], DECK.slice()] }); park(m);
  m.players[0].energy = 10; m.players[1].energy = 10;
  m.playCard(1, 3, 0, -2); m.playCard(0, 0, 0, 3);
  step(m, 1.1);
  const plane = m.units.find((u) => u.card === 'avion'), robot = m.units.find((u) => u.card === 'robot');
  m.place(plane, 0, -0.5); m.place(robot, 0, 2); plane.speed = 0; robot.speed = 0;
  step(m, 3);
  assert.ok(plane.hp < plane.maxHp);
});
test('la catapulte ignore les unités et vise les bâtiments', () => {
  const m = quiet(); park(m);
  m.players[0].energy = 10; m.players[1].energy = 10;
  m.playCard(1, 1, 0, -2);   // Nounours rouge
  step(m, 0.01);
  m.players[0].hand[0] = 'catapulte';
  m.playCard(0, 0, 0, 3);
  step(m, 1.1);
  const cat = m.units.find((u) => u.card === 'catapulte'), bear = m.units.find((u) => u.card === 'nounours');
  m.place(bear, 0, 1); bear.speed = 0;
  step(m, 2);
  assert.equal(bear.hp, bear.maxHp);
  assert.ok(cat.target && cat.target.kind, 'cible = un bâtiment');
});
test('une tour tire sur l\'ennemi proche', () => {
  const m = quiet(); park(m);
  m.players[0].energy = 10;
  assert.ok(m.playCard(0, 1, -4.5, 4));
  step(m, 1.1);
  const bear = m.units[0];
  m.place(bear, -5.5, -5.8); bear.speed = 0;
  step(m, 3);
  assert.ok(bear.hp < bear.maxHp);
});
test('quand sa cible meurt, l\'unité en choisit une autre sans erreur', () => {
  const m = quiet(); park(m);
  m.players[0].energy = 10; m.players[1].energy = 10;
  m.playCard(0, 1, 0, 3); m.playCard(1, 0, 0, -1.5);
  step(m, 1.1);
  const bear = m.units.find((u) => u.team === 0);
  m.place(bear, 0, 1);
  step(m, 10);
  assert.ok(m.units.filter((u) => u.team === 1).length === 0, 'les pions sont tombés');
  assert.ok(bear.target === null || bear.target.team === 1);
  step(m, 3);
  assert.ok(Number.isFinite(bear.x) && Number.isFinite(bear.z));
});
test('le tir du Chef blesse une unité ennemie, et le Chef K.O. revient devant son Totem après 5 s', () => {
  const m = quiet(); park(m);
  m.players[1].energy = 10;
  m.playCard(1, 1, 0, -2);
  step(m, 1.1);
  const bear = m.units[0]; m.place(bear, 0, -1); bear.speed = 0;
  m.place(m.chiefs[0], 0, 3);
  assert.ok(m.fire(m.chiefs[0], 0, -1));
  step(m, 0.6);
  assert.ok(bear.hp < bear.maxHp);
  const c = m.chiefs[0];
  m.damage(c, 99999, m.chiefs[1]);
  assert.equal(c.dead, true);
  step(m, 5.2);
  assert.equal(c.dead, false); assert.equal(c.hp, c.maxHp);
  const totem = m.buildings.find((b) => b.team === 0 && b.kind === 'totem');
  assert.ok(Math.abs(c.x - totem.x) < 0.01 && c.z < totem.z && c.z > totem.z - 4);
});
test('Pétard : dégâts de zone, moindres sur les bâtiments', () => {
  const m = quiet(); park(m);
  m.players[1].energy = 10;
  m.playCard(1, 0, 4.5, -7); // 3 pions rouges près de leur tour droite
  step(m, 1.1);
  m.units.forEach((u) => { u.speed = 0; m.place(u, 5.5 + (u.uid % 3) * 0.3 - 0.3, -6.4); });
  m.players[0].energy = 10; m.players[0].hand[0] = 'petard';
  const tower = m.buildings.find((b) => b.team === 1 && b.kind === 'cube' && b.x > 0);
  const thp = tower.hp;
  assert.ok(m.playCard(0, 0, 5.5, -7));
  step(m, 1);
  assert.equal(m.units.filter((u) => u.team === 1).length, 0, 'pions détruits');
  assert.equal(thp - tower.hp, CARDS.petard.spell.bdmg);
});
test('Bille : roule vers le camp adverse et touche les unités au sol sur sa ligne', () => {
  const m = quiet(); park(m);
  m.players[1].energy = 10;
  m.playCard(1, 1, 0, -3);
  step(m, 1.1);
  const bear = m.units[0]; m.place(bear, 0, -2); bear.speed = 0;
  m.players[0].energy = 10; m.players[0].hand[0] = 'bille';
  assert.ok(m.playCard(0, 0, 0, 3));
  step(m, 1.5);
  assert.equal(bear.maxHp - bear.hp, CARDS.bille.spell.dmg);
});
test('Totem détruit : fin immédiate, une seule fin, bon vainqueur', () => {
  const m = quiet(); park(m);
  const totem = m.buildings.find((b) => b.team === 1 && b.kind === 'totem');
  m.damage(totem, totem.hp + 10, m.chiefs[0]);
  m.damage(totem, 50, m.chiefs[0]);
  step(m, 0.1);
  assert.equal(m.ended, true); assert.equal(m.winner, 0);
  assert.equal(m.drain().filter((e) => e.type === 'end').length, 1);
});
test('fin du chrono : plus de tours détruites gagne, puis dégâts au Totem, sinon égalité', () => {
  const a = quiet({ duration: 3 }); park(a);
  const cube = a.buildings.find((b) => b.team === 0 && b.kind === 'cube');
  a.damage(cube, cube.hp, a.chiefs[1]);
  step(a, 3.1); assert.equal(a.winner, 1);
  const b = quiet({ duration: 3 }); park(b);
  const t1 = b.buildings.find((x) => x.team === 1 && x.kind === 'totem');
  b.damage(t1, 100, b.chiefs[0]);
  step(b, 3.1); assert.equal(b.winner, 0);
  const c = quiet({ duration: 3 }); park(c); step(c, 3.1);
  assert.equal(c.ended, true); assert.equal(c.winner, -1);
});
test('Aube : pendant la dernière minute, les piles montent deux fois plus vite', () => {
  const m = quiet({ duration: 61 }); park(m);
  m.players[0].energy = 0;
  step(m, 1.2);
  assert.equal(m.dawn, true);
  const e0 = m.players[0].energy;
  step(m, 2.8);
  assert.ok(Math.abs(m.players[0].energy - e0 - 2) < 0.03);
});
test('une tour détruite libère ses cases et compte pour l\'équipe qui l\'a détruite', () => {
  const m = quiet(); park(m);
  const cube = m.buildings.find((b) => b.team === 1 && b.kind === 'cube' && b.x < 0);
  m.damage(cube, cube.hp, m.chiefs[0]);
  assert.equal(cube.dead, true); assert.equal(m.destroyed[0], 1);
  for (const [c, r] of cube.cells) assert.equal(m.level.blocksGround(c, r), false);
});

// ---------- Tâche 6 : bot ----------
import { CHIEF_IDS } from '../js/data.js';
function botMatch(seed, chiefs = ['pompon', 'brikko']) {
  const m = createClash({ chiefs, ai: [true, true], seed });
  const played = [0, 0];
  for (let i = 0; i < 30 * 200 && !m.ended; i++) {
    m.update(1 / 30);
    for (const e of m.drain()) if (e.type === 'card') played[e.team]++;
    for (const e of [...m.units, ...m.chiefs]) {
      assert.ok(Number.isFinite(e.x) && Number.isFinite(e.z) && Number.isFinite(e.hp), 'nombres valides');
      if (e.dead || e.flying || e.deployT > 0) continue;
      const t = toTile(e.x, e.z);
      assert.equal(m.level.blocksGround(t.c, t.r), false, `seed ${seed}: ${e.card || e.heroId} dans un obstacle (${t.c},${t.r})`);
    }
  }
  return { m, played };
}
test('3 parties bot contre bot se terminent, les deux bots jouent des cartes', () => {
  for (const seed of [1, 2, 3]) {
    const { m, played } = botMatch(seed, [CHIEF_IDS[seed % 3], CHIEF_IDS[(seed + 1) % 3]]);
    assert.equal(m.ended, true, `seed ${seed}`);
    assert.ok(played[0] >= 5 && played[1] >= 5, `cartes jouées ${played}`);
  }
});
test('un bot aux piles pleines sans menace joue quand même', () => {
  const m = createClash({ ai: [false, true], seed: 4 });
  m.place(m.chiefs[0], -6.5, 12.5);
  m.players[1].energy = 10;
  let played = 0;
  for (let i = 0; i < 30 * 4; i++) { m.update(1 / 30); played += m.drain().filter((e) => e.type === 'card' && e.team === 1).length; }
  assert.ok(played >= 1);
});
test('équilibre : aucun camp avantagé (miroir, 60 parties)', () => {
  let w0 = 0, w1 = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const ch = CHIEF_IDS[seed % 3];
    const m = createClash({ chiefs: [ch, ch], ai: [true, true], seed });
    while (!m.ended) { m.update(1 / 30); m.drain(); }
    if (m.winner === 0) w0++; else if (m.winner === 1) w1++;
  }
  const tot = w0 + w1;
  assert.ok(tot >= 30, `trop d'égalités (${tot} décisives)`);
  assert.ok(w0 / tot >= 0.35 && w0 / tot <= 0.65, `bleu ${w0} / rouge ${w1}`);
});

test('les grosses unités (Nounours, Catapulte) traversent les ponts', () => {
  for (const [card, x] of [['nounours', 0], ['catapulte', -4.5], ['nounours', 4.5]]) {
    const m = quiet(); park(m);
    m.players[0].energy = 10; m.players[0].hand[0] = card;
    assert.ok(m.playCard(0, 0, x, 5));
    step(m, 9);
    const u = m.units[0];
    assert.ok(u && u.z < -1.5, `${card} x=${x} bloqué à z=${u && u.z.toFixed(2)}`);
  }
});

test('les dégâts au Totem ne comptent que les points de vie réellement retirés', () => {
  const m = quiet(); park(m);
  const t1 = m.buildings.find((x) => x.team === 1 && x.kind === 'totem');
  t1.hp = 50;
  m.damage(t1, 100, m.chiefs[0]);
  assert.equal(m.totemDamage[0], 50);
});

test('la raison de la fin est donnée : Totem, tours, dégâts au Totem ou égalité', () => {
  const a = quiet(); park(a);
  const t1 = a.buildings.find((x) => x.team === 1 && x.kind === 'totem');
  a.damage(t1, t1.hp, a.chiefs[0]);
  assert.equal(a.endReason, 'totem');
  const b = quiet({ duration: 2 }); park(b);
  const c1 = b.buildings.find((x) => x.team === 1 && x.kind === 'cube');
  b.damage(c1, c1.hp, b.chiefs[0]); step(b, 2.1);
  assert.equal(b.endReason, 'towers');
  const c = quiet({ duration: 2 }); park(c);
  c.damage(c.buildings.find((x) => x.team === 0 && x.kind === 'totem'), 10, c.chiefs[1]); step(c, 2.1);
  assert.equal(c.endReason, 'damage'); assert.equal(c.winner, 1);
  const d = quiet({ duration: 2 }); park(d); step(d, 2.1);
  assert.equal(d.endReason, 'draw');
});

// ---------- Attaques plus faciles ----------
test('aide à la visée : un tir à 15° de la cible est aimanté et la touche', () => {
  const m = quiet(); park(m);
  const c = m.chiefs[0], e = m.chiefs[1];
  m.place(c, 0, 6); m.place(e, 0, 2);
  const a = 15 * Math.PI / 180;
  assert.ok(m.fire(c, Math.sin(a), -Math.cos(a)));
  step(m, 0.6);
  assert.ok(e.hp < e.maxHp, 'touché malgré la visée imparfaite');
});
test('aide à la visée : un tir clairement à côté (60°) n\'est pas aimanté', () => {
  const m = quiet(); park(m);
  const c = m.chiefs[0], e = m.chiefs[1];
  m.place(c, 0, 6); m.place(e, 0, 2);
  const a = 60 * Math.PI / 180;
  m.fire(c, Math.sin(a), -Math.cos(a));
  step(m, 0.8);
  assert.equal(e.hp, e.maxHp);
});
test('la cible que viserait un appui court est connue (pour l\'afficher)', () => {
  const m = quiet(); park(m);
  const c = m.chiefs[0], e = m.chiefs[1];
  m.place(c, 0, 6); m.place(e, 1, 3);
  assert.equal(m.autoTarget(c), e);
  m.place(e, 6.5, -12.5);
  assert.equal(m.autoTarget(c), null);
});
test('la cible aimantée pour une direction est connue (pour l\'afficher pendant la visée)', () => {
  const m = quiet(); park(m);
  const c = m.chiefs[0], e = m.chiefs[1];
  m.place(c, 0, 6); m.place(e, 0, 2);
  assert.equal(m.assistTarget(c, 0.2, -1), e);
  assert.equal(m.assistTarget(c, 1, 0), null);
});

// ---------- Supers des Chefs ----------
test('Super : refusé sans charge, se charge en touchant, se vide quand il part', () => {
  const m = quiet(); park(m);
  const c = m.chiefs[0], e = m.chiefs[1];
  m.place(c, 0, 6); m.place(e, 0, 2);
  assert.equal(m.fire(c, 0, -1, 'super'), false);
  m.fire(c, 0, -1); step(m, 0.6);
  assert.ok(c.superC > 0 && c.superC < 1, `charge ${c.superC}`);
  c.superC = 1;
  assert.ok(m.fire(c, 0, -1, 'super'));
  assert.equal(c.superC, 0);
});
test('Super de Pompon : barrage de 6 pompons', () => {
  const m = quiet(); park(m);
  const c = m.chiefs[0]; c.superC = 1;
  const n = m.projectiles.length;
  m.fire(c, 0, -1, 'super');
  assert.equal(m.projectiles.length - n, 6);
});
test('Super de Brikko : il fonce, frappe et repousse', () => {
  const m = quiet({ chiefs: ['brikko', 'pompon'] }); park(m);
  const c = m.chiefs[0], e = m.chiefs[1];
  m.place(c, -3.5, 6); m.place(e, -3.5, 3);
  c.superC = 1;
  assert.ok(m.fire(c, 0, -1, 'super'));
  step(m, 0.7);
  assert.ok(c.z < 4.5, `avancé jusqu'à z=${c.z.toFixed(2)}`);
  assert.ok(e.hp < e.maxHp, 'frappé');
});
test('Super de Ressort : la méga-bombe abîme aussi les tours', () => {
  const m = quiet({ chiefs: ['ressort', 'pompon'] }); park(m);
  const c = m.chiefs[0];
  const tower = m.buildings.find((b) => b.team === 1 && b.kind === 'cube' && b.x < 0);
  m.place(c, -5.5, -2.5); c.superC = 1;
  const hp = tower.hp;
  assert.ok(m.fire(c, 0, -6, 'super'));
  step(m, 1.5);
  assert.ok(hp - tower.hp >= CHIEFS.ressort.super.bdmg, `dégâts à la tour : ${hp - tower.hp}`);
});

// ---------- Nouvelles cartes ----------
test('Petite voiture : rapide et ne vise que les tours', () => {
  const m = quiet(); park(m);
  m.players[0].energy = 10; m.players[1].energy = 10;
  m.playCard(1, 1, 0, -2);
  m.players[0].hand[0] = 'voiture';
  assert.ok(m.playCard(0, 0, 0, 4));
  step(m, 1.1);
  const car = m.units.find((u) => u.card === 'voiture'), bear = m.units.find((u) => u.card === 'nounours');
  assert.ok(car.speed >= 4);
  m.place(bear, 0, 2); bear.speed = 0;
  step(m, 1.5);
  assert.equal(bear.hp, bear.maxHp);
  assert.ok(car.target && car.target.isBuilding);
});
test('Ballon d\'eau : vole et ne vise que les tours', () => {
  const m = quiet(); park(m);
  m.players[0].energy = 10; m.players[0].hand[0] = 'ballon';
  assert.ok(m.playCard(0, 0, 0, 4));
  step(m, 1.1);
  const b = m.units[0];
  assert.equal(b.flying, true); assert.equal(b.buildingsOnly, true);
});
test('Boîte à musique : les ennemis touchés avancent plus lentement', () => {
  const run = (slow) => {
    const m = quiet(); park(m);
    m.players[1].energy = 10; assert.ok(m.playCard(1, 1, 0, -6));
    step(m, 1.1);
    const u = m.units[0]; m.place(u, 0, -6);
    if (slow) { m.players[0].energy = 10; m.players[0].hand[0] = 'musique'; assert.ok(m.playCard(0, 0, 0, -6)); }
    step(m, 2);
    return Math.hypot(u.x, u.z + 6);
  };
  const normal = run(false), ralenti = run(true);
  assert.ok(ralenti < normal * 0.7, `${ralenti.toFixed(2)} vs ${normal.toFixed(2)}`);
});
test('Dino en plastique : très gros tank', () => {
  const m = quiet(); park(m);
  m.players[0].energy = 10; m.players[0].hand[0] = 'dino';
  assert.ok(m.playCard(0, 0, 0, 5));
  assert.ok(m.units[0].maxHp >= 3000);
});

// ---------- Niveaux et difficulté ----------
test('les niveaux de cartes renforcent vie et dégâts (+8 % par niveau)', () => {
  const m = quiet({ levels: [{ nounours: 3 }, {}] }); park(m);
  m.players[0].energy = 10; m.players[1].energy = 10;
  m.playCard(0, 1, 0, 5); m.playCard(1, 1, 0, -5);
  const [a, b] = m.units;
  assert.equal(a.maxHp, Math.round(2600 * 1.16)); assert.equal(a.dmg, Math.round(170 * 1.16));
  assert.equal(b.maxHp, 2600);
});
test('un bot habile bat un bot débutant la plupart du temps', () => {
  let w = 0, d = 0;
  for (let seed = 1; seed <= 24; seed++) {
    const m = createClash({ ai: [true, true], seed, botSkill: [1, 0] });
    while (!m.ended) { m.update(1 / 30); m.drain(); }
    if (m.winner === 0) w++; else if (m.winner === 1) d++;
  }
  assert.ok(w > d * 1.5, `habile ${w} / débutant ${d}`);
});

test('résolution simultanée : deux camps en miroir restent en miroir (hasard figé)', () => {
  for (const ch of ['pompon', 'brikko', 'ressort']) {
    const m = createClash({ chiefs: [ch, ch], ai: [true, true], seed: 1, rng: () => 0.37 });
    for (let i = 0; i < 30 * 8; i++) {
      m.update(1 / 30); m.drain();
      const [a, b] = m.chiefs;
      if (a.dead !== b.dead) assert.fail(`${ch} : un seul Chef est tombé à t=${m.clock.toFixed(2)}`);
      if (!a.dead) assert.ok(Math.abs(a.x + b.x) < 1e-6 && Math.abs(a.z + b.z) < 1e-6, `${ch} t=${m.clock.toFixed(2)} : (${a.x.toFixed(3)},${a.z.toFixed(3)}) vs (${b.x.toFixed(3)},${b.z.toFixed(3)})`);
      assert.equal(m.units.filter((u) => u.team === 0).length, m.units.filter((u) => u.team === 1).length, `${ch} : autant d'unités`);
    }
  }
});
