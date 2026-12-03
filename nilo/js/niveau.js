// Un niveau en cours : grille de collision, décor 3D (2.5D), blocs, caméra, particules.
import { THREE, M, MS, mesh, S, TEX, texMat, rbox, ambiance, R, semer } from './gfx.js';
import * as MOD from './models.js';
import { HAUTEUR, FORTERESSE } from './levels.js';
import { RIM, regleRim, eauVivante, laveVivante, OmbresContact } from './shaders.js';
import { TEMPS, onduler, fusionner, Particules, heureDuNiveau, appliquerHeure, Ambiance, premierPlan } from './rendu.js';

export const C = { VIDE: 0, SOL: 1, DUR: 2, BRIQUE: 3, BLOC: 4, VIDEBLOC: 5, FISSURE: 6, TUYAU: 7, SEMI: 8, PICS: 9, RONCES: 10, CACHE: 11, GLACE: 12, CANON: 13 };
const SOLIDES = new Set([C.SOL, C.DUR, C.BRIQUE, C.BLOC, C.VIDEBLOC, C.FISSURE, C.TUYAU, C.PICS, C.GLACE, C.CANON]);
const DIST = 15;
const haut = (p) => (p.surface !== undefined ? p.surface : p.y);

export class Niveau {
  constructor(data, rd, qualite) {
    this.data = data; this.rd = rd; this.qualite = qualite;
    this.W = data.total; this.H = HAUTEUR;
    this.cases = new Uint8Array(this.W * this.H);
    this.contenu = new Map();
    this.graines = new Map();     // clé -> index d'instance
    this.gouttes = [];
    this.entites = [];
    this.plateformes = [];
    this.anims = [];
    this.fx = [];
    this.evts = [];
    this.temps = 0;
    this.th = data.fort ? { ...data.monde, ...FORTERESSE, theme: 'forteresse' } : data.monde;
    if (data.eau) this.th = { ...this.th, ciel: ['#1f7fb0', '#5fc0d8'], brume: [24, 75], soleil: '#bff0ff', lumiere: 2.1 };
    this.heure = heureDuNiveau(data); this.nuit = this.heure === 'nuit';
    this.th = appliquerHeure(this.th, this.heure);
    this.scene = new THREE.Scene();
    this.amb = ambiance(rd, this.scene, this.th);
    if (qualite !== 'haute') this.amb.soleil.shadow.mapSize.set(1024, 1024);
    Object.assign(this.amb.soleil.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10 }); this.amb.soleil.shadow.camera.updateProjectionMatrix();
    MOD.matGraine.emissiveIntensity = this.nuit ? 1.1 : 0.35;
    MOD.MAT.blocGoutte.emissive.set(this.nuit ? '#ff7a2a' : '#000000'); MOD.MAT.blocGoutte.emissiveIntensity = this.nuit ? 0.35 : 0;
    this.cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.5, 400);
    this.camPos = new THREE.Vector3(8, 6, 19);
    semer(7 + data.m * 13 + data.n * 3);
    this.lireGrille();
    this.construireDecor();
    this.construireBlocs();
    this.construireFond();
    this.creerParticules();
    this.premierPlan = premierPlan(this, this.th);
    this.ambiance = new Ambiance(this, this.th.theme, this.nuit);
    this.ombresContact = new OmbresContact(this.scene);
    // Lumière de contour accordée au ciel du niveau.
    if (this.nuit) regleRim('#9fb8ff', 0.75); else if (this.heure === 'couchant') regleRim('#ffb070', 0.7);
    else if (data.eau) regleRim('#9fe8ff', 0.6); else if (data.fort) regleRim('#ff9a5a', 0.6); else regleRim('#fff2d8', 0.45);
  }

  // Hauteur du sol sous un point (pour les ombres de contact).
  solSous(x, y) {
    const tx = Math.floor(x);
    for (let ty = Math.floor(y + 0.2); ty >= Math.max(0, Math.floor(y) - 9); ty--) { const v = this.get(tx, ty); if (SOLIDES.has(v) || v === C.SEMI) return ty + 1; }
    return null;
  }

  // ------------------------------------------------------------------
  // Grille
  // ------------------------------------------------------------------
  i(x, y) { return y * this.W + x; }
  get(x, y) { x = Math.floor(x); y = Math.floor(y); if (x < 0) return C.DUR; if (y < 0 || y >= this.H || x >= this.W) return C.VIDE; return this.cases[y * this.W + x]; }
  set(x, y, v) { if (x >= 0 && y >= 0 && x < this.W && y < this.H) this.cases[y * this.W + x] = v; }
  solide(x, y) { return SOLIDES.has(this.get(x, y)); }

  lireGrille() {
    const g = this.data.grille, spawn = [];
    this.tuyaux = []; this.arene = null;
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
      const c = g[y][x];
      const k = x + ',' + y;
      switch (c) {
        case '#': this.set(x, y, C.SOL); break;
        case 'X': case 'f': this.set(x, y, C.DUR); if (c === 'f') spawn.push(['f', x, y]); break;
        case 'B': this.set(x, y, C.BRIQUE); break;
        case 'Q': this.set(x, y, C.BLOC); this.contenu.set(k, 'graine'); break;
        case 'P': this.set(x, y, C.BLOC); this.contenu.set(k, 'pouvoir'); break;
        case 'L': this.set(x, y, C.BLOC); this.contenu.set(k, 'vie'); break;
        case '!': this.set(x, y, C.BLOC); this.contenu.set(k, 'etoile'); break;
        case 'A': this.set(x, y, C.BLOC); this.contenu.set(k, 'comete'); break;
        case 'H': this.set(x, y, C.CACHE); this.contenu.set(k, 'vie'); break;
        case 'K': this.set(x, y, C.FISSURE); break;
        case '=': this.set(x, y, C.SEMI); break;
        case '^': this.set(x, y, C.PICS); break;
        case 'R': this.set(x, y, C.RONCES); break;
        case 'c': this.set(x, y, C.CANON); spawn.push(['c', x, y]); break;
        case 'o': this.graines.set(k, -1); break;
        case '*': this.gouttes.push({ x: x + 0.5, y: y + 0.2, i: this.gouttes.length, prise: false }); break;
        case 'T': case 'U': case 'Y': case 'u': this.tuyaux.push({ x, y, type: c }); break;
        case 'C': spawn.push(['C', x, y]); break;
        case 'E': this.finX = x; spawn.push(['E', x, y]); break;
        case 'Z': spawn.push(['Z', x, y]); this.arene = { x0: x - 21, x1: x + 9, boss: null, fermee: false }; break;
        case '.': break;
        default: spawn.push([c, x, y]);
      }
    }
    for (const t of this.tuyaux) {
      let y = t.y; while (y >= 0 && !this.solide(t.x, y - 1) && y > 0) y--;
      t.bas = y; t.haut = t.y + 1;
      for (let yy = y; yy <= t.y; yy++) { this.set(t.x, yy, C.TUYAU); this.set(t.x + 1, yy, C.TUYAU); }
      if (t.type === 'Y') spawn.push(['p', t.x, t.y]);
    }
    this.aFaire = spawn;
    if (this.finX == null) this.finX = this.W - 5;
    this.largeurJeu = this.data.largeur;
  }

  // ------------------------------------------------------------------
  // Décor jouable
  // ------------------------------------------------------------------
  construireDecor() {
    const th = this.th, sc = this.scene, d = new THREE.Object3D();
    const herbe = TEX.herbe(th.herbe);
    const matHaut = th.theme === 'usine' || th.theme === 'forteresse'
      ? texMat(TEX.metal(), 1, { roughness: 0.45, metalness: 0.4, color: new THREE.Color(th.herbe[0]).lerp(new THREE.Color('#ffffff'), 0.4) })
      : texMat(herbe, 1, { roughness: 0.85 });
    if (th.theme === 'forteresse') { matHaut.map = TEX.pierre('#8f8a96'); matHaut.bumpMap = matHaut.map; }
    const terreT = th.theme === 'forteresse' ? TEX.pierre('#6a6570') : th.theme === 'usine' ? TEX.metal() : TEX.terre(...th.terre);
    const matTerre = texMat(terreT, 1, { roughness: 0.95 });
    let nSol = 0, nHaut = 0, nDur = 0;
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
      const v = this.get(x, y);
      if (v === C.SOL) { nSol++; if (this.get(x, y + 1) !== C.SOL) nHaut++; }
      if (v === C.DUR || v === C.FISSURE) nDur++;
    }
    const sol = new THREE.InstancedMesh(MOD.GEO.dalle, matTerre, Math.max(1, nSol));
    const haut = new THREE.InstancedMesh(MOD.GEO.plaque, matHaut, Math.max(1, nHaut));
    const durMat = texMat(th.theme === 'usine' ? TEX.metal() : TEX.pierre(th.theme === 'neige' ? '#c8d8e8' : '#b9b1aa'), 1, { roughness: 0.8 });
    const dur = new THREE.InstancedMesh(MOD.GEO.cube, durMat, Math.max(1, nDur));
    let a = 0, b = 0, c = 0;
    this.hauts = [];
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
      const v = this.get(x, y);
      if (v === C.SOL) {
        d.position.set(x + 0.5, y + 0.5, 0); d.scale.set(1, 1, 1); d.updateMatrix(); sol.setMatrixAt(a++, d.matrix);
        if (this.get(x, y + 1) !== C.SOL) { d.position.set(x + 0.5, y + 0.86, 0); d.updateMatrix(); haut.setMatrixAt(b++, d.matrix); this.hauts.push([x, y + 1]); }
      } else if (v === C.DUR || v === C.FISSURE) {
        if (v === C.FISSURE) continue;
        d.position.set(x + 0.5, y + 0.5, 0); d.updateMatrix(); dur.setMatrixAt(c++, d.matrix);
      }
    }
    sol.count = a; haut.count = b; dur.count = c;
    sol.receiveShadow = haut.receiveShadow = dur.receiveShadow = true; haut.castShadow = dur.castShadow = true;
    sc.add(sol, haut, dur);

    // Brins d'herbe, fleurs ou cristaux sur le dessus du sol.
    const touffes = th.theme === 'usine' || th.theme === 'forteresse' ? 0 : Math.min(this.qualite === 'basse' ? 1500 : 6000, this.hauts.length * (this.qualite === 'basse' ? 8 : 22));
    if (touffes) {
      const geo = new THREE.ConeGeometry(0.035, 0.3, 3); geo.translate(0, 0.15, 0);
      const im = new THREE.InstancedMesh(geo, onduler(M('#ffffff', { roughness: 0.8 }), 0.09, true), touffes), col = new THREE.Color(), base = new THREE.Color(th.herbe[0]);
      const hsl = {}; base.getHSL(hsl);
      for (let i = 0; i < touffes; i++) {
        const [x, y] = this.hauts[Math.floor(R(0, this.hauts.length))];
        d.position.set(x + R(0, 1), y, R(-1.45, 1.5)); d.rotation.set(R(-0.3, 0.3), R(0, 6), R(-0.3, 0.3)); d.scale.setScalar(R(0.6, 1.4)); d.updateMatrix();
        im.setMatrixAt(i, d.matrix); im.setColorAt(i, col.setHSL(hsl.h + R(-0.03, 0.03), hsl.s * R(0.8, 1.1), Math.min(0.85, hsl.l * R(0.7, 1.05))));
      }
      im.receiveShadow = true; sc.add(im);
      d.rotation.set(0, 0, 0);
    }

    // Plates-formes traversables, pics, ronces, tuyaux, murs fissurés.
    this.objRonces = new Map(); this.objFissures = new Map();
    const statique = new THREE.Group(); sc.add(statique);
    const semiMat = th.theme === 'ciel' ? M('#ffffff', { roughness: 0.9, emissive: '#ffffff', emissiveIntensity: 0.15 })
      : th.theme === 'foret' ? M('#c93f6b', { roughness: 0.35, clearcoat: 0.6 }) : M('#c9a05a', { roughness: 0.5, clearcoat: 0.4 });
    const semiGeo = th.theme === 'ciel' ? new THREE.SphereGeometry(0.62, 14, 10) : rbox(1, 0.34, 1.8, 0.12);
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
      const v = this.get(x, y);
      if (v === C.SEMI) { const m = mesh(semiGeo, semiMat, x + 0.5, y + 0.82, 0); if (th.theme === 'ciel') m.scale.set(0.95, 0.4, 1.4); m.castShadow = m.receiveShadow = true; statique.add(m); }
      if (v === C.PICS) { const p = MOD.creerPics(1); p.position.set(x, y, 0); statique.add(p); }
      if (v === C.RONCES) { const r = MOD.creerRonces(1); r.position.set(x, y, 0); sc.add(r); this.objRonces.set(x + ',' + y, r); }
      if (v === C.FISSURE) {
        const f = new THREE.Group(); f.position.set(x + 0.5, y + 0.5, 0);
        f.add(mesh(MOD.GEO.cube, durMat));
        const fis = M('#2a2030'); for (let k = 0; k < 3; k++) { const l = mesh(new THREE.BoxGeometry(0.06, R(0.4, 0.7), 0.05), fis, R(-0.25, 0.25), R(-0.15, 0.15), 0.51); l.rotation.z = R(-0.8, 0.8); f.add(l); }
        sc.add(f); this.objFissures.set(x + ',' + y, f);
      }
    }
    for (const t of this.tuyaux) {
      const g = MOD.creerTuyau(t.haut - t.bas, this.th.theme); g.position.set(t.x, t.bas, 0); statique.add(g);
    }
    this.statique = fusionner(statique, sc, { ombre: this.qualite !== 'basse', recoit: true });

    // Graines (instanciées).
    this.instGraines = new THREE.InstancedMesh(MOD.geoGraine, MOD.matGraine, Math.max(1, this.graines.size + 60));
    this.instGraines.count = 0;
    for (const k of this.graines.keys()) { const [x, y] = k.split(',').map(Number); this.graines.set(k, this.ajouterGraineInst(x + 0.5, y + 0.5)); }
    this.instGraines.castShadow = true;
    sc.add(this.instGraines);

    // Gouttes.
    for (const g of this.gouttes) { g.mesh = MOD.creerGoutte(1); g.mesh.position.set(g.x, g.y + 0.4, 0); sc.add(g.mesh); }

    // Eau, lave ou vide sous le niveau.
    if (th.theme === 'forteresse' || th.theme === 'usine') {
      const lave = mesh(new THREE.PlaneGeometry(this.W + 40, 4, 1, 1), laveVivante(MS('#ff6a1a', { emissive: '#ff4a00', emissiveIntensity: 1.6, roughness: 0.55 })), this.W / 2, 0.55, 0);
      lave.rotation.x = -Math.PI / 2; lave.scale.y = 1; sc.add(lave); this.lave = lave;
      const lum = new THREE.PointLight('#ff7a2a', 0, 12); sc.add(lum); this.lumLave = lum;
    } else if (th.theme === 'lagon' || th.theme === 'ciel') {
      const eau = mesh(new THREE.PlaneGeometry(this.W + 200, 160, Math.ceil((this.W + 200) / 2), 60), eauVivante(M(th.theme === 'ciel' ? '#ffe8d0' : '#2e9fd0', { roughness: 0.06, metalness: 0.1, clearcoat: 1, transparent: th.theme === 'ciel', opacity: 0.8 }), th.theme === 'ciel' ? 0.3 : 0.12), this.W / 2, th.theme === 'ciel' ? -3 : 0.4, -60);
      eau.rotation.x = -Math.PI / 2; sc.add(eau);
    }
    if (this.data.eau) {
      const surf = mesh(new THREE.PlaneGeometry(this.W + 200, 120, Math.ceil((this.W + 200) / 2), 40), eauVivante(M('#8fe0ff', { roughness: 0.05, transparent: true, opacity: 0.35, side: THREE.DoubleSide }), 0.25), this.W / 2, this.H + 1.5, -40);
      surf.rotation.x = Math.PI / 2; sc.add(surf);
    }
  }

  ajouterGraineInst(x, y) {
    const im = this.instGraines, i = im.count++;
    const d = new THREE.Object3D(); d.position.set(x, y, 0); d.scale.set(0.75, 1, 0.3); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
    im.instanceMatrix.needsUpdate = true;
    if (!this.posGraines) this.posGraines = [];
    this.posGraines[i] = { x, y, vis: true };
    return i;
  }
  cacherGraine(i) { if (this.posGraines[i]) this.posGraines[i].vis = false; }

  construireBlocs() {
    const sc = this.scene, d = new THREE.Object3D();
    let nb = 0; for (let k = 0; k < this.cases.length; k++) if (this.cases[k] === C.BRIQUE) nb++;
    this.instBriques = new THREE.InstancedMesh(MOD.GEO.bloc, texMat(TEX.brique(), 1, { roughness: 0.75, bumpScale: 3 }), Math.max(1, nb));
    this.idxBrique = new Map();
    let i = 0;
    this.blocs = new Map();
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
      const v = this.get(x, y);
      if (v === C.BRIQUE) { d.position.set(x + 0.5, y + 0.5, 0); d.updateMatrix(); this.instBriques.setMatrixAt(i, d.matrix); this.idxBrique.set(x + ',' + y, i++); }
      if (v === C.BLOC) { const b = MOD.creerBlocGoutte(); b.position.set(x + 0.5, y + 0.5, 0); b.children[0].castShadow = b.children[0].receiveShadow = true; sc.add(b); this.blocs.set(x + ',' + y, b); }
    }
    this.instBriques.count = i; this.instBriques.castShadow = this.instBriques.receiveShadow = true;
    sc.add(this.instBriques);
  }

  // ------------------------------------------------------------------
  // Arrière-plan en profondeur : la perspective donne la parallaxe naturelle.
  // ------------------------------------------------------------------
  construireFond() {
    const th = this.th, sc = this.scene, W = this.W, fonds = new THREE.Group();
    fonds.userData.fond = true;
    const types = th.deco, feuilles = th.feuilles;
    const faire = (t, h) => {
      switch (t) {
        case 'arbre': return MOD.arbre(h, feuilles[Math.floor(R(0, feuilles.length))]);
        case 'champi': return MOD.champi(h * 1.2, ['#F2913D', '#c93f6b', '#e06a50', '#d8a03a'][Math.floor(R(0, 4))]);
        case 'cactus': return MOD.cactus(h * 0.8);
        case 'palmier': return MOD.palmier(h * 1.3);
        case 'corail': return MOD.corail(h * 0.6);
        case 'sapin': return MOD.sapin(h * 1.4);
        case 'ruche': { const r = MOD.ruche(); r.position.y = h; return r; }
        case 'nuage': { const n = MOD.nuage(); n.position.y = h * 0.5; return n; }
        case 'cheminee': return MOD.cheminee(h * 2.2);
        case 'engrenage': { const e = MOD.engrenage(h * 0.5); e.position.y = h; e.userData.tourne = R(-0.6, 0.6); return e; }
        case 'colonne': return MOD.colonne(h * 2.5);
        default: return MOD.arbre(h, '#4f9e45');
      }
    };
    const n1 = Math.floor(W / (this.qualite === 'basse' ? 4 : 2.4));
    for (let i = 0; i < n1; i++) {
      const z = R(-5, -16), o = faire(types[i % types.length], R(2.2, 4.2));
      const g = new THREE.Group(); g.add(o); g.position.set(R(-10, W + 10), R(-0.6, 0.4), z); g.rotation.y = R(-0.5, 0.5);
      if (this.data.eau && types[i % types.length] !== 'corail') { g.position.y -= 0.5; }
      fonds.add(g);
    }
    if (th.theme === 'forteresse') {
      for (let i = 0; i < W / 8; i++) {
        const tor = new THREE.Group(); tor.position.set(i * 8 + R(-2, 2), 6, -6);
        tor.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.8, 6), MS('#5a4030')));
        tor.add(mesh(S(0.2, 8), MS('#ffb040', { emissive: '#ff8020', emissiveIntensity: 3 }), 0, 0.55, 0));
        const l = new THREE.PointLight('#ff9a40', 4, 9); l.position.y = 0.8; tor.add(l); fonds.add(tor);
        if (i > 8) l.visible = false;
      }
      const mur = mesh(new THREE.PlaneGeometry(W + 80, 30), texMat(TEX.pierre('#5a5560'), 1, { roughness: 1 }), W / 2, 10, -9);
      mur.material.map.repeat.set((W + 80) / 4, 30 / 4); fonds.add(mur);
    }
    // Collines et montagnes lointaines.
    for (let i = 0; i < W / 14 + 4; i++) { const c = MOD.colline(R(7, 13), th.colline); c.position.set(R(-30, W + 30), -5, R(-26, -48)); fonds.add(c); }
    for (let i = 0; i < W / 22 + 4; i++) { const m = MOD.montagne(R(12, 20), R(16, 28), th.montagne, th.theme !== 'dunes' && th.theme !== 'usine'); m.position.set(R(-60, W + 60), -2, R(-80, -110)); fonds.add(m); }
    if (th.theme !== 'forteresse' && !this.data.eau) for (let i = 0; i < W / 18 + 3; i++) { const n = MOD.nuage(); n.position.set(R(-20, W + 20), R(11, 17), R(-25, -45)); n.userData.vent = R(0.2, 0.6); fonds.add(n); }
    // Les nuages, engrenages et torches bougent : ils restent à part. Tout le reste est fusionné.
    fonds.children.forEach((o) => { const c = o.children[0] || o; if (o.userData.vent || (c.userData && c.userData.tourne) || o.children.some((k) => k.isLight)) o.userData.anime = true; });
    fonds.traverse((o) => { if (o.isMesh && o.material.userData && o.material.userData.feuille) onduler(o.material, 0.06, false, 1.2); });
    sc.add(fonds); this.fonds = fonds;
    this.fondFusionne = fusionner(fonds, sc, { troncon: 60 });
  }

  // ------------------------------------------------------------------
  // Particules (pool) : éclats, poussière, étincelles, bulles.
  // ------------------------------------------------------------------
  creerParticules() { this.parts = new Particules(this.scene, this.qualite === 'basse' ? 140 : 240); }
  particule(x, y, z, vx, vy, couleur, vie = 0.6, taille = 1, grav = 18, emissif = 0) { this.parts.ajouter(x, y, z, vx, vy, couleur, vie, taille, grav, emissif); }
  eclats(x, y, couleur, n = 8, force = 7) { for (let i = 0; i < n; i++) this.particule(x + R(-0.3, 0.3), y + R(-0.3, 0.3), R(-0.5, 0.5), R(-force, force) * 0.5, R(force * 0.6, force * 1.3), couleur, R(0.6, 1)); }
  poussiere(x, y, n = 5) { for (let i = 0; i < n; i++) this.particule(x + R(-0.3, 0.3), y + 0.1, R(-0.6, 0.6), R(-2, 2), R(0.5, 2), '#e8dcc8', 0.45, 1.3, -1); }
  etincelles(x, y, couleur = '#ffd84a', n = 6) { for (let i = 0; i < n; i++) this.particule(x, y, 0.3, R(-4, 4), R(-1, 5), couleur, 0.5, 0.7, 6, 2); }

  // ------------------------------------------------------------------
  // Mouvement avec collisions (x = centre, y = bas)
  // ------------------------------------------------------------------
  deplacer(e, dt) {
    const hw = e.w / 2;
    e.mur = 0; e.plafond = false; const etaitSol = e.sol; e.sol = false;
    // Porté par une plate-forme mobile ?
    if (e.porteur && etaitSol && !e.porteur.mort) { e.x += e.porteur.dx || 0; e.y = haut(e.porteur); }
    e.porteur = null;
    // Axe X
    let nx = e.x + e.vx * dt;
    if (e.vx !== 0) {
      const bord = e.vx > 0 ? nx + hw : nx - hw, tx = Math.floor(bord);
      for (let ty = Math.floor(e.y + 0.02); ty <= Math.floor(e.y + e.h - 0.02); ty++) {
        if (this.solide(tx, ty) || (e.joueur && this.get(tx, ty) === C.CACHE && false)) {
          nx = e.vx > 0 ? tx - hw - 0.001 : tx + 1 + hw + 0.001; e.mur = Math.sign(e.vx); e.murX = tx; e.murY = ty; e.vx = 0; break;
        }
      }
    }
    e.x = nx;
    if (e.x - hw < 0) { e.x = hw; e.mur = -1; e.vx = 0; }
    // Axe Y
    let ny = e.y + e.vy * dt;
    const x0 = Math.floor(e.x - hw + 0.04), x1 = Math.floor(e.x + hw - 0.04);
    if (e.vy <= 0) {
      const ty = Math.floor(ny);
      for (let tx = x0; tx <= x1; tx++) {
        const v = this.get(tx, ty);
        if (SOLIDES.has(v) || (v === C.SEMI && e.y >= ty + 1 - 0.06 && !e.traverse)) { ny = ty + 1; e.vy = 0; e.sol = true; e.solType = v; e.solX = tx; break; }
      }
      // Plates-formes mobiles et ennemis gelés
      if (!e.sol) for (const p of this.plateformes) {
        if (p === e || p.mort) continue;
        const py = haut(p);
        if (e.x + hw > p.x - p.w / 2 && e.x - hw < p.x + p.w / 2 && e.y >= py - 0.08 && ny <= py) { ny = py; e.vy = 0; e.sol = true; e.porteur = p; e.solType = C.SOL; p.porte = true; break; }
      }
    } else {
      const ty = Math.floor(ny + e.h);
      let meilleur = null, dist = 9;
      for (let tx = x0; tx <= x1; tx++) {
        const v = this.get(tx, ty);
        if (SOLIDES.has(v) || (v === C.CACHE && e.joueur)) { const dd = Math.abs(tx + 0.5 - e.x); if (dd < dist) { dist = dd; meilleur = tx; } }
      }
      if (meilleur !== null) { ny = ty - e.h - 0.001; e.vy = 0; e.plafond = true; e.cogneX = meilleur; e.cogneY = ty; }
    }
    e.y = ny;
  }

  chevauche(e, x, y, w, h) { return Math.abs(e.x - x) < (e.w + w) / 2 && e.y < y + h && e.y + e.h > y; }

  // ------------------------------------------------------------------
  // Blocs cognés par-dessous
  // ------------------------------------------------------------------
  cogner(tx, ty, par, fort) {
    const v = this.get(tx, ty), k = tx + ',' + ty;
    if (v === C.BLOC || v === C.CACHE) {
      const c = this.contenu.get(k) || 'graine';
      this.set(tx, ty, C.VIDEBLOC);
      let b = this.blocs.get(k);
      if (!b) { b = MOD.creerBlocGoutte(); b.position.set(tx + 0.5, ty + 0.5, 0); this.scene.add(b); this.blocs.set(k, b); }
      b.children[0].material = MOD.MAT.blocVide; b.userData.emb.forEach((e) => (e.visible = false));
      this.anims.push({ o: b, y0: ty + 0.5, t: 0 });
      this.evts.push(['sortie', c, tx + 0.5, ty + 1]);
      this.secouerDessus(tx, ty);
      return true;
    }
    if (v === C.BRIQUE) {
      if (fort) { this.casser(tx, ty); this.secouerDessus(tx, ty); return true; }
      const i = this.idxBrique.get(k); if (i != null) this.anims.push({ inst: this.instBriques, i, x: tx + 0.5, y0: ty + 0.5, t: 0 });
      this.evts.push(['son', 'cogne']); this.secouerDessus(tx, ty);
      return true;
    }
    if (v !== C.VIDE) this.evts.push(['son', 'cogne']);
    return false;
  }
  secouerDessus(tx, ty) {
    for (const e of this.entites) if (!e.mort && e.ennemi && Math.abs(e.x - (tx + 0.5)) < 0.9 && Math.abs(e.y - (ty + 1)) < 0.2) e.frappe && e.frappe('dessous');
    const k = tx + ',' + (ty + 1), g = this.graines.get(k);
    if (g != null && g >= 0 && this.posGraines[g].vis) { this.cacherGraine(g); this.evts.push(['graine', tx + 0.5, ty + 1.5, true]); }
  }
  casser(tx, ty) {
    const k = tx + ',' + ty;
    this.set(tx, ty, C.VIDE);
    const i = this.idxBrique.get(k);
    if (i != null) { const d = new THREE.Object3D(); d.scale.setScalar(0); d.updateMatrix(); this.instBriques.setMatrixAt(i, d.matrix); this.instBriques.instanceMatrix.needsUpdate = true; }
    const f = this.objFissures.get(k); if (f) { this.scene.remove(f); this.objFissures.delete(k); }
    this.eclats(tx + 0.5, ty + 0.5, i != null ? '#c9743f' : '#b9b1aa', 10);
    this.evts.push(['son', 'casse']);
  }
  casserFissure(tx, ty) { if (this.get(tx, ty) === C.FISSURE) { this.casser(tx, ty); return true; } return false; }
  bruler(tx, ty) {
    const k = tx + ',' + ty;
    if (this.get(tx, ty) === C.RONCES) {
      this.set(tx, ty, C.VIDE);
      const r = this.objRonces.get(k); if (r) { this.scene.remove(r); this.objRonces.delete(k); }
      for (let i = 0; i < 6; i++) this.particule(tx + 0.5, ty + 0.5, R(-0.8, 0.8), R(-1, 1), R(1, 3), i % 2 ? '#ff8a2a' : '#5a4a3a', 0.8, 1, -2, i % 2 ? 2 : 0);
      this.evts.push(['son', 'feu']);
      return true;
    }
    return false;
  }
  geler(tx, ty, duree = 10) {
    if (this.get(tx, ty) !== C.VIDE) return;
    this.set(tx, ty, C.GLACE);
    const m = mesh(MOD.GEO.bloc, M('#cfefff', { roughness: 0.05, transmission: 0.4, thickness: 0.6, clearcoat: 1 }), tx + 0.5, ty + 0.5, 0);
    this.scene.add(m);
    this.anims.push({ glace: m, tx, ty, t: 0, duree });
  }

  // ------------------------------------------------------------------
  // Mise à jour visuelle
  // ------------------------------------------------------------------
  majVisuel(dt, cible) {
    this.temps += dt;
    const t = this.temps, d = new THREE.Object3D();
    // Graines qui tournent
    const im = this.instGraines;
    for (let i = 0; i < im.count; i++) {
      const p = this.posGraines[i];
      if (!p.vis) d.scale.setScalar(0); else d.scale.set(0.75, 1, 0.3);
      d.position.set(p.x, p.y + Math.sin(t * 3 + p.x) * 0.05, 0); d.rotation.y = t * 3 + p.x * 0.3; d.updateMatrix(); im.setMatrixAt(i, d.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
    for (const g of this.gouttes) if (g.mesh && g.mesh.visible) { g.mesh.rotation.y = t * 2; g.mesh.position.y = g.y + 0.45 + Math.sin(t * 2.5 + g.i) * 0.12; }
    // Blocs qui sautent, glace qui fond
    for (const a of this.anims) {
      a.t += dt;
      const h = Math.sin(Math.min(1, a.t / 0.22) * Math.PI) * 0.35;
      if (a.o) a.o.position.y = a.y0 + h;
      if (a.inst) { d.rotation.set(0, 0, 0); d.scale.setScalar(1); d.position.set(a.x, a.y0 + h, 0); d.updateMatrix(); a.inst.setMatrixAt(a.i, d.matrix); a.inst.instanceMatrix.needsUpdate = true; if (a.t > 0.22) a.fini = true; }
      if (a.glace) {
        if (a.t > a.duree - 2) a.glace.visible = Math.floor(a.t * 8) % 2 === 0;
        if (a.t > a.duree) { this.scene.remove(a.glace); if (this.get(a.tx, a.ty) === C.GLACE) this.set(a.tx, a.ty, C.VIDE); a.fini = true; }
      } else if (a.o && a.t > 0.22) a.fini = true;
    }
    this.anims = this.anims.filter((a) => !a.fini);
    this.parts.update(dt);
    const lst = [{ x: cible.x, y: cible.y, w: cible.w || 0.7 }];
    for (const e of this.entites) if (!e.mort && e.mesh && e.mesh.visible && (e.ennemi || e.objet) && !e.morte && Math.abs(e.x - this.camPos.x) < 16) lst.push({ x: e.x, y: e.y, w: e.boss ? 2.2 : e.w || 0.8 });
    this.ombresContact.maj(lst, (x, y) => this.solSous(x, y));
    TEMPS.value = t;
    this.ambiance.update(dt, this.camPos, cible);
    // Décor vivant
    for (const o of this.fonds.children) {
      const c = o.children[0] || o;
      if (o.userData.vent) o.position.x += o.userData.vent * dt;
      if (c.userData && c.userData.tourne) c.rotation.z += c.userData.tourne * dt;
    }
    if (this.lave) { this.lave.material.emissiveIntensity = 1.4 + Math.sin(t * 2) * 0.3; this.lumLave.position.set(cible.x, 1.5, 3); this.lumLave.intensity = 6; }
    if (this.data.eau && Math.random() < dt * 8) this.particule(cible.x + R(-12, 12), R(0, 3), R(-3, 1), R(-0.2, 0.2), R(1.5, 3), '#dff6ff', 3, R(0.5, 1), -0.2, 0.3);
  }

  // Caméra : suit Nilo avec un peu d'avance, reste dans les limites de la zone.
  majCamera(dt, joueur, instant = false) {
    const zone = this.data.bonus && joueur.x > this.data.bonus.x0 - 2 ? [this.data.bonus.x0, this.data.bonus.x1] : [0, this.largeurJeu];
    if (this.arene && this.arene.fermee) { zone[0] = this.arene.x0 + 1; zone[1] = this.arene.x1; }
    const demiL = Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2)) * DIST * this.cam.aspect;
    let cx = joueur.x + THREE.MathUtils.clamp(joueur.vx * 0.25, -2.5, 2.5);
    cx = THREE.MathUtils.clamp(cx, zone[0] + demiL - 0.5, Math.max(zone[0] + demiL - 0.5, zone[1] - demiL + 0.5));
    let cy = THREE.MathUtils.clamp(joueur.y + 1.2, 4.3, this.H - 3);
    if (joueur.sol || joueur.y > this.camPos.y + 2.2 || joueur.y < this.camPos.y - 3.2 || joueur.porteur) this.cibleY = cy;
    if (this.cibleY == null) this.cibleY = cy;
    const k = instant ? 1 : 1 - Math.exp(-dt * 5), ky = instant ? 1 : 1 - Math.exp(-dt * 3);
    this.camPos.x += (cx - this.camPos.x) * k;
    this.camPos.y += (this.cibleY - this.camPos.y) * ky;
    const sec = this.secousse || 0; this.secousse = Math.max(0, sec - dt);
    this.cam.position.set(this.camPos.x + R(-1, 1) * sec * 0.6, this.camPos.y + 1.2 + R(-1, 1) * sec * 0.6, DIST);
    this.cam.lookAt(this.camPos.x, this.camPos.y, 0);
    const s = this.amb.soleil; s.target.position.set(this.camPos.x, this.camPos.y - 3, 0); s.position.copy(s.target.position).add(this.amb.decal);
  }

  dispose() {
    this.scene.traverse((o) => { if (o.geometry && !o.geometry.userData.partage && !o.isInstancedMesh) o.geometry.dispose(); });
    if (this.scene.environment) this.scene.environment.dispose();
  }
}
