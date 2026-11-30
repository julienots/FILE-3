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
  for (let c = 0; c < W; c++) assert.equal(L.blocksGround(c, 13), ![2, 7, 12].includes(c), `col ${c}`);
});
test('les bâtiments bloquent la marche, hors carte bloqué', () => {
  const L = createLevel();
  const t = toTile(0, 11); assert.equal(L.blocksGround(t.c, t.r), true);
  assert.equal(L.blocksGround(-1, 5), true); assert.equal(L.blocksGround(7, 20), false);
});
test('toWorld / toTile inverses', () => { const p = toWorld(3, 19); assert.deepEqual(toTile(p.x, p.z), { c: 3, r: 19 }); });
