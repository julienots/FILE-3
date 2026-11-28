// Monde d'une couche : géométrie statique fusionnée (peu d'appels de dessin), physique
// cannon-es, objets dynamiques, mécanismes (portes, plaques, cibles), éléments du code
// (murs bugués, chemins cachés, pare-feu), ponts fragiles et historique de rembobinage.
import * as THREE from 'three';
import * as CANNON from '../vendor/cannon-es.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { PALETTE as P, GROUPE as G, GRAVITE } from './config.js';
import { TAILLE_TEXTURE } from './textures.js';

const TOUT = -1;
const PAS_HISTO = 0.1;
const LONG_HISTO = 70;

function geoBoite(w, h, d, taille) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (taille) {
    const uv = g.attributes.uv;
    const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) {
      for (let i = 0; i < 4; i++) {
        const k = f * 4 + i;
        uv.setXY(k, uv.getX(k) * dims[f][0] / taille, uv.getY(k) * dims[f][1] / taille);
      }
    }
  }
  return g;
}

export const TYPES_OBJETS = {
  carton: { dims: [0.6, 0.6, 0.6], masse: 10, mat: 'carton' },
  caisse: { dims: [0.9, 0.9, 0.9], masse: 30, mat: 'caisseBois' },
  ballon: { rayon: 0.28, masse: 1.5, mat: 'ballon', rebond: true },
  palette: { dims: [1.3, 0.16, 1.0], masse: 14, mat: 'palette' },
  chaise: { dims: [0.5, 0.95, 0.5], masse: 6, mat: 'eau', chaise: true },
  bidon: { dims: [0.55, 0.85, 0.55], masse: 18, mat: 'eau', cylindre: true },
};

export class Monde {
  constructor(jeu, textures, def) {
    this.jeu = jeu;
    this.tex = textures;
    this.def = def;
    this.racine = new THREE.Group();
    this.phys = new CANNON.World({ gravity: new CANNON.Vec3(0, GRAVITE, 0) });
    this.phys.broadphase = new CANNON.SAPBroadphase(this.phys);
    this.phys.allowSleep = true;
    this.phys.solver.iterations = 8;
    this.matSol = new CANNON.Material('sol');
    this.matJoueur = new CANNON.Material('joueur');
    this.matBallon = new CANNON.Material('ballon');
    this.phys.defaultContactMaterial.friction = 0.45;
    this.phys.defaultContactMaterial.restitution = 0.08;
    this.phys.addContactMaterial(new CANNON.ContactMaterial(this.matJoueur, this.matSol, { friction: 0, restitution: 0 }));
    this.phys.addContactMaterial(new CANNON.ContactMaterial(this.matBallon, this.matSol, { friction: 0.3, restitution: 0.75 }));
    this.phys.addContactMaterial(new CANNON.ContactMaterial(this.matJoueur, this.matBallon, { friction: 0, restitution: 0.3 }));

    this.statiques = {};
    this.bords = [];
    this.objets = [];
    this.portes = [];
    this.plaques = [];
    this.cibles = [];
    this.zones = [];
    this.fragments = [];
    this.noyaux = [];
    this.parefeux = [];
    this.ventilos = [];
    this.ponts = [];
    this.vacillants = [];
    this.glitchs = [];
    this.mortJoueur = -10;
    this.acteurs = [];
    this.signaux = {};
    this.signauxScript = {};
    this.historique = [];
    this.tHisto = 0;
    this.compteur = 0;
    this.t = 0;
    this.solMort = -25;
    this.caches = new THREE.Group();
    this.caches.visible = false;
    this.racine.add(this.caches);
    this.creerMateriaux();
  }

  creerMateriaux() {
    const T = this.tex;
    const L = (o) => new THREE.MeshLambertMaterial(o);
    this.mats = {
      moquette: L({ map: T.moquette }),
      mur: L({ map: T.mur }),
      plafond: L({ map: T.plafond, emissive: 0x2a2418 }),
      carrelage: L({ map: T.carrelage }),
      carrelageBlanc: L({ map: T.carrelageBlanc }),
      bois: L({ map: T.bois }),
      caisseBois: L({ map: T.caisse }),
      palette: L({ map: T.bois }),
      ballon: L({ map: T.ballon }),
      tuiles: L({ map: T.tuiles }),
      bardage: L({ map: T.bardage }),
      bardageEau: L({ map: T.bardageEau }),
      brique: L({ map: T.brique }),
      feuillage: L({ map: T.feuillage }),
      ecorce: L({ map: T.ecorce }),
      porteBois: L({ map: T.porte }),
      livres: L({ map: T.livres }),
      tapis: L({ map: T.tapis }),
      tableau: L({ map: T.tableau }),
      horloge: L({ map: T.horloge }),
      panneau: L({ map: T.panneau }),
      metal: L({ color: 0xcfd8d6, emissive: 0x1a2220 }),
      plinthe: L({ color: 0xfff6dc }),
      tissu: L({ color: 0x3fa6a1 }),
      fenetre: new THREE.MeshBasicMaterial({ map: T.fenetre }),
      fenetreOmbre: new THREE.MeshBasicMaterial({ map: T.fenetreOmbre }),
      fenetreNoire: new THREE.MeshBasicMaterial({ map: T.fenetreNoire }),
      ecran: new THREE.MeshBasicMaterial({ map: T.ecran }),
      ampoule: new THREE.MeshBasicMaterial({ color: 0xffe9a8 }),
      carton: L({ map: T.carton }),
      beton: L({ map: T.beton }),
      asphalte: L({ map: T.asphalte }),
      herbe: L({ map: T.herbe }),
      grille: L({ map: T.grille, emissive: 0x0b2624 }),
      corail: L({ color: P.cor }),
      eau: L({ color: P.eau }),
      encre: L({ color: P.enc }),
      murUni: L({ color: P.mur }),
      moqUni: L({ color: P.moq }),
      neon: new THREE.MeshBasicMaterial({ color: 0xfffbe6 }),
      neonCorail: new THREE.MeshBasicMaterial({ color: P.cor }),
      neonEau: new THREE.MeshBasicMaterial({ color: P.eau }),
      glitch: new THREE.MeshBasicMaterial({ map: T.glitch, transparent: true, opacity: 0.9 }),
      parefeu: new THREE.MeshBasicMaterial({ map: T.parefeu, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false }),
      halo: new THREE.MeshBasicMaterial({ map: T.halo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
      ombre: new THREE.MeshBasicMaterial({ map: T.ombre, transparent: true, depthWrite: false }),
      cache: new THREE.MeshBasicMaterial({ color: P.eau, wireframe: true }),
      bord: new THREE.LineBasicMaterial({ color: P.enc, transparent: true, opacity: 0.6 }),
      fragment: new THREE.MeshBasicMaterial({ color: P.cor }),
      noyau: new THREE.MeshBasicMaterial({ color: P.eau, wireframe: true }),
      noyauCoeur: new THREE.MeshBasicMaterial({ color: 0xfffbe6 }),
      plaqueOff: L({ color: P.cor, emissive: 0x3a0d06 }),
      plaqueOn: L({ color: P.eau, emissive: 0x0c3a38 }),
      gel: L({ color: 0xbff3ef, emissive: 0x1d6e6a, transparent: true, opacity: 0.85 }),
      lourd: L({ color: 0x4a3f38, emissive: 0x220a06 }),
      leger: L({ color: 0xfff3c8, emissive: 0x4a4020, transparent: true, opacity: 0.8 }),
    };
  }

  // ---------- Construction statique ----------
  bloc(x, z, w, d, y0, h, mat = 'mur', o = {}) {
    const cy = y0 + h / 2;
    if (o.visuel !== false) {
      const g = geoBoite(w, h, d, TAILLE_TEXTURE[mat]);
      g.translate(x, cy, z);
      (this.statiques[mat] ||= []).push(g);
      if (o.bord) {
        const e = new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d));
        e.translate(x, cy, z);
        this.bords.push(e);
      }
    }
    if (o.collision === false) return null;
    const b = new CANNON.Body({ mass: 0, type: CANNON.Body.STATIC, material: this.matSol, collisionFilterGroup: o.groupe || G.STATIQUE, collisionFilterMask: TOUT });
    b.addShape(new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)));
    b.position.set(x, cy, z);
    this.phys.addBody(b);
    return b;
  }

  // Forme quelconque (déjà construite) ajoutée au lot fusionné de son matériau.
  forme(geo, mat, x = 0, y = 0, z = 0, ry = 0, o = {}) {
    if (ry) geo.rotateY(ry);
    geo.translate(x, y, z);
    (this.statiques[mat] ||= []).push(geo);
    if (o.bord) this.bords.push(new THREE.EdgesGeometry(geo, 35));
    return geo;
  }

  cylindre(x, z, r, y0, h, mat, o = {}) {
    const g = new THREE.CylinderGeometry(o.rHaut ?? r, r, h, o.cotes ?? 10);
    this.forme(g, mat, x, y0 + h / 2, z, 0, o);
    if (o.collision) this.bloc(x, z, r * 1.6, r * 1.6, y0, h, 'mur', { visuel: false });
  }

  geoCylindreCouche(r, largeur) {
    const g = new THREE.CylinderGeometry(r, r, largeur, 14);
    g.rotateZ(Math.PI / 2);
    return g;
  }

  boule(x, y, z, r, mat, detail = 0) {
    const g = new THREE.IcosahedronGeometry(r, detail);
    this.forme(g, mat, x, y, z);
  }

  // Toit à deux pentes (faîtage selon x ou z), pignons en bardage.
  toit(x, z, w, d, y0, h, o = {}) {
    const axe = o.axe || 'x';
    const deb = o.debord ?? 0.45;
    const mat = o.mat || 'tuiles';
    const pignon = o.pignon || 'bardage';
    const L = axe === 'x' ? w : d;
    const P = axe === 'x' ? d : w;
    const ang = Math.atan2(h, P / 2);
    const pente = Math.hypot(P / 2, h) + deb;
    for (const s of [-1, 1]) {
      const g = geoBoite(L + deb * 2, 0.14, pente, TAILLE_TEXTURE[mat]);
      g.rotateX(s * ang);
      const off = (P / 4 + deb * Math.cos(ang) / 2) * s;
      const yy = y0 + h / 2 - deb * Math.sin(ang) / 2 + 0.07;
      if (axe === 'x') { g.translate(x, yy, z + off); } else { g.rotateY(Math.PI / 2); g.translate(x + off, yy, z); }
      (this.statiques[mat] ||= []).push(g);
    }
    // Faîtière.
    const f = geoBoite(axe === 'x' ? L + deb * 2 : 0.22, 0.16, axe === 'x' ? 0.22 : L + deb * 2);
    f.translate(x, y0 + h + 0.06, z);
    (this.statiques.encre ||= []).push(f);
    // Pignons (triangles).
    const forme = new THREE.Shape();
    forme.moveTo(-P / 2, 0); forme.lineTo(P / 2, 0); forme.lineTo(0, h); forme.closePath();
    for (const s of [-1, 1]) {
      const g = new THREE.ExtrudeGeometry(forme, { depth: 0.12, bevelEnabled: false });
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.6, uv.getY(i) / 1.6);
      g.translate(0, 0, -0.06);
      if (axe === 'x') { g.rotateY(Math.PI / 2); g.translate(x + s * (L / 2 - 0.06), y0, z); } else g.translate(x, y0, z + s * (L / 2 - 0.06));
      (this.statiques[pignon] ||= []).push(g);
    }
    if (o.collision !== false) this.bloc(x, z, axe === 'x' ? L : P, axe === 'x' ? P : L, y0, h * 0.45, 'mur', { visuel: false });
  }

  // Meuble : bloc avec contour encre.
  meuble(x, z, w, d, y0, h, mat = 'corail', o = {}) { return this.bloc(x, z, w, d, y0, h, mat, { ...o, bord: true }); }

  // Escalier montant de y0 à y1 le long d'un axe.
  escalier(x, z, w, longueur, y0, y1, axe = 'x', sens = 1, mat = 'bois') {
    const n = Math.max(2, Math.round((y1 - y0) / 0.25));
    const pas = longueur / n;
    for (let i = 0; i < n; i++) {
      const hh = (y1 - y0) * (i + 1) / n;
      const off = (i + 0.5) * pas * sens - (longueur / 2) * sens;
      if (axe === 'x') this.bloc(x + off, z, pas, w, y0, hh, mat, { bord: true });
      else this.bloc(x, z + off, w, pas, y0, hh, mat, { bord: true });
    }
  }

  // Pièce fermée : sol, plafond, murs (avec ouvertures) et néons au plafond.
  piece(x0, z0, x1, z1, o = {}) {
    const h = o.h ?? 2.7;
    const y = o.y ?? 0;
    const ep = 0.2;
    const sol = o.sol === undefined ? 'moquette' : o.sol;
    const mur = o.mur ?? 'mur';
    const pl = o.plafond === undefined ? 'plafond' : o.plafond;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
    if (sol) this.bloc(cx, cz, w, d, y - 0.3, 0.3, sol);
    if (pl) this.bloc(cx, cz, w + ep * 2, d + ep * 2, y + h, 0.2, pl);
    const murs = {
      n: { axe: 'x', fixe: z0 - ep / 2, a: x0 - ep, b: x1 + ep, ref: x0 },
      s: { axe: 'x', fixe: z1 + ep / 2, a: x0 - ep, b: x1 + ep, ref: x0 },
      o: { axe: 'z', fixe: x0 - ep / 2, a: z0, b: z1, ref: z0 },
      e: { axe: 'z', fixe: x1 + ep / 2, a: z0, b: z1, ref: z0 },
    };
    const ouv = o.ouvertures || [];
    for (const cote of ['n', 's', 'o', 'e']) {
      if (o.sansMur && o.sansMur.includes(cote)) continue;
      const m = murs[cote];
      const ops = ouv.filter((q) => q.cote === cote)
        .map((q) => ({ deb: m.ref + q.a - q.l / 2, fin: m.ref + q.a + q.l / 2, h: q.h ?? 2.1, y0: q.y0 ?? 0 }))
        .sort((p, q) => p.deb - q.deb);
      const seg = (u0, u1, yy0, hh) => {
        if (u1 - u0 < 0.01 || hh < 0.01) return;
        const uc = (u0 + u1) / 2, L = u1 - u0;
        if (m.axe === 'x') this.bloc(uc, m.fixe, L, ep, yy0, hh, mur);
        else this.bloc(m.fixe, uc, ep, L, yy0, hh, mur);
      };
      // Plinthes et cadres de porte (uniquement dans les pièces « maison »).
      const deco = mur === 'mur' && o.deco !== false;
      const dedans = { n: 1, s: -1, o: 1, e: -1 }[cote] * (ep / 2 + 0.02);
      const plinthe = (u0, u1) => {
        if (!deco || u1 - u0 < 0.05) return;
        const uc = (u0 + u1) / 2, L = u1 - u0;
        if (m.axe === 'x') this.bloc(uc, m.fixe + dedans, L, 0.04, y, 0.11, 'plinthe', { collision: false });
        else this.bloc(m.fixe + dedans, uc, 0.04, L, y, 0.11, 'plinthe', { collision: false });
      };
      let cur = m.a;
      for (const q of ops) {
        seg(cur, q.deb, y, h);
        plinthe(cur, q.deb);
        seg(q.deb, q.fin, y, q.y0);
        seg(q.deb, q.fin, y + q.h + q.y0, h - q.h - q.y0);
        if (deco && q.y0 === 0) {
          const e = ep + 0.1;
          for (const u of [q.deb - 0.04, q.fin + 0.04]) {
            if (m.axe === 'x') this.bloc(u, m.fixe, 0.08, e, y, q.h + 0.08, 'plinthe', { collision: false, bord: true });
            else this.bloc(m.fixe, u, e, 0.08, y, q.h + 0.08, 'plinthe', { collision: false, bord: true });
          }
          const uc = (q.deb + q.fin) / 2, L = q.fin - q.deb + 0.16;
          if (m.axe === 'x') this.bloc(uc, m.fixe, L, e, y + q.h, 0.08, 'plinthe', { collision: false, bord: true });
          else this.bloc(m.fixe, uc, e, L, y + q.h, 0.08, 'plinthe', { collision: false, bord: true });
        }
        cur = q.fin;
      }
      seg(cur, m.b, y, h);
      plinthe(cur, m.b);
    }
    if (pl && o.neons !== false) {
      const pas = o.pasNeon ?? 3.4;
      const nx = Math.max(1, Math.round(w / pas)), nz = Math.max(1, Math.round(d / pas));
      for (let i = 0; i < nx; i++) {
        for (let j = 0; j < nz; j++) this.neon(x0 + (i + 0.5) * w / nx, y + h, z0 + (j + 0.5) * d / nz, y, o.couleurNeon);
      }
    }
  }

  neon(x, yPlafond, z, ySol = 0, couleur = 'neon') {
    const vacille = Math.random() < 0.18;
    const g = geoBoite(1.25, 0.05, 0.5);
    g.translate(x, yPlafond - 0.025, z);
    const halo = new THREE.PlaneGeometry(3.6, 3.6);
    halo.rotateX(-Math.PI / 2);
    halo.translate(x, ySol + 0.015, z);
    if (vacille) {
      const m1 = new THREE.Mesh(g, this.mats[couleur]);
      const m2 = new THREE.Mesh(halo, this.mats.halo);
      m2.renderOrder = 1;
      this.racine.add(m1, m2);
      this.vacillants.push({ m1, m2, phase: Math.random() * 10, vitesse: 0.5 + Math.random() * 2 });
    } else {
      (this.statiques[couleur] ||= []).push(g);
      (this.statiques.halo ||= []).push(halo);
    }
  }

  halo(x, y, z, taille = 3.6) {
    const g = new THREE.PlaneGeometry(taille, taille);
    g.rotateX(-Math.PI / 2);
    g.translate(x, y, z);
    (this.statiques.halo ||= []).push(g);
  }

  // Sol extérieur simple.
  dalle(x, z, w, d, y = 0, mat = 'beton', ep = 0.4) { return this.bloc(x, z, w, d, y - ep, ep, mat); }

  // ---------- Éléments du code ----------
  murGlitch(x, z, w, d, y0, h) {
    const b = this.bloc(x, z, w, d, y0, h, 'glitch', { groupe: G.GLITCH });
    b.estGlitch = true;
    this.glitchs.push({ x, z, w, d, y0, h });
    return b;
  }

  cache(x, z, w, d, y0, h) {
    const b = this.bloc(x, z, w, d, y0, h, 'mur', { visuel: false });
    const m = new THREE.Mesh(geoBoite(w, h, d), this.mats.cache);
    m.position.set(x, y0 + h / 2, z);
    this.caches.add(m);
    return b;
  }

  pareFeu(id, x, z, w, d, y0, h) {
    const corps = this.bloc(x, z, w, d, y0, h, 'mur', { visuel: false });
    const mesh = new THREE.Mesh(geoBoite(w, h, d, 1), this.mats.parefeu);
    mesh.position.set(x, y0 + h / 2, z);
    this.racine.add(mesh);
    const ent = { id, type: 'parefeu', corps, mesh, efface: false, effacable: true };
    corps.ent = ent;
    this.parefeux.push(ent);
    return ent;
  }

  effacerParefeu(ent) {
    if (ent.efface) return;
    ent.efface = true;
    this.phys.removeBody(ent.corps);
    ent.mesh.visible = false;
  }

  // ---------- Objets dynamiques ----------
  objet(type, x, y, z, o = {}) {
    const def = TYPES_OBJETS[type];
    const masse = o.masse ?? def.masse;
    let mesh, forme;
    const mat = this.mats[o.mat || def.mat];
    if (def.rayon) {
      mesh = new THREE.Mesh(new THREE.SphereGeometry(def.rayon, 16, 12), mat);
      forme = [[new CANNON.Sphere(def.rayon), new CANNON.Vec3()]];
    } else if (def.cylindre) {
      const [w, h] = def.dims;
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, h, 16), mat);
      for (const yy of [-h * 0.3, h * 0.3]) {
        const anneau = new THREE.Mesh(new THREE.TorusGeometry(w / 2 + 0.01, 0.025, 6, 20), this.mats.encre);
        anneau.rotation.x = Math.PI / 2;
        anneau.position.y = yy;
        mesh.add(anneau);
      }
      forme = [[new CANNON.Cylinder(w / 2, w / 2, h, 12), new CANNON.Vec3()]];
    } else if (def.chaise) {
      mesh = new THREE.Group();
      const assise = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.5), mat);
      assise.position.y = -0.03;
      const dos = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.48, 0.07), mat);
      dos.position.set(0, 0.25, -0.215);
      mesh.add(assise, dos);
      for (const [px, pz] of [[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.05), this.mats.encre);
        p.position.set(px, -0.28, pz);
        mesh.add(p);
      }
      forme = [
        [new CANNON.Box(new CANNON.Vec3(0.25, 0.25, 0.25)), new CANNON.Vec3(0, -0.22, 0)],
        [new CANNON.Box(new CANNON.Vec3(0.25, 0.24, 0.04)), new CANNON.Vec3(0, 0.25, -0.215)],
      ];
    } else {
      const [w, h, d] = def.dims;
      mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), this.mats.bord);
      mesh.add(e);
      forme = [[new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)), new CANNON.Vec3()]];
    }
    const corps = new CANNON.Body({
      mass: masse,
      material: def.rebond ? this.matBallon : this.matSol,
      collisionFilterGroup: G.OBJET,
      collisionFilterMask: TOUT,
      linearDamping: 0.04,
      angularDamping: 0.12,
      allowSleep: true,
      sleepSpeedLimit: 0.15,
      sleepTimeLimit: 0.6,
    });
    for (const [f, off] of forme) corps.addShape(f, off);
    corps.position.set(x, y, z);
    if (o.ry) corps.quaternion.setFromEuler(0, o.ry, 0);
    this.phys.addBody(corps);
    this.racine.add(mesh);
    const ent = {
      id: o.id || `${type}${this.compteur++}`,
      type,
      corps,
      mesh,
      matBase: mat,
      masseBase: masse,
      etatMasse: 'normal',
      gel: 0,
      copie: !!o.copie,
      saisissable: o.saisissable !== false,
      effacable: true,
      efface: false,
      typeInit: CANNON.Body.DYNAMIC,
      init: { p: corps.position.clone(), q: corps.quaternion.clone() },
      dernierChoc: 0,
      taille: def.rayon ? def.rayon * 2 : Math.max(...def.dims),
    };
    corps.ent = ent;
    mesh.userData.ent = ent;
    corps.addEventListener('collide', (e) => {
      const v = Math.abs(e.contact.getImpactVelocityAlongNormal());
      if (v > 2.2 && this.t - ent.dernierChoc > 0.15) {
        ent.dernierChoc = this.t;
        this.jeu.son.jouer('choc', v);
      }
    });
    this.objets.push(ent);
    return ent;
  }

  // Change le type physique d'un objet. Un corps non dynamique a une masse nulle
  // (sinon le solveur le traite mal), et sa boîte englobante est recalculée.
  changerType(ent, type) {
    const c = ent.corps;
    c.type = type;
    c.velocity.setZero();
    c.angularVelocity.setZero();
    c.mass = type === CANNON.Body.DYNAMIC ? (ent.masseActuelle ?? ent.masseBase) : 0;
    c.updateMassProperties();
    c.aabbNeedsUpdate = true;
    c.wakeUp();
  }

  definirMasse(ent, etat) {
    ent.etatMasse = etat;
    const f = etat === 'lourd' ? 10 : etat === 'leger' ? 0.12 : 1;
    ent.masseActuelle = ent.masseBase * f;
    const c = ent.corps;
    if (c.type === CANNON.Body.DYNAMIC) {
      c.mass = ent.masseActuelle;
      c.updateMassProperties();
      c.wakeUp();
    }
    this.majApparence(ent);
  }

  majApparence(ent) {
    let m = ent.matBase;
    if (ent.gel > 0) m = this.mats.gel;
    else if (ent.etatMasse === 'lourd') m = this.mats.lourd;
    else if (ent.etatMasse === 'leger') m = this.mats.leger;
    if (ent.mesh.isMesh) ent.mesh.material = m;
    else ent.mesh.children.forEach((c) => { if (c.isMesh && c.material !== this.mats.encre) c.material = m; });
  }

  supprimerObjet(ent) {
    this.phys.removeBody(ent.corps);
    this.racine.remove(ent.mesh);
    ent.mesh.traverse((c) => { if (c.geometry) c.geometry.dispose(); });
    const i = this.objets.indexOf(ent);
    if (i >= 0) this.objets.splice(i, 1);
    if (this.jeu.pouvoirs && this.jeu.pouvoirs.tenu === ent) this.jeu.pouvoirs.lacher(false);
  }

  effacerObjet(ent) {
    if (ent.copie) { this.supprimerObjet(ent); return; }
    ent.efface = true;
    this.phys.removeBody(ent.corps);
    ent.mesh.visible = false;
    if (this.jeu.pouvoirs && this.jeu.pouvoirs.tenu === ent) this.jeu.pouvoirs.lacher(false);
  }

  // ---------- Mécanismes ----------
  porte(id, x, z, w, h, d, signaux, o = {}) {
    const mesh = new THREE.Mesh(geoBoite(w, h, d, 1), this.mats[o.mat || 'corail']);
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), this.mats.bord));
    const y0 = o.y0 ?? 0;
    const base = new CANNON.Vec3(x, y0 + h / 2, z);
    const corps = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC, material: this.matSol, collisionFilterGroup: G.STATIQUE, collisionFilterMask: TOUT, allowSleep: false });
    corps.addShape(new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)));
    corps.position.copy(base);
    this.phys.addBody(corps);
    this.racine.add(mesh);
    const dep = o.dep || new CANNON.Vec3(0, h - 0.1, 0);
    const ent = { id, corps, mesh, signaux, base, dep, t: 0, ouvert: false, vitesse: o.vitesse ?? 1.1 };
    this.portes.push(ent);
    return ent;
  }

  plaque(signal, x, z, w, d, seuil, y0 = 0) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), this.mats.plaqueOff);
    mesh.position.set(x, y0 + 0.04, z);
    const cadre = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.04, d + 0.16), this.mats.encre);
    cadre.position.set(x, y0 + 0.02, z);
    this.racine.add(cadre, mesh);
    this.bloc(x, z, w, d, y0, 0.06, 'mur', { visuel: false });
    const ent = { signal, x, z, w, d, seuil, y0, mesh, actif: false, charge: 0 };
    this.plaques.push(ent);
    return ent;
  }

  cible(signal, x, y, z, orientation = 'z') {
    const grp = new THREE.Group();
    const anneaux = [[0.42, this.mats.mur], [0.32, this.mats.corail], [0.2, this.mats.mur], [0.1, this.mats.corail]];
    anneaux.forEach(([r, m], i) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.06 + i * 0.01, 20), m);
      grp.add(c);
    });
    grp.position.set(x, y, z);
    if (orientation === 'z') grp.rotation.x = Math.PI / 2;
    else grp.rotation.z = Math.PI / 2;
    this.racine.add(grp);
    const corps = new CANNON.Body({ mass: 0, type: CANNON.Body.STATIC, collisionFilterGroup: G.STATIQUE, collisionFilterMask: TOUT });
    const ext = orientation === 'z' ? new CANNON.Vec3(0.45, 0.45, 0.06) : new CANNON.Vec3(0.06, 0.45, 0.45);
    corps.addShape(new CANNON.Box(ext));
    corps.position.set(x, y, z);
    this.phys.addBody(corps);
    const ent = { signal, grp, corps, actif: false };
    corps.addEventListener('collide', (e) => {
      if (ent.actif || !e.body.ent || e.body.ent.type === 'tuile') return;
      const v = Math.abs(e.contact.getImpactVelocityAlongNormal());
      if (v > 1.8) this.activerCible(ent);
    });
    this.cibles.push(ent);
    return ent;
  }

  activerCible(ent) {
    ent.actif = true;
    ent.grp.children[1].material = this.mats.eau;
    ent.grp.children[3].material = this.mats.eau;
    this.jeu.son.jouer('cible');
    this.jeu.camera.secouer(0.15);
  }

  zone(x, z, w, d, y0, h, cb, o = {}) {
    const ent = { x, z, w, d, y0, h, cb, unique: o.unique !== false, fait: false, dedans: false, id: o.id };
    this.zones.push(ent);
    return ent;
  }

  fragment(id, x, y, z) {
    if (this.jeu.partie.fragments.includes(id)) return null;
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), this.mats.fragment);
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), this.mats.bord));
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), this.mats.halo);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = -y + 0.02;
    mesh.add(halo);
    mesh.position.set(x, y, z);
    this.racine.add(mesh);
    const ent = { id, mesh, x, y, z, pris: false };
    this.fragments.push(ent);
    return ent;
  }

  noyau(pouvoir, x, y, z) {
    if (this.jeu.partie.pouvoirs[pouvoir]) return null;
    const grp = new THREE.Group();
    const ext = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), this.mats.noyau);
    const coeur = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), this.mats.noyauCoeur);
    const anneau = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.03, 6, 32), this.mats.neonCorail);
    anneau.rotation.x = Math.PI / 2;
    grp.add(ext, coeur, anneau);
    grp.position.set(x, y, z);
    this.racine.add(grp);
    const ent = { pouvoir, grp, ext, anneau, x, y, z, pris: false };
    this.noyaux.push(ent);
    return ent;
  }

  ventilo(x, y, z, longueur, vitesse, hauteur = 0.35) {
    const grp = new THREE.Group();
    const pale = new THREE.Mesh(new THREE.BoxGeometry(longueur, hauteur, 0.35), this.mats.corail);
    pale.add(new THREE.LineSegments(new THREE.EdgesGeometry(pale.geometry), this.mats.bord));
    const moyeu = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, hauteur + 0.25, 12), this.mats.encre);
    grp.add(pale, moyeu);
    for (const s of [-1, 1]) {
      const bout = new THREE.Mesh(new THREE.BoxGeometry(0.3, hauteur + 0.05, 0.4), this.mats.eau);
      bout.position.x = s * longueur / 2;
      grp.add(bout);
    }
    this.racine.add(grp);
    const corps = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC, collisionFilterGroup: G.STATIQUE, collisionFilterMask: TOUT, allowSleep: false });
    corps.addShape(new CANNON.Box(new CANNON.Vec3(longueur / 2, hauteur / 2, 0.18)));
    corps.position.set(x, y, z);
    corps.angularVelocity.set(0, vitesse, 0);
    corps.estVentilo = true;
    this.phys.addBody(corps);
    const ent = { grp, corps, init: corps.quaternion.clone() };
    this.ventilos.push(ent);
    return ent;
  }

  // Rangée de dalles qui tombent quand le joueur entre dans la zone de déclenchement.
  pontFragile(id, x0, z0, n, axe, zoneDecl, y = 0) {
    const tuiles = [];
    for (let i = 0; i < n; i++) {
      const x = axe === 'x' ? x0 + i * 1.2 : x0;
      const z = axe === 'z' ? z0 + i * 1.2 : z0;
      const mesh = new THREE.Mesh(geoBoite(1.15, 0.2, 1.6, 1), this.mats.carrelage);
      mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.15, 0.2, 1.6)), this.mats.bord));
      const corps = new CANNON.Body({ mass: 0, type: CANNON.Body.STATIC, material: this.matSol, collisionFilterGroup: G.OBJET, collisionFilterMask: TOUT, allowSleep: false });
      corps.addShape(new CANNON.Box(axe === 'x' ? new CANNON.Vec3(0.575, 0.1, 0.8) : new CANNON.Vec3(0.8, 0.1, 0.575)));
      if (axe === 'z') mesh.rotation.y = Math.PI / 2;
      corps.position.set(x, y - 0.1, z);
      if (axe === 'z') corps.quaternion.setFromEuler(0, Math.PI / 2, 0);
      this.phys.addBody(corps);
      this.racine.add(mesh);
      const ent = {
        id: `${id}_${i}`, type: 'tuile', corps, mesh, matBase: this.mats.carrelage, masseBase: 8, masseActuelle: 8,
        etatMasse: 'normal', gel: 0, copie: false, saisissable: false, effacable: false, efface: false,
        typeInit: CANNON.Body.STATIC, init: { p: corps.position.clone(), q: corps.quaternion.clone() }, chute: -1,
      };
      corps.ent = ent;
      this.objets.push(ent);
      tuiles.push(ent);
    }
    const pont = { id, tuiles, arme: true, grace: 0 };
    this.ponts.push(pont);
    const [zx, zz, zw, zd] = zoneDecl;
    this.zone(zx, zz, zw, zd, y - 1, 3, () => {
      if (!pont.arme || pont.grace > 0) return;
      pont.arme = false;
      tuiles.forEach((t, i) => { t.chute = 0.25 + i * 0.13; });
      this.jeu.son.jouer('glitch');
      this.jeu.camera.secouer(0.25);
    }, { unique: false });
    return pont;
  }

  // ---------- Finalisation ----------
  finaliser() {
    for (const [cle, brutes] of Object.entries(this.statiques)) {
      if (!brutes.length) continue;
      const geos = brutes.map((x) => {
        const n = x.index ? x.toNonIndexed() : x;
        for (const a of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(a)) n.deleteAttribute(a);
        n.clearGroups();
        return n;
      });
      const g = mergeGeometries(geos, false);
      brutes.forEach((x) => x.dispose());
      geos.forEach((x) => x.dispose());
      const m = new THREE.Mesh(g, this.mats[cle]);
      m.matrixAutoUpdate = false;
      if (cle === 'halo') m.renderOrder = 1;
      this.racine.add(m);
    }
    this.statiques = {};
    if (this.bords.length) {
      const g = mergeGeometries(this.bords.map((x) => (x.index ? x.toNonIndexed() : x)), false);
      this.bords.forEach((x) => x.dispose());
      const l = new THREE.LineSegments(g, this.mats.bord);
      l.matrixAutoUpdate = false;
      this.racine.add(l);
      this.bords = [];
    }
  }

  // ---------- Boucle ----------
  signal(nom) { return !!(this.signaux[nom] || this.signauxScript[nom]); }

  animerVisuels(dt) {
    this.t += dt;
    const T = this.tex;
    T.glitch.offset.y = (T.glitch.offset.y + dt * 0.7) % 1;
    if (Math.random() < dt * 4) T.glitch.offset.x = Math.random();
    this.mats.glitch.opacity = 0.75 + Math.sin(this.t * 23) * 0.15;
    T.ecran.offset.set(Math.random(), Math.random());
    for (const v of this.vacillants) {
      const s = Math.sin(this.t * v.vitesse + v.phase) + Math.sin(this.t * 31 + v.phase) * 0.5;
      const on = s > -0.9 || Math.random() < 0.1;
      v.m1.visible = on;
      v.m2.visible = on;
    }
  }

  maj(dt, ts, joueur) {
    this.animerVisuels(dt);

    const pj = joueur.corps.position;
    // Plaques de pression.
    for (const p of this.plaques) {
      let charge = 0;
      const dans = (pos, marge = 0.15) => Math.abs(pos.x - p.x) < p.w / 2 + marge && Math.abs(pos.z - p.z) < p.d / 2 + marge && pos.y > p.y0 - 0.2 && pos.y < p.y0 + 2.4;
      for (const o of this.objets) {
        if (o.efface || o.gel > 0 || o.corps.type !== CANNON.Body.DYNAMIC) continue;
        if (dans(o.corps.position)) charge += o.corps.mass;
      }
      if (dans(pj, 0.05) && joueur.auSol) charge += 70;
      for (const a of this.acteurs) if (a.poids && dans(a.position)) charge += a.poids;
      p.charge = charge;
      const actif = charge >= p.seuil;
      if (actif !== p.actif) {
        p.actif = actif;
        p.mesh.material = actif ? this.mats.plaqueOn : this.mats.plaqueOff;
        p.mesh.position.y = p.y0 + (actif ? 0.015 : 0.04);
        this.jeu.son.jouer('plaque', actif ? 1 : 0);
      }
    }
    this.signaux = {};
    for (const p of this.plaques) if (p.actif) this.signaux[p.signal] = true;
    for (const c of this.cibles) if (c.actif) this.signaux[c.signal] = true;

    // Portes.
    for (const p of this.portes) {
      const ouvrir = p.signaux.every((s) => this.signal(s));
      if (ouvrir !== p.ouvert) {
        p.ouvert = ouvrir;
        this.jeu.son.jouer('porte');
        if (ouvrir) this.jeu.camera.secouer(0.12);
      }
      const avant = p.t;
      p.t = Math.max(0, Math.min(1, p.t + (ouvrir ? 1 : -1) * dt * p.vitesse));
      const e = p.t * p.t * (3 - 2 * p.t);
      const c = p.corps;
      const nx = p.base.x + p.dep.x * e, ny = p.base.y + p.dep.y * e, nz = p.base.z + p.dep.z * e;
      if (avant !== p.t && dt > 0) c.velocity.set((nx - c.position.x) / dt, (ny - c.position.y) / dt, (nz - c.position.z) / dt);
      else c.velocity.setZero();
      c.position.set(nx, ny, nz);
      c.aabbNeedsUpdate = true;
      p.mesh.position.set(nx, ny, nz);
    }

    // Zones.
    for (const z of this.zones) {
      const dedans = Math.abs(pj.x - z.x) < z.w / 2 && Math.abs(pj.z - z.z) < z.d / 2 && pj.y > z.y0 && pj.y < z.y0 + z.h;
      if (dedans && !z.dedans && !(z.unique && z.fait)) { z.fait = true; z.cb(this.jeu, z); }
      z.dedans = dedans;
    }

    // Fragments et noyaux de pouvoir.
    for (const f of this.fragments) {
      if (f.pris) continue;
      f.mesh.rotation.y += dt * 2;
      f.mesh.position.y = f.y + Math.sin(this.t * 2 + f.x) * 0.08;
      const dx = pj.x - f.x, dy = pj.y + 0.9 - f.y, dz = pj.z - f.z;
      if (dx * dx + dy * dy + dz * dz < 1.3) {
        f.pris = true;
        this.racine.remove(f.mesh);
        this.jeu.ramasserFragment(f.id);
      }
    }
    for (const n of this.noyaux) {
      if (n.pris) continue;
      n.ext.rotation.y += dt * 0.8;
      n.ext.rotation.x += dt * 0.5;
      n.anneau.rotation.z += dt * 1.5;
      n.grp.position.y = n.y + Math.sin(this.t * 1.6) * 0.12;
      const dx = pj.x - n.x, dy = pj.y + 0.9 - n.y, dz = pj.z - n.z;
      if (dx * dx + dy * dy + dz * dz < 2.0) {
        n.pris = true;
        this.racine.remove(n.grp);
        this.jeu.obtenirPouvoir(n.pouvoir);
      }
    }

    // Ponts fragiles (temps du monde, donc ralentis par Ralenti).
    for (const pont of this.ponts) {
      pont.grace = Math.max(0, pont.grace - dt);
      for (const t of pont.tuiles) {
        if (t.chute < 0) continue;
        t.chute -= dt * ts;
        if (t.chute <= 0) {
          t.chute = -1;
          this.changerType(t, CANNON.Body.DYNAMIC);
          t.corps.angularVelocity.set((Math.random() - 0.5) * 2, 0, (Math.random() - 0.5) * 2);
        }
      }
    }

    // Gel : retour à la normale à la fin du chrono.
    for (const o of this.objets) {
      if (o.gel > 0) {
        o.gel -= dt;
        if (o.gel <= 0) {
          o.gel = 0;
          this.changerType(o, CANNON.Body.DYNAMIC);
          this.majApparence(o);
        }
      }
    }

    for (const a of [...this.acteurs]) a.maj(dt, ts, joueur);

    // Historique pour Rembobinage.
    this.tHisto += dt;
    if (this.tHisto >= PAS_HISTO && !this.rembobinage) {
      this.tHisto = 0;
      const instant = new Map();
      for (const o of this.objets) {
        if (o.efface) continue;
        const c = o.corps;
        instant.set(o, [c.position.x, c.position.y, c.position.z, c.quaternion.x, c.quaternion.y, c.quaternion.z, c.quaternion.w, c.type]);
      }
      this.historique.push(instant);
      if (this.historique.length > LONG_HISTO) this.historique.shift();
    }
    if (this.rembobinage) this.majRembobinage(dt);

    this.synchroniser();
  }

  synchroniser() {
    for (const o of this.objets) {
      o.mesh.position.copy(o.corps.position);
      o.mesh.quaternion.copy(o.corps.quaternion);
      if (o.corps.position.y < this.solMort && !o.efface) {
        if (o.copie) { this.supprimerObjet(o); continue; }
        if (o.type === 'tuile') { if (o.corps.type !== CANNON.Body.STATIC) this.changerType(o, CANNON.Body.STATIC); continue; }
        this.replacer(o);
      }
    }
    for (const v of this.ventilos) {
      v.grp.position.copy(v.corps.position);
      v.grp.quaternion.copy(v.corps.quaternion);
    }
  }

  replacer(o) {
    const c = o.corps;
    c.position.copy(o.init.p);
    c.quaternion.copy(o.init.q);
    c.velocity.setZero();
    c.angularVelocity.setZero();
    o.gel = 0;
    if (c.type !== o.typeInit) this.changerType(o, o.typeInit);
    this.majApparence(o);
  }

  // Ramène les objets proches à leur état d'il y a ~5 s, avec une animation.
  rembobiner(centre, rayon, secondes) {
    const n = Math.min(this.historique.length - 1, Math.round(secondes / PAS_HISTO));
    if (n < 3) return 0;
    const cible = this.historique[this.historique.length - 1 - n];
    const liste = [];
    const tuilesPont = new Set();
    for (const pont of this.ponts) {
      const proche = pont.tuiles.some((t) => t.init.p.distanceTo(centre) < rayon + 2 || t.corps.position.distanceTo(centre) < rayon);
      const tombe = pont.tuiles.some((t) => t.corps.type !== CANNON.Body.STATIC || t.chute >= 0 || t.corps.position.distanceTo(t.init.p) > 0.05);
      if (!proche || !tombe) continue;
      for (const t of pont.tuiles) {
        tuilesPont.add(t);
        const c = t.corps;
        liste.push({ o: t, de: { p: c.position.clone(), q: c.quaternion.clone() }, vers: { p: t.init.p.clone(), q: t.init.q.clone() }, type: CANNON.Body.STATIC });
        t.chute = -1;
        c.type = CANNON.Body.KINEMATIC;
        c.mass = 0;
        c.velocity.setZero();
        c.angularVelocity.setZero();
        c.updateMassProperties();
      }
      pont.arme = true;
      pont.grace = 10;
    }
    for (const [o, s] of cible) {
      if (o.efface || !this.objets.includes(o) || tuilesPont.has(o)) continue;
      const c = o.corps;
      if (c.position.distanceTo(centre) > rayon && Math.hypot(s[0] - centre.x, s[1] - centre.y, s[2] - centre.z) > rayon) continue;
      liste.push({ o, de: { p: c.position.clone(), q: c.quaternion.clone() }, vers: { p: new CANNON.Vec3(s[0], s[1], s[2]), q: new CANNON.Quaternion(s[3], s[4], s[5], s[6]) }, type: s[7] });
      if (this.jeu.pouvoirs.tenu === o) this.jeu.pouvoirs.lacher(false);
      o.gel = 0;
      o.chute = -1;
      c.type = CANNON.Body.KINEMATIC;
      c.mass = 0;
      c.velocity.setZero();
      c.angularVelocity.setZero();
      c.updateMassProperties();
    }
    if (!liste.length) return 0;
    this.rembobinage = { liste, t: 0, duree: 0.8 };
    this.historique.length = 0;
    return liste.length;
  }

  majRembobinage(dt) {
    const r = this.rembobinage;
    r.t = Math.min(1, r.t + dt / r.duree);
    const e = r.t * r.t * (3 - 2 * r.t);
    const q = new CANNON.Quaternion();
    for (const l of r.liste) {
      const c = l.o.corps;
      c.position.set(l.de.p.x + (l.vers.p.x - l.de.p.x) * e, l.de.p.y + (l.vers.p.y - l.de.p.y) * e, l.de.p.z + (l.vers.p.z - l.de.p.z) * e);
      l.de.q.slerp(l.vers.q, e, q);
      c.quaternion.copy(q);
      c.aabbNeedsUpdate = true;
    }
    if (r.t >= 1) {
      for (const l of r.liste) { this.changerType(l.o, l.type); this.majApparence(l.o); }
      this.rembobinage = null;
    }
  }

  // Nouvelle boucle : tout ce qui n'est pas « mémorisé » revient à l'état initial.
  reinitialiser() {
    for (const o of [...this.objets]) {
      if (o.copie) { this.supprimerObjet(o); continue; }
      if (o.efface) { o.efface = false; o.mesh.visible = true; this.phys.addBody(o.corps); }
      o.chute = -1;
      o.etatMasse = 'normal';
      o.masseActuelle = o.masseBase;
      if (o.corps.type === CANNON.Body.DYNAMIC) { o.corps.mass = o.masseBase; o.corps.updateMassProperties(); }
      this.replacer(o);
      if (o.typeInit === CANNON.Body.DYNAMIC) { o.corps.mass = o.masseBase; o.corps.updateMassProperties(); }
    }
    for (const p of this.portes) { p.t = 0; p.ouvert = false; }
    for (const c of this.cibles) {
      c.actif = false;
      c.grp.children[1].material = this.mats.corail;
      c.grp.children[3].material = this.mats.corail;
    }
    for (const f of this.parefeux) if (f.efface) { f.efface = false; f.mesh.visible = true; this.phys.addBody(f.corps); }
    for (const p of this.ponts) { p.arme = true; p.grace = 0; }
    for (const v of this.ventilos) v.corps.quaternion.copy(v.init);
    for (const z of this.zones) if (!z.id) { z.fait = false; z.dedans = false; }
    for (const a of this.acteurs) if (a.reinitialiser) a.reinitialiser();
    this.rembobinage = null;
    this.historique.length = 0;
  }

  detruire() {
    this.racine.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    for (const m of Object.values(this.mats)) m.dispose();
    if (this.racine.parent) this.racine.parent.remove(this.racine);
  }
}
