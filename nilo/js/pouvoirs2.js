// Trois pouvoirs spectaculaires : Œuf-Dragon (compagnon cracheur de feu), Cœur-Tonnerre
// (foudre en chaîne depuis le ciel) et Graine du Vide (trou noir qui aspire tout).
import { THREE, R, M, MS, mesh, S, CAP } from './gfx.js';
import { yeux } from './models.js';
import { Ent, Projectile } from './entites.js';

const ADD = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false };

// =====================================================================
// ŒUF-DRAGON : un petit dragon suit Nilo, tire seul et souffle un cône de feu.
// =====================================================================
export function creerDragon() {
  const g = new THREE.Group(), corps = new THREE.Group(); g.add(corps);
  const rouge = M('#e0502a', { roughness: 0.35, clearcoat: 0.8, sheen: 0.5, sheenColor: new THREE.Color('#ffb070') });
  const ventre = M('#ffd89a', { roughness: 0.5 }), corne = M('#fff2d0', { roughness: 0.3 });
  corps.add(mesh(CAP(0.32, 0.5), rouge, 0, 0, 0).rotateZ(Math.PI / 2 - 0.3));
  corps.add(mesh(S(0.26, 16), ventre, 0.05, -0.08, 0.16, 1.2, 0.8, 0.6));
  const tete = new THREE.Group(); tete.position.set(0.5, 0.32, 0); corps.add(tete);
  tete.add(mesh(S(0.3, 20), rouge)); tete.add(mesh(S(0.18, 14), rouge, 0.26, -0.06, 0, 1.3, 0.8, 0.9));
  for (const s of [-1, 1]) { const c = mesh(new THREE.ConeGeometry(0.06, 0.26, 6), corne, -0.08, 0.28, s * 0.14); c.rotation.z = 0.5; tete.add(c); }
  yeux(tete, 0.12, 0.08, 0.2, 0.09, '#ffb020');
  tete.rotation.y = -Math.PI / 2;
  const ailes = [];
  for (const s of [-1, 1]) {
    const f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(0.2, 0.7); f.quadraticCurveTo(0.35, 0.45, 0.6, 0.55); f.quadraticCurveTo(0.5, 0.25, 0.75, 0.15); f.quadraticCurveTo(0.4, 0.05, 0, 0);
    const a = mesh(new THREE.ShapeGeometry(f), M('#ff8a4a', { side: THREE.DoubleSide, roughness: 0.5, transparent: true, opacity: 0.92, emissive: '#c03010', emissiveIntensity: 0.25 }), -0.05, 0.15, s * 0.12);
    a.rotation.y = s * Math.PI / 2; const piv = new THREE.Group(); piv.add(a); corps.add(piv); ailes.push([piv, s]);
  }
  const queue = [];
  for (let i = 0; i < 5; i++) { const q = mesh(S(0.15 - i * 0.022, 10), rouge, -0.42 - i * 0.17, -0.05 - i * 0.03, 0); corps.add(q); queue.push(q); }
  const pointe = mesh(new THREE.ConeGeometry(0.09, 0.2, 4), corne, -1.3, -0.2, 0); pointe.rotation.z = Math.PI / 2; corps.add(pointe);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.userData = { corps, ailes, queue, tete };
  return g;
}

export class Dragon {
  constructor(niv, j) {
    this.niv = niv; this.j = j; this.mesh = creerDragon(); this.mesh.scale.setScalar(0.85); niv.scene.add(this.mesh);
    this.x = j.x; this.y = j.y + 2; this.t = 0; this.tir = 1; this.souffle = 0; this.recharge = 0; this.dir = 1;
  }
  visible(v) { this.mesh.visible = v; }
  souffler() { if (this.recharge > 0 || this.souffle > 0) return; this.souffle = 0.9; this.recharge = 1.6; this.niv.evts.push(['son', 'souffle']); this.touches = new Set(); }
  update(dt) {
    if (!this.mesh.visible) return;
    const j = this.j, n = this.niv; this.t += dt; this.recharge = Math.max(0, this.recharge - dt);
    this.dir = j.face;
    const cx = j.x - j.face * 1.1, cy = j.y + j.h + 0.8 + Math.sin(this.t * 3) * 0.2;
    this.x += (cx - this.x) * (1 - Math.exp(-dt * 6)); this.y += (cy - this.y) * (1 - Math.exp(-dt * 6));
    const u = this.mesh.userData;
    this.mesh.position.set(this.x, this.y, 0.4);
    this.mesh.rotation.y += ((this.dir > 0 ? 0 : Math.PI) - this.mesh.rotation.y) * (1 - Math.exp(-dt * 10));
    const bat = Math.sin(this.t * (this.souffle > 0 ? 22 : 12));
    u.ailes.forEach(([p, s]) => (p.rotation.x = s * (0.3 + bat * 0.7)));
    u.queue.forEach((q, i) => (q.position.y = -0.05 - i * 0.03 + Math.sin(this.t * 5 - i * 0.8) * 0.05 * i));
    u.corps.rotation.z = Math.sin(this.t * 2) * 0.08;
    const bx = this.x + this.dir * 0.55, by = this.y + 0.25;
    // Tir automatique sur l'ennemi le plus proche devant.
    this.tir -= dt;
    if (this.tir <= 0 && this.souffle <= 0) {
      let cible = null, best = 8;
      for (const e of n.entites) { if (!e.ennemi || e.mort || e.morte || e.gele > 0) continue; const d = Math.hypot(e.x - bx, e.y - by); if (d < best && Math.sign(e.x - bx) === this.dir) { best = d; cible = e; } }
      if (cible) { this.tir = 1.3; const dx = cible.x - bx; n.entites.push(new Projectile(n, bx, by, Math.sign(dx) * Math.min(11, Math.abs(dx) * 2 + 4), 4, 'feu', true)); n.evts.push(['son', 'feu']); }
      else this.tir = 0.3;
    }
    // Souffle de feu : un cône de flammes qui brûle tout.
    if (this.souffle > 0) {
      this.souffle -= dt;
      for (let i = 0; i < 4; i++) { const v = R(7, 12); n.particule(bx, by, R(-0.3, 0.3), this.dir * v, R(-1.2, 1.2) + R(-0.5, 0.5), ['#ffd84a', '#ff8a2a', '#ff4a1a', '#fff2b0'][i], R(0.35, 0.6), R(0.8, 1.6), -2, 3); }
      for (const e of n.entites) {
        if (!e.ennemi || e.mort || e.morte || this.touches.has(e)) continue;
        const dx = (e.x - bx) * this.dir, dy = e.y + 0.4 - by;
        if (dx > -0.3 && dx < 5.5 && Math.abs(dy) < 0.8 + dx * 0.35) { this.touches.add(e); if (e.boss) e.blesse(0.3); else e.frappe('feu', j); }
      }
      for (let d = 1; d < 6; d++) for (const oy of [-1, 0, 1]) n.bruler(Math.floor(bx + this.dir * d), Math.floor(by + oy * d * 0.3));
    }
  }
  retirer() { this.niv.scene.remove(this.mesh); }
}

// =====================================================================
// CŒUR-TONNERRE : la foudre tombe sur jusqu'à 5 ennemis à l'écran.
// =====================================================================
function ruban(points, larg) {
  const g = new THREE.BufferGeometry(), pos = [], idx = [];
  points.forEach((p, i) => {
    const q = points[Math.min(points.length - 1, i + 1)], o = points[Math.max(0, i - 1)];
    let nx = -(q.y - o.y), ny = q.x - o.x; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const w = larg * (0.6 + Math.random() * 0.6);
    pos.push(p.x + nx * w, p.y + ny * w, 0.3, p.x - nx * w, p.y - ny * w, 0.3);
    if (i < points.length - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  return g;
}
function zigzag(x0, y0, x1, y1, n = 14, ampl = 0.7) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const k = i / n; pts.push(new THREE.Vector2(x0 + (x1 - x0) * k + (i && i < n ? R(-ampl, ampl) : 0), y0 + (y1 - y0) * k)); }
  return pts;
}
export class Foudre {
  constructor(niv) {
    this.niv = niv; this.eclairs = []; this.recharge = 0; this.t = 0;
    this.lum = new THREE.PointLight('#bfe0ff', 0, 18, 1.4); niv.scene.add(this.lum);
  }
  frapper(j) {
    if (this.recharge > 0) return false;
    const n = this.niv; this.recharge = 2.4;
    const cibles = n.entites.filter((e) => e.ennemi && !e.mort && !e.morte && Math.abs(e.x - n.camPos.x) < 13).sort((a, b) => Math.abs(a.x - j.x) - Math.abs(b.x - j.x)).slice(0, 5);
    if (!cibles.length) cibles.push({ x: j.x + j.face * 3, y: j.y, fantome: true });
    cibles.forEach((c, i) => setTimeout(() => this.eclair(c), i * 90));
    n.evts.push(['son', 'tonnerre']); n.secousse = 0.35;
    return true;
  }
  eclair(c) {
    const n = this.niv; if (!c.fantome && (c.mort || c.morte)) return;
    const x = c.x, y = c.y + 0.5, haut = n.camPos.y + 9;
    const pts = zigzag(x + R(-2, 2), haut, x, y);
    const g = new THREE.Group();
    g.add(new THREE.Mesh(ruban(pts, 0.5), new THREE.MeshBasicMaterial({ color: '#5aa8ff', opacity: 0.35, ...ADD })));
    g.add(new THREE.Mesh(ruban(pts, 0.12), new THREE.MeshBasicMaterial({ color: '#ffffff', ...ADD })));
    // Une petite branche
    const k = Math.floor(pts.length * R(0.3, 0.6)), b = zigzag(pts[k].x, pts[k].y, pts[k].x + R(-2.5, 2.5), pts[k].y - R(1.5, 3), 6, 0.4);
    g.add(new THREE.Mesh(ruban(b, 0.08), new THREE.MeshBasicMaterial({ color: '#dfefff', ...ADD })));
    n.scene.add(g); this.eclairs.push({ g, t: 0 });
    this.lum.position.set(x, y + 2, 2); this.lum.intensity = 90;
    for (let i = 0; i < 14; i++) n.particule(x, y, R(-0.5, 0.5), R(-6, 6), R(1, 8), i % 2 ? '#bfe0ff' : '#ffffff', 0.5, 0.7, 14, 3);
    if (c.fantome) { const tx = Math.floor(x), ty = Math.floor(y - 0.6); if (n.get(tx, ty) === 3) n.casser(tx, ty); return; }
    if (c.boss) c.blesse(0.5); else c.frappe && c.frappe('etoile');
  }
  update(dt, j, actif) {
    this.t += dt; this.recharge = Math.max(0, this.recharge - dt);
    for (const e of this.eclairs) { e.t += dt; e.g.children.forEach((m) => (m.material.opacity = Math.max(0, (m === e.g.children[0] ? 0.35 : 1) * (1 - e.t / 0.35) * (Math.random() < 0.8 ? 1 : 0.3)))); if (e.t > 0.35) { this.niv.scene.remove(e.g); e.g.children.forEach((m) => m.geometry.dispose()); e.fini = true; } }
    this.eclairs = this.eclairs.filter((e) => !e.fini);
    this.lum.intensity *= Math.exp(-dt * 12);
    // Petits arcs électriques autour de Nilo
    if (actif && Math.random() < dt * 10) { const a = R(0, 6.28); this.niv.particule(j.x + Math.cos(a) * 0.5, j.y + j.h * 0.5 + Math.sin(a) * 0.6, 0.4, -Math.cos(a) * 2, -Math.sin(a) * 2, '#bfe0ff', 0.18, 0.5, 0, 3); }
  }
}

// =====================================================================
// GRAINE DU VIDE : un trou noir avance, s'arrête, aspire ennemis et graines, puis implose.
// =====================================================================
function disque() {
  const geo = new THREE.RingGeometry(0.55, 2.2, 64, 3), p = geo.attributes.position, c = new Float32Array(p.count * 3), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)), k = (r - 0.55) / 1.65; t.set('#d8b0ff').lerp(new THREE.Color('#8a3aff'), Math.min(1, k * 1.6)).lerp(new THREE.Color('#2fc4ff'), Math.max(0, k - 0.5)).multiplyScalar(0.75 * (1 - k * 0.85)); c.set([t.r, t.g, t.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, ...ADD }));
}
export class Vortex extends Ent {
  constructor(niv, j) {
    super(niv, j.x + j.face * 0.8, j.y + j.h * 0.6, 0.6, 0.6); this.vortex = true; this.ami = true; this.actif = true; this.t = 0; this.vx = j.face * 10; this.duree = 3;
    const g = new THREE.Group();
    this.coeur = mesh(new THREE.SphereGeometry(0.42, 24, 16), new THREE.MeshBasicMaterial({ color: '#05020a' })); g.add(this.coeur);
    this.lueur = mesh(new THREE.SphereGeometry(0.62, 24, 16), new THREE.MeshBasicMaterial({ color: '#5a2aaf', opacity: 0.35, ...ADD })); g.add(this.lueur);
    this.disque = disque(); this.disque.rotation.x = -1.15; g.add(this.disque);
    this.disque2 = disque(); this.disque2.scale.setScalar(0.7); this.disque2.rotation.x = -1.15; g.add(this.disque2);
    this.lum = new THREE.PointLight('#a06aff', 14, 9, 1.5); g.add(this.lum);
    this.ajouter(g); this.mesh.traverse((o) => (o.castShadow = false));
    niv.evts.push(['son', 'vortex']);
  }
  update(dt) {
    const n = this.niv; this.t += dt;
    this.vx *= Math.exp(-dt * 4); this.x += this.vx * dt;
    const forme = Math.min(1, this.t / 0.3) * (this.t > this.duree - 0.25 ? Math.max(0, (this.duree - this.t) / 0.25) : 1);
    this.mesh.scale.setScalar(0.2 + forme * (1 + Math.sin(this.t * 10) * 0.04));
    this.disque.rotation.z += dt * 6; this.disque2.rotation.z -= dt * 9; this.lueur.scale.setScalar(1 + Math.sin(this.t * 7) * 0.12);
    const cx = this.x, cy = this.y;
    // Spirale de particules aspirées
    for (let i = 0; i < 3; i++) { const a = R(0, 6.28), r = R(2.5, 4); n.particule(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.5, R(-0.5, 0.5), -Math.cos(a) * r * 2 - Math.sin(a) * 4, -Math.sin(a) * r + Math.cos(a) * 2, ['#b06aff', '#2fc4ff', '#d8b0ff'][i], 0.45, 0.45, 0, 1.2); }
    // Aspiration des ennemis et des graines
    for (const e of n.entites) {
      if (!e.ennemi || e.mort || e.morte) continue;
      const dx = cx - e.x, dy = cy - (e.y + 0.4), d = Math.hypot(dx, dy);
      if (e.boss) { if (d < 4 && !this.bossTouche) { this.bossTouche = true; e.blesse(0.5); } continue; }
      if (d < 5.5) { const f = (1 - d / 5.5) * 9 * dt; e.x += dx * f; e.y += dy * f; if (e.mesh) e.mesh.rotation.z += dt * 10; }
      if (d < 0.9) { e.frappe && e.frappe('etoile'); n.etincelles(e.x, e.y, '#b06aff', 6); }
    }
    for (let i = 0; i < n.instGraines.count; i++) {
      const g = n.posGraines[i]; if (!g.vis) continue;
      const d = Math.hypot(g.x - cx, g.y - cy);
      if (d < 6) { g.x += (cx - g.x) * 3 * dt; g.y += (cy - g.y) * 3 * dt; if (d < 0.6) { n.cacherGraine(i); n.evts.push(['graine', g.x, g.y]); } }
    }
    this.sync();
    if (this.t >= this.duree) this.imploser();
  }
  imploser() {
    const n = this.niv;
    for (let i = 0; i < 30; i++) { const a = R(0, 6.28), v = R(5, 12); n.particule(this.x, this.y, R(-0.5, 0.5), Math.cos(a) * v, Math.sin(a) * v, ['#b06aff', '#2fc4ff', '#ffffff'][i % 3], R(0.4, 0.8), R(0.8, 1.4), 0, 3); }
    for (const e of n.entites) if (e.ennemi && !e.boss && !e.mort && !e.morte && Math.hypot(e.x - this.x, e.y - this.y) < 3) e.frappe && e.frappe('etoile');
    n.secousse = 0.4; n.evts.push(['son', 'implosion']);
    this.retirer();
  }
  contact() {}
}
