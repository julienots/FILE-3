// Le plateau de Clairval : ville-décor, café, école, cyclorama peint, coulisses et régie.
// Toute la géométrie fixe est fusionnée par zone et par matériau (peu d'appels de dessin sur mobile).
// Collisions : boîtes alignées (AABB) rangées dans une grille, joueur et figurants = cylindres.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { T } from './textures.js';
import { mat, basique, creerHumain } from './modeles.js';

const CELLULE = 8;

export class Monde {
  constructor(scene) {
    this.scene = scene;
    this.solides = [];
    this.grille = new Map();
    this.lots = new Map();
    this.zone = 'rue';
    this.groupesZone = {};
    this.points = {};
    this.objets = {};
    this.portes = {};
    this.marques = new THREE.Group(); // visibles seulement en « regard caméra »
    this.marques.visible = false;
    scene.add(this.marques);
    this.decorsHorsAntenne = new THREE.Group(); // visibles seulement caméra coupée
    this.decorsHorsAntenne.visible = false;
    scene.add(this.decorsHorsAntenne);
    this.lumieresPlateau = [];
    this.ecransDirect = [];
    this.mannequins = [];
    this.construire();
    this.finaliser();
  }

  // ---------- Construction de base ----------
  _lot(m) {
    const cle = this.zone + '|' + m.uuid;
    if (!this.lots.has(cle)) this.lots.set(cle, { zone: this.zone, mat: m, geos: [], ombre: true });
    return this.lots.get(cle);
  }

  ajouterGeo(geo, m, ombre = true) {
    const l = this._lot(m);
    if (!ombre) l.ombre = false;
    l.geos.push(geo);
  }

  // Boîte posée au sol : (x, z) centre, y = bas. tuile = mètres par répétition de texture.
  boite(x, y, z, w, h, d, m, o = {}) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const tu = o.tuile || 2;
    const uv = geo.attributes.uv;
    const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, uv.getX(i) * dims[f][0] / tu, uv.getY(i) * dims[f][1] / tu);
    }
    if (o.rot) geo.rotateY(o.rot);
    geo.translate(x, y + h / 2, z);
    this.ajouterGeo(geo, m, o.ombre !== false);
    if (o.solide !== false) this.solide(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, o);
    return geo;
  }

  solide(x0, y0, z0, x1, y1, z1, o = {}) {
    const s = { x0: Math.min(x0, x1), y0, z0: Math.min(z0, z1), x1: Math.max(x0, x1), y1, z1: Math.max(z0, z1), actif: true, camera: o.camera !== false, corps: o.corps !== false };
    this.solides.push(s);
    for (let i = Math.floor(s.x0 / CELLULE); i <= Math.floor(s.x1 / CELLULE); i++)
      for (let j = Math.floor(s.z0 / CELLULE); j <= Math.floor(s.z1 / CELLULE); j++) {
        const k = i + ',' + j;
        if (!this.grille.has(k)) this.grille.set(k, []);
        this.grille.get(k).push(s);
      }
    return s;
  }

  sol(x0, z0, x1, z1, m, y = 0, tuile = 2) {
    const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
    geo.rotateX(-Math.PI / 2);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / tuile, uv.getY(i) * (z1 - z0) / tuile);
    geo.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
    this.ajouterGeo(geo, m, false);
  }

  // Panneau/affiche plat, non fusionné (texture unique).
  plan(x, y, z, w, h, rotY, materiau, parent = this.scene) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), materiau);
    p.position.set(x, y, z); p.rotation.y = rotY;
    parent.add(p);
    return p;
  }

  // Mur le long d'un axe avec des ouvertures (portes). Deux couches : intérieur et extérieur.
  mur(axe, fixe, de, a, h, mInt, mExt, ouvertures = [], ep = 0.2, signeExt = 1) {
    const segs = [];
    let cur = de;
    const ouv = ouvertures.slice().sort((p, q) => p.c - q.c);
    for (const o of ouv) { segs.push([cur, o.c - o.l / 2, 0, h]); segs.push([o.c - o.l / 2, o.c + o.l / 2, 2.3, h]); cur = o.c + o.l / 2; }
    segs.push([cur, a, 0, h]);
    for (const [s0, s1, y0, y1] of segs) {
      if (s1 - s0 < 0.01 || y1 - y0 < 0.01) continue;
      const lg = s1 - s0, mil = (s0 + s1) / 2;
      const coucheExt = ep * 0.5;
      if (axe === 'x') {
        this.boite(mil, y0, fixe, lg, y1 - y0, ep, mInt, { solide: true });
        if (mExt) this.boite(mil, y0, fixe + signeExt * coucheExt, lg + 0.02, y1 - y0 + 0.01, 0.04, mExt, { solide: false });
      } else {
        this.boite(fixe, y0, mil, ep, y1 - y0, lg, mInt, { solide: true });
        if (mExt) this.boite(fixe + signeExt * coucheExt, y0, mil, 0.04, y1 - y0 + 0.01, lg + 0.02, mExt, { solide: false });
      }
    }
  }

  // Pièce rectangulaire. portes : { n|s|e|o: [{ c, l }] } (c = coordonnée du centre le long du mur).
  salle({ x0, z0, x1, z1, h = 3, mInt, mExt, msol, plafond = true, portes = {}, toit = null }) {
    this.sol(x0, z0, x1, z1, msol, 0.01, 2);
    this.mur('x', z0, x0, x1, h, mInt, mExt, portes.n || [], 0.2, -1);
    this.mur('x', z1, x0, x1, h, mInt, mExt, portes.s || [], 0.2, 1);
    this.mur('z', x0, z0, z1, h, mInt, mExt, portes.o || [], 0.2, -1);
    this.mur('z', x1, z0, z1, h, mInt, mExt, portes.e || [], 0.2, 1);
    if (plafond) this.boite((x0 + x1) / 2, h, (z0 + z1) / 2, x1 - x0, 0.15, z1 - z0, mat('#efe6d2'), { corps: false, ombre: false });
    if (toit) this.toit((x0 + x1) / 2, h, (z0 + z1) / 2, x1 - x0 + 0.8, z1 - z0 + 0.8, toit);
  }

  // Toit à deux pans (prisme) ; faitage selon x.
  toit(cx, y, cz, w, d, couleur) {
    const forme = new THREE.Shape();
    forme.moveTo(-d / 2, 0); forme.lineTo(0, d * 0.32); forme.lineTo(d / 2, 0); forme.lineTo(-d / 2, 0);
    const geo = new THREE.ExtrudeGeometry(forme, { depth: w, bevelEnabled: false });
    geo.translate(0, 0, -w / 2);
    geo.rotateY(Math.PI / 2);
    geo.translate(cx, y + 0.12, cz);
    this.ajouterGeo(geo, mat(couleur, { map: T.tuiles(couleur) }));
  }

  porte(nom, x, z, axe, largeur = 1.4, couleur = '#c96a4a', texte = null) {
    const pivot = new THREE.Group();
    const geo = new THREE.BoxGeometry(largeur, 2.25, 0.08);
    geo.translate(largeur / 2, 1.125, 0);
    const p = new THREE.Mesh(geo, mat(couleur));
    p.castShadow = true;
    pivot.add(p);
    const poignee = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mat('#F2D9A0'));
    poignee.position.set(largeur - 0.15, 1.05, 0.07); pivot.add(poignee);
    if (texte) {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(largeur * 0.8, 0.22), basique(0xffffff, { map: T.panneau(texte, '#F6F1E7', '#2B2233', 384, 64) }));
      pl.position.set(largeur / 2, 1.75, 0.05); pivot.add(pl);
      const pl2 = pl.clone(); pl2.rotation.y = Math.PI; pl2.position.z = -0.05; pivot.add(pl2);
    }
    if (axe === 'x') pivot.position.set(x - largeur / 2, 0, z);
    else { pivot.position.set(x, 0, z + largeur / 2); pivot.rotation.y = Math.PI / 2; }
    this.scene.add(pivot);
    const s = axe === 'x'
      ? this.solide(x - largeur / 2, 0, z - 0.12, x + largeur / 2, 2.3, z + 0.12)
      : this.solide(x - 0.12, 0, z - largeur / 2, x + 0.12, 2.3, z + largeur / 2);
    const porte = { nom, pivot, solide: s, ouverte: false, cible: 0, angle: 0, base: pivot.rotation.y, verrou: false };
    this.portes[nom] = porte;
    return porte;
  }

  ouvrir(nom, ouvrir = true) {
    const p = this.portes[nom];
    if (!p) return;
    p.ouverte = ouvrir;
    p.cible = ouvrir ? -Math.PI * 0.55 : 0;
    p.solide.actif = !ouvrir;
  }

  arbre(x, z, s = 1, decoupe = false) {
    if (decoupe) {
      // Arbre en contreplaqué : plat, avec son étai à l'arrière.
      this.boite(x, 0, z, 0.15, 1.6 * s, 0.15, mat('#8a5a3b'), { solide: true });
      const geo = new THREE.CircleGeometry(1.5 * s, 10); geo.translate(x, 3 * s, z);
      this.ajouterGeo(geo, mat('#6fae90', { side: THREE.DoubleSide }));
      this.boite(x, 0, z - 0.8 * s, 0.1, 2.2 * s, 0.1, mat('#c9a877', { map: T.contreplaque() }), { solide: false, rot: 0.6 });
      return;
    }
    const tronc = new THREE.CylinderGeometry(0.16 * s, 0.22 * s, 2 * s, 7); tronc.translate(x, s, z);
    this.ajouterGeo(tronc, mat('#8a5a3b'));
    const f = new THREE.IcosahedronGeometry(1.4 * s, 1); f.translate(x, 2.6 * s, z);
    this.ajouterGeo(f, mat('#6fae90'));
    this.solide(x - 0.25, 0, z - 0.25, x + 0.25, 2, z + 0.25, { camera: false });
  }

  lampadaire(x, z) {
    this.boite(x, 0, z, 0.14, 3.6, 0.14, mat('#2B2233'));
    const g = new THREE.SphereGeometry(0.22, 10, 8); g.translate(x, 3.75, z);
    this.ajouterGeo(g, mat('#F6F1E7', { emissive: '#F2D9A0', ei: 0.9 }), false);
  }

  // Façade de maison : parfaite côté rue, contreplaqué et étais derrière (c'est un décor).
  facade(x, z, sens, couleur, ombreC, toitC, nom) {
    // sens = +1 : façade tournée vers +x ; -1 vers -x ; 'n'/'s' gérés par rotation simple sur x.
    const m = mat('#ffffff', { map: T.bardage(couleur, ombreC) });
    const mc = mat('#ffffff', { map: T.contreplaque() });
    const L = 9, H = 3.4, P = 3.2;
    const xf = x; // plan de la façade
    this.boite(xf, 0, z, 0.3, H, L, m);
    this.boite(xf - sens * P / 2, 0, z - L / 2, P, H, 0.25, m);
    this.boite(xf - sens * P / 2, 0, z + L / 2, P, H, 0.25, m);
    // Toit (seulement la moitié avant : vu de derrière, il s'arrête net).
    const forme = new THREE.Shape();
    forme.moveTo(0, 0); forme.lineTo(-sens * P, 0); forme.lineTo(-sens * P, 2.2); forme.lineTo(0, 0);
    const geo = new THREE.ExtrudeGeometry(forme, { depth: L + 0.8, bevelEnabled: false });
    geo.translate(0, 0, -(L + 0.8) / 2); geo.translate(xf + sens * 0.4, H, z);
    this.ajouterGeo(geo, mat(toitC, { map: T.tuiles(toitC) }));
    // Porte (fausse) et fenêtres éclairées.
    this.boite(xf + sens * 0.17, 0, z, 0.06, 2.2, 1.2, mat('#c96a4a'), { solide: false });
    for (const dz of [-2.8, 2.8]) {
      this.boite(xf + sens * 0.17, 1.1, z + dz, 0.06, 1.2, 1.4, mat('#fff3c8', { emissive: '#F2D9A0', ei: 0.6 }), { solide: false, ombre: false });
      this.boite(xf + sens * 0.2, 1.05, z + dz, 0.06, 0.12, 1.6, mat('#F6F1E7'), { solide: false });
    }
    // Arrière : contreplaqué et étais.
    this.boite(xf - sens * 0.17, 0, z, 0.04, H, L, mc, { solide: false });
    for (const dz of [-3, 0, 3]) {
      this.boite(xf - sens * 1.4, 0, z + dz, 2.6, 0.12, 0.12, mat('#8a5a3b'), { solide: false });
      const e = new THREE.BoxGeometry(0.12, 3.6, 0.12); e.rotateZ(sens * 0.75); e.translate(xf - sens * 1.25, 1.4, z + dz);
      this.ajouterGeo(e, mat('#8a5a3b'));
    }
    // Pochoir de décor derrière, lisible uniquement de dos.
    const pl = this.plan(xf - sens * 0.2, 2.2, z, 2.6, 0.5, sens > 0 ? -Math.PI / 2 : Math.PI / 2, basique(0xffffff, { map: T.panneau(nom, '#c9a877', '#2B2233', 384, 72) }));
    pl.material.transparent = false;
  }

  // Boîtier d'alimentation de l'Œil (on peut le débrancher).
  boitier(nom, x, z, rotY) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.9, 0.3), mat('#3a3340'));
    b.position.y = 1.0; b.castShadow = true; g.add(b);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.16), basique(0xffffff, { map: T.panneau(nom, '#E8402F', '#F6F1E7', 256, 80) }));
    pl.position.set(0, 1.3, 0.16); g.add(pl);
    const voyant = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), basique(0xE8402F));
    voyant.position.set(0.18, 1.12, 0.16); g.add(voyant);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 6), mat('#111111'));
    cable.position.set(0, 0.3, 0); g.add(cable);
    g.position.set(x, 0, z); g.rotation.y = rotY;
    this.scene.add(g);
    this.solide(x - 0.35, 0, z - 0.35, x + 0.35, 1.5, z + 0.35, { camera: false });
    this.objets[nom] = { groupe: g, voyant, pos: new THREE.Vector3(x, 1, z) };
  }

  marque(nom, x, z) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), basique(0xffffff, { map: T.marque(nom), transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.03, z);
    this.marques.add(m);
  }

  // ---------- Le plateau ----------
  construire() {
    const herbe = mat('#ffffff', { map: T.herbe() });
    const pave = mat('#ffffff', { map: T.pave() });
    const asph = mat('#ffffff', { map: T.asphalte() });
    const papier = mat('#ffffff', { map: T.papierPeint() });
    const parquet = mat('#ffffff', { map: T.parquet() });
    const blanc = mat('#F6F1E7');
    const bois = mat('#8a5a3b');
    const prune = mat('#2B2233');
    const sauge = mat('#7FB8A4');
    const creme = mat('#F2D9A0');
    const rec = mat('#E8402F');

    // --- Extérieur de la ville ---
    this.zone = 'rue';
    this.sol(-40, -75, 40, 70, herbe, 0, 4);
    this.sol(-4, -2, 4, 47.8, asph, 0.012, 3);
    this.sol(-6, -2, -4, 47.8, pave, 0.02); this.sol(4, -2, 6, 47.8, pave, 0.02);
    for (let z = 2; z < 46; z += 5) this.boite(0, 0.015, z, 0.18, 0.01, 2.2, blanc, { solide: false, ombre: false });
    // Allées des maisons
    this.sol(-11, 33, -6, 35, pave, 0.02); this.sol(6, 25, 11, 27, pave, 0.02); this.sol(-11, 11, -6, 13, pave, 0.02); this.sol(6, 39, 11, 41, pave, 0.02); this.sol(-11, 25, -6, 27, pave, 0.02); this.sol(6, 11, 11, 13, pave, 0.02);
    this.facade(-11.5, 34, 1, '#7FB8A4', '#5d9783', '#c96a4a', 'DÉCOR 03 — RIBOT');
    this.facade(-11.5, 26, 1, '#F2D9A0', '#d4b979', '#7FB8A4', 'DÉCOR 04');
    this.facade(-11.5, 12, 1, '#f0b7a4', '#cf917d', '#2B2233', 'DÉCOR 05');
    this.facade(11.5, 40, -1, '#F2D9A0', '#d4b979', '#c96a4a', 'DÉCOR 06');
    this.facade(11.5, 26, -1, '#7FB8A4', '#5d9783', '#F2D9A0', 'DÉCOR 07');
    this.facade(11.5, 12, -1, '#f0b7a4', '#cf917d', '#7FB8A4', 'DÉCOR 08');
    // Clôtures blanches et parterres
    for (const [x, z] of [[-8, 30], [-8, 38], [-8, 22], [-8, 16], [8, 22], [8, 30], [8, 36], [8, 16], [-8, 8], [8, 8]]) {
      this.boite(x, 0, z, 0.08, 0.8, 3, blanc, { tuile: 1 });
      for (let k = -1.4; k <= 1.4; k += 0.35) this.boite(x, 0, z + k, 0.1, 0.95, 0.1, blanc, { solide: false });
    }
    for (let i = 0; i < 14; i++) {
      const f = new THREE.SphereGeometry(0.16, 6, 5);
      f.translate(-9.5 + (i % 7) * 0.4, 0.15, 30.5 + Math.floor(i / 7) * 0.6);
      this.ajouterGeo(f, mat(i % 3 ? '#E8402F' : '#F2D9A0'), false);
    }
    // Boîte aux lettres de Noé
    this.boite(2.6, 0, 46.2, 0.1, 1, 0.1, bois);
    this.boite(2.6, 1, 46.2, 0.35, 0.3, 0.55, rec, { solide: false });
    this.points.boiteLettres = new THREE.Vector3(2.6, 1, 46.2);
    for (const [x, z] of [[-6.5, 44], [6.5, 30], [-6.5, 18], [6.5, 6], [-6.5, 4]]) this.lampadaire(x, z);
    for (const [x, z, s] of [[-17, 44, 1.1], [17, 33, 1], [-17, 19, 1.2], [17, 18, 1], [-18, 6, 1], [16, 4, 0.9], [-25, 30, 1.3], [25, 24, 1.2], [-30, 12, 1.1], [30, 40, 1]]) this.arbre(x, z, s);
    for (const [x, z] of [[-34, 50], [-30, 58], [34, 52], [28, 60], [-36, 30], [36, 14], [-36, -10], [36, -30]]) this.arbre(x, z, 1.3, true);

    // --- Maison de Noé (intérieur) ---
    this.zone = 'maison';
    this.salle({ x0: -5, z0: 48, x1: 5, z1: 58, h: 3, mInt: papier, mExt: mat('#ffffff', { map: T.bardage('#F6F1E7', '#d9d0bd') }), msol: parquet, portes: { n: [{ c: 0, l: 1.4 }] }, toit: '#c96a4a' });
    this.porte('maison', 0, 48, 'x', 1.4, '#c96a4a');
    this.ouvrir('maison', true);
    this.boite(3, 0, 55.5, 2, 0.5, 3, creme);  // lit
    this.boite(3, 0.5, 56.6, 1.9, 0.2, 0.7, blanc, { solide: false });
    this.boite(-3.6, 0, 55, 1.4, 0.8, 0.7, bois); // commode
    this.boite(-3.5, 0, 51, 1.6, 0.75, 1, bois); // table
    this.boite(-4.6, 0, 51.2, 0.5, 0.45, 0.5, sauge); this.boite(-2.4, 0, 51.2, 0.5, 0.45, 0.5, sauge);
    this.boite(4.3, 0, 50, 0.6, 1.8, 1.6, bois); // bibliothèque
    this.plan(0, 1.9, 57.88, 1.2, 1.6, Math.PI, basique(0xffffff, { map: T.affiche('NOÉ', 'ON T\'AIME', '#E8402F') }));
    this.plan(-4.88, 2.1, 53, 0.9, 0.3, Math.PI / 2, basique(0xffffff, { map: T.panneau('07:42', '#2B2233', '#E8402F', 256, 80) }));
    this.points.depart = new THREE.Vector3(0, 0, 54);
    this.points.porteMaison = new THREE.Vector3(0, 0, 47);

    // --- La Place ---
    this.zone = 'place';
    this.sol(-23, -35, 23, -2, pave, 0.02);
    this.sol(-3, -42, 3, -35, pave, 0.02);
    const bassin = new THREE.CylinderGeometry(2.6, 2.8, 0.6, 20); bassin.translate(0, 0.3, -18);
    this.ajouterGeo(bassin, blanc);
    const eau = new THREE.CircleGeometry(2.4, 20); eau.rotateX(-Math.PI / 2); eau.translate(0, 0.55, -18);
    this.ajouterGeo(eau, mat('#9fd3e0', { emissive: '#7FB8A4', ei: 0.3 }), false);
    const pilier = new THREE.CylinderGeometry(0.3, 0.45, 2.2, 10); pilier.translate(0, 1.1, -18);
    this.ajouterGeo(pilier, blanc);
    this.solide(-2.7, 0, -20.7, 2.7, 0.6, -15.3);
    this.solide(-0.5, 0, -18.5, 0.5, 2.2, -17.5);
    for (const [x, z, r] of [[-6, -10, 0], [6, -10, 0], [-6, -26, 0], [6, -26, 0]]) {
      this.boite(x, 0.4, z, 2, 0.1, 0.6, bois, { rot: r }); this.boite(x, 0, z, 1.8, 0.4, 0.1, prune, { rot: r, solide: false });
    }
    for (const [x, z] of [[-9, -4], [9, -4], [-9, -32], [9, -32], [0, -36]]) this.lampadaire(x, z);
    for (const [x, z, s] of [[-18, -32, 1], [18, -32, 1.1], [-26, -16, 1.2], [26, -8, 1]]) this.arbre(x, z, s);
    this.plan(0, 2.6, -3.2, 3.2, 0.7, 0, basique(0xffffff, { map: T.panneau('CLAIRVAL ♥ NOÉ', '#E8402F', '#F6F1E7') }));
    this.boite(0, 0, -3.3, 0.12, 2.3, 0.12, prune); this.boite(-1.5, 0, -3.3, 0.12, 2.3, 0.12, prune); this.boite(1.5, 0, -3.3, 0.12, 2.3, 0.12, prune);
    // Boulangerie (façade seule)
    this.facade(16, -17, -1, '#F2D9A0', '#d4b979', '#E8402F', 'DÉCOR 11 — BOULANGERIE');
    this.plan(15.8, 3.0, -17, 3, 0.6, -Math.PI / 2, basique(0xffffff, { map: T.panneau('BOULANGERIE', '#F6F1E7', '#c96a4a') }));
    // Kiosque à affiches
    const kiosque = new THREE.CylinderGeometry(0.7, 0.7, 2.6, 12); kiosque.translate(8, 1.3, -14);
    this.ajouterGeo(kiosque, sauge); this.solide(7.3, 0, -14.7, 8.7, 2.6, -13.3);
    this.plan(8, 1.4, -13.28, 1, 1.4, 0, basique(0xffffff, { map: T.affiche('SOURIEZ', 'vous êtes chez vous', '#7FB8A4') }));
    this.plan(7.28, 1.4, -14, 1, 1.4, -Math.PI / 2, basique(0xffffff, { map: T.affiche('MERCI NOÉ', '30 ans d\'antenne', '#c96a4a') }));

    // --- Le Café ---
    this.zone = 'cafe';
    const carrelage = mat('#ffffff', { map: T.carrelage() });
    this.salle({ x0: -21, z0: -27, x1: -11, z1: -7, h: 3.2, mInt: mat('#ffffff', { map: T.bardage('#F2D9A0', '#d4b979') }), mExt: mat('#ffffff', { map: T.bardage('#c96a4a', '#a3533a') }), msol: carrelage, portes: { e: [{ c: -17, l: 1.6 }] }, toit: '#2B2233' });
    this.porte('cafe', -11, -17, 'z', 1.6, '#7FB8A4');
    this.ouvrir('cafe', true);
    this.mur('x', -21, -21, -11, 3.2, mat('#ffffff', { map: T.bardage('#F2D9A0', '#d4b979') }), null, [{ c: -13, l: 1.2 }]);
    this.porte('reserve', -13, -21, 'x', 1.2, '#2B2233', 'PRIVÉ');
    this.plan(-10.85, 3.5, -17, 4, 0.8, Math.PI / 2, basique(0xffffff, { map: T.panneau('CAFÉ DE LA PLACE', '#2B2233', '#F2D9A0') }));
    this.boite(-19.5, 0, -14, 1, 1.1, 8, bois); // comptoir
    this.boite(-19.5, 1.1, -14, 1.1, 0.08, 8.1, creme, { solide: false });
    this.boite(-20.8, 1.2, -14, 0.3, 0.06, 7, bois, { solide: false });
    for (let k = 0; k < 7; k++) { const b = new THREE.CylinderGeometry(0.06, 0.06, 0.3, 6); b.translate(-20.8, 1.42, -17 + k); this.ajouterGeo(b, mat(k % 2 ? '#7FB8A4' : '#E8402F'), false); }
    for (const [x, z] of [[-15, -10], [-13, -13], [-15.5, -15], [-13, -18]]) {
      const t = new THREE.CylinderGeometry(0.5, 0.5, 0.06, 12); t.translate(x, 0.75, z); this.ajouterGeo(t, blanc);
      const pied = new THREE.CylinderGeometry(0.05, 0.05, 0.75, 6); pied.translate(x, 0.375, z); this.ajouterGeo(pied, prune);
      this.solide(x - 0.5, 0, z - 0.5, x + 0.5, 0.8, z + 0.5, { camera: false });
      this.boite(x + 0.7, 0, z, 0.45, 0.45, 0.45, rec, { solide: false });
    }
    // Télé du café : affiche le direct de l'Œil (rendu dans une texture).
    this.boite(-17, 1.9, -20.75, 1.7, 1.1, 0.3, prune, { solide: false });
    const tv = this.plan(-17, 2.45, -20.58, 1.5, 0.9, 0, basique(0x111111));
    this.objets.tvCafe = tv;
    this.points.tvCafe = new THREE.Vector3(-17, 0, -19.2);
    this.points.comptoir = new THREE.Vector3(-18.6, 0, -13);
    // Réserve (accessible caméra coupée)
    this.sol(-21, -27, -11, -21, mat('#ffffff', { map: T.beton() }), 0.015);
    this.boite(-20.3, 0, -24, 1, 2.2, 5, mat('#c9a877', { map: T.contreplaque() }));
    for (let k = 0; k < 5; k++) {
      const tete = new THREE.SphereGeometry(0.16, 12, 10); tete.translate(-19.6, 1.55, -26 + k * 1.0);
      this.ajouterGeo(tete, mat('#f0c9a5'));
    }
    this.boite(-14, 0, -26, 2.4, 0.9, 1, bois);
    this.points.reserve = new THREE.Vector3(-14, 1, -25.2);

    // --- L'École ---
    this.zone = 'ecole';
    const murEcole = mat('#ffffff', { map: T.bardage('#F6F1E7', '#ddd3be') });
    const extEcole = mat('#ffffff', { map: T.bardage('#c96a4a', '#a3533a') });
    this.salle({ x0: -4, z0: -50, x1: 4, z1: -42, h: 3.4, mInt: murEcole, mExt: extEcole, msol: carrelage, portes: { s: [{ c: 0, l: 1.8 }], o: [{ c: -46, l: 1.4 }], e: [{ c: -46, l: 1.4 }], n: [{ c: 0, l: 1.8 }] } });
    this.salle({ x0: -14, z0: -56, x1: -4, z1: -42, h: 3.4, mInt: murEcole, mExt: extEcole, msol: parquet, portes: {} });
    this.salle({ x0: 4, z0: -50, x1: 14, z1: -42, h: 3.4, mInt: murEcole, mExt: extEcole, msol: parquet, portes: {} });
    this.salle({ x0: -14, z0: -64, x1: 14, z1: -50, h: 5, mInt: mat('#ffffff', { map: T.bardage('#7FB8A4', '#5d9783') }), mExt: extEcole, msol: parquet, portes: { n: [{ c: 8, l: 1.6 }] } });
    this.toit(0, 3.4, -46, 28.8, 8.8, '#2B2233');
    this.plan(0, 3.9, -41.8, 3.4, 0.7, 0, basique(0xffffff, { map: T.panneau('ÉCOLE DE CLAIRVAL', '#F6F1E7', '#2B2233') }));
    this.porte('ecole', 0, -42, 'x', 1.8, '#7FB8A4'); this.ouvrir('ecole', true);
    this.porte('classe', -4, -46, 'z', 1.4, '#F2D9A0', 'CLASSE'); this.ouvrir('classe', true);
    this.porte('bureau', 4, -46, 'z', 1.4, '#E8402F', 'BUREAU');
    this.porte('gymnase', 0, -50, 'x', 1.8, '#2B2233', 'GYMNASE');
    this.porte('secours', 8, -64, 'x', 1.6, '#E8402F', 'SORTIE DE SECOURS');
    // Classe : bureaux en grille, tableau
    this.points.places = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const x = -11.5 + i * 2.6, z = -52 + j * 2.6;
      this.boite(x, 0, z, 1.2, 0.75, 0.7, bois); this.boite(x, 0, z + 0.75, 0.5, 0.45, 0.5, sauge, { solide: false });
      this.points.places.push(new THREE.Vector3(x, 0, z + 0.75));
    }
    this.boite(-13.85, 0.9, -49, 0.1, 1.4, 5, mat('#2f4a3e'), { solide: false });
    this.plan(-13.78, 1.6, -49, 4.4, 1.1, Math.PI / 2, basique(0xffffff, { map: T.panneau('NOÉ RESTE ?  OUI', '#2f4a3e', '#F6F1E7') }));
    this.boite(-6.5, 0, -44.5, 1.8, 0.8, 0.8, bois);
    this.points.maitresse = new THREE.Vector3(-6.5, 0, -45.6);
    // Bureau : armoire, plan du plateau
    this.boite(12.5, 0, -48, 1.4, 2, 0.6, prune);
    this.boite(9, 0, -47, 2, 0.78, 1, bois);
    this.points.bureau = new THREE.Vector3(9, 1, -47);
    // Gymnase : tapis, espaliers, gradins
    for (let k = 0; k < 5; k++) this.boite(-13.6, 0, -62 + k * 1.2, 0.2, 3.6, 0.9, mat('#c9a877'), { solide: k === 0 });
    for (let k = 0; k < 3; k++) this.boite(4 + k * 3, 0, -57, 2.6, 0.2, 1.8, mat('#3c5fb0'), { solide: false });
    for (let r = 0; r < 3; r++) this.boite(-5, r * 0.5, -61.5 + r * 0.9, 12, 0.5, 0.9, bois);
    this.points.gymnase = new THREE.Vector3(0, 0, -56);
    this.points.secours = new THREE.Vector3(8, 0, -63);

    // --- Cyclorama : le ciel est un mur peint ---
    this.zone = 'cyclo';
    const ciel = new THREE.MeshBasicMaterial({ map: T.ciel(), fog: false });
    const H = 28;
    const cyclo = (x0, z0, x1, z1) => {
      const l = Math.hypot(x1 - x0, z1 - z0);
      const p = new THREE.Mesh(new THREE.PlaneGeometry(l, H), ciel);
      p.position.set((x0 + x1) / 2, H / 2 - 0.5, (z0 + z1) / 2);
      p.lookAt(0, H / 2, -2);
      this.scene.add(p);
      this.solide(Math.min(x0, x1) - 0.2, 0, Math.min(z0, z1) - 0.2, Math.max(x0, x1) + 0.2, H, Math.max(z0, z1) + 0.2);
      return p;
    };
    this.cyclo = [cyclo(-40, 70, 40, 70), cyclo(-40, -75, -40, 70), cyclo(40, -75, 40, 70), cyclo(-40, -75, 6.9, -75), cyclo(9.1, -75, 40, -75)];
    const panneauPorte = this.plan(8, 1.15, -74.9, 2.2, 2.3, 0, ciel);
    this.objets.portePeinte = panneauPorte;
    this.porte('cyclo', 8, -75.1, 'x', 2.0, '#9fd3e0');
    this.portes.cyclo.pivot.visible = false;
    this.boite(8, 2.3, -75, 2.2, H - 2.3, 0.3, mat('#c9a877', { map: T.contreplaque() }), { solide: false });
    this.points.portePeinte = new THREE.Vector3(8, 0, -73.5);
    this.points.derriereEcole = new THREE.Vector3(8, 0, -66);
    // Rampe de projecteurs cachés dans les arbres et dans le « ciel »
    for (const [x, z] of [[-17, 19], [17, 33], [-26, -16], [25, 24], [0, 60], [-30, -50], [30, -60]]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 0.6, 8), mat('#111111'));
      p.position.set(x, 5.2, z); p.rotation.x = 0.8; this.scene.add(p);
    }

    // --- Coulisses (derrière le cyclorama) ---
    this.zone = 'coulisses';
    const beton = mat('#ffffff', { map: T.beton() });
    const murC = mat('#2B2233');
    this.sol(-42, -128, 42, -75.2, beton, 0.01, 4);
    this.boite(0, 0, -128, 84, 12, 0.4, murC);
    this.boite(-42, 0, -101.5, 0.4, 12, 53, murC);
    this.boite(42, 0, -101.5, 0.4, 12, 53, murC);
    this.boite(0, 12, -101.5, 84, 0.3, 53, mat('#18131c'), { corps: false, ombre: false });
    // Dos du cyclorama : contreplaqué et étais
    this.boite(-16.5, 0, -75.35, 47, H, 0.1, mat('#ffffff', { map: T.contreplaque() }), { solide: false, tuile: 4 });
    this.boite(24.5, 0, -75.35, 31, H, 0.1, mat('#ffffff', { map: T.contreplaque() }), { solide: false, tuile: 4 });
    for (let x = -36; x <= 36; x += 6) { if (Math.abs(x - 8) < 3) continue; const e = new THREE.BoxGeometry(0.2, 9, 0.2); e.rotateX(-0.6); e.translate(x, 3.6, -78); this.ajouterGeo(e, bois); this.solide(x - 0.2, 0, -80.5, x + 0.2, 2, -76); }
    // Poutres et projecteurs au plafond
    for (let x = -36; x <= 36; x += 12) this.boite(x, 11, -101.5, 0.4, 0.4, 52, prune, { solide: false });
    // Portants de costumes identiques
    for (let r = 0; r < 3; r++) {
      const z = -84 - r * 3;
      this.boite(-24, 1.8, z, 6, 0.06, 0.06, prune, { solide: false });
      this.boite(-27, 0, z, 0.08, 1.85, 0.08, prune); this.boite(-21, 0, z, 0.08, 1.85, 0.08, prune);
      for (let k = 0; k < 10; k++) this.boite(-26.6 + k * 0.58, 0.85, z, 0.5, 0.9, 0.12, mat(r === 1 ? '#c94f3a' : '#7FB8A4'), { solide: false });
      this.solide(-27, 0, z - 0.4, -21, 1.8, z + 0.4, { camera: false });
    }
    this.plan(-24, 2.4, -83.9, 3, 0.4, 0, basique(0xffffff, { map: T.panneau('COSTUMES — NOÉ (x 41)', '#F6F1E7', '#2B2233', 512, 72) }));
    // Caisses
    for (const [x, z, h] of [[-10, -84, 1.2], [-8.6, -84, 0.8], [-10, -86, 1.6], [20, -96, 1.2], [22, -96, 1.2], [21, -97.5, 2.4], [30, -84, 1.2]]) this.boite(x, 0, z, 1.2, h, 1.2, mat('#ffffff', { map: T.contreplaque() }), { tuile: 1.2 });
    this.plan(0, 5, -127.7, 8, 1.6, 0, basique(0xffffff, { map: T.panneau('SILENCE — ON TOURNE', '#E8402F', '#F6F1E7') }));
    // Loge
    const murLoge = mat('#ffffff', { map: T.bardage('#c96a4a', '#a3533a') });
    this.salle({ x0: -40, z0: -104, x1: -28, z1: -92, h: 3, mInt: mat('#ffffff', { map: T.papierPeint() }), mExt: murLoge, msol: parquet, portes: { e: [{ c: -98, l: 1.4 }] } });
    this.porte('loge', -28, -98, 'z', 1.4, '#F2D9A0', 'LOGE — NOÉ'); this.ouvrir('loge', true);
    this.boite(-39.5, 0, -98, 0.8, 0.8, 6, bois);
    for (let k = 0; k < 6; k++) { const s = new THREE.SphereGeometry(0.09, 8, 6); s.translate(-39.84, 2.6, -100.5 + k); this.ajouterGeo(s, mat('#fff3c8', { emissive: '#F2D9A0', ei: 1 }), false); }
    this.points.miroir = { pos: new THREE.Vector3(-39.85, 1.65, -98), largeur: 4.6, hauteur: 1.6 };
    this.points.loge = new THREE.Vector3(-33, 0, -98);
    this.points.mannequins = [];
    for (let k = 0; k < 5; k++) this.points.mannequins.push(new THREE.Vector3(-36 + k * 1.6, 0, -93.5));
    // Régie
    this.zone = 'regie';
    const murR = mat('#3a3340');
    this.salle({ x0: -10, z0: -126, x1: 10, z1: -110, h: 3.6, mInt: murR, mExt: mat('#ffffff', { map: T.contreplaque() }), msol: mat('#2B2233'), portes: { s: [{ c: 0, l: 1.8 }] } });
    this.porte('regie', 0, -110, 'x', 1.8, '#E8402F', 'RÉGIE');
    this.plan(0, 3.2, -109.85, 3, 0.5, 0, basique(0xffffff, { map: T.panneau('● ANTENNE', '#E8402F', '#F6F1E7', 384, 64) }));
    this.boite(0, 0, -122.8, 14, 0.95, 1.4, prune);
    this.boite(0, 0.95, -122.9, 14, 0.06, 1.5, mat('#18131c'), { solide: false });
    for (let k = 0; k < 40; k++) { const b = new THREE.BoxGeometry(0.12, 0.05, 0.12); b.translate(-6.5 + (k % 20) * 0.68, 1.02, -122.6 + Math.floor(k / 20) * 0.4); this.ajouterGeo(b, mat(['#E8402F', '#F2D9A0', '#7FB8A4'][k % 3], { emissive: ['#E8402F', '#F2D9A0', '#7FB8A4'][k % 3], ei: 0.6 }), false); }
    // Mur d'écrans : 4 en direct, les autres sur la mire.
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) {
      const x = -8 + i * 4, y = 1.75 + j * 1.25;
      this.boite(x, y - 0.62, -125.75, 2.15, 1.24, 0.2, mat('#111111'), { solide: false });
      const direct = (i === 2) || (i === 1 && j === 1) || (i === 3 && j === 0);
      const e = this.plan(x, y, -125.62, 2.0, 1.12, 0, basique(0xffffff, { map: direct ? null : T.mire() }));
      if (direct) this.ecransDirect.push(e);
    }
    // Fauteuil du réalisateur, levier, l'Œil de réserve
    this.boite(-3, 0, -119.5, 0.8, 0.5, 0.8, rec); this.boite(-3, 0.5, -119.15, 0.8, 0.8, 0.12, rec, { solide: false });
    this.points.fauteuil = new THREE.Vector3(-3, 0, -118.6);
    this.boite(5, 0, -120.5, 0.6, 1.1, 0.6, mat('#3a3340'));
    const levier = new THREE.Group(); const tige = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 6), mat('#F6F1E7')); tige.position.y = 0.3; levier.add(tige);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), mat('#E8402F')); pom.position.y = 0.62; levier.add(pom);
    levier.position.set(5, 1.1, -120.5); levier.rotation.x = -0.5; this.scene.add(levier);
    this.objets.levier = levier;
    this.points.levier = new THREE.Vector3(5, 0, -119.4);
    this.points.oeilReserve = new THREE.Vector3(0, 0, -117);
    this.boite(0, 0, -117.6, 0.5, 0.9, 0.5, mat('#18131c'));
    this.plan(0, 0.55, -117.34, 0.46, 0.14, 0, basique(0xffffff, { map: T.panneau('ŒIL — RÉSERVE', '#E8402F', '#F6F1E7', 256, 72) }));
    for (const [x, z] of [[-6, -114], [6, -114], [0, -120]]) {
      const g = new THREE.SphereGeometry(0.16, 10, 8); g.translate(x, 3.45, z);
      this.ajouterGeo(g, mat('#fff3c8', { emissive: '#F2D9A0', ei: 1 }), false);
    }
    this.plan(5, 1.95, -120.2, 1.2, 0.3, 0, basique(0xffffff, { map: T.panneau('FIN DE DIFFUSION', '#2B2233', '#E8402F', 384, 64) }));
    this.points.regie = new THREE.Vector3(0, 0, -112);
    this.points.coulisses = new THREE.Vector3(8, 0, -79);

    // Boîtiers de l'Œil
    this.zone = 'rue';
    this.boitier('ŒIL-01', -14.2, 30, Math.PI / 2);
    this.boitier('ŒIL-02', -23, -12, Math.PI / 2);
    this.boitier('ŒIL-03', 18.8, -20, -Math.PI / 2);
    this.boitier('ŒIL-04', 15.4, -46, Math.PI / 2);
    this.boitier('ŒIL-05', -26, -104, Math.PI / 2);
    this.boitier('ŒIL-06', 14, -108, -Math.PI / 2);

    // Marques au sol (révélées en regardant la caméra)
    for (const [n, x, z] of [['RIBOT', -8.5, 34], ['FACTEUR', 4, 30], ['NOÉ', 0, 44], ['JOGGEUR', -5, 20], ['SERVEUR', -18.6, -13.5], ['CLIENTE 2', -13, -12], ['NOÉ', -16, -15], ['FIGURANT 9', 4, -9], ['FIGURANT 12', -4, -27], ['MAÎTRESSE', -6.5, -45.6], ['NOÉ', 0, -46], ['PUBLIC', 0, -58]]) this.marque(n, x, z);
    // Inscriptions hors antenne : on les voit seulement à la lampe, caméra coupée.
    const ecr = (t, x, y, z, r, w = 3) => this.plan(x, y, z, w, w * 0.25, r, basique(0xffffff, { map: T.panneau(t, '#2B2233', '#E8402F', 512, 128), transparent: true, opacity: 0.9 }), this.decorsHorsAntenne);
    ecr('IL NOUS VOIT', -11.2, 1.6, 30, -Math.PI / 2);
    ecr('NE PAS REGARDER L\'ŒIL', 15.6, 1.6, -17, Math.PI / 2, 3.4);
    ecr('SOURIRE = CONTRAT', -20.8, 2, -10, Math.PI / 2);
    ecr('PRISE 9 412', 13.8, 2.2, -58, -Math.PI / 2);
    ecr('LA SORTIE EST PEINTE', 0, 2.2, -63.8, 0, 3.6);
  }

  finaliser() {
    for (const l of this.lots.values()) {
      if (!this.groupesZone[l.zone]) { this.groupesZone[l.zone] = new THREE.Group(); this.scene.add(this.groupesZone[l.zone]); }
      const geo = mergeGeometries(l.geos.map((g) => (g.index ? g.toNonIndexed() : g)), false);
      l.geos.forEach((g) => g.dispose());
      const m = new THREE.Mesh(geo, l.mat);
      m.receiveShadow = true;
      m.castShadow = l.ombre;
      m.matrixAutoUpdate = false;
      m.updateMatrix();
      this.groupesZone[l.zone].add(m);
    }
    this.lots.clear();
  }

  // ---------- Physique simple ----------
  _proches(x0, z0, x1, z1) {
    const res = new Set();
    for (let i = Math.floor(Math.min(x0, x1) / CELLULE); i <= Math.floor(Math.max(x0, x1) / CELLULE); i++)
      for (let j = Math.floor(Math.min(z0, z1) / CELLULE); j <= Math.floor(Math.max(z0, z1) / CELLULE); j++) {
        const l = this.grille.get(i + ',' + j);
        if (l) for (const s of l) res.add(s);
      }
    return res;
  }

  // Pousse un cylindre (x, z, rayon) hors des boîtes. Retourne true s'il y a eu contact.
  resoudre(p, r, y0 = 0.25, y1 = 1.7) {
    let contact = false;
    for (let it = 0; it < 2; it++) {
      for (const s of this._proches(p.x - r, p.z - r, p.x + r, p.z + r)) {
        if (!s.actif || !s.corps || s.y1 < y0 || s.y0 > y1) continue;
        const cx = Math.max(s.x0, Math.min(p.x, s.x1));
        const cz = Math.max(s.z0, Math.min(p.z, s.z1));
        const dx = p.x - cx, dz = p.z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        contact = true;
        if (d2 > 1e-8) {
          const d = Math.sqrt(d2);
          p.x = cx + dx / d * r; p.z = cz + dz / d * r;
        } else {
          const g = p.x - s.x0, dr = s.x1 - p.x, h = p.z - s.z0, b = s.z1 - p.z;
          const m = Math.min(g, dr, h, b);
          if (m === g) p.x = s.x0 - r; else if (m === dr) p.x = s.x1 + r; else if (m === h) p.z = s.z0 - r; else p.z = s.z1 + r;
        }
      }
    }
    return contact;
  }

  // Lancer de rayon segment a→b : fraction [0,1] du premier obstacle (pour la caméra et la vue).
  rayon(a, b, camera = true) {
    let tMin = 1;
    const d = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
    for (const s of this._proches(a.x, a.z, b.x, b.z)) {
      if (!s.actif || (camera && !s.camera)) continue;
      let t0 = 0, t1 = tMin;
      let ok = true;
      for (const [o, dd, mn, mx] of [[a.x, d.x, s.x0, s.x1], [a.y, d.y, s.y0, s.y1], [a.z, d.z, s.z0, s.z1]]) {
        if (Math.abs(dd) < 1e-9) { if (o < mn || o > mx) { ok = false; break; } continue; }
        let ta = (mn - o) / dd, tb = (mx - o) / dd;
        if (ta > tb) { const k = ta; ta = tb; tb = k; }
        t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
        if (t0 > t1) { ok = false; break; }
      }
      if (ok && t0 < tMin) tMin = t0;
    }
    return tMin;
  }

  maj(dt) {
    for (const p of Object.values(this.portes)) {
      p.angle += (p.cible - p.angle) * (1 - Math.exp(-dt * 8));
      p.pivot.rotation.y = p.base + p.angle;
    }
  }
}

// Mannequins à l'effigie de Noé dans la loge : immobiles... presque.
export function placerMannequins(monde, scene) {
  return monde.points.mannequins.map((p) => {
    const h = creerHumain({ haut: '#c94f3a', bas: '#3d3a4a', visage: 'lisse', cheveux: '#5b3b2b' });
    h.racine.position.copy(p); h.racine.rotation.y = Math.PI;
    scene.add(h.racine);
    return h;
  });
}
