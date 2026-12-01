// Rendu avancé : fusion du décor (fluidité), vent dans la végétation, particules instanciées,
// heure du jour (jour, couchant, nuit), particules d'ambiance par monde, premier plan.
import { THREE, M, R, mesh, S } from './gfx.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

// Horloge partagée par les matériaux animés (vent).
export const TEMPS = { value: 0 };

// ---------------------------------------------------------------------
// Vent : les sommets ondulent selon leur hauteur (herbe instanciée ou décor fusionné).
// ---------------------------------------------------------------------
export function onduler(mat, force = 0.08, instancie = false, base = 0) {
  if (mat.userData.ondule) return mat;
  mat.userData.ondule = true;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTemps = TEMPS;
    sh.vertexShader = 'uniform float uTemps;\n' + sh.vertexShader.replace('#include <begin_vertex>', instancie
      ? `#include <begin_vertex>
         float ph = instanceMatrix[3].x * 0.8 + instanceMatrix[3].z * 1.3;
         transformed.x += sin(uTemps * 2.2 + ph) * ${force.toFixed(3)} * position.y * 3.0;
         transformed.z += cos(uTemps * 1.7 + ph) * ${(force * 0.5).toFixed(3)} * position.y * 3.0;`
      : `#include <begin_vertex>
         float h = max(0.0, position.y - ${base.toFixed(2)});
         transformed.x += sin(uTemps * 1.3 + position.x * 0.35 + position.z * 0.2) * ${force.toFixed(3)} * h;`);
  };
  mat.customProgramCacheKey = () => 'ondule' + force + instancie + base;
  return mat;
}

// ---------------------------------------------------------------------
// Fusion des objets statiques : des centaines de maillages deviennent quelques-uns
// (un par matériau et par tronçon de 40 cases, pour garder l'élimination hors champ).
// ---------------------------------------------------------------------
export function fusionner(groupe, scene, { troncon = 40, ombre = false, recoit = false } = {}) {
  groupe.updateMatrixWorld(true);
  const paquets = new Map(), garder = [];
  groupe.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh) return;
    let p = o, anime = false; while (p && p !== groupe) { if (p.userData.anime) anime = true; p = p.parent; }
    if (anime || Array.isArray(o.material)) return;
    let g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    if (g.index) g = g.toNonIndexed();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    g.clearGroups();
    const cx = new THREE.Vector3(); new THREE.Box3().setFromBufferAttribute(g.attributes.position).getCenter(cx);
    const cle = o.material.uuid + '|' + Math.floor(cx.x / troncon);
    if (!paquets.has(cle)) paquets.set(cle, { mat: o.material, geos: [] });
    paquets.get(cle).geos.push(g);
    garder.push(o);
  });
  for (const o of garder) o.parent.remove(o);
  const sortie = new THREE.Group();
  for (const { mat, geos } of paquets.values()) {
    const g = mergeGeometries(geos, false); geos.forEach((x) => x.dispose());
    if (!g) continue;
    const m = new THREE.Mesh(g, mat); m.castShadow = ombre; m.receiveShadow = recoit; m.matrixAutoUpdate = false;
    sortie.add(m);
  }
  scene.add(sortie);
  return sortie;
}

// ---------------------------------------------------------------------
// Particules : deux lots instanciés (éclairées / lumineuses) = 2 appels de dessin.
// ---------------------------------------------------------------------
export class Particules {
  constructor(scene, n = 220) {
    this.n = n;
    const geo = new THREE.IcosahedronGeometry(0.11, 0);
    this.lots = [
      new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 }), n),
      new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), n),
    ];
    this.etats = this.lots.map(() => Array.from({ length: n }, () => ({ vie: 0 })));
    this.suiv = [0, 0];
    const zero = new THREE.Matrix4().makeScale(0, 0, 0), c = new THREE.Color('#ffffff');
    for (const l of this.lots) { for (let i = 0; i < n; i++) { l.setMatrixAt(i, zero); l.setColorAt(i, c); } l.frustumCulled = false; scene.add(l); }
    this.d = new THREE.Object3D(); this.col = new THREE.Color();
  }
  ajouter(x, y, z, vx, vy, couleur, vie, taille, grav, emissif) {
    const k = emissif > 0 ? 1 : 0, et = this.etats[k];
    const i = this.suiv[k]; this.suiv[k] = (i + 1) % this.n;
    Object.assign(et[i], { x, y, z, vx, vy, vz: R(-1.5, 1.5), vie, vie0: vie, grav, taille: taille * (k ? 1.3 : 1), rot: R(0, 6) });
    this.col.set(couleur); if (k) this.col.multiplyScalar(Math.min(3, 0.6 + emissif * 0.5));
    this.lots[k].setColorAt(i, this.col); this.lots[k].instanceColor.needsUpdate = true;
  }
  update(dt) {
    const d = this.d;
    this.lots.forEach((l, k) => {
      let actif = false;
      for (let i = 0; i < this.n; i++) {
        const p = this.etats[k][i];
        if (p.vie <= 0) { if (p.mort !== true) { d.scale.setScalar(0); d.updateMatrix(); l.setMatrixAt(i, d.matrix); p.mort = true; actif = true; } continue; }
        p.mort = false; actif = true;
        p.vie -= dt; p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += dt * 6;
        d.position.set(p.x, p.y, p.z); d.rotation.set(p.rot, p.rot * 0.7, 0); d.scale.setScalar(p.taille * Math.max(0.05, p.vie / p.vie0));
        d.updateMatrix(); l.setMatrixAt(i, d.matrix);
      }
      if (actif) l.instanceMatrix.needsUpdate = true;
    });
  }
}

// ---------------------------------------------------------------------
// Heure du jour : chaque niveau a son moment (le studio veut un ciel qui varie avec l'heure).
// ---------------------------------------------------------------------
export function heureDuNiveau(data) {
  if (data.fort || data.eau) return 'jour';
  const t = data.monde.theme;
  if (t === 'usine') return ['couchant', 'jour', 'nuit', 'couchant'][data.n];
  if (t === 'ciel') return ['couchant', 'jour', 'couchant', 'nuit'][data.n];
  return ['jour', 'jour', 'couchant', 'nuit'][data.n];
}
export function appliquerHeure(th, heure) {
  if (heure === 'couchant') return { ...th, ciel: ['#e8805a', '#ffd4a0'], soleil: '#ffb070', lumiere: 2.3, soleilDir: [-9, 5, 9], brume: [th.brume[0], th.brume[1] * 0.9] };
  if (heure === 'nuit') return { ...th, ciel: ['#0b1433', '#32467a'], soleil: '#a8c0ff', lumiere: 1.0, soleilDir: [5, 12, 8], solEnv: '#1a2440', nuit: true, brume: [th.brume[0], th.brume[1] * 0.85] };
  return th;
}

// Sprite rond et doux pour les points (neige, pollen, étoiles...).
let spriteRond = null;
function sprite() {
  if (spriteRond) return spriteRond;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  spriteRond = new THREE.CanvasTexture(c); return spriteRond;
}

// ---------------------------------------------------------------------
// Ambiance vivante : particules du monde, étoiles, lune, aurore, lucioles.
// ---------------------------------------------------------------------
const AMBIANCES = {
  prairie: { n: 160, coul: '#fff4b0', taille: 0.12, vy: -0.25, vx: 0.4, flotte: 0.6, add: true },
  dunes: { n: 260, coul: '#f2d39a', taille: 0.07, vy: -0.05, vx: 3.2, flotte: 0.2, add: false },
  lagon: { n: 120, coul: '#ffffff', taille: 0.1, vy: -0.2, vx: 0.6, flotte: 0.4, add: true },
  foret: { n: 180, coul: '#b8ffb0', taille: 0.13, vy: 0.15, vx: 0.1, flotte: 0.8, add: true },
  neige: { n: 340, coul: '#ffffff', taille: 0.13, vy: -1.4, vx: 0.5, flotte: 0.7, add: false },
  ciel: { n: 160, coul: '#ffd0e8', taille: 0.12, vy: -0.5, vx: 1.2, flotte: 0.9, add: true },
  usine: { n: 200, coul: '#ff9a4a', taille: 0.09, vy: 0.9, vx: 0.4, flotte: 0.5, add: true },
  forteresse: { n: 140, coul: '#ffb070', taille: 0.08, vy: 0.6, vx: 0.2, flotte: 0.5, add: true },
  eau: { n: 200, coul: '#dff6ff', taille: 0.1, vy: 0.9, vx: 0.1, flotte: 0.5, add: true },
};

export class Ambiance {
  constructor(niv, theme, nuit) {
    this.niv = niv; const sc = niv.scene;
    const def = AMBIANCES[niv.data.eau ? 'eau' : theme] || AMBIANCES.prairie;
    this.def = def;
    const n = Math.round(def.n * (niv.qualite === 'basse' ? 0.5 : 1));
    const pos = new Float32Array(n * 3);
    this.vit = new Float32Array(n * 2); this.ph = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos.set([R(-16, 16), R(-1, 14), R(-8, 6)], i * 3); this.vit.set([def.vx * R(0.6, 1.4), def.vy * R(0.6, 1.4)], i * 2); this.ph[i] = R(0, 6.28); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.points = new THREE.Points(g, new THREE.PointsMaterial({ color: nuit && theme !== 'neige' ? '#c8ffb0' : def.coul, size: def.taille * (nuit ? 1.6 : 1), map: sprite(), transparent: true, depthWrite: false, blending: def.add || nuit ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: 0.85 }));
    this.points.frustumCulled = false; sc.add(this.points);
    this.n = n; this.nuit = nuit;
    if (nuit) {
      // Étoiles, lune et (aux Pics Givrés) une aurore boréale.
      const ns = 500, ps = new Float32Array(ns * 3);
      for (let i = 0; i < ns; i++) ps.set([R(-160, niv.W + 160), R(10, 70), R(-120, -90)], i * 3);
      const gs = new THREE.BufferGeometry(); gs.setAttribute('position', new THREE.BufferAttribute(ps, 3));
      this.etoiles = new THREE.Points(gs, new THREE.PointsMaterial({ color: '#ffffff', size: 0.9, map: sprite(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      sc.add(this.etoiles);
      this.lune = mesh(new THREE.SphereGeometry(6, 32, 16), new THREE.MeshBasicMaterial({ color: '#f4f0dc', fog: false, toneMapped: false }), 0, 24, -110);
      const halo = mesh(new THREE.SphereGeometry(9, 24, 12), new THREE.MeshBasicMaterial({ color: '#8fa8ff', transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      this.lune.add(halo); sc.add(this.lune);
      if (theme === 'neige' || theme === 'ciel') {
        this.aurore = new THREE.Group();
        for (let i = 0; i < 3; i++) {
          const geo = new THREE.PlaneGeometry(120, 22, 60, 1);
          const p = geo.attributes.position, c = new Float32Array(p.count * 3);
          for (let k = 0; k < p.count; k++) { const haut = p.getY(k) > 0; const t = new THREE.Color(i === 1 ? '#7affc8' : '#5ad8ff').lerp(new THREE.Color('#c86aff'), haut ? 0.7 : 0).multiplyScalar(haut ? 0.15 : 0.8); c.set([t.r, t.g, t.b], k * 3); }
          geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
          const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
          m.position.set(0, 17 + i * 3.5, -95 - i * 4); m.userData.ph = i * 1.7; this.aurore.add(m);
        }
        sc.add(this.aurore);
      }
      // Lanterne de Nilo : une petite lumière chaude qui le suit.
      this.lanterne = new THREE.PointLight('#ffcf8a', 7, 9, 1.6); sc.add(this.lanterne);
    }
  }
  update(dt, cam, joueur) {
    const p = this.points.geometry.attributes.position, a = p.array, cx = cam.x, cy = cam.y;
    const t = TEMPS.value, def = this.def, vent = this.niv.ventForce || 0;
    for (let i = 0; i < this.n; i++) {
      let x = a[i * 3], y = a[i * 3 + 1];
      x += (this.vit[i * 2] + vent * 0.6) * dt + Math.sin(t * 1.3 + this.ph[i]) * def.flotte * dt;
      y += this.vit[i * 2 + 1] * dt + Math.cos(t * 1.1 + this.ph[i]) * def.flotte * 0.5 * dt;
      if (x < cx - 17) x += 34; if (x > cx + 17) x -= 34;
      if (y < cy - 8) y += 18; if (y > cy + 10) y -= 18;
      a[i * 3] = x; a[i * 3 + 1] = y;
    }
    p.needsUpdate = true;
    if (this.lune) { this.lune.position.x = cx * 0.85 + 20; this.etoiles.position.x = cx * 0.1; this.etoiles.material.opacity = 0.75 + Math.sin(t * 2) * 0.15; }
    if (this.aurore) this.aurore.children.forEach((m) => { m.position.x = cx * 0.9; const q = m.geometry.attributes.position; for (let k = 0; k < q.count; k++) q.setZ(k, Math.sin(q.getX(k) * 0.06 + t * 0.6 + m.userData.ph) * 6); q.needsUpdate = true; });
    if (this.lanterne && joueur) this.lanterne.position.set(joueur.x, joueur.y + 1.2, 1.5);
  }
}

// ---------------------------------------------------------------------
// Premier plan : végétation sombre entre la caméra et le chemin, pour la profondeur.
// ---------------------------------------------------------------------
export function premierPlan(niv, th) {
  const g = new THREE.Group(), W = niv.largeurJeu;
  const foncee = new THREE.Color(th.feuilles ? th.feuilles[0] : '#3d8a38').multiplyScalar(0.45);
  const mf = M(foncee, { roughness: 0.9 }), mr = M(new THREE.Color(th.terre ? th.terre[0] : '#7a5a3b').multiplyScalar(0.5), { roughness: 1 });
  const usine = th.theme === 'usine' || th.theme === 'forteresse';
  for (let x = R(2, 6); x < W + 10; x += R(5, 11)) {
    const z = R(4.2, 5.6), y = 0.35;
    if (usine) { const b = mesh(new THREE.BoxGeometry(R(0.6, 1.4), R(1, 2.2), 0.6), mr, x, y + 0.6, z); b.rotation.z = R(-0.2, 0.2); g.add(b); continue; }
    if (Math.random() < 0.6) for (let k = 0; k < 3; k++) g.add(mesh(S(R(0.5, 0.9), 10), mf, x + R(-0.8, 0.8), y + R(0.4, 0.9), z + R(-0.3, 0.3), 1, R(0.7, 1), 1));
    else { const r = mesh(new THREE.DodecahedronGeometry(R(0.5, 0.9)), mr, x, y + 0.3, z); r.rotation.set(R(0, 3), R(0, 3), 0); g.add(r); }
    for (let k = 0; k < 4; k++) { const b = mesh(new THREE.ConeGeometry(0.05, R(0.6, 1.3), 3), mf, x + R(-1.2, 1.2), y + 0.9, z + R(-0.2, 0.4)); b.rotation.z = R(-0.4, 0.4); g.add(b); }
  }
  niv.scene.add(g);
  onduler(mf, 0.04, false, 0);
  return fusionner(g, niv.scene, { troncon: 30 });
}
