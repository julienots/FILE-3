// Rendu commun : moteur Three.js, textures procédurales, matériaux, ciel et reflets.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

export { THREE };

let graine = 7;
export function semer(s) { graine = (s % 2147483646) + 1; }
export function alea() { graine = (graine * 16807) % 2147483647; return (graine - 1) / 2147483646; }
export const R = (a, b) => a + alea() * (b - a);

// ---------- moteur ----------
export function creerMoteur(canvas, qualite) {
  const rd = new THREE.WebGLRenderer({ canvas, antialias: qualite !== 'basse', powerPreference: 'high-performance' });
  rd.toneMapping = THREE.ACESFilmicToneMapping;
  rd.toneMappingExposure = 0.92;
  rd.outputColorSpace = THREE.SRGBColorSpace;
  rd.shadowMap.enabled = qualite !== 'basse';
  rd.shadowMap.type = THREE.PCFSoftShadowMap;
  return rd;
}

export function reglerTaille(rd, cam, qualite) {
  const w = window.innerWidth, h = window.innerHeight;
  const maxPR = qualite === 'haute' ? 2 : qualite === 'moyenne' ? 1.5 : 1;
  rd.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPR));
  rd.setSize(w, h, false);
  if (cam) { cam.aspect = w / h; cam.updateProjectionMatrix(); }
}

// ---------- textures ----------
const cacheTex = {};
function tex(nom, draw, s = 256) {
  if (cacheTex[nom]) return cacheTex[nom];
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  const ancienne = graine; semer(nom.length * 977 + 13);
  draw(g, s);
  graine = ancienne;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  cacheTex[nom] = t;
  return t;
}
const taches = (g, s, n, cols, w, h) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(R(0, s), R(0, s), R(1, w), R(1, h)); } };

export const TEX = {
  herbe: (teinte = ['#4f9e45', '#3f8a3a', '#5fb453', '#6cc35c', '#478f3d', '#7ccf66']) => tex('herbe' + teinte[0], (g, s) => {
    g.fillStyle = teinte[0]; g.fillRect(0, 0, s, s); taches(g, s, 5000, teinte.slice(1), 3, 5);
  }),
  terre: (base = '#8a5a3b', clair = '#9a6744', fonce = '#7b4f33') => tex('terre' + base, (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += R(10, 26)) { g.fillStyle = alea() < 0.5 ? fonce : clair; g.fillRect(0, y, s, R(4, 10)); }
    for (let i = 0; i < 60; i++) {
      const x = R(0, s), y = R(0, s), r = R(3, 9);
      g.fillStyle = 'rgba(70,55,50,.8)'; g.beginPath(); g.ellipse(x, y, r, r * 0.7, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(190,170,160,.7)'; g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.3, r * 0.4, r * 0.25, 0, 0, 7); g.fill();
    }
  }),
  ecorce: () => tex('ecorce', (g, s) => {
    g.fillStyle = '#7a5138'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 140; i++) { g.fillStyle = alea() < 0.5 ? '#5e3c29' : '#946447'; g.fillRect(R(0, s), 0, R(2, 6), s); }
  }),
  pierre: (base = '#b9b1aa') => tex('pierre' + base, (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s); taches(g, s, 2500, ['rgba(0,0,0,.08)', 'rgba(255,255,255,.1)'], 4, 4);
    g.strokeStyle = 'rgba(40,30,40,.45)'; g.lineWidth = 5;
    for (let r = 0; r < 4; r++) {
      const y = r * s / 4; g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke();
      for (let k = 0; k < 2; k++) { const x = (k + (r % 2) * 0.5) * s / 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + s / 4); g.stroke(); }
    }
  }),
  brique: () => tex('brique', (g, s) => {
    g.fillStyle = '#c9743f'; g.fillRect(0, 0, s, s); taches(g, s, 2000, ['rgba(0,0,0,.08)', 'rgba(255,230,200,.12)'], 4, 4);
    g.strokeStyle = '#7a3f22'; g.lineWidth = 10;
    for (let r = 0; r <= 2; r++) { const y = r * s / 2; g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke(); }
    for (let r = 0; r < 2; r++) { const x = r ? s / 2 : 0; g.beginPath(); g.moveTo(x || 1, r * s / 2); g.lineTo(x || 1, (r + 1) * s / 2); g.stroke(); }
    g.beginPath(); g.moveTo(s - 1, 0); g.lineTo(s - 1, s / 2); g.stroke();
  }),
  sable: () => tex('sable', (g, s) => {
    g.fillStyle = '#e7c27c'; g.fillRect(0, 0, s, s); taches(g, s, 6000, ['#d9b06a', '#f2d496', '#caa060', '#f7e0ac'], 2, 2);
  }),
  neige: () => tex('neige', (g, s) => {
    g.fillStyle = '#f1f6fb'; g.fillRect(0, 0, s, s); taches(g, s, 3000, ['#dce8f3', '#ffffff', '#cfe0ef'], 3, 3);
  }),
  metal: () => tex('metal', (g, s) => {
    g.fillStyle = '#8b7f86'; g.fillRect(0, 0, s, s); taches(g, s, 3000, ['rgba(160,80,40,.25)', 'rgba(255,255,255,.08)', 'rgba(0,0,0,.1)'], 6, 3);
    g.strokeStyle = 'rgba(40,30,40,.6)'; g.lineWidth = 6; g.strokeRect(3, 3, s - 6, s - 6);
    g.fillStyle = '#5a4f56'; for (const [x, y] of [[20, 20], [s - 20, 20], [20, s - 20], [s - 20, s - 20]]) { g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); }
  }),
  mousse: () => tex('mousse', (g, s) => {
    g.fillStyle = '#e9d7f0'; g.fillRect(0, 0, s, s); taches(g, s, 3000, ['#dcc4e6', '#f4e8f8', '#cfb2dc'], 3, 3);
  }),
  ruche: () => tex('ruche', (g, s) => {
    g.fillStyle = '#f2c14e'; g.fillRect(0, 0, s, s);
    g.strokeStyle = '#c98f1e'; g.lineWidth = 5; const r = s / 8;
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
      const cx = x * r * 1.75 + (y % 2) * r * 0.87, cy = y * r * 1.5; g.beginPath();
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6; g[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
      g.closePath(); g.stroke();
    }
  }),
};

// ---------- matériaux ----------
export const M = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.55, ...o });
export const MS = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
export function texMat(t, rep = 1, o = {}) {
  const tt = t.clone(); tt.needsUpdate = true; tt.repeat.set(rep, rep);
  return new THREE.MeshStandardMaterial({ map: tt, bumpMap: tt, bumpScale: 2, roughness: 0.9, ...o });
}

// ---------- géométries ----------
export function rbox(w, h, d, r = 0.12, seg = 3) {
  const s = new THREE.Shape(), x = -w / 2 + r, y = -h / 2 + r, W = w - 2 * r, H = h - 2 * r;
  s.moveTo(x, y - r); s.lineTo(x + W, y - r); s.quadraticCurveTo(x + W + r, y - r, x + W + r, y);
  s.lineTo(x + W + r, y + H); s.quadraticCurveTo(x + W + r, y + H + r, x + W, y + H + r);
  s.lineTo(x, y + H + r); s.quadraticCurveTo(x - r, y + H + r, x - r, y + H); s.lineTo(x - r, y);
  s.quadraticCurveTo(x - r, y - r, x, y - r);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.98, bevelSegments: seg, curveSegments: 5 });
  g.translate(0, 0, -(d - 2 * r) / 2);
  return g;
}
export function bosse(g, amp, f = 1.6) {
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * f * 1.7 + v.y * f * 2.3) * Math.sin(v.y * f * 1.3 + v.z * f * 2.9) * Math.sin(v.z * f * 1.9 + v.x * f * 2.1);
    v.multiplyScalar(1 + n * amp); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
export const mesh = (g, m, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); return o;
};
const geos = {};
const partage = (g) => { g.userData.partage = true; return g; };
export const S = (r, n = 24) => geos['s' + r + n] || (geos['s' + r + n] = partage(new THREE.SphereGeometry(r, n, Math.max(8, Math.round(n * 0.7)))));
export const CAP = (r, l) => geos['c' + r + l] || (geos['c' + r + l] = partage(new THREE.CapsuleGeometry(r, l, 6, 12)));
export { partage };

// Fusionne les pièces d'un objet (même matériau) en un seul maillage, dans son repère local.
export function fusionLocale(groupe) {
  groupe.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(groupe.matrixWorld).invert(), paquets = new Map();
  groupe.traverse((o) => {
    if (!o.isMesh) return;
    let g = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (g.index) g = g.toNonIndexed();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.clearGroups();
    if (!paquets.has(o.material)) paquets.set(o.material, []);
    paquets.get(o.material).push(g);
  });
  const out = new THREE.Group();
  for (const [mat, geos] of paquets) out.add(new THREE.Mesh(mergeGeometries(geos, false), mat));
  out.position.copy(groupe.position); out.rotation.copy(groupe.rotation); out.scale.copy(groupe.scale);
  return out;
}

// ---------- ciel, lumière, reflets ----------
export function texCiel(haut, horizon, bas) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, haut); gr.addColorStop(0.72, horizon); gr.addColorStop(1, bas || horizon);
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function ambiance(rd, scene, th) {
  const ciel = texCiel(th.ciel[0], th.ciel[1]);
  scene.background = ciel;
  scene.fog = new THREE.Fog(th.ciel[1], th.brume[0], th.brume[1]);
  const env = new THREE.Scene();
  const bs = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 12), new THREE.MeshBasicMaterial({ map: ciel, side: THREE.BackSide }));
  bs.rotation.x = Math.PI; env.add(bs);
  const so = mesh(new THREE.SphereGeometry(5, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(th.soleil).multiplyScalar(10) }));
  so.position.set(20, 30, 20); env.add(so);
  const sol = mesh(new THREE.CircleGeometry(60, 24), new THREE.MeshBasicMaterial({ color: th.solEnv || '#4f8a45' }), 0, -8, 0);
  sol.rotation.x = -Math.PI / 2; env.add(sol);
  const pm = new THREE.PMREMGenerator(rd);
  scene.environment = pm.fromScene(env, 0.03).texture;
  pm.dispose();
  const hemi = new THREE.HemisphereLight(th.ciel[0], th.solEnv || '#4a6a32', 0.5);
  const soleil = new THREE.DirectionalLight(th.soleil, th.lumiere || 2.5);
  soleil.castShadow = true;
  soleil.shadow.mapSize.set(2048, 2048);
  soleil.shadow.bias = -0.0004;
  soleil.shadow.normalBias = 0.03;
  Object.assign(soleil.shadow.camera, { left: -22, right: 22, top: 14, bottom: -14, near: 1, far: 80 });
  scene.add(hemi, soleil, soleil.target);
  return { soleil, hemi, decal: new THREE.Vector3(...(th.soleilDir || [6, 14, 10])) };
}
