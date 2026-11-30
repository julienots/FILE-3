// Grille de l'arène « Prairie Pétard » (logique pure, sans rendu).
// . herbe  # caisse  S pierre  b buisson  w eau  B/R apparitions bleue/rouge
const TOP = [
  'bb.......R.......bb',
  'bb....R.....R....bb',
  '...................',
  '...##.........##...',
  '...#....bbb....#...',
  '........bbb........',
  '.SS.............SS.',
  '.....ww.....ww.....',
  'bb...ww..#..ww...bb',
  'bb.......#.......bb',
  '....###.....###....',
  '..b.............b..',
  '..b...SS...SS...b..',
  '....b.........b....',
];
const MID = '#..bb...SSS...bb..#';
const mirror = (r) => r.split('').reverse().join('').replace(/R/g, 'B');
export const ROWS = [...TOP, MID, ...TOP.slice().reverse().map(mirror)];
export const W = 19, H = ROWS.length;
export const toWorld = (c, r) => ({ x: c - (W - 1) / 2, z: r - (H - 1) / 2 });
export const toTile = (x, z) => ({ c: Math.round(x + (W - 1) / 2), r: Math.round(z + (H - 1) / 2) });

export function createLevel() {
  const grid = ROWS.map((r) => r.split(''));
  const spawns = { 0: [], 1: [] };
  grid.forEach((row, r) => row.forEach((ch, c) => {
    if (ch === 'B') { spawns[0].push(toWorld(c, r)); row[c] = '.'; }
    if (ch === 'R') { spawns[1].push(toWorld(c, r)); row[c] = '.'; }
  }));
  // L'équipe bleue apparaît au plus près du centre en premier (même ordre que la rouge par symétrie)
  spawns[0].reverse();
  const at = (c, r) => (c < 0 || r < 0 || c >= W || r >= H) ? 'X' : grid[r][c];
  return {
    grid, spawns, at, version: 0,
    blocksMove(c, r) { const t = at(c, r); return t === 'X' || t === 'S' || t === '#' || t === 'w'; },
    blocksShot(c, r) { const t = at(c, r); return t === 'X' || t === 'S' || t === '#'; },
    isBush(c, r) { return at(c, r) === 'b'; },
    breakCrate(c, r) {
      if (at(c, r) !== '#') return false;
      grid[r][c] = '.'; this.version++;
      return true;
    },
  };
}
