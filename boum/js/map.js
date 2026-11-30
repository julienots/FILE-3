// L'arène « Prairie Pétard » : grille, décor cartoon, collisions.
import * as THREE from '../vendor/three.module.js';
import { P, toon, toonUnique, outline, instanced, SPHERE, OUTLINE } from './toon.js';

// Moitié haute (équipe rouge), la moitié basse est la symétrie centrale.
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
const ROWS = [...TOP, MID, ...TOP.slice().reverse().map((r) => r.split('').reverse().join('').replace(/R/g, 'B'))];

export const W = 19, H = ROWS.length; // 19 x 29
export const toWorld = (c, r) => ({ x: c - (W - 1) / 2, z: r - (H - 1) / 2 });
export const toTile = (x, z) => ({ c: Math.round(x + (W - 1) / 2), r: Math.round(z + (H - 1) / 2) });

export function buildArena(scene) {
  const grid = ROWS.map((r) => r.split(''));
  const spawns = { 0: [], 1: [] };
  grid.forEach((row, r) => row.forEach((ch, c) => {
    if (ch === 'B') { spawns[0].push(toWorld(c, r)); row[c] = '.'; }
    if (ch === 'R') { spawns[1].push(toWorld(c, r)); row[c] = '.'; }
  }));

  // Sol en damier peint sur canvas (eau incluse)
  const px = 32;
  const cv = document.createElement('canvas'); cv.width = W * px; cv.height = H * px;
  const g = cv.getContext('2d');
  const hex = (n) => '#' + n.toString(16).padStart(6, '0');
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    g.fillStyle = hex((r + c) % 2 ? P.grass : P.grass2);
    g.fillRect(c * px, r * px, px, px);
    if ((r * 7 + c * 13) % 5 === 0) { g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(c * px + 8, r * px + 10, 4, 8); g.fillRect(c * px + 14, r * px + 7, 4, 10); }
  }
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (grid[r][c] === 'w') {
    g.fillStyle = hex(P.waterDeep); g.fillRect(c * px, r * px, px, px);
    g.fillStyle = hex(P.water); g.fillRect(c * px + 3, r * px + 3, px - 6, px - 6);
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(c * px + 7, r * px + 9, 10, 3); g.fillRect(c * px + 15, r * px + 20, 9, 3);
  }
  // lignes de camp
  g.fillStyle = 'rgba(255,255,255,0.35)';
  g.fillRect(0, (H / 2) * px - 2, W * px, 4);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshToonMaterial({ map: tex, gradientMap: toon(0).gradientMap }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  scene.add(ground);

  const outside = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), toon(P.edge));
  outside.rotation.x = -Math.PI / 2; outside.position.y = -0.02; outside.receiveShadow = true;
  scene.add(outside);

  // Bordure de pierres arrondies (instanciée)
  const border = [];
  for (let c = -1; c <= W; c++) { border.push(toWorld(c, -1), toWorld(c, H)); }
  for (let r = 0; r < H; r++) { border.push(toWorld(-1, r), toWorld(W, r)); }
  instanced(scene, new THREE.BoxGeometry(1, 0.9, 1), P.stoneDark, border.map((p, i) => ({ x: p.x, y: 0.45, z: p.z, s: [1, 0.85 + ((i * 37) % 7) / 30, 1] })), 0.04);
  instanced(scene, new THREE.BoxGeometry(1, 0.12, 1), P.stoneTop, border.map((p, i) => ({ x: p.x, y: 0.9 + ((i * 37) % 7) / 60, z: p.z, s: [0.92, 1, 0.92] })), 0.0, false);

  // Arbres et rochers autour de l'arène (instanciés, graine fixe)
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const trees = [], rocks = [];
  for (let i = 0; i < 90; i++) {
    const a = rnd() * Math.PI * 2, d = 0.5 + rnd() * 0.5;
    let x = Math.cos(a) * (W / 2 + 2 + d * 9), z = Math.sin(a) * (H / 2 + 2 + d * 9);
    if (Math.abs(x) < W / 2 + 1.6 && Math.abs(z) < H / 2 + 1.6) continue;
    (rnd() < 0.8 ? trees : rocks).push({ x, z, s: 0.8 + rnd() * 0.7, ry: rnd() * 6 });
  }
  instanced(scene, new THREE.CylinderGeometry(0.18, 0.24, 1, 8), P.trunk, trees.map((t) => ({ x: t.x, y: 0.5 * t.s, z: t.z, s: t.s })), 0.04);
  instanced(scene, new THREE.SphereGeometry(0.8, 14, 10), P.leaf, trees.map((t) => ({ x: t.x, y: 1.5 * t.s, z: t.z, s: t.s, ry: t.ry })), 0.05);
  instanced(scene, new THREE.SphereGeometry(0.5, 12, 8), P.leaf2, trees.map((t) => ({ x: t.x + 0.45 * t.s, y: 1.15 * t.s, z: t.z + 0.3 * t.s, s: t.s })), 0.04);
  instanced(scene, new THREE.DodecahedronGeometry(0.6, 0), P.stone, rocks.map((t) => ({ x: t.x, y: 0.25, z: t.z, s: [t.s, t.s * 0.7, t.s], ry: t.ry })), 0.04);

  // Murs de pierre, caisses, buissons
  const crates = new Map();
  const bushes = [];
  const stoneGeo = new THREE.BoxGeometry(0.98, 1.2, 0.98);
  const stoneMats = [toon(P.stone), toon(P.stone), toon(P.stoneTop), toon(P.stone), toon(P.stone), toon(P.stone)];
  const crateGeo = new THREE.BoxGeometry(0.92, 0.88, 0.92);
  const crateMats = [toon(P.wood), toon(P.wood), toon(P.woodTop), toon(P.wood), toon(P.wood), toon(P.wood)];
  const plankGeo = new THREE.BoxGeometry(0.95, 0.09, 0.95);
  grid.forEach((row, r) => row.forEach((ch, c) => {
    const { x, z } = toWorld(c, r);
    if (ch === 'S') {
      const m = new THREE.Mesh(stoneGeo, stoneMats);
      m.position.set(x, 0.6, z); m.castShadow = m.receiveShadow = true;
      outline(m, 0.04); scene.add(m);
    } else if (ch === '#') {
      const grp = new THREE.Group(); grp.position.set(x, 0, z);
      const m = new THREE.Mesh(crateGeo, crateMats); m.position.y = 0.44; m.castShadow = m.receiveShadow = true; outline(m, 0.04);
      grp.add(m);
      for (const y of [0.22, 0.66]) { const p = new THREE.Mesh(plankGeo, toon(P.woodDark)); p.position.y = y; grp.add(p); }
      const x1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.96), toon(P.woodDark)); x1.position.set(0, 0.885, 0); grp.add(x1);
      scene.add(grp);
      crates.set(r * W + c, grp);
    } else if (ch === 'b') {
      const grp = new THREE.Group(); grp.position.set(x, 0, z);
      const mat = toonUnique(P.bush, { transparent: true });
      const mat2 = toonUnique(P.bushTop, { transparent: true });
      const om = new THREE.MeshBasicMaterial({ color: P.outline, side: THREE.BackSide, transparent: true });
      const k = (r * 31 + c * 17) % 4;
      const blobs = [[-0.22, 0.38, -0.18, 0.4], [0.24, 0.36, -0.12, 0.38], [0, 0.42, 0.2, 0.42], [0.05, 0.62, -0.05, 0.3]];
      blobs.forEach((b, i) => {
        const m = new THREE.Mesh(SPHERE, i === 3 ? mat2 : mat);
        m.position.set(b[0] + (k - 1.5) * 0.03, b[1], b[2]); m.scale.setScalar(b[3]);
        m.castShadow = true; outline(m, 0.035, om); grp.add(m);
      });
      scene.add(grp);
      bushes.push({ c, r, x, z, grp, mats: [mat, mat2, om], fade: 1 });
    }
  }));

  const at = (c, r) => (c < 0 || r < 0 || c >= W || r >= H) ? 'X' : grid[r][c];
  return {
    grid, spawns, crates, bushes, at,
    blocksMove: (c, r) => { const t = at(c, r); return t === 'X' || t === 'S' || t === '#' || t === 'w'; },
    blocksShot: (c, r) => { const t = at(c, r); return t === 'X' || t === 'S' || t === '#'; },
    isBush: (c, r) => at(c, r) === 'b',
    breakCrate(c, r) {
      if (at(c, r) !== '#') return false;
      grid[r][c] = '.';
      const g = crates.get(r * W + c);
      if (g) { scene.remove(g); crates.delete(r * W + c); }
      return true;
    },
  };
}
