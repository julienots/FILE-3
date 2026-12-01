// Rendu 2.5D : décor en vraie 3D (three.js), jeu sur le plan z = 0, caméra en perspective légèrement plongeante.
import * as THREE from '../vendor/three.module.js';
import { creerTextures, texturePlaque } from './textures.js';
import { P, phaseCycle, actifCycle } from './physique.js';

const NOIR = 0x05090a, NUIT = 0x0B1416, FLAMME = 0xE07A2F, OS = 0xD8CFC0;
const LARGEUR_VUE = 9.6; // largeur du puits (8 m) + un peu de paroi de chaque côté
const PROF = 1; // demi-profondeur des plateformes

// Fusion simple de géométries (positions, normales, uv) pour réduire les appels de dessin.
function fusionner(geos) {
  let nv = 0, ni = 0;
  for (const g of geos) { nv += g.attributes.position.count; ni += g.index.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
  const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let ov = 0, oi = 0;
  for (const g of geos) {
    pos.set(g.attributes.position.array, ov * 3); nor.set(g.attributes.normal.array, ov * 3); uv.set(g.attributes.uv.array, ov * 2);
    const ix = g.index.array; for (let i = 0; i < ix.length; i++) idx[oi + i] = ix[i] + ov;
    ov += g.attributes.position.count; oi += ix.length; g.dispose();
  }
  const r = new THREE.BufferGeometry();
  r.setAttribute('position', new THREE.BufferAttribute(pos, 3)); r.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  r.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); r.setIndex(new THREE.BufferAttribute(idx, 1));
  r.computeBoundingSphere();
  return r;
}

// Boîte dont les UV suivent les dimensions réelles (texture à l'échelle du monde, pas étirée).
function boiteMonde(w, h, d, echelle = 1) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    const su = ax > 0.5 ? d : w, sv = ay > 0.5 ? d : h;
    uv.setXY(i, uv.getX(i) * su / echelle, uv.getY(i) * sv / echelle);
  }
  return g;
}

export class Rendu {
  constructor(canvas, reglages) {
    this.reglages = reglages;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(NUIT);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(NUIT, 20, 36);
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.5, 80);
    this.cam = { x: 0, y: 3, secousse: 0, recul: 0 };
    this.T = creerTextures();
    this.mats = this.creerMateriaux();
    this.lumieres();
    this.particules = new Particules(this.scene, this.T.halo);
    this.dyn = [];
    this.strates = [];
    this.temps = 0;
    this.redimensionner();
  }

  creerMateriaux() {
    const T = this.T, L = (o) => new THREE.MeshLambertMaterial(o);
    return {
      pierre: L({ map: T.pierre }), bois: L({ map: T.bois }), pourri: L({ map: T.pourri }),
      glace: new THREE.MeshPhongMaterial({ map: T.glace, shininess: 80, specular: 0x667777 }),
      metal: new THREE.MeshPhongMaterial({ map: T.metal, shininess: 30, specular: 0x333333 }),
      grille: L({ map: T.grille, alphaTest: 0.5, side: THREE.DoubleSide }),
      mur: L({ map: T.mur }), murGlace: new THREE.MeshPhongMaterial({ map: T.glace, shininess: 60 }), murMetal: L({ map: T.metal }),
      fond: L({ map: T.fond }), poutre: L({ color: 0x2b2a24 }), ombre: new THREE.MeshBasicMaterial({ color: NOIR }),
      pique: L({ color: 0x9E2B1F }), phare: L({ color: 0x4a5050 }), lisere: new THREE.MeshBasicMaterial({ color: 0x9a978c }),
      fantome: new THREE.MeshBasicMaterial({ color: OS, transparent: true, opacity: 0.22, depthWrite: false }),
    };
  }

  lumieres() {
    this.scene.add(new THREE.AmbientLight(0x7d9696, 1.1));
    this.hemi = new THREE.HemisphereLight(0xb4c4c4, 0x0B1416, 0.7);
    this.scene.add(this.hemi);
    this.ciel = new THREE.DirectionalLight(0xbfd0d0, 0.15);
    this.ciel.position.set(-2, 10, 6); this.scene.add(this.ciel); this.scene.add(this.ciel.target);
    this.lanterne = new THREE.PointLight(FLAMME, 80, 0, 1.35);
    this.scene.add(this.lanterne);
  }

  // ---------- Construction du gouffre ----------
  construire(niveau, mode) {
    this.niveau = niveau;
    const parStrate = niveau.strates.map(() => new Map());
    const ajouterGeo = (y, cle, geo) => {
      const i = Math.max(0, Math.min(niveau.strates.length - 1, Math.floor(y / 75)));
      const m = parStrate[i]; if (!m.has(cle)) m.set(cle, []); m.get(cle).push(geo);
    };
    for (const s of niveau.solides) {
      if (mode === 'sans' && s.palier) continue;
      const w = s.x1 - s.x0, h = s.y1 - s.y0, cx = (s.x0 + s.x1) / 2, cy = (s.y0 + s.y1) / 2;
      if (s.mur) {
        // face intérieure de la paroi, profonde (de z = -4 à z = 2,2)
        const g = new THREE.PlaneGeometry(6.2, h);
        const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6.2 / 3, uv.getY(i) * h / 3);
        g.rotateY(s.x0 < 0 ? Math.PI / 2 : -Math.PI / 2);
        g.translate(s.x0 < 0 ? -4 : 4, cy, -0.9);
        ajouterGeo(cy, s.type === 'glace' ? 'murGlace' : s.type === 'metal' ? 'murMetal' : 'mur', g);
        continue;
      }
      if (s.sol) { const g = boiteMonde(8, 3, 6.2, 2); g.translate(0, -1.5, -0.9); ajouterGeo(0, 'pierre', g); continue; }
      if (s.phare) { this.construirePhare(s); continue; }
      const dynamique = s.move || s.rythme || s.effrite;
      const geo = boiteMonde(w, h, s.oneway ? 2.4 : PROF * 2, s.type === 'pierre' ? 1.5 : 1);
      if (dynamique) {
        const mesh = new THREE.Mesh(geo, this.mats[s.type].clone());
        mesh.material.transparent = true;
        mesh.position.set(cx, cy, 0);
        const l = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.05), this.mats.lisere); l.position.set(0, h / 2 - 0.02, PROF); mesh.add(l);
        this.scene.add(mesh);
        this.dyn.push({ s, mesh, base: new THREE.Vector3(cx, cy, 0) });
      } else {
        geo.translate(cx, cy, s.oneway ? -0.2 : 0); ajouterGeo(cy, s.type, geo);
        const l = new THREE.BoxGeometry(w, 0.05, 0.05); l.translate(cx, s.y1 - 0.02, PROF); ajouterGeo(cy, 'lisere', l);
      }
    }
    for (let i = 0; i < parStrate.length; i++) {
      const g = new THREE.Group();
      for (const [cle, geos] of parStrate[i]) g.add(new THREE.Mesh(fusionner(geos), this.mats[cle]));
      this.scene.add(g); this.strates.push(g);
    }
    this.construireFond(niveau);
    this.construireDangers(niveau);
    this.construireZones(niveau);
    this.construireLanternes(niveau);
    this.construireAllumeur();
    this.construireSuie();
    this.traj = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: OS, size: 0.13, transparent: true, opacity: 0.85, depthWrite: false }));
    this.traj.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 40), 3));
    this.traj.frustumCulled = false; this.traj.visible = false; this.scene.add(this.traj);
  }

  construireFond(niveau) {
    const H = niveau.sommet + 16;
    const fond = new THREE.Mesh(new THREE.PlaneGeometry(8, H), this.mats.fond);
    this.mats.fond.map.repeat.set(8 / 5, H / 5);
    fond.position.set(0, H / 2 - 10, -4); this.scene.add(fond);
    // Échafaudage du plan intermédiaire (instancié)
    const nb = Math.floor(H / 3.2);
    const poutres = new THREE.InstancedMesh(new THREE.BoxGeometry(8, 0.18, 0.3), this.mats.poutre, nb);
    const m = new THREE.Matrix4();
    for (let i = 0; i < nb; i++) { m.makeTranslation(0, -4 + i * 3.2, -3); poutres.setMatrixAt(i, m); }
    this.scene.add(poutres);
    for (const x of [-2.45, 2.35]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, H, 0.4), this.mats.poutre); p.position.set(x, H / 2 - 10, -2.8); this.scene.add(p); }
    // Repères d'altitude tous les 25 m
    for (let y = 25; y < niveau.sommet; y += 25) {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.6), new THREE.MeshLambertMaterial({ map: texturePlaque(`${y} M`) }));
      pl.position.set(y % 50 ? 2.9 : -2.9, y + 1.2, -3.95); this.scene.add(pl);
    }
    // Premier plan : chaînes et poutres en silhouette, entre la caméra et le jeu
    const maillon = new THREE.TorusGeometry(0.16, 0.05, 5, 10);
    const nbM = Math.floor(H / 0.5) * 2;
    const chaines = new THREE.InstancedMesh(maillon, this.mats.ombre, nbM);
    let k = 0;
    for (let y = -6; y < H - 10 && k < nbM; y += 0.27) {
      for (const [x, z] of [[-3.3, 4.5], [3.0, 5.5]]) {
        if (k >= nbM) break;
        if (Math.floor((y + x * 3) / 11) % 3) continue; // chaînes par tronçons
        m.makeRotationY((k % 2) * Math.PI / 2); m.setPosition(x, y, z); chaines.setMatrixAt(k++, m);
      }
    }
    chaines.count = k; this.scene.add(chaines);
    const rnd = (() => { let s = 3; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    for (let y = 8; y < H; y += 14 + rnd() * 16) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(9, 0.4, 0.4), this.mats.ombre);
      b.position.set(rnd() * 2 - 1, y, 5 + rnd() * 2); b.rotation.z = (rnd() - 0.5) * 0.7; this.scene.add(b);
    }
  }

  construireDangers(niveau) {
    const cone = new THREE.ConeGeometry(0.09, 0.26, 4);
    const liste = [];
    for (const d of niveau.dangers) {
      if (d.mur) { const g = d.x0 < 0; for (let y = d.y0 + 0.1; y < d.y1; y += 0.2) for (const z of [-0.6, 0, 0.6]) liste.push([g ? d.x1 - 0.1 : d.x0 + 0.1, y, z, g ? -Math.PI / 2 : Math.PI / 2]); }
      else for (let x = d.x0 + 0.1; x < d.x1; x += 0.2) for (const z of [-0.6, 0, 0.6]) liste.push([x, d.y0 + 0.13, z, Math.PI]);
    }
    const im = new THREE.InstancedMesh(cone, this.mats.pique, liste.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
    liste.forEach(([x, y, z, r], i) => { e.set(0, 0, r); q.setFromEuler(e); m.compose(v.set(x, y, z), q, sc); im.setMatrixAt(i, m); });
    this.scene.add(im);
  }

  construireZones(niveau) {
    this.zones = niveau.zones.map((z) => {
      const o = { z, mesh: null };
      if (z.type === 'jet') {
        const h = z.y1 - z.y0;
        const geo = new THREE.CylinderGeometry(0.42, 0.55, h, 10, 1, true); geo.translate(0, h / 2, 0);
        o.mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x9fb5b8, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide }));
        o.mesh.position.set((z.x0 + z.x1) / 2, z.y0, 0); this.scene.add(o.mesh);
        const buse = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.35, 8), this.mats.metal);
        buse.position.set((z.x0 + z.x1) / 2, z.y0 - 0.1, 0); this.scene.add(buse);
      }
      return o;
    });
  }

  construireLanternes(niveau) {
    this.lanternes = niveau.lanternes.map((l) => {
      const g = new THREE.Group();
      const x = l.type === 'palier' ? -3.55 : l.x, y = l.type === 'palier' ? l.y + 1.6 : l.y;
      if (l.type === 'palier') { const bras = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.08), this.mats.metal); bras.position.set(-0.2, 0.45, 0); g.add(bras); }
      else { const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.7, 6), this.mats.metal); pied.position.y = 0.35; g.add(pied); }
      const verre = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), new THREE.MeshLambertMaterial({ color: 0x1a1210, emissive: 0x000000 }));
      verre.position.y = l.type === 'palier' ? 0.2 : 0.9; verre.scale.y = 1.4; g.add(verre);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.T.halo, color: FLAMME, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      halo.scale.set(2.2, 2.2, 1); halo.position.copy(verre.position); g.add(halo);
      g.position.set(x, y, l.type === 'palier' ? -0.4 : -0.5);
      this.scene.add(g);
      return { l, g, verre, halo, allume: false };
    });
  }

  allumerLanterne(id, allume) {
    const o = this.lanternes[id]; if (!o || o.allume === allume) return;
    o.allume = allume;
    o.verre.material.emissive.setHex(allume ? FLAMME : 0x000000);
    o.halo.material.opacity = allume ? 0.8 : 0;
    if (allume) this.particules.gerbe(o.g.position.x, o.g.position.y + 0.9, 'braise', 26);
  }

  construirePhare(s) {
    const g = new THREE.Group();
    const socle = new THREE.Mesh(boiteMonde(s.x1 - s.x0, s.y1 - s.y0, 2.4), this.mats.pierre); socle.position.set((s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2, 0); g.add(socle);
    const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 2.2, 8, 1, true), new THREE.MeshLambertMaterial({ color: 0x2b3232, wireframe: true }));
    cage.position.set(0, s.y1 + 1.6, -0.3); g.add(cage);
    this.lentille = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), new THREE.MeshLambertMaterial({ color: 0x2a2018, emissive: 0x000000 }));
    this.lentille.position.set(0, s.y1 + 1.6, -0.3); this.lentille.scale.y = 1.5; g.add(this.lentille);
    this.halophare = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.T.halo, color: 0xffb060, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.halophare.position.copy(this.lentille.position); this.halophare.scale.set(14, 14, 1); g.add(this.halophare);
    // faisceau tournant du phare
    const fg = new THREE.ConeGeometry(2.4, 26, 24, 1, true); fg.translate(0, -13, 0); fg.rotateZ(Math.PI / 2);
    this.faisceau = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    this.faisceau.position.copy(this.lentille.position); g.add(this.faisceau);
    // ciel nocturne au-dessus de l'ouverture du gouffre
    const n = 220, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 40; pos[i * 3 + 1] = s.y1 + 14 + Math.random() * 40; pos[i * 3 + 2] = -12 - Math.random() * 10; }
    const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.add(new THREE.Points(eg, new THREE.PointsMaterial({ color: OS, size: 0.12, fog: false })));
    this.scene.add(g);
  }

  allumerPhare() {
    this.lentille.material.emissive.setHex(0xffa040); this.lentille.material.emissiveIntensity = 3;
    this.halophare.material.opacity = 1; this.faisceau.material.opacity = 0.16;
    this.phareAllume = true;
    const l = new THREE.PointLight(0xffa040, 400, 0, 1.4); l.position.copy(this.lentille.position); this.scene.add(l);
    this.particules.gerbe(0, this.lentille.position.y, 'braise', 120);
  }

  construireAllumeur() {
    const g = new THREE.Group();
    const corps = new THREE.Group(); g.add(corps);
    const mat = new THREE.MeshLambertMaterial({ color: 0x0a0f10 });
    const manteau = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.72, 7), mat); manteau.position.y = 0.36; corps.add(manteau);
    const capuche = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), mat); capuche.scale.set(1, 1.2, 1); capuche.position.y = 0.74; corps.add(capuche);
    const pointe = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 6), mat); pointe.position.set(-0.05, 0.9, 0); pointe.rotation.z = 0.6; corps.add(pointe);
    const fente = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.018, 0.02), new THREE.MeshBasicMaterial({ color: 0xffa060 })); fente.position.set(0.06, 0.74, 0.14); corps.add(fente);
    const lant = new THREE.Group(); lant.position.set(0.2, 0.36, 0.08); corps.add(lant);
    const boite = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.13, 0.1), new THREE.MeshBasicMaterial({ color: 0xffb070 })); boite.position.y = -0.08; lant.add(boite);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.T.halo, color: FLAMME, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.set(1.6, 1.6, 1); halo.position.y = -0.08; lant.add(halo);
    this.scene.add(g);
    this.allumeur = { g, corps, lant, halo, sens: 1, ecrase: 0, flamme: 1 };
    // fantôme
    const f = new THREE.Group();
    const fm = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.72, 7), this.mats.fantome); fm.position.y = 0.36; f.add(fm);
    const fc = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), this.mats.fantome); fc.position.y = 0.74; f.add(fc);
    f.visible = false; this.scene.add(f); this.fantome = f;
  }

  construireSuie() {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(14, 40), new THREE.MeshBasicMaterial({ map: this.T.suie, transparent: true, depthWrite: false, fog: false }));
    m.position.set(0, -100, 2.6); m.visible = false; this.scene.add(m); this.suie = m;
  }

  redimensionner() {
    const w = window.innerWidth, h = window.innerHeight;
    const q = this.reglages.qualite === 'haute' ? 1.75 : 1.25;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q));
    this.renderer.setSize(w, h, false);
    const a = w / h;
    this.camera.aspect = a;
    const demiH = Math.max(7.5, (LARGEUR_VUE / 2) / a);
    this.distance = Math.min(30, demiH / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)));
    this.scene.fog.near = this.distance - 1; this.scene.fog.far = this.distance + 16;
    this.camera.updateProjectionMatrix();
  }

  secouer(f) { if (!this.reglages.mouvementReduit) this.cam.secousse = Math.min(1, this.cam.secousse + f); }

  // ---------- Image ----------
  dessiner(monde, dt, vue) {
    this.temps += dt;
    const p = monde.p, t = monde.t;
    // Caméra : suit la hauteur avec de l'avance vers le haut, rattrape vite les chutes.
    const cibleY = p.y + 4.2 + (vue.visee ? 0.8 : 0);
    const k = 1 - Math.exp(-(p.vy < -12 ? 10 : 4.5) * dt);
    this.cam.y += (cibleY - this.cam.y) * k;
    this.cam.x += (p.x * 0.22 - this.cam.x) * (1 - Math.exp(-3 * dt));
    if (vue.finale) this.cam.recul += (8 - this.cam.recul) * (1 - Math.exp(-0.8 * dt));
    let sx = 0, sy = 0;
    if (this.cam.secousse > 0) { const a = this.cam.secousse * this.cam.secousse * 0.35; sx = (Math.random() - 0.5) * a; sy = (Math.random() - 0.5) * a; this.cam.secousse = Math.max(0, this.cam.secousse - dt * 2.5); }
    const d = this.distance + this.cam.recul;
    this.scene.fog.near = d - 1; this.scene.fog.far = d + 16;
    this.camera.position.set(this.cam.x + sx, this.cam.y + 2.4 + sy + this.cam.recul * 0.3, d);
    this.camera.lookAt(this.cam.x * 0.85, this.cam.y - 0.4, 0);
    // Seules les strates proches sont dessinées.
    for (let i = 0; i < this.strates.length; i++) { const y0 = i * 75; this.strates[i].visible = this.cam.y > y0 - 30 && this.cam.y < y0 + 105; }
    // La lumière du ciel grandit en approchant du sommet.
    const hautRel = Math.max(0, Math.min(1, p.y / this.niveau.sommet));
    this.ciel.intensity = 0.12 + hautRel * hautRel * 1.1; this.ciel.position.set(-2, this.cam.y + 12, 6); this.ciel.target.position.set(0, this.cam.y, 0);
    this.majAllumeur(monde, dt, vue);
    this.majDyn(monde, t);
    this.majZones(monde, t, dt);
    this.majLanternes(dt);
    this.majSuie(monde);
    this.majTrajectoire(monde, vue);
    this.majFantome(vue.fantome);
    this.particules.maj(dt);
    this.renderer.render(this.scene, this.camera);
  }

  majAllumeur(monde, dt, vue) {
    const a = this.allumeur, p = monde.p;
    if (vue.visee) a.sens = vue.visee.dx >= 0 ? 1 : -1;
    else if (p.etat === 'accroche') a.sens = -p.cote;
    else if (Math.abs(p.vx) > 0.5) a.sens = Math.sign(p.vx);
    a.g.position.set(p.x, p.y, 0);
    a.g.scale.x = a.sens;
    a.ecrase += (0 - a.ecrase) * (1 - Math.exp(-12 * dt));
    let sx = 1, sy = 1, rot = 0;
    if (p.etat === 'air' || p.etat === 'etourdi') {
      const v = Math.min(1, Math.hypot(p.vx, p.vy) / 14);
      sy = 1 + v * 0.18; sx = 1 - v * 0.1; rot = -Math.atan2(p.vx, Math.max(4, Math.abs(p.vy))) * 0.6 * a.sens;
      if (p.etat === 'etourdi') rot += Math.sin(this.temps * 40) * 0.3;
    } else if (p.etat === 'accroche') { rot = 0.25; sy = 0.95; }
    if (vue.visee) { const c = vue.visee.puissance; sy = 1 - c * 0.22; sx = 1 + c * 0.12; }
    sy -= a.ecrase * 0.35; sx += a.ecrase * 0.25;
    a.corps.scale.set(sx, sy, 1); a.corps.rotation.z = rot;
    // la flamme faiblit pendant une chute, vacille toujours un peu
    const cible = p.vy < -14 ? 0.55 : 1;
    a.flamme += (cible - a.flamme) * (1 - Math.exp(-4 * dt));
    const vac = 0.92 + Math.sin(this.temps * 13) * 0.04 + Math.sin(this.temps * 31) * 0.03;
    this.lanterne.intensity = 80 * a.flamme * vac;
    this.lanterne.position.set(p.x + 0.2 * a.sens, p.y + 0.55, 0.9);
    a.halo.material.opacity = 0.75 * a.flamme * vac;
    a.lant.rotation.z = Math.sin(this.temps * 3) * 0.15 - p.vx * 0.03 * a.sens;
    if (Math.random() < dt * 6) this.particules.emettre(p.x + 0.2 * a.sens, p.y + 0.35, 0.1, 'braise', 0.1, 0.6);
  }

  impactSol(x, y, force) {
    this.allumeur.ecrase = Math.min(1, force);
    this.particules.gerbe(x, y + 0.02, 'poussiere', Math.round(6 + force * 22), force);
  }

  majDyn(monde, t) {
    for (const o of this.dyn) {
      const s = o.s, b = monde.boite(s), mat = o.mesh.material;
      o.mesh.position.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 0);
      const actif = monde.actif(s);
      if (s.effrite) {
        const e = monde.etat.get(s.id);
        if (e && !e.tombe) { o.mesh.position.x += (Math.random() - 0.5) * 0.05 * (1 - e.timer / P.DEBUT_EFFRITE + 0.3); }
        o.mesh.visible = actif; mat.opacity = 1;
        if (e && e.tombe && e.retour < 0.6) { o.mesh.visible = true; mat.opacity = 0.25 + 0.25 * Math.sin(this.temps * 30); }
      }
      if (s.rythme) {
        const ph = phaseCycle(t, s.rythme), d = s.rythme.duty;
        if (actif) { const fin = d - ph; mat.opacity = fin < 0.15 ? (Math.sin(this.temps * 40) > 0 ? 1 : 0.35) : 1; }
        else { const debut = 1 - ph; mat.opacity = debut < 0.12 ? 0.45 : 0.1; }
        o.mesh.visible = true;
      }
    }
  }

  majZones(monde, t, dt) {
    const cy = this.cam.y;
    for (const o of this.zones) {
      const z = o.z;
      if (z.y1 < cy - 14 || z.y0 > cy + 14) continue;
      const actif = actifCycle(t, z.cycle), ph = phaseCycle(t, z.cycle);
      if (z.type === 'vent') {
        const n = actif ? 9 : (ph > 0.88 ? 2 : 0.4);
        for (let i = 0; i < n * dt * 10; i++) {
          const y = z.y0 + Math.random() * (z.y1 - z.y0);
          const x = z.ax > 0 ? -4 : 4;
          this.particules.emettre(x, y, Math.random() * 2 - 1, 'vent', Math.sign(z.ax) * (actif ? 9 + Math.random() * 4 : 2), 0, actif ? 1 : 0.3);
        }
      } else if (o.mesh) {
        const cible = actif ? 0.32 : (ph > 0.9 ? 0.08 : 0);
        o.mesh.material.opacity += (cible - o.mesh.material.opacity) * (1 - Math.exp(-12 * dt));
        o.mesh.scale.x = o.mesh.scale.z = 1 + Math.sin(this.temps * 25) * 0.04;
        if (actif) for (let i = 0; i < 2; i++) this.particules.emettre((z.x0 + z.x1) / 2 + (Math.random() - 0.5) * 0.6, z.y0 + Math.random() * (z.y1 - z.y0), Math.random() - 0.5, 'eau', (Math.random() - 0.5) * 1.5, 6 + Math.random() * 4);
        else if (ph > 0.85 && Math.random() < 0.4) this.particules.emettre((z.x0 + z.x1) / 2, z.y0 + 0.1, 0, 'eau', (Math.random() - 0.5), 2.5);
      }
    }
  }

  majLanternes(dt) {
    for (const o of this.lanternes) if (o.allume) o.halo.material.opacity = 0.65 + Math.sin(this.temps * 9 + o.l.id) * 0.12;
    if (this.phareAllume) { this.halophare.material.opacity = 0.85 + Math.sin(this.temps * 4) * 0.15; this.faisceau.rotation.y = this.temps * 0.9; }
  }

  majSuie(monde) {
    const s = monde.suie;
    if (!s) { this.suie.visible = false; return; }
    this.suie.visible = true;
    this.suie.position.y = s.niveau - 20 + 3.2;
    if (Math.random() < 0.5) this.particules.emettre(this.cam.x + (Math.random() - 0.5) * 9, s.niveau + Math.random(), 2, 'suie', (Math.random() - 0.5) * 0.4, 0.6 + Math.random());
  }

  majTrajectoire(monde, vue) {
    if (!vue.visee || !vue.visee.valide) { this.traj.visible = false; return; }
    const pts = monde.trajectoire(vue.visee.dx, vue.visee.dy, vue.visee.puissance, vue.dureeTrajectoire);
    const a = this.traj.geometry.attributes.position;
    const n = Math.min(40, pts.length);
    for (let i = 0; i < n; i++) a.setXYZ(i, pts[i][0], pts[i][1], 0.4);
    a.needsUpdate = true; this.traj.geometry.setDrawRange(0, n); this.traj.visible = true;
  }

  majFantome(pos) {
    if (!pos) { this.fantome.visible = false; return; }
    this.fantome.visible = true; this.fantome.position.set(pos[0], pos[1], -0.15);
  }

  sortieEcran(monde) {
    const v = new THREE.Vector3(monde.p.x, monde.p.y + 0.45, 0).project(this.camera);
    return [(v.x + 1) / 2 * window.innerWidth, (1 - v.y) / 2 * window.innerHeight];
  }

  perteContexte(cb) {
    const c = this.renderer.domElement;
    c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cb(true); });
    c.addEventListener('webglcontextrestored', () => cb(false));
  }
}

// Particules simples (pool fixe, une seule géométrie, mise à jour CPU).
class Particules {
  constructor(scene, halo) {
    this.max = 700;
    this.p = [];
    const geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(this.max * 3); this.col = new Float32Array(this.max * 3); this.taille = new Float32Array(this.max);
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    geo.setAttribute('taille', new THREE.BufferAttribute(this.taille, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { carte: { value: halo } }, transparent: true, depthWrite: false, vertexColors: true,
      vertexShader: 'attribute float taille; varying vec3 vC; void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = taille * 300.0 / -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform sampler2D carte; varying vec3 vC; void main(){ vec4 t = texture2D(carte, gl_PointCoord); float a = t.a; if (a < 0.02) discard; gl_FragColor = vec4(vC, a); }',
    });
    this.pts = new THREE.Points(geo, mat); this.pts.frustumCulled = false; scene.add(this.pts);
    this.types = {
      braise: { c: [1, 0.55, 0.2], g: -0.5, vie: 1.4, t: 0.12 },
      poussiere: { c: [0.42, 0.44, 0.42], g: 2, vie: 0.7, t: 0.16 },
      vent: { c: [0.85, 0.81, 0.75], g: 0, vie: 0.9, t: 0.07 },
      eau: { c: [0.62, 0.71, 0.72], g: 9, vie: 0.6, t: 0.1 },
      suie: { c: [0.18, 0.05, 0.03], g: -0.3, vie: 2.2, t: 0.35 },
      eclat: { c: [0.3, 0.24, 0.16], g: 18, vie: 1.2, t: 0.12 },
    };
  }
  emettre(x, y, z, type, vx = 0, vy = 0, f = 1) {
    if (this.p.length >= this.max) return;
    const T = this.types[type];
    this.p.push({ x, y, z, vx, vy, T, vie: T.vie * (0.6 + Math.random() * 0.6), age: 0, f });
  }
  gerbe(x, y, type, n, force = 1) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI, v = (1 + Math.random() * 3) * (0.5 + force);
      this.emettre(x + (Math.random() - 0.5) * 0.4, y, (Math.random() - 0.5) * 1.2, type, Math.cos(a) * v, Math.sin(a) * v * 0.6);
    }
  }
  maj(dt) {
    let n = 0;
    for (let i = this.p.length - 1; i >= 0; i--) {
      const q = this.p[i]; q.age += dt;
      if (q.age >= q.vie) { this.p[i] = this.p[this.p.length - 1]; this.p.pop(); continue; }
      q.vy -= q.T.g * dt; q.x += q.vx * dt; q.y += q.vy * dt;
    }
    for (const q of this.p) {
      const a = 1 - q.age / q.vie;
      this.pos[n * 3] = q.x; this.pos[n * 3 + 1] = q.y; this.pos[n * 3 + 2] = q.z;
      this.col[n * 3] = q.T.c[0] * a * q.f; this.col[n * 3 + 1] = q.T.c[1] * a * q.f; this.col[n * 3 + 2] = q.T.c[2] * a * q.f;
      this.taille[n] = q.T.t * (0.6 + a * 0.6); n++;
    }
    const g = this.pts.geometry;
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = g.attributes.taille.needsUpdate = true;
    g.setDrawRange(0, n);
  }
}
