// Décor cartoon de l'arène, construit à partir de la grille de la simulation.
import * as THREE from '../vendor/three.module.js';
import { P, toon, toonUnique, outline, instanced, SPHERE_LO, GRAD } from './toon.js';
import { W, H, toWorld } from './layout.js';

export function buildArena(scene, level) {
  const grid = level.grid;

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
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshToonMaterial({ map: tex, gradientMap: GRAD }));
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
  instanced(scene, new THREE.SphereGeometry(0.8, 10, 7), P.leaf, trees.map((t) => ({ x: t.x, y: 1.5 * t.s, z: t.z, s: t.s, ry: t.ry })), 0.05);
  instanced(scene, new THREE.SphereGeometry(0.5, 8, 6), P.leaf2, trees.map((t) => ({ x: t.x + 0.45 * t.s, y: 1.15 * t.s, z: t.z + 0.3 * t.s, s: t.s })), 0.04);
  instanced(scene, new THREE.DodecahedronGeometry(0.6, 0), P.stone, rocks.map((t) => ({ x: t.x, y: 0.25, z: t.z, s: [t.s, t.s * 0.7, t.s], ry: t.ry })), 0.04);

  // Murs de pierre, caisses, buissons : tout est instancié (un appel de dessin par type de pièce)
  const stones = [], crateList = [], bushList = [];
  grid.forEach((row, r) => row.forEach((ch, c) => {
    const { x, z } = toWorld(c, r);
    if (ch === 'S') stones.push({ x, z });
    else if (ch === '#') crateList.push({ x, z, c, r });
    else if (ch === 'b') bushList.push({ x, z, c, r });
  }));
  if (stones.length) {
    instanced(scene, new THREE.BoxGeometry(0.98, 1.1, 0.98), P.stone, stones.map((s) => ({ x: s.x, y: 0.55, z: s.z })), 0.04);
    instanced(scene, new THREE.BoxGeometry(0.98, 0.14, 0.98), P.stoneTop, stones.map((s) => ({ x: s.x, y: 1.15, z: s.z })), 0.035);
  }

  // Caisses : corps, couvercle, deux sangles, barre — chaque partie instanciée
  const cr = crateList;
  const crateParts = cr.length ? [
    instanced(scene, new THREE.BoxGeometry(0.92, 0.8, 0.92), P.wood, cr.map((k) => ({ x: k.x, y: 0.4, z: k.z })), 0.04),
    instanced(scene, new THREE.BoxGeometry(0.96, 0.1, 0.96), P.woodTop, cr.map((k) => ({ x: k.x, y: 0.85, z: k.z })), 0.03),
    instanced(scene, new THREE.BoxGeometry(0.95, 0.09, 0.95), P.woodDark, cr.map((k) => ({ x: k.x, y: 0.22, z: k.z })), 0, false),
    instanced(scene, new THREE.BoxGeometry(0.95, 0.09, 0.95), P.woodDark, cr.map((k) => ({ x: k.x, y: 0.6, z: k.z })), 0, false),
    instanced(scene, new THREE.BoxGeometry(0.1, 0.08, 0.98), P.woodDark, cr.map((k) => ({ x: k.x, y: 0.93, z: k.z })), 0, false),
  ] : [];
  const crates = new Map(cr.map((k, i) => [k.r * W + k.c, i]));
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

  // Buissons : 3 boules + 1 boule claire par case, instanciées
  const BLOBS = [[-0.22, 0.38, -0.18, 0.4], [0.24, 0.36, -0.12, 0.38], [0, 0.42, 0.2, 0.42], [0.05, 0.62, -0.05, 0.3]];
  const jitter = (k) => ((k.r * 31 + k.c * 17) % 4 - 1.5) * 0.03;
  const blobItems = [], topItems = [];
  bushList.forEach((k) => BLOBS.forEach((b, i) => {
    const it = { x: k.x + b[0] + jitter(k), y: b[1], z: k.z + b[2], s: b[3] };
    (i === 3 ? topItems : blobItems).push(it);
  }));
  const bushMain = bushList.length ? instanced(scene, SPHERE_LO, P.bush, blobItems, 0.035) : null;
  const bushTop = bushList.length ? instanced(scene, SPHERE_LO, P.bushTop, topItems, 0.03, false) : null;
  const bushes = bushList.map((k, i) => ({ ...k, fade: 1, ghost: null, i }));

  // Réserve de buissons « fantômes » transparents pour ceux où se cache ton équipe
  const ghosts = [];
  for (let g = 0; g < 8; g++) {
    const grp = new THREE.Group(); grp.visible = false;
    const mat = toonUnique(P.bush, { transparent: true }), mat2 = toonUnique(P.bushTop, { transparent: true });
    const om = new THREE.MeshBasicMaterial({ color: P.outline, side: THREE.BackSide, transparent: true });
    BLOBS.forEach((b, i) => {
      const m = new THREE.Mesh(SPHERE_LO, i === 3 ? mat2 : mat);
      m.position.set(b[0], b[1], b[2]); m.scale.setScalar(b[3]); outline(m, 0.035, om); grp.add(m);
    });
    scene.add(grp);
    ghosts.push({ grp, mats: [mat, mat2, om], used: false });
  }
  const tmpM = new THREE.Matrix4(), tmpO = new THREE.Object3D();
  function setBushInstances(bu, hidden) {
    BLOBS.forEach((b, j) => {
      const mesh = j === 3 ? bushTop : bushMain;
      const idx = j === 3 ? bu.i : bu.i * 3 + j;
      if (hidden) tmpM.copy(ZERO);
      else { tmpO.position.set(bu.x + b[0] + jitter(bu), b[1], bu.z + b[2]); tmpO.rotation.set(0, 0, 0); tmpO.scale.setScalar(b[3]); tmpO.updateMatrix(); tmpM.copy(tmpO.matrix); }
      mesh.setMatrixAt(idx, tmpM); mesh.userData.outline.setMatrixAt(idx, tmpM);
      mesh.instanceMatrix.needsUpdate = true; mesh.userData.outline.instanceMatrix.needsUpdate = true;
    });
  }

  return {
    crates, bushes,
    removeCrate(c, r) {
      const i = crates.get(r * W + c);
      if (i === undefined) return;
      crates.delete(r * W + c);
      for (const part of crateParts) {
        part.setMatrixAt(i, ZERO); part.instanceMatrix.needsUpdate = true;
        if (part.userData.outline) { part.userData.outline.setMatrixAt(i, ZERO); part.userData.outline.instanceMatrix.needsUpdate = true; }
      }
    },
    // pts : positions des combattants de ton équipe ; les buissons proches deviennent transparents
    updateBushes(dt, pts) {
      for (const bu of bushes) {
        const near = pts.some((p) => Math.abs(p.x - bu.x) < 1.2 && Math.abs(p.z - bu.z) < 1.2);
        const target = near ? 0.4 : 1;
        if (Math.abs(bu.fade - target) < 0.005 && !(target === 1 && bu.ghost)) continue;
        bu.fade += (target - bu.fade) * Math.min(1, dt * 10);
        if (bu.fade < 0.985 && !bu.ghost) {
          const g = ghosts.find((x) => !x.used);
          if (!g) { bu.fade = 1; continue; }
          g.used = true; bu.ghost = g; g.grp.position.set(bu.x + jitter(bu), 0, bu.z); g.grp.visible = true;
          setBushInstances(bu, true);
        }
        if (bu.ghost) {
          if (bu.fade >= 0.985) {
            bu.fade = 1; bu.ghost.used = false; bu.ghost.grp.visible = false; bu.ghost = null;
            setBushInstances(bu, false);
          } else for (const m of bu.ghost.mats) m.opacity = bu.fade;
        }
      }
    },
  };
}
