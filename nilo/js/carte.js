// Carte du monde : une île-diorama en 3D par monde, avec son chemin de niveaux.
import { THREE, M, MS, mesh, S, TEX, texMat, ambiance, R, semer } from './gfx.js';
import * as MOD from './models.js';
import { MONDES, indexGlobal, idNiveau } from './levels.js';
import { POUVOIRS } from './config.js';
import { eauVivante, laveVivante, regleRim } from './shaders.js';
import { TEMPS } from './rendu.js';

const GRIS = MS('#6a6070', { roughness: 0.6, transparent: true, opacity: 0.6 });
const T_NOEUDS = [0.04, 0.21, 0.37, 0.53, 0.7, 0.93];
export const NOEUDS = [{ type: 'niveau', n: 0 }, { type: 'niveau', n: 1 }, { type: 'maison' }, { type: 'niveau', n: 2 }, { type: 'niveau', n: 3 }, { type: 'fort', n: 4 }];

export class Carte {
  constructor(rd, qualite) { this.rd = rd; this.qualite = qualite; this.scene = null; this.cam = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.5, 400); this.ray = new THREE.Raycaster(); }

  charger(m, save) {
    if (this.scene) this.liberer();
    this.m = m; this.save = save;
    const th = MONDES[m];
    semer(500 + m * 71);
    const sc = this.scene = new THREE.Scene();
    this.amb = ambiance(this.rd, sc, { ...th, brume: [45, 140] });
    this.amb.soleil.position.set(-10, 18, 10); this.amb.soleil.target.position.set(0, 0, 0);
    Object.assign(this.amb.soleil.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16 });

    // Île
    const forme = new THREE.Shape();
    for (let i = 0; i <= 72; i++) { const a = i / 72 * Math.PI * 2, r = 8 + Math.sin(a * 3 + m) * 0.9 + Math.cos(a * 5 + m * 2) * 0.5; forme[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * 1.4, Math.sin(a) * r * 0.85); }
    const geo = new THREE.ExtrudeGeometry(forme, { depth: 2.6, bevelThickness: 0.4, bevelSize: 0.4, bevelSegments: 3, curveSegments: 72 });
    geo.rotateX(Math.PI / 2);
    const dessus = th.theme === 'usine' ? texMat(TEX.metal(), 0.25, { roughness: 0.5, metalness: 0.4 }) : texMat(TEX.herbe(th.herbe), 0.12, { roughness: 0.85 });
    const flanc = texMat(TEX.terre(...th.terre), 0.3, { roughness: 0.95 });
    const ile = new THREE.Mesh(geo, [dessus, flanc]); ile.receiveShadow = true; ile.castShadow = true; sc.add(ile);

    // Mer, nuages, lave selon le monde
    const merCoul = { prairie: '#2e9fd0', dunes: '#3aa9c9', lagon: '#22b2d8', foret: '#2f8fa0', neige: '#9fd0e8', ciel: '#ffe6cc', usine: '#ff6a1a' }[th.theme];
    regleRim('#fff2d8', 0.45);
    const mer = mesh(new THREE.PlaneGeometry(300, 300, 150, 150), th.theme === 'usine' ? laveVivante(MS(merCoul, { emissive: '#ff4a00', emissiveIntensity: 1.2 })) : eauVivante(M(merCoul, { roughness: 0.06, metalness: 0.1, clearcoat: 1 }), 0.14), 0, th.theme === 'ciel' ? -6 : -1.4, 0);
    mer.rotation.x = -Math.PI / 2; sc.add(mer); this.mer = mer;
    if (th.theme === 'ciel') for (let i = 0; i < 14; i++) { const n = MOD.nuage(); n.position.set(R(-30, 30), R(-4, -1), R(-25, 15)); n.scale.setScalar(R(1.5, 3)); sc.add(n); }

    // Chemin
    const pts = [];
    for (let i = 0; i < 7; i++) { const t = i / 6; pts.push(new THREE.Vector3(-10 + t * 20.5, 0, Math.sin(t * Math.PI * 2 + m) * 3 + (i % 2 ? 1 : -1) * 0.6)); }
    this.chemin = new THREE.CatmullRomCurve3(pts);
    const pierre = M(th.theme === 'neige' ? '#a8c0d8' : '#f1e4c8', { roughness: 0.6 });
    const gp = new THREE.CylinderGeometry(0.18, 0.2, 0.08, 10);
    for (let i = 0; i <= 90; i++) { const p = this.chemin.getPoint(i / 90); const s = mesh(gp, pierre, p.x, 0.43, p.z); s.receiveShadow = true; sc.add(s); }

    // Nœuds
    this.objNoeuds = [];
    NOEUDS.forEach((nd, i) => {
      const p = this.chemin.getPoint(T_NOEUDS[i]);
      const g = new THREE.Group(); g.position.set(p.x, 0.4, p.z); sc.add(g);
      const etat = this.etatNoeud(i);
      if (nd.type === 'fort') {
        const f = this.forteresse(m); f.position.set(0, 0, -1.6); g.add(f);
      } else if (nd.type === 'maison') {
        const c = MOD.champi(1.1, '#F2913D'); c.scale.setScalar(0.65); c.position.set(0, 0, -1.1); g.add(c);
        g.add(mesh(new THREE.BoxGeometry(0.3, 0.45, 0.05), MS('#5a3a24'), 0, 0.22, -0.55));
      }
      const pad = mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.28, 32), M('#fff', { roughness: 0.3, clearcoat: 1 }), 0, 0.14, 0);
      pad.userData.noeud = i; g.add(pad);
      const drops = [];
      if (nd.type === 'niveau' || nd.type === 'fort') for (let k = 0; k < 3; k++) { const d = MOD.creerGoutte(0.35); d.position.set((k - 1) * 0.42, 1.0, 0.5); g.add(d); drops.push(d); }
      this.objNoeuds.push({ g, pad, drops, etat, nd });
    });
    this.colorerNoeuds();

    // Décor
    const deco = th.deco;
    for (let i = 0; i < 34; i++) {
      const a = R(0, Math.PI * 2), r = Math.sqrt(R(0.15, 1)) * 7.6, x = Math.cos(a) * r * 1.35, z = Math.sin(a) * r * 0.8;
      if (this.distChemin(x, z) < 1.6) continue;
      const t = deco[i % deco.length];
      let o;
      if (t === 'arbre') o = MOD.arbre(R(1, 1.6), th.feuilles[i % th.feuilles.length]);
      else if (t === 'champi') o = MOD.champi(R(1, 1.8), ['#F2913D', '#c93f6b', '#e06a50'][i % 3]);
      else if (t === 'cactus') o = MOD.cactus(R(0.8, 1.4));
      else if (t === 'palmier') o = MOD.palmier(R(2, 2.8));
      else if (t === 'corail') o = MOD.corail(R(1, 1.6));
      else if (t === 'sapin') o = MOD.sapin(R(1.8, 2.6));
      else if (t === 'ruche') { o = MOD.ruche(); o.scale.setScalar(0.6); }
      else if (t === 'cheminee') o = MOD.cheminee(R(2, 3.5));
      else if (t === 'engrenage') { o = MOD.engrenage(0.7); o.position.y = 1; o.userData.tourne = 0.5; }
      else o = MOD.nuage();
      const h = new THREE.Group(); h.add(o); h.position.set(x, 0.4, z); h.scale.setScalar(0.55); h.rotation.y = R(0, 6); sc.add(h);
    }
    // Herbe
    if (th.theme !== 'usine') {
      const n = this.qualite === 'basse' ? 800 : 2600, gg = new THREE.ConeGeometry(0.03, 0.26, 3); gg.translate(0, 0.13, 0);
      const im = new THREE.InstancedMesh(gg, M('#ffffff', { roughness: 0.8 }), n), d = new THREE.Object3D(), c = new THREE.Color(), hsl = {};
      new THREE.Color(th.herbe[0]).getHSL(hsl);
      for (let i = 0; i < n; i++) {
        const a = R(0, 6.28), r = Math.sqrt(R(0, 1)) * 7.4; d.position.set(Math.cos(a) * r * 1.35, 0.4, Math.sin(a) * r * 0.8);
        d.rotation.set(R(-0.3, 0.3), R(0, 6), R(-0.3, 0.3)); d.scale.setScalar(R(0.6, 1.3)); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
        im.setColorAt(i, c.setHSL(hsl.h + R(-0.03, 0.03), hsl.s, Math.min(0.9, hsl.l * R(0.75, 1.05))));
      }
      sc.add(im);
    }
    sc.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o !== mer) { o.castShadow = true; o.receiveShadow = true; } });

    // Nilo
    this.nilo = MOD.creerNilo(); this.nilo.scale.setScalar(0.42); sc.add(this.nilo);
    if (save.pouvoir && POUVOIRS[save.pouvoir]) MOD.habillerNilo(this.nilo, save.pouvoir, POUVOIRS[save.pouvoir].veste);
    this.idx = Math.min(save.monde === m ? save.noeud : 0, NOEUDS.length - 1);
    this.tCourant = T_NOEUDS[this.idx]; this.tCible = this.tCourant; this.marche = false;
    this.placerNilo();
    this.camCible = new THREE.Vector3(); this.majCam(1, true);
  }

  distChemin(x, z) { let d = 99; for (let i = 0; i <= 40; i++) { const p = this.chemin.getPoint(i / 40); d = Math.min(d, Math.hypot(p.x - x, p.z - z)); } return d; }

  forteresse(m) {
    const g = new THREE.Group(), pi = texMat(TEX.pierre(m === 6 ? '#7a6a72' : '#b9b1aa'), 1, { roughness: 0.85 }), toit = M(m === 6 ? '#9a3a2a' : '#F2913D', { roughness: 0.35, clearcoat: 0.7 });
    g.add(mesh(new THREE.BoxGeometry(2.2, 1.9, 1.6), pi, 0, 0.95, 0));
    for (const x of [-1.25, 1.25]) { g.add(mesh(new THREE.CylinderGeometry(0.5, 0.55, 2.9, 16), pi, x, 1.45, 0)); g.add(mesh(new THREE.ConeGeometry(0.7, 1.2, 16), toit, x, 3.5, 0)); }
    g.add(mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.1, 16, 1, false, 0, Math.PI), MS('#2a2030'), 0, 0.4, 0.81).rotateX(Math.PI / 2));
    const dr = mesh(new THREE.PlaneGeometry(0.7, 0.45), M('#9a9aa6', { side: THREE.DoubleSide }), 0.35, 3.0, 0); g.add(dr); g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), MS('#3a2e45'), 0, 2.6, 0));
    g.userData.drapeau = dr;
    return g;
  }

  etatNoeud(i) {
    const nd = NOEUDS[i], s = this.save, m = this.m;
    if (nd.type === 'maison') { const n1 = s.niveaux[idNiveau(m, 1)]; return n1 && n1.fini ? (s.maisons[m] ? 'fini' : 'ouvert') : 'ferme'; }
    const id = idNiveau(m, nd.n), r = s.niveaux[id];
    if (r && r.fini) return 'fini';
    return indexGlobal(m, nd.n) < s.debloque ? 'ouvert' : 'ferme';
  }
  colorerNoeuds() {
    this.objNoeuds.forEach((o, i) => {
      o.etat = this.etatNoeud(i);
      o.pad.material = M(o.etat === 'fini' ? '#3f9a4a' : o.etat === 'ouvert' ? '#F2913D' : '#8a8090', { roughness: 0.3, clearcoat: 1 });
      const r = o.nd.type !== 'maison' ? this.save.niveaux[idNiveau(this.m, o.nd.n)] : null;
      o.drops.forEach((d, k) => { const pris = r && r.gouttes && r.gouttes[k]; if (!d.userData.m0) d.userData.m0 = d.material; d.material = pris ? d.userData.m0 : GRIS; d.visible = o.etat !== 'ferme'; });
    });
  }

  peutAller(i) {
    if (i < 0 || i >= NOEUDS.length) return false;
    if (i < this.idx) return true;
    for (let k = this.idx; k < i; k++) { const e = this.etatNoeud(k); if (NOEUDS[k].type === 'maison') { if (e === 'ferme') return false; } else if (e !== 'fini') return false; }
    return this.etatNoeud(i) !== 'ferme';
  }

  aller(i) {
    if (this.marche || !this.peutAller(i)) return false;
    this.cibleIdx = i; this.tCible = T_NOEUDS[i]; this.marche = true; return true;
  }

  noeudCourant() { return NOEUDS[this.idx]; }

  clic(nx, ny) {
    this.ray.setFromCamera(new THREE.Vector2(nx, ny), this.cam);
    const hits = this.ray.intersectObjects(this.objNoeuds.map((o) => o.pad));
    if (hits.length) return hits[0].object.userData.noeud;
    return -1;
  }

  placerNilo() {
    const p = this.chemin.getPoint(this.tCourant);
    this.nilo.position.set(p.x, 0.55, p.z);
  }

  update(dt, titre) {
    this.t = (this.t || 0) + dt;
    let mode = 'repos';
    if (this.marche) {
      const s = Math.sign(this.tCible - this.tCourant), v = 0.16 * dt;
      const avant = this.chemin.getPoint(this.tCourant);
      this.tCourant += s * v;
      if ((s > 0 && this.tCourant >= this.tCible) || (s < 0 && this.tCourant <= this.tCible) || s === 0) { this.tCourant = this.tCible; this.marche = false; this.idx = this.cibleIdx; this.arrive = true; }
      const apres = this.chemin.getPoint(this.tCourant);
      const ang = Math.atan2(apres.x - avant.x, apres.z - avant.z);
      this.nilo.rotation.y = ang;
      mode = 'marche';
    } else {
      this.nilo.rotation.y = THREE.MathUtils.lerp(this.nilo.rotation.y, 0.2, 0.1);
    }
    this.placerNilo();
    MOD.animerNilo(this.nilo, { mode, vx: 4 }, dt);
    this.objNoeuds.forEach((o, i) => {
      o.drops.forEach((d, k) => { d.rotation.y = this.t * 1.5 + k; d.position.y = 1.0 + Math.sin(this.t * 2 + k) * 0.06; });
      o.pad.position.y = 0.14 + (i === this.idx && !this.marche ? Math.sin(this.t * 4) * 0.03 : 0);
      if (o.g.children[0].userData.drapeau) o.g.children[0].userData.drapeau.rotation.y = Math.sin(this.t * 3) * 0.3;
    });
    TEMPS.value = this.t;
    if (this.mer.material.emissive && this.mer.material.emissiveIntensity) this.mer.material.emissiveIntensity = 1.1 + Math.sin(this.t) * 0.2;
    this.majCam(dt, false, titre);
  }

  majCam(dt, instant, titre) {
    const p = this.nilo.position;
    if (titre) {
      const a = (this.t || 0) * 0.06;
      this.cam.position.set(Math.sin(a) * 22, 11, Math.cos(a) * 22); this.cam.lookAt(0, 0, 0);
    } else {
      this.camCible.set(THREE.MathUtils.clamp(p.x * 0.6, -4, 4), 13, 16 + p.z * 0.3);
      if (instant) this.cam.position.copy(this.camCible); else this.cam.position.lerp(this.camCible, 1 - Math.exp(-dt * 3));
      this.cam.lookAt(this.cam.position.x, 0, this.cam.position.z - 15.2);
    }
  }

  liberer() {
    this.scene.traverse((o) => { if (o.geometry && !o.geometry.userData.partage && !o.isInstancedMesh) o.geometry.dispose(); });
    if (this.scene.environment) this.scene.environment.dispose();
    this.scene = null;
  }
}
