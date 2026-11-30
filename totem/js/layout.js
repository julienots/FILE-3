// Le grand tapis de la chambre (logique pure, sans rendu).
// . tapis  r ruban (rivière)  = pont (2 ou 3 cases de large pour les grosses unités)  X jouet-obstacle  T Totem (3x3)  t Tour-Cube (2x2)
const TOP = [
  '...............',
  '......TTT......',
  '......TTT......',
  '......TTT......',
  '.tt.........tt.',
  '.tt.........tt.',
  '...............',
  '....X.....X....',
  '...............',
  '..X.........X..',
  '.....X...X.....',
  '...............',
  '...............',
];
const RIVER = 'r==rrr===rrr==r';
const mirror = (r) => r.split('').reverse().join('');
export const ROWS = [...TOP, RIVER, ...TOP.slice().reverse().map(mirror)];
export const W = 15, H = ROWS.length;
export const RIVER_ROW = 13;
export const toWorld = (c, r) => ({ x: c - (W - 1) / 2, z: r - (H - 1) / 2 });
export const toTile = (x, z) => ({ c: Math.round(x + (W - 1) / 2), r: Math.round(z + (H - 1) / 2) });

export function createLevel() {
  const grid = ROWS.map((r) => r.split(''));
  const at = (c, r) => (c < 0 || r < 0 || c >= W || r >= H) ? 'O' : grid[r][c];
  // Regroupe les cases de bâtiment en bâtiments (centre = moyenne des cases)
  const seen = new Set(), buildings = [];
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const ch = grid[r][c];
    if ((ch !== 'T' && ch !== 't') || seen.has(r * W + c)) continue;
    const cells = [], q = [[c, r]]; seen.add(r * W + c);
    while (q.length) {
      const [cc, rr] = q.pop(); cells.push([cc, rr]);
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = cc + dc, nr = rr + dr;
        if (at(nc, nr) === ch && !seen.has(nr * W + nc)) { seen.add(nr * W + nc); q.push([nc, nr]); }
      }
    }
    const mc = cells.reduce((s, x) => s + x[0], 0) / cells.length, mr = cells.reduce((s, x) => s + x[1], 0) / cells.length;
    const p = toWorld(mc, mr);
    buildings.push({ team: mr > RIVER_ROW ? 0 : 1, kind: ch === 'T' ? 'totem' : 'cube', x: p.x, z: p.z, size: ch === 'T' ? 3 : 2, cells });
  }
  return {
    grid, at, buildings,
    blocksGround(c, r) { const t = at(c, r); return t === 'O' || t === 'r' || t === 'X' || t === 'T' || t === 't'; },
    isBuildingTile(c, r) { const t = at(c, r); return t === 'T' || t === 't'; },
    // Une fois un bâtiment détruit, ses cases redeviennent du tapis
    clearCells(cells) { for (const [c, r] of cells) grid[r][c] = '.'; this.version = (this.version || 0) + 1; },
    version: 0,
  };
}
