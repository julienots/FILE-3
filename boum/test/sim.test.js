import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROWS, W, H, toWorld, toTile } from '../js/layout.js';
import { HEROES } from '../js/data.js';
import { createMatch } from '../js/sim.js';

// Match sans IA, positions contrôlées : chaque test place les combattants lui-même.
const quiet = (teams = [['fleche', 'bouldo', 'meche'], ['fleche', 'bouldo', 'meche']]) =>
  createMatch({ teams, ai: false, seed: 1 });
const step = (m, seconds, dt = 1 / 60) => { for (let t = 0; t < seconds; t += dt) m.update(dt); };
// Place tous les combattants loin dans des coins pour qu'ils n'interfèrent pas.
function park(m) {
  m.brawlers.forEach((b, i) => m.place(b, (b.team === 0 ? -8 : 4) + (i % 3) * 0.9, b.team === 0 ? 13 : -13));
}

test('la carte fait 19 x 29, lignes régulières, 3 apparitions par équipe', () => {
  assert.equal(W, 19); assert.equal(H, 29);
  assert.equal(ROWS.length, H);
  for (const r of ROWS) assert.equal(r.length, W);
  const m = quiet();
  assert.equal(m.level.spawns[0].length, 3);
  assert.equal(m.level.spawns[1].length, 3);
});

test('la carte est équitable : symétrie centrale', () => {
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const a = ROWS[r][c].replace('R', 'B'), b = ROWS[H - 1 - r][W - 1 - c].replace('R', 'B');
    assert.equal(a, b, `case ${c},${r}`);
  }
});

test('toWorld et toTile sont inverses', () => {
  const p = toWorld(4, 20); assert.deepEqual(toTile(p.x, p.z), { c: 4, r: 20 });
});

test('un combattant ne traverse pas un mur de pierre', () => {
  const m = quiet(); park(m);
  const b = m.brawlers[0];
  // mur 'S' au centre (ligne 14, colonnes 8..10)
  const wall = toWorld(9, 14);
  m.place(b, wall.x, wall.z + 1.2);
  for (let i = 0; i < 120; i++) m.moveCircle(b, 0, -0.05);
  assert.ok(b.z - wall.z >= 0.5 + b.radius - 0.01, `z=${b.z}`);
});

test("un combattant glisse le long d'un mur au lieu de se bloquer", () => {
  const m = quiet(); park(m);
  const b = m.brawlers[0];
  const wall = toWorld(9, 14);
  m.place(b, wall.x, wall.z + 1);
  const x0 = b.x;
  for (let i = 0; i < 30; i++) m.moveCircle(b, 0.05, -0.05);
  assert.ok(b.x > x0 + 1, 'a glissé vers la droite');
});

test('tirer consomme une munition, impossible à 0, recharge avec le temps', () => {
  const m = quiet(); park(m);
  const b = m.brawlers[0];
  assert.equal(Math.floor(b.ammo), 3);
  assert.ok(m.fire(b, 1, 0)); step(m, 0.4);
  assert.ok(m.fire(b, 1, 0)); step(m, 0.4);
  assert.ok(m.fire(b, 1, 0));
  assert.ok(b.ammo < 1);
  assert.equal(m.fire(b, 1, 0), false);
  step(m, b.H.reload * 3 + 0.5);
  assert.equal(Math.floor(b.ammo), 3);
});

test("un carreau touche l'ennemi et pas l'allié", () => {
  const m = quiet(); park(m);
  const [shooter, ally] = m.brawlers.filter((b) => b.team === 0);
  const enemy = m.brawlers.find((b) => b.team === 1);
  m.place(shooter, -7, -12); m.place(ally, -5, -12); m.place(enemy, -3, -12);
  const allyHp = ally.hp, enemyHp = enemy.hp;
  m.fire(shooter, 1, 0);
  step(m, 1);
  assert.equal(ally.hp, allyHp, 'allié intact');
  assert.equal(enemy.hp, enemyHp - HEROES.fleche.attack.dmg);
});

test('un mur arrête les tirs', () => {
  const m = quiet(); park(m);
  const shooter = m.brawlers[0];
  const enemy = m.brawlers.find((b) => b.team === 1);
  const wall = toWorld(9, 14);
  m.place(shooter, wall.x, wall.z + 3); m.place(enemy, wall.x, wall.z - 2);
  const hp = enemy.hp;
  m.fire(shooter, 0, -1);
  step(m, 1);
  assert.equal(enemy.hp, hp);
});

test("un K.O. marque un point, puis l'adversaire réapparaît plein de vie et protégé", () => {
  const m = quiet(); park(m);
  const shooter = m.brawlers[0];
  const enemy = m.brawlers.find((b) => b.team === 1);
  m.place(shooter, -7, -12); m.place(enemy, -4, -12);
  enemy.hp = 100;
  m.fire(shooter, 1, 0); step(m, 0.5);
  assert.equal(enemy.dead, true);
  assert.deepEqual(m.score, [1, 0]);
  assert.equal(shooter.stats.ko, 1);
  const evs = m.drain();
  assert.ok(evs.some((e) => e.type === 'ko' && e.victim === enemy && e.killer === shooter));
  step(m, 3.2);
  assert.equal(enemy.dead, false);
  assert.equal(enemy.hp, enemy.maxHp);
  assert.ok(enemy.invuln > 0);
  assert.ok(m.level.spawns[1].some((s) => Math.hypot(s.x - enemy.x, s.z - enemy.z) < 0.01));
});

test('un combattant protégé ne prend pas de dégâts', () => {
  const m = quiet(); park(m);
  const enemy = m.brawlers.find((b) => b.team === 1);
  enemy.invuln = 1;
  const hp = enemy.hp;
  m.damage(enemy, 500, m.brawlers[0]);
  assert.equal(enemy.hp, hp);
});

test('10 K.O. = victoire et le match se fige', () => {
  const m = quiet(); park(m);
  const enemy = m.brawlers.find((b) => b.team === 1);
  for (let i = 0; i < 10; i++) { enemy.dead = false; enemy.invuln = 0; enemy.hp = 1; m.damage(enemy, 10, m.brawlers[0]); }
  assert.equal(m.ended, true);
  assert.equal(m.winner, 0);
  assert.ok(m.drain().some((e) => e.type === 'end' && e.winner === 0));
});

test('fin du temps : le meilleur score gagne, égalité possible', () => {
  const a = createMatch({ teams: [['bouldo'], ['bouldo']], ai: false, duration: 2 });
  a.score = [2, 3]; step(a, 2.1);
  assert.equal(a.ended, true); assert.equal(a.winner, 1);
  const b = createMatch({ teams: [['bouldo'], ['bouldo']], ai: false, duration: 2 });
  step(b, 2.1);
  assert.equal(b.ended, true); assert.equal(b.winner, -1);
});

test('toucher charge le super, le super exige une charge pleine', () => {
  const m = quiet(); park(m);
  const shooter = m.brawlers[0];
  const enemy = m.brawlers.find((b) => b.team === 1);
  assert.equal(m.fire(shooter, 1, 0, 'super'), false);
  m.place(shooter, -7, -12); m.place(enemy, -4, -12);
  m.fire(shooter, 1, 0); step(m, 0.5);
  assert.ok(Math.abs(shooter.superC - HEROES.fleche.attack.charge) < 1e-9);
  shooter.superC = 1;
  assert.ok(m.fire(shooter, 1, 0, 'super'));
  assert.equal(shooter.superC, 0);
});

test('la bombe de Mèche passe au-dessus des murs et touche en zone', () => {
  const m = quiet(); park(m);
  const thrower = m.brawlers[2];
  assert.equal(thrower.heroId, 'meche');
  const enemies = m.brawlers.filter((b) => b.team === 1);
  const wall = toWorld(9, 14);
  m.place(thrower, wall.x, wall.z + 3);
  m.place(enemies[0], wall.x - 0.5, wall.z - 2); m.place(enemies[1], wall.x + 0.5, wall.z - 2);
  const hp0 = enemies[0].hp, hp1 = enemies[1].hp;
  m.fire(thrower, 0, -5);
  step(m, 1.5);
  assert.equal(enemies[0].hp, hp0 - HEROES.meche.attack.dmg);
  assert.equal(enemies[1].hp, hp1 - HEROES.meche.attack.dmg);
});

test('la méga-bombe détruit les caisses', () => {
  const m = quiet(); park(m);
  const thrower = m.brawlers[2];
  // caisse '#' ligne 3 colonne 3
  assert.equal(m.level.at(3, 3), '#');
  const crate = toWorld(3, 3);
  m.place(thrower, crate.x, crate.z + 4);
  thrower.superC = 1;
  assert.ok(m.fire(thrower, 0, -4, 'super'));
  step(m, 1.5);
  assert.equal(m.level.at(3, 3), '.');
  assert.ok(m.drain().some((e) => e.type === 'crate' && e.c === 3 && e.r === 3));
});

test('la charge de Bouldo avance, frappe et casse une caisse', () => {
  const m = quiet(); park(m);
  const tank = m.brawlers[1];
  assert.equal(tank.heroId, 'bouldo');
  const crate = toWorld(3, 3);
  m.place(tank, crate.x, crate.z + 2.5);
  tank.superC = 1;
  m.fire(tank, 0, -1, 'super');
  step(m, 0.8);
  assert.equal(m.level.at(3, 3), '.');
});

test("un ennemi dans un buisson est caché, sauf de près ou s'il vient de tirer", () => {
  const m = quiet(); park(m);
  const me = m.brawlers[0];
  const enemy = m.brawlers.find((b) => b.team === 1);
  assert.equal(m.level.at(0, 0), 'b');
  const bush = toWorld(0, 0);
  m.place(enemy, bush.x, bush.z); m.place(me, bush.x + 6, bush.z + 4);
  step(m, 0.05);
  assert.equal(m.visibleTo(0, enemy), false);
  m.place(me, bush.x + 1.5, bush.z);
  step(m, 0.05);
  assert.equal(m.visibleTo(0, enemy), true);
  m.place(me, bush.x + 6, bush.z + 4); step(m, 0.05);
  m.fire(enemy, 1, 0);
  assert.equal(m.visibleTo(0, enemy), true);
});

test('la vie remonte après 3 s sans combat', () => {
  const m = quiet(); park(m);
  const b = m.brawlers[0];
  m.damage(b, 1000, m.brawlers.find((x) => x.team === 1));
  const low = b.hp;
  step(m, 2.5);
  assert.equal(b.hp, low);
  step(m, 2);
  assert.ok(b.hp > low);
  step(m, 20);
  assert.equal(b.hp, b.maxHp);
});

test('le chemin contourne un mur', () => {
  const m = quiet();
  const from = toWorld(9, 16), to = toWorld(9, 12);
  const next = m.nextStep(from.x, from.z, to.x, to.z);
  assert.ok(next, 'un pas trouvé');
  assert.equal(m.level.blocksMove(toTile(next.x, next.z).c, toTile(next.x, next.z).r), false);
});

test('match complet entre bots : se termine, des K.O., aucune position invalide', () => {
  for (const seed of [1, 2, 3]) {
    const m = createMatch({ teams: [['fleche', 'bouldo', 'meche'], ['meche', 'fleche', 'bouldo']], ai: true, seed });
    let kos = 0;
    for (let i = 0; i < 60 * 160 && !m.ended; i++) {
      m.update(1 / 60);
      for (const e of m.drain()) if (e.type === 'ko') kos++;
      for (const b of m.brawlers) {
        assert.ok(Number.isFinite(b.x) && Number.isFinite(b.z) && Number.isFinite(b.hp), 'nombres valides');
        if (b.dead) continue;
        const t = toTile(b.x, b.z);
        assert.equal(m.level.blocksMove(t.c, t.r), false, `seed ${seed}: ${b.heroId} dans un obstacle (${t.c},${t.r})`);
      }
    }
    assert.equal(m.ended, true, `seed ${seed} terminé`);
    assert.ok(kos >= 4, `seed ${seed}: ${kos} K.O.`);
  }
});

test('les chemins sont symétriques : aucune équipe avantagée par le pathfinding', () => {
  const m = quiet();
  let checked = 0;
  for (let r1 = 0; r1 < H; r1 += 2) for (let c1 = 0; c1 < W; c1 += 3) for (let r2 = 1; r2 < H; r2 += 5) for (let c2 = 1; c2 < W; c2 += 4) {
    if (m.level.blocksMove(c1, r1) || m.level.blocksMove(c2, r2)) continue;
    const a = toWorld(c1, r1), g = toWorld(c2, r2);
    const n = m.nextStep(a.x, a.z, g.x, g.z);
    const nm = m.nextStep(-a.x, -a.z, -g.x, -g.z);
    if (!n) { assert.equal(nm, null); continue; }
    assert.ok(nm, 'pas miroir trouvé');
    assert.ok(Math.abs(n.x + nm.x) < 1e-9 && Math.abs(n.z + nm.z) < 1e-9, `(${c1},${r1})→(${c2},${r2}) : ${JSON.stringify(n)} vs ${JSON.stringify(nm)}`);
    checked++;
  }
  assert.ok(checked > 100);
});
