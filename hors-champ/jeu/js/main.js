// Hors Champ — boucle de jeu, états, rendu, systèmes (Audimat, coupure de l'Œil, prises, bandes),
// et « contexte » donné aux épisodes (objectifs, dialogues, zones, interactions).
import * as THREE from 'three';
import { VERSION, DUREE_COUPURE, RECHARGE_COUPURE, NB_BANDES } from './config.js';
import { chargerPartie, sauverPartie, partieVide, effacerPartie, chargerOptions, sauverOptions } from './save.js';
import { jouerIntro } from './splash.js';
import { Entrees } from './input.js';
import { Son } from './audio.js';
import { PostFX } from './fx.js';
import { Monde, placerMannequins } from './monde.js';
import { Joueur } from './joueur.js';
import { Oeil } from './oeil.js';
import { Figurant, Regisseurs } from './acteurs.js';
import { distribution, BANDES, EPISODES, horsScript } from './episodes.js';
import { UI, attendre } from './ui.js';
import { T } from './textures.js';
import { mat, basique, creerOeil } from './modeles.js';

const $ = (id) => document.getElementById(id);
const QUALITE = {
  basse: { pr: 0.7, ombres: false, carte: 512 },
  moyenne: { pr: 1, ombres: true, carte: 1024 },
  haute: { pr: 1.6, ombres: true, carte: 2048 },
  auto: { pr: 1.25, ombres: true, carte: 1024 },
};
const LORE = [
  'Clairval : 2 340 habitants. 2 339 figurants.',
  'Il fait beau à Clairval depuis 29 ans. Sans exception.',
  'L\'Œil suit Noé à 3,4 mètres. Il ne cligne jamais.',
  'Le ciel est un mur. Ne le touchez pas, la peinture est fraîche.',
  'Chaque matin, 07:42. Chaque matin, le même sourire.',
  'Les voisins ne bougent que lorsqu\'on ne les regarde pas.',
];
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();

class Annule extends Error {}

class Jeu {
  constructor() {
    this.options = chargerOptions();
    this.save = chargerPartie() || partieVide();
    this.son = new Son(this.options);
    this.ui = new UI(this);
    this.etat = 'chargement';
    this.temps = 0;
    this.run = 0;
    this.attentes = [];
    this.interactions = new Set();
    this.audimat = 60;
    this.horsAntenne = false;
    this.tCoupure = 0;
    this.recharge = 0;
    this.boitiersCoupe = [];
    this.coupureOk = false;
    this.portesCoupe = new Set();
    this.zoneInterdite = null;
    this.tInterdit = 0;
    this.interludeActif = false;
    this.incidentActif = false;
    this.applaudir = false;
    this.mainsLevees = false;
    this.checkpointPos = new THREE.Vector3();
    this.checkpointYaw = Math.PI;
    this.heure = '07:42';
    this.malaiseBase = 0;
    this.tvActive = false;
    this.directActif = false;
    this.mannequinsVivants = false;
    this.horsScriptAverti = false;
    this.episodeCourant = 0;
    this.actionTenue = false;
    this.sourisAction = false;
    this.mesure = { t: 0, n: 0 };
    this.echelleRes = 1;
    this.image = 0;
  }

  async demarrer() {
    $('version').textContent = 'v' + VERSION;
    this.ui.lierReglages(this.options, () => this.appliquerOptions());
    await jouerIntro();
    const lore = $('lore');
    let li = 0;
    lore.textContent = LORE[0];
    const tourne = setInterval(() => { li = (li + 1) % LORE.length; lore.style.opacity = 0; setTimeout(() => { lore.textContent = LORE[li]; lore.style.opacity = 0.75; }, 300); }, 3200);
    const progres = async (p) => { $('barre-rempli').style.width = p + '%'; $('pct').textContent = p + ' %'; await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); };
    try {
      await progres(5);
      this.initRendu();
      await progres(20);
      this.monde = new Monde(this.scene);
      await progres(55);
      this.initActeurs();
      await progres(75);
      this.initSystemes();
      await progres(88);
      this.renderer.compile(this.scene, this.camera);
      this.appliquerOptions();
      await progres(100);
    } catch (e) {
      $('pct').textContent = 'Impossible de démarrer : ' + (e && e.message ? e.message : e) + '. Ton appareil doit prendre en charge WebGL.';
      clearInterval(tourne);
      return;
    }
    $('btn-jouer').classList.remove('cache');
    this.boucle();
    await new Promise((ok) => $('btn-jouer').addEventListener('click', ok, { once: true }));
    clearInterval(tourne);
    this.son.init();
    this.ui.montrer('chargement', false);
    this.allerTitre();
  }

  // ---------- Initialisation ----------
  initRendu() {
    const canvas = $('vue');
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9fd3e0);
    this.scene.fog = new THREE.Fog(0xf2e6c8, 30, 110);
    this.camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.08, 220);
    this.hemi = new THREE.HemisphereLight(0xfff4dc, 0x7FB8A4, 1.6);
    this.scene.add(this.hemi);
    this.soleil = new THREE.DirectionalLight(0xfff0d0, 2.4);
    this.soleil.castShadow = true;
    const sc = this.soleil.shadow.camera;
    sc.left = sc.bottom = -26; sc.right = sc.top = 26; sc.near = 1; sc.far = 80;
    this.soleil.shadow.bias = -0.0006;
    this.scene.add(this.soleil, this.soleil.target);
    this.lampe = new THREE.SpotLight(0xfff1d6, 0, 30, 0.5, 0.55, 1.2);
    this.scene.add(this.lampe, this.lampe.target);
    this.postfx = new PostFX();
    this.redimensionner();
    window.addEventListener('resize', () => this.redimensionner());
  }

  initActeurs() {
    this.joueur = new Joueur(this.scene, this.monde);
    this.oeil = new Oeil(this.camera, this.scene, this.monde, this.options);
    this.figurants = distribution(this.monde).map((d) => new Figurant(d, this.scene, this.monde));
    this.parId = Object.fromEntries(this.figurants.map((f) => [f.id, f]));
    for (const f of this.figurants) f.racine.traverse((o) => { if (o.isMesh) o.castShadow = false; });
    this.regisseurs = new Regisseurs(this.scene, this.monde);
    this.mannequins = placerMannequins(this.monde, this.scene);
    // Bandes de tournage
    this.bandesMesh = BANDES.map((b) => {
      const g = new THREE.Group();
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.06), mat('#ffffff', { map: T.bande() }));
      g.add(m);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.halo('242,217,160'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      halo.scale.setScalar(1.1); g.add(halo);
      g.position.copy(b.pos); g.position.y += 0.15;
      this.scene.add(g);
      return { b, g };
    });
    // Perche de micro (événement de l'épisode 1)
    const perche = new THREE.Group();
    const tige = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 9, 6), mat('#2B2233')); tige.position.y = 4.5; perche.add(tige);
    const micro = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.5, 4, 10), mat('#6d6873')); micro.rotation.z = Math.PI / 2; perche.add(micro);
    perche.position.set(0, 30, 2); this.scene.add(perche);
    this.perche = { g: perche, t: -1 };
    // Second Œil (fin secrète)
    const reserve = creerOeil();
    reserve.racine.position.set(0, 1.25, -117.6); reserve.racine.rotation.y = Math.PI * 0.85;
    this.scene.add(reserve.racine);
    this.oeilReserve = reserve;
    this.oeil2 = creerOeil(); this.oeil2.racine.visible = false; this.oeil2.racine.traverse((o) => o.layers.set(1)); this.scene.add(this.oeil2.racine);
  }

  initSystemes() {
    // Rendu en direct (télé du café, écrans de la Régie) et miroir de la loge.
    this.rtDirect = new THREE.WebGLRenderTarget(384, 216);
    this.rtDirect.texture.colorSpace = THREE.SRGBColorSpace;
    this.camDirect = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 120);
    this.rtMiroir = new THREE.WebGLRenderTarget(512, 180);
    this.rtMiroir.texture.colorSpace = THREE.SRGBColorSpace;
    this.camMiroir = new THREE.PerspectiveCamera(70, 4.6 / 1.6, 0.1, 40);
    this.camMiroir.layers.enable(1);
    const mi = this.monde.points.miroir;
    const tm = this.rtMiroir.texture; tm.wrapS = THREE.RepeatWrapping; tm.repeat.x = -1; tm.offset.x = 1;
    this.miroirMesh = new THREE.Mesh(new THREE.PlaneGeometry(mi.largeur, mi.hauteur), new THREE.MeshBasicMaterial({ map: tm, color: 0xdfe6ea }));
    this.miroirMesh.position.copy(mi.pos); this.miroirMesh.rotation.y = Math.PI / 2;
    this.scene.add(this.miroirMesh);
    this.cadreTV = basique(0xffffff, { map: this.rtDirect.texture });

    // Entrées
    this.entrees = new Entrees($('zone-tactile'), $('joystick'), $('joy-bouton'));
    const oeilB = $('btn-oeil');
    const regard = (v) => (e) => { e.preventDefault(); this.entrees.regardBouton = v; oeilB.classList.toggle('appui', v); };
    oeilB.addEventListener('pointerdown', regard(true));
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) oeilB.addEventListener(ev, regard(false));
    const act = $('btn-action');
    act.addEventListener('pointerdown', (e) => { e.preventDefault(); this.actionTenue = true; act.classList.add('appui'); this.declencherAction(); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) act.addEventListener(ev, () => { this.actionTenue = false; act.classList.remove('appui'); });
    window.addEventListener('mousedown', (e) => { if (e.button === 0) this.sourisAction = true; });
    window.addEventListener('mouseup', (e) => { if (e.button === 0) this.sourisAction = false; });
    $('btn-pause').addEventListener('click', () => this.pause(true));

    // Menus
    $('btn-continuer').addEventListener('click', () => this.lancerEpisode(this.save.episode));
    $('btn-episodes').addEventListener('click', () => { this.ui.listeEpisodes(this.save.episode, (i) => { this.ui.montrer('episodes', false); this.lancerEpisode(i); }); this.ui.montrer('episodes'); });
    $('btn-episodes-ok').addEventListener('click', () => this.ui.montrer('episodes', false));
    const ouvrirBandes = () => { this.ui.listeBandes(this.save.bandes); this.ui.montrer('bandes'); };
    $('btn-bandes').addEventListener('click', ouvrirBandes);
    $('btn-p-bandes').addEventListener('click', ouvrirBandes);
    $('btn-bandes-ok').addEventListener('click', () => this.ui.montrer('bandes', false));
    $('btn-lecture-ok').addEventListener('click', () => this.ui.montrer('lecture', false));
    $('btn-reglages').addEventListener('click', () => this.ui.montrer('reglages'));
    $('btn-p-reglages').addEventListener('click', () => this.ui.montrer('reglages'));
    $('btn-reglages-ok').addEventListener('click', () => { sauverOptions(this.options); this.ui.montrer('reglages', false); });
    $('btn-effacer').addEventListener('click', () => {
      if (!confirm('Effacer la partie et toutes les bandes trouvées ?')) return;
      effacerPartie(); this.save = partieVide(); this.majCompteurs(); this.ui.montrer('reglages', false); this.ui.toast('Partie effacée');
    });
    $('btn-reprendre').addEventListener('click', () => this.pause(false));
    $('btn-quitter').addEventListener('click', () => { this.ui.montrer('pause', false); this.allerTitre(); });
    $('btn-fin-ok').addEventListener('click', () => { this.ui.montrer('fin', false); this.allerTitre(); });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { if (this.etat === 'jeu') this.pause(true); this.son.suspendre(); this.entrees.relacher(); } else if (this.etat !== 'pause') this.son.reprendre();
    });
    // Bouton retour Android : ferme un panneau, sinon met en pause ; quitte depuis le menu.
    window.__retour = () => {
      for (const id of ['lecture', 'bandes', 'reglages', 'episodes']) if (this.ui.visible(id)) { this.ui.montrer(id, false); return true; }
      if (this.etat === 'jeu') { this.pause(true); return true; }
      if (this.etat === 'pause') { this.pause(false); return true; }
      return false;
    };
    this.majCompteurs();
  }

  appliquerOptions() {
    this.son.appliquerVolumes();
    document.documentElement.style.setProperty('--texte', this.options.texte);
    if (this.renderer) this.redimensionner();
    sauverOptions(this.options);
  }

  redimensionner() {
    const q = QUALITE[this.options.qualite] || QUALITE.auto;
    const pr = Math.min(window.devicePixelRatio || 1, q.pr) * (this.options.qualite === 'auto' ? this.echelleRes : 1);
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(innerWidth, innerHeight, false);
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    this.postfx.taille(innerWidth * pr, innerHeight * pr);
    const ombres = q.ombres && this.echelleRes > 0.7;
    this.soleil.castShadow = ombres;
    if (this.soleil.shadow.mapSize.x !== q.carte) { this.soleil.shadow.mapSize.set(q.carte, q.carte); if (this.soleil.shadow.map) { this.soleil.shadow.map.dispose(); this.soleil.shadow.map = null; } }
  }

  majCompteurs() { this.ui.bandes(this.save.bandes.length); }

  // ---------- États ----------
  allerTitre() {
    this.run++;
    this.rejeterAttentes();
    this.etat = 'titre';
    this.ui.montrer('hud', false);
    this.ui.montrer('dialogue', false);
    this.ui.dlg = null;
    this.ui.montrer('titre');
    this.entrees.actif = false;
    if (document.pointerLockElement) document.exitPointerLock();
    $('btn-continuer').textContent = this.save.episode > 0 || this.save.bandes.length ? `Continuer — Épisode ${this.save.episode + 1}` : 'Entrer en scène';
    this.retablirAntenne(true);
    this.cast(['ribot', 'facteur', 'joggeur', 'dalbret', 'voisine', 'prom1', 'prom2', 'banc', 'boulangere', 'serveur', 'cliente1', 'cliente2']);
    this.ciel('jour');
    this.joueur.placer(new THREE.Vector3(0, 0, 30), Math.PI);
    this.joueur.h.racine.visible = true;
    this.camera.layers.enable(1);
    this.son.musique('sitcom');
    this.son.malaise = 0.1;
    this.majCompteurs();
  }

  pause(p) {
    if (p && this.etat === 'jeu') {
      this.etat = 'pause'; this.ui.montrer('pause'); this.entrees.relacher(); this.son.suspendre();
      if (document.pointerLockElement) document.exitPointerLock();
    } else if (!p && this.etat === 'pause') {
      this.etat = 'jeu'; this.ui.montrer('pause', false); this.son.reprendre();
    }
  }

  async lancerEpisode(i) {
    this.son.init();
    this.run++;
    const run = this.run;
    this.rejeterAttentes();
    this.ui.montrer('titre', false);
    this.ui.montrer('hud');
    this.camera.layers.disable(1);
    this.etat = 'jeu';
    this.episodeCourant = i;
    this.entrees.actif = true;
    this.interactions.clear();
    this.portesCoupe.clear();
    this.zoneInterdite = null;
    this.interludeActif = false;
    this.applaudir = this.mainsLevees = false;
    this.tvActive = false; this.direct(false);
    this.mannequinsVivants = false;
    this.malaiseBase = 0;
    this.audimat = 60;
    this.recharge = 0;
    this.regisseurs.renvoyer();
    this.retablirAntenne(true);
    for (const f of this.figurants) { f.cibleBloque = null; f.indexReplique = 0; }
    this.ui.objectif('');
    const c = this.contexte(run);
    try {
      await EPISODES[i].joue(c);
    } catch (e) {
      if (!(e instanceof Annule)) console.error(e);
    }
  }

  // ---------- Contexte donné aux épisodes ----------
  contexte(run) {
    const jeu = this;
    const verif = () => { if (run !== jeu.run) throw new Annule(); };
    const c = {
      p: jeu.monde.points,
      obj: jeu.monde.objets,
      get horsAntenne() { return jeu.horsAntenne; },
      quand: (fn) => new Promise((ok, ko) => { jeu.attentes.push({ fn, ok, ko, run }); }),
      attendre: async (s) => { const fin = jeu.temps + s; await c.quand(() => jeu.temps >= fin); verif(); },
      titre: async (n, nom, heure) => {
        jeu.heure = heure; jeu.joueur.bloque = true;
        await jeu.ui.carte(n, nom, heure); verif();
        jeu.joueur.bloque = false;
      },
      cast: (ids) => jeu.cast(ids),
      ciel: (m) => jeu.ciel(m),
      placer: (p, yaw) => { jeu.joueur.placer(p, yaw); jeu.oeil.derriere(yaw); jeu.oeil.mode = 'tiers'; jeu.oeil.pos.set(p.x - Math.sin(yaw) * 3, 2.5, p.z - Math.cos(yaw) * 3); jeu.checkpoint(p, yaw); },
      checkpoint: (p, yaw) => jeu.checkpoint(p, yaw),
      portes: (o) => { for (const [k, v] of Object.entries(o)) { jeu.monde.ouvrir(k, v); if (k === 'cyclo') jeu.monde.objets.portePeinte.visible = !v; } },
      porteSiCoupe: (nom, oui = true) => { if (oui) jeu.portesCoupe.add(nom); else jeu.portesCoupe.delete(nom); if (jeu.horsAntenne) jeu.monde.ouvrir(nom, oui); },
      coupureAutorisee: (oui, liste = []) => { jeu.coupureOk = oui; jeu.boitiersCoupe = liste; },
      donnerPince: () => { jeu.save.pince = true; sauverPartie(jeu.save); },
      dialogue: async (l) => { verif(); jeu.joueur.bloque = true; await jeu.ui.dialogue(l); jeu.joueur.bloque = false; verif(); },
      objectif: (t, s) => { jeu.ui.objectif(t, s); jeu.son.jouer('bip'); },
      astuce: (t) => jeu.ui.astuce(t),
      zone: async (p, r) => { await c.quand(() => Math.hypot(jeu.joueur.pos.x - p.x, jeu.joueur.pos.z - p.z) < r); verif(); },
      interagir: (pos, label, o = {}) => new Promise((ok, ko) => { jeu.interactions.add({ pos, label, r: o.r || 1.6, cond: o.cond, refus: o.refus, maintenir: o.maintenir || 0, prog: 0, ok, ko, run }); }).then((v) => { verif(); return v; }),
      parler: (id) => c.interagir(jeu.parId[id].pos, 'Parler', { r: 2.2 }),
      regard: async (duree) => { let t = 0; await c.quand(() => { t = jeu.entrees.regardCamera() && !jeu.joueur.bloque ? t + 1 / 60 : 0; return t >= duree; }); verif(); },
      son: (n, o) => jeu.son.jouer(n, o),
      musique: (m) => jeu.son.musique(m),
      malaise: (v) => { jeu.malaiseBase = v; },
      audimat: (d) => { jeu.audimat = Math.min(100, jeu.audimat + d); },
      tv: (on) => { jeu.tvActive = on; jeu.monde.objets.tvCafe.material = on ? jeu.cadreTV : basique(0x111111); },
      direct: (on) => jeu.direct(on),
      perche: () => { jeu.perche.t = 0; jeu.son.jouer('perche'); },
      debrancher: (nom) => { jeu.son.jouer('debrancher'); jeu.monde.objets[nom].voyant.material = basique(0x333333); jeu.postfx.u.uGlitch.value = 0.6; jeu.oeil.secouer(0.3); jeu.audimat = Math.max(0, jeu.audimat - 8); },
      coupure: async (premiere) => { jeu.demarrerCoupure(premiere); verif(); },
      bloqueur: (id, pos) => { jeu.parId[id].cibleBloque = pos; },
      zoneInterdite: (fn) => { jeu.zoneInterdite = fn; },
      dansInterdit: () => !!(jeu.zoneInterdite && jeu.zoneInterdite(jeu.joueur.pos)),
      cine: async (pos, regard, dur) => { jeu.joueur.bloque = true; jeu.oeil.cinematique(pos, regard, 2.2); await c.attendre(dur); },
      finCine: () => { jeu.oeil.mode = 'tiers'; jeu.joueur.bloque = false; },
      applaudir: (v) => { jeu.applaudir = v; },
      mainsLevees: (v) => { jeu.mainsLevees = v; },
      miroir: () => {},
      mannequinsTournent: () => { jeu.mannequinsVivants = true; },
      interlude: (v) => { jeu.interludeActif = v; },
      incident: async () => { await jeu.incident(); verif(); },
      toutesBandes: () => jeu.save.bandes.length >= NB_BANDES,
      nbBandes: () => jeu.save.bandes.length,
      finEpisode: async (n) => { await jeu.finEpisode(n, run); },
      fin: async (choix) => { await jeu.fin(choix, run); },
    };
    return c;
  }

  cast(ids) {
    const s = new Set(ids);
    for (const f of this.figurants) { f.reset(); f.cibleBloque = null; f.setActif(s.has(f.id)); }
  }

  checkpoint(p, yaw) { this.checkpointPos.set(p.x, 0, p.z); this.checkpointYaw = yaw; }

  ciel(mode) {
    this.modeCiel = mode;
    const cyc = this.monde.cyclo[0].material;
    if (mode === 'jour') {
      this.scene.background.set(0x9fd3e0); this.scene.fog.color.set(0xf2e6c8); this.scene.fog.near = 30; this.scene.fog.far = 110;
      this.hemi.color.set(0xfff4dc); this.hemi.groundColor.set(0x7FB8A4); this.hemi.intensity = 1.6;
      this.soleil.color.set(0xfff0d0); this.soleil.intensity = 2.4; this.decalSoleil = [12, 22, 8];
      cyc.color.set(0xffffff);
      this.postfx.modeAntenne();
    } else if (mode === 'soir') {
      this.scene.background.set(0xe7a27a); this.scene.fog.color.set(0xe9b48e); this.scene.fog.near = 25; this.scene.fog.far = 100;
      this.hemi.color.set(0xffc9a0); this.hemi.groundColor.set(0x5d6f7a); this.hemi.intensity = 1.25;
      this.soleil.color.set(0xff9c63); this.soleil.intensity = 2.0; this.decalSoleil = [22, 7, 4];
      cyc.color.set(0xffa77a);
      this.postfx.modeAntenne();
    } else {
      this.scene.background.set(0x0c0a0e); this.scene.fog.color.set(0x120e15); this.scene.fog.near = 10; this.scene.fog.far = 60;
      this.hemi.color.set(0xf0e4d0); this.hemi.groundColor.set(0x4a3f52); this.hemi.intensity = 1.25;
      this.soleil.color.set(0xf2d9a0); this.soleil.intensity = 1.4; this.decalSoleil = [4, 20, 10];
      cyc.color.set(0xffffff);
      this.postfx.modeCoulisses();
    }
  }

  direct(on) {
    this.directActif = on;
    for (const e of this.monde.ecransDirect) e.material = on ? this.cadreTV : basique(0x111111);
  }

  // ---------- Coupure de l'Œil ----------
  demarrerCoupure(premiere = false) {
    if (this.horsAntenne) return;
    this.horsAntenne = true;
    this.tCoupure = DUREE_COUPURE;
    this.son.jouer('coupure');
    this.son.jouer('chute');
    this.son.musique('hors');
    this.postfx.u.uGlitch.value = 1;
    this.postfx.modeCoupe();
    this.oeil.mode = 'premier';
    this.oeil.yaw = this.joueur.yaw + Math.PI; this.oeil.pitchFP = 0;
    this.joueur.h.racine.visible = false;
    $('hud').classList.add('hors');
    this.ui.montrer('coupe-minuteur');
    this.scene.background.set(0x050407); this.scene.fog.color.set(0x07060a); this.scene.fog.near = 4; this.scene.fog.far = 30;
    this.hemi.intensity = 0.14; this.soleil.intensity = 0; this.soleil.castShadow = false;
    this.lampe.intensity = 70;
    this.monde.cyclo.forEach((p) => { p.material.color.set(0x111111); });
    this.monde.decorsHorsAntenne.visible = true;
    for (const n of this.portesCoupe) { this.monde.ouvrir(n, true); }
    this.regisseurs.renvoyer();
    if (this.options.vibration && navigator.vibrate) navigator.vibrate([60, 40, 120]);
    if (premiere) this.ui.alerte('HORS ANTENNE', 2000);
  }

  finCoupure() {
    if (!this.horsAntenne) return;
    if ((this.zoneInterdite && this.zoneInterdite(this.joueur.pos)) || this.dansPieceFermee()) { this.prise('L\'Œil est revenu. Tu n\'étais pas à ta place.'); return; }
    this.retablirAntenne(false);
    this.son.jouer('retour');
    this.postfx.u.uGlitch.value = 0.8;
    this.recharge = RECHARGE_COUPURE;
    this.ui.toast('L\'Œil est de retour.');
  }

  // Pièces qui se referment au retour de l'Œil : on n'y laisse jamais Noé enfermé.
  dansPieceFermee() {
    const p = this.joueur.pos;
    const pieces = {
      reserve: p.x > -21 && p.x < -11 && p.z > -27 && p.z < -21.1,
      bureau: p.x > 4 && p.x < 14 && p.z > -50 && p.z < -42,
      regie: p.x > -10 && p.x < 10 && p.z > -126 && p.z < -110,
      secours: false,
    };
    for (const n of this.portesCoupe) if (pieces[n]) return true;
    return false;
  }

  retablirAntenne(silencieux) {
    const etait = this.horsAntenne;
    this.horsAntenne = false;
    this.tCoupure = 0;
    $('hud').classList.remove('hors');
    this.ui.montrer('coupe-minuteur', false);
    this.lampe.intensity = 0;
    this.monde.decorsHorsAntenne.visible = false;
    this.joueur.h.racine.visible = true;
    if (this.oeil.mode === 'premier') {
      this.oeil.mode = 'tiers';
      this.joueur.tete(v1);
      this.oeil.pos.set(v1.x + Math.sin(this.oeil.yaw) * 0.5, v1.y, v1.z + Math.cos(this.oeil.yaw) * 0.5);
      this.oeil.m.racine.position.copy(this.oeil.pos);
    }
    for (const n of this.portesCoupe) this.monde.ouvrir(n, false);
    if (this.modeCiel) this.ciel(this.modeCiel);
    this.redimensionner();
    if (etait || silencieux) this.son.musique(this.modeCiel === 'coulisses' ? (this.episodeCourant === 4 ? 'regie' : 'coulisses') : 'sitcom');
    for (const f of this.figurants) if (f.mode === 'chasse') f.reset();
  }

  // « Coupez ! » : Noé est attrapé ou sort du champ autorisé. Retour au dernier point sûr.
  async prise(raison) {
    if (this.etat !== 'jeu' || this.enPrise) return;
    this.enPrise = true;
    this.save.prises++;
    sauverPartie(this.save);
    this.son.jouer('clap');
    this.son.jouer('stinger');
    if (this.options.vibration && navigator.vibrate) navigator.vibrate(200);
    $('prise-num').textContent = 'PRISE ' + (this.save.prises + 1);
    $('prise-raison').textContent = raison || '';
    this.ui.montrer('prise');
    this.joueur.bloque = true;
    await attendre(1600);
    this.regisseurs.renvoyer();
    this.retablirAntenne(true);
    this.joueur.placer(this.checkpointPos, this.checkpointYaw);
    this.oeil.derriere(this.checkpointYaw);
    this.oeil.pos.set(this.checkpointPos.x - Math.sin(this.checkpointYaw) * 3, 2.4, this.checkpointPos.z - Math.cos(this.checkpointYaw) * 3);
    for (const f of this.figurants) { if (f.actif) { const b = f.cibleBloque; f.reset(); f.cibleBloque = b; } }
    this.audimat = Math.max(this.audimat, 45);
    this.recharge = 4;
    this.tInterdit = 0;
    this.ui.montrer('prise', false);
    this.joueur.bloque = false;
    this.enPrise = false;
  }

  async incident() {
    this.son.jouer('scratch');
    this.son.musique(null);
    this.incidentActif = true;
    this.joueur.bloque = true;
    this.audimat = 3;
    this.oeil.secouer(0.7);
    this.postfx.u.uGlitch.value = 1.2;
    await attendre(1800);
    this.ui.montrer('mire');
    this.son.jouer('bip');
    await attendre(2600);
    this.ui.montrer('mire', false);
    this.incidentActif = false;
    this.joueur.bloque = false;
  }

  async finEpisode(n, run) {
    this.joueur.bloque = true;
    this.ui.objectif('');
    this.ui.voile(true);
    await attendre(900);
    if (run !== this.run) return;
    const suivant = Math.min(4, n + 1);
    if (suivant > this.save.episode) this.save.episode = suivant;
    sauverPartie(this.save);
    this.ui.voile(false);
    this.joueur.bloque = false;
    if (n < 4) this.lancerEpisode(n + 1);
  }

  async fin(choix, run) {
    for (const i of this.interactions) i.ko(new Annule());
    this.interactions.clear();
    this.joueur.bloque = true;
    this.ui.objectif('');
    const textes = {
      rester: ['FIN 1 / 3', 'Rester à l\'antenne', 'Noé s\'assoit. Le lendemain, à 7 h 42, il se réveille, regarde l\'objectif et sourit. Exactement comme il faut. L\'audience remonte. Personne ne sait plus très bien qui regarde.'],
      fin: ['FIN 2 / 3', 'Fin de diffusion', 'Le ciel s\'éteint. L\'Œil tombe. Pour la première fois de sa vie, personne ne filme Noé. Il ne sait pas où il va. C\'est la première chose qui lui appartient.'],
      horschamp: ['FIN SECRÈTE', 'Hors Champ', 'Noé retourne la caméra. Sur les écrans : la Régie, vide, filmée de dos. Et derrière elle, un voyant rouge qui clignote. Tout le monde est filmé. Même toi, en ce moment.'],
    };
    if (choix === 'rester') {
      this.oeil.cinematique(new THREE.Vector3(-1.2, 1.6, -116.8), new THREE.Vector3(-3, 1.2, -119), 1.5);
      await this.ui.dialogue([['Régie', 'Merci, Noé. On reprend demain. 7 h 42.']]);
      this.ui.voile(true); await attendre(900);
      this.ciel('jour'); this.cast(['ribot', 'facteur']); this.son.musique('sitcom'); this.malaiseBase = 0;
      this.joueur.placer(new THREE.Vector3(0, 0, 53), 0);
      this.joueur.h.setVisage('sourire');
      this.oeil.cinematique(new THREE.Vector3(0, 1.7, 51.2), new THREE.Vector3(0, 1.55, 53), 3);
      this.oeil.pos.set(0, 1.7, 51.2);
      this.ui.voile(false);
      this.son.jouer('rires');
      await attendre(4200);
      this.joueur.h.setVisage('noe');
    } else if (choix === 'fin') {
      this.son.jouer('coupure'); this.son.musique(null);
      this.monde.objets.levier.rotation.x = 0.5;
      this.direct(false);
      this.hemi.intensity = 0.02; this.soleil.intensity = 0;
      this.postfx.u.uGlitch.value = 1;
      await attendre(1200);
      this.son.jouer('chute');
      this.oeil.mode = 'premier'; this.joueur.h.racine.visible = false;
      this.lampe.intensity = 0;
      await attendre(2000);
      this.ui.voile(true, true); await attendre(1500);
    } else {
      this.oeil2.racine.visible = true;
      this.oeil2.racine.position.set(0, 2.8, -109.6);
      this.oeil2.racine.lookAt(0, 1.5, -125);
      this.camDirect.position.set(0, 3.2, -109);
      this.camDirect.lookAt(0, 1.2, -124);
      this.directArriere = true;
      this.camDirect.layers.enable(1);
      this.direct(true);
      this.oeil.cinematique(new THREE.Vector3(0, 1.9, -121), new THREE.Vector3(0, 2.1, -125.6), 1.2);
      this.son.jouer('stinger');
      await this.ui.dialogue([['Noé', 'Si je vous filme, moi… Qu\'est-ce que je vois ?'], ['Noé', '… La Régie. De dos. Vide.'], ['Noé', 'Et derrière… un voyant rouge.']]);
      await attendre(1500);
      this.ui.voile(true); await attendre(1000);
    }
    if (run !== this.run) return;
    if (!this.save.fins.includes(choix)) this.save.fins.push(choix);
    sauverPartie(this.save);
    const [type, titre, texte] = textes[choix];
    $('fin-type').textContent = type; $('fin-titre').textContent = titre; $('fin-texte').textContent = texte;
    $('fin-stats').textContent = `Bandes : ${this.save.bandes.length}/${NB_BANDES} · Prises : ${this.save.prises} · Fins vues : ${this.save.fins.length}/3`;
    this.etat = 'fin';
    this.ui.montrer('hud', false);
    this.ui.montrer('fin');
    this.ui.voile(false);
    this.directArriere = false;
    this.camDirect.layers.disable(1);
    this.oeil2.racine.visible = false;
    this.joueur.h.racine.visible = true;
    this.oeil.mode = 'tiers';
  }

  rejeterAttentes() {
    for (const a of this.attentes) a.ko(new Annule());
    this.attentes = [];
    for (const i of this.interactions) i.ko(new Annule());
    this.interactions.clear();
  }

  // ---------- Interactions ----------
  interactionProche() {
    if (this.joueur.bloque || this.ui.dlg) return null;
    let best = null, bd = Infinity;
    const p = this.joueur.pos;
    for (const i of this.interactions) {
      if (i.run !== this.run) continue;
      const d = Math.hypot(p.x - i.pos.x, p.z - i.pos.z);
      if (d < i.r && d < bd) { bd = d; best = i; }
    }
    if (best) return best;
    // Boîtiers : couper l'Œil
    if (this.coupureOk && this.save.pince && !this.horsAntenne) {
      for (const n of this.boitiersCoupe) {
        const o = this.monde.objets[n];
        const d = Math.hypot(p.x - o.pos.x, p.z - o.pos.z);
        if (d < 1.7 && d < bd) { bd = d; best = this._interBoitier || (this._interBoitier = { label: 'Couper l\'Œil', maintenir: 0.8, prog: 0, systeme: 'coupe', r: 1.7 }); best.pos = o.pos; best.cond = () => this.recharge <= 0; best.refus = () => 'L\'Œil redémarre…'; }
      }
    }
    if (best) return best;
    // Parler aux figurants (hors script), à l'antenne.
    if (!this.horsAntenne) {
      for (const f of this.figurants) {
        if (!f.actif || f.def.chasse === 'non') continue;
        const d = Math.hypot(p.x - f.pos.x, p.z - f.pos.z);
        if (d < 1.9 && d < bd) { bd = d; best = { label: 'Parler', r: 1.9, pos: f.pos, systeme: 'parler', fig: f, prog: 0, maintenir: 0 }; }
      }
    }
    return best;
  }

  declencherAction() {
    if (this.etat !== 'jeu') return;
    if (this.ui.dlg) { this.ui.avancerDialogue(); return; }
    const i = this.interCourante;
    if (!i) return;
    if (i.cond && !i.cond()) { if (i.refus) this.ui.toast(typeof i.refus === 'function' ? i.refus() : i.refus); else this.ui.toast('Pas maintenant.'); this.son.jouer('fige'); return; }
    if (i.maintenir) return; // géré dans la boucle (appui long)
    this.executer(i);
  }

  executer(i) {
    if (i.systeme === 'coupe') { this.demarrerCoupure(); return; }
    if (i.systeme === 'parler') {
      const f = i.fig;
      this.audimat = Math.min(100, this.audimat + 3);
      this.joueur.bloque = true;
      this.ui.dialogue([[f.nom, f.replique()]]).then(() => { this.joueur.bloque = false; });
      return;
    }
    this.interactions.delete(i);
    i.ok();
  }

  // ---------- Boucle ----------
  boucle() {
    let avant = performance.now();
    let acc = 0;
    const pas = 1 / 60;
    const tick = (now) => {
      requestAnimationFrame(tick);
      let dt = Math.min(0.1, (now - avant) / 1000);
      avant = now;
      this.qualiteAuto(dt);
      if (this.etat === 'pause' || this.etat === 'chargement') { if (this.etat === 'chargement') this.rendre(dt); return; }
      acc += dt;
      let n = 0;
      while (acc >= pas && n < 5) { this.majFixe(pas); acc -= pas; n++; }
      if (n === 5) acc = 0;
      this.majVisuel(dt);
      this.rendre(dt);
    };
    requestAnimationFrame(tick);
  }

  majFixe(dt) {
    this.temps += dt;
    // Attentes des épisodes
    if (this.attentes.length) {
      const reste = [];
      for (const a of this.attentes) {
        if (a.run !== this.run) { a.ko(new Annule()); continue; }
        let r = false;
        try { r = a.fn(); } catch (e) { r = false; }
        if (r) a.ok(); else reste.push(a);
      }
      this.attentes = reste;
    }
    if (this.etat === 'titre') { this.majTitre(dt); return; }
    if (this.etat !== 'jeu') return;

    for (const [nom] of this.entrees.vider()) {
      if (nom === 'action') this.declencherAction();
      else if (nom === 'pause') this.pause(true);
    }
    const regardCam = !this.horsAntenne && this.entrees.regardCamera() && !this.joueur.bloque && this.oeil.mode === 'tiers';
    this.regardCam = regardCam;
    const r = this.entrees.prendreRegard();
    if (this.ui.dlg || this.joueur.bloque) { r.dx *= 0.3; r.dy *= 0.3; }
    const ent = this.entrees.mouvement();
    this.joueur.maj(dt, ent, this.oeil.yaw, this.oeil.m.racine.position, regardCam, this.horsAntenne, this.son);
    this.oeil.maj(dt, r, this.joueur, regardCam);
    if (!this.horsAntenne) {
      this.joueur.tete(v1);
      this.joueur.h.racine.visible = this.oeil.mode !== 'tiers' || regardCam || this.camera.position.distanceTo(v1) > 0.85;
    }
    this.monde.maj(dt);
    this.monde.marques.visible = regardCam;

    const ctx = { joueur: this.joueur, camera: this.camera, horsAntenne: this.horsAntenne, regardCam, incident: this.incidentActif, applaudir: this.applaudir, mainsLevees: this.mainsLevees, evenement: (e) => { if (e === 'fige') this.son.jouer('fige'); } };
    let proche = 99;
    for (const f of this.figurants) {
      if (!f.actif) continue;
      const d = Math.hypot(f.pos.x - this.joueur.pos.x, f.pos.z - this.joueur.pos.z);
      f.racine.visible = d < 36;
      if (d > 40 && !this.horsAntenne && !f.cibleBloque) continue;
      const res = f.maj(dt, ctx);
      if (this.horsAntenne && f.mode === 'chasse') proche = Math.min(proche, d);
      if (res === 'attrape') { this.prise('Ils t\'ont attrapé dans le noir.'); break; }
    }
    // Audimat et régisseurs
    if (!this.horsAntenne && !this.interludeActif && !this.incidentActif && this.oeil.mode === 'tiers') {
      if (regardCam) this.audimat -= 9 * dt;
      else if (horsScript(this.joueur.pos)) {
        this.audimat -= 4 * dt;
        if (!this.horsScriptAverti) { this.horsScriptAverti = true; this.ui.toast('Hors script : l\'Audimat baisse.'); }
      } else if (this.audimat < 70) this.audimat += 0.9 * dt;
      this.audimat = Math.max(0, Math.min(100, this.audimat));
      if (this.audimat < 12 && !this.regisseurs.actifs() && this.episodeCourant > 0) {
        this.regisseurs.appeler(this.joueur, this.camera);
        this.ui.alerte('LA RÉGIE ENVOIE QUELQU\'UN', 2200);
        this.son.jouer('stinger');
      }
      if (this.audimat > 40 && this.regisseurs.actifs()) this.regisseurs.renvoyer();
    }
    if (this.regisseurs.actifs() && !this.horsAntenne) {
      if (this.regisseurs.maj(dt, this.joueur, this.audimat < 3 ? 4.2 : 3.4) === 'attrape') this.prise('Les régisseurs t\'ont ramené sur le plateau.');
    }
    // Zone interdite à l'antenne
    if (!this.horsAntenne && this.zoneInterdite && this.zoneInterdite(this.joueur.pos) && !this.enPrise) {
      this.tInterdit += dt;
      if (this.tInterdit < dt * 1.5) { this.ui.alerte('PAS PAR LÀ, NOÉ.'); this.son.jouer('fige'); }
      if (this.tInterdit > 1.3) this.prise('Hors du champ autorisé.');
    } else this.tInterdit = 0;
    // Coupure
    if (this.horsAntenne) {
      this.tCoupure -= dt;
      this.son.tension = Math.max(0, Math.min(1, 1 - (proche - 2) / 14));
      if (this.tCoupure <= 0) this.finCoupure();
    } else { this.son.tension = 0; this.recharge = Math.max(0, this.recharge - dt); }
    // Interactions
    const inter = this.interactionProche();
    this.interCourante = inter;
    if (inter && inter.maintenir) {
      const tenu = this.actionTenue || this.sourisAction || this.entrees.touches.has('KeyE') || this.entrees.touches.has('KeyF') || this.entrees.touches.has('Enter') || this.entrees.touches.has('Space');
      if (tenu && (!inter.cond || inter.cond())) {
        inter.prog += dt / inter.maintenir;
        if (inter.prog >= 1) { inter.prog = 0; this.executer(inter); }
      } else inter.prog = Math.max(0, inter.prog - dt * 2);
    }
    // Bandes
    for (const bm of this.bandesMesh) {
      if (this.save.bandes.includes(bm.b.id)) { bm.g.visible = false; continue; }
      const vis = bm.b.cond === null || (bm.b.cond === 'regard' && regardCam) || (bm.b.cond === 'coupe' && this.horsAntenne);
      bm.g.visible = vis;
      if (!vis) continue;
      if (Math.hypot(this.joueur.pos.x - bm.b.pos.x, this.joueur.pos.z - bm.b.pos.z) < 1.3) this.ramasser(bm.b);
    }
    // Perche
    if (this.perche.t >= 0) {
      this.perche.t += dt;
      const t = this.perche.t;
      const y = t < 1.2 ? 30 - (t / 1.2) * 25.5 : t < 2.6 ? 4.5 : 4.5 + (t - 2.6) * 22;
      this.joueur.tete(v1);
      if (t < 0.05) this.perche.g.position.set(this.joueur.pos.x - Math.sin(this.oeil.yaw) * 4, y, this.joueur.pos.z - Math.cos(this.oeil.yaw) * 4);
      this.perche.g.position.y = y;
      if (t > 4) { this.perche.t = -1; this.perche.g.position.y = 30; }
    }
    // Mannequins de la loge
    if (this.mannequinsVivants) for (const m of this.mannequins) {
      v1.copy(m.racine.position).sub(this.camera.position).normalize();
      this.camera.getWorldDirection(v2);
      if (v1.dot(v2) < 0.6) m.racine.rotation.y = Math.atan2(this.joueur.pos.x - m.racine.position.x, this.joueur.pos.z - m.racine.position.z);
    }
  }

  ramasser(b) {
    this.save.bandes.push(b.id);
    sauverPartie(this.save);
    this.son.jouer('bande');
    this.ui.toast(`Bande trouvée : « ${b.titre} » (${this.save.bandes.length}/${NB_BANDES})`, 3200);
    if (this.save.bandes.length === 1) this.ui.astuce('Lis tes bandes dans le menu Pause > Bandes.');
    this.majCompteurs();
  }

  majTitre(dt) {
    // Plan large de Clairval : Noé dans la rue, l'Œil derrière lui.
    const t = this.temps * 0.05;
    this.camera.position.set(Math.sin(t) * 9, 3.4 + Math.sin(t * 2) * 0.3, 30 + Math.cos(t) * 9);
    this.camera.lookAt(0, 1.6, 28);
    this.oeil.m.racine.position.set(0, 2.3, 33.2);
    this.oeil.m.racine.lookAt(0, 1.4, 30);
    for (const h of this.oeil.m.helices) h.rotation.y += dt * 40;
    this.oeil.ombre.position.set(0, 0.04, 33.2);
    this.joueur.h.racine.rotation.y = Math.PI;
    for (const f of this.figurants) if (f.actif) f.maj(dt, { joueur: this.joueur, camera: this.camera, horsAntenne: false, regardCam: false });
    this.monde.maj(dt);
    this.soleil.position.set(12, 22, 38); this.soleil.target.position.set(0, 0, 30);
  }

  majVisuel(dt) {
    if (this.etat !== 'jeu') { this.postfx.maj(dt, this.temps); return; }
    this.postfx.maj(dt, this.temps);
    // Soleil qui suit Noé (ombres nettes autour de lui)
    const p = this.joueur.pos, d = this.decalSoleil || [12, 22, 8];
    this.soleil.position.set(p.x + d[0], d[1], p.z + d[2]);
    this.soleil.target.position.set(p.x, 0, p.z);
    // Lampe (caméra coupée)
    if (this.horsAntenne) {
      this.lampe.position.copy(this.camera.position);
      this.camera.getWorldDirection(v1);
      this.lampe.target.position.copy(this.camera.position).addScaledVector(v1, 5);
      this.lampe.intensity = 70 * (0.92 + Math.random() * 0.08);
    }
    // Interface
    this.ui.audimat(this.audimat, this.interludeActif);
    $('rec-texte').textContent = this.interludeActif ? (this.directActif ? '● EN DIRECT' : 'INTERLUDE') : 'REC ' + this.heure;
    if (this.horsAntenne) $('coupe-val').textContent = Math.ceil(this.tCoupure);
    $('recharge').classList.toggle('cache', !(this.recharge > 0 && this.coupureOk && this.save.pince && !this.horsAntenne));
    const inter = this.interCourante;
    const b = $('btn-action');
    if (inter && !this.ui.dlg) {
      b.classList.remove('cache');
      $('btn-action-texte').textContent = inter.label + (inter.maintenir ? ' (maintenir)' : '');
      b.classList.toggle('refus', !!(inter.cond && !inter.cond()));
      $('btn-action-jauge').style.width = Math.round((inter.prog || 0) * 100) + '%';
    } else b.classList.add('cache');
    $('btn-oeil').classList.toggle('cache', this.horsAntenne);
    // Musique qui se dérègle quand l'Audimat chute
    this.son.malaise = Math.min(1, this.malaiseBase + Math.max(0, (50 - this.audimat) / 50) * 0.5 + (this.regardCam ? 0.4 : 0));
    this.son.setMoteur(this.horsAntenne || this.oeil.mode === 'premier' ? 0 : 1);
    for (const bm of this.bandesMesh) if (bm.g.visible) { bm.g.rotation.y += dt * 1.5; bm.g.position.y = bm.b.pos.y + 0.15 + Math.sin(this.temps * 2 + bm.b.pos.x) * 0.05; }
  }

  rendre(dt) {
    if (!this.renderer) return;
    this.image++;
    if (this.etat === 'jeu' && this.image % 2 === 0) this.rendreTextures();
    this.postfx.rendre(this.renderer, this.scene, this.camera);
  }

  rendreTextures() {
    const r = this.renderer, p = this.joueur.pos;
    const tvProche = this.tvActive && Math.hypot(p.x + 17, p.z + 17) < 16;
    const regieProche = this.directActif && p.z < -105;
    if (tvProche || regieProche) {
      if (!this.directArriere) {
        this.camDirect.position.copy(this.camera.position);
        this.camDirect.quaternion.copy(this.camera.quaternion);
      }
      const ecrans = [this.monde.objets.tvCafe, ...this.monde.ecransDirect];
      ecrans.forEach((e) => { e.visible = false; });
      r.setRenderTarget(this.rtDirect);
      r.render(this.scene, this.camDirect);
      ecrans.forEach((e) => { e.visible = true; });
    }
    const mi = this.monde.points.miroir;
    if (Math.hypot(p.x - mi.pos.x, p.z - mi.pos.z) < 11) {
      // Caméra-miroir : symétrique de la caméra par rapport au plan du miroir (x = constante).
      // Le miroir est traité comme une fenêtre : la caméra symétrique regarde son centre,
      // avec un champ égal à la taille apparente du miroir.
      const cp = this.camera.position;
      this.camMiroir.position.set(2 * mi.pos.x - cp.x, cp.y, cp.z);
      this.camMiroir.lookAt(mi.pos);
      const D = this.camMiroir.position.distanceTo(mi.pos);
      const dx = Math.max(0.3, cp.x - mi.pos.x);
      this.camMiroir.fov = THREE.MathUtils.radToDeg(2 * Math.atan(mi.hauteur / 2 / dx));
      this.camMiroir.aspect = mi.largeur / mi.hauteur;
      this.camMiroir.near = Math.max(0.1, D - 0.03);
      this.camMiroir.far = D + 30;
      this.camMiroir.updateProjectionMatrix();
      this.miroirMesh.visible = false;
      r.setRenderTarget(this.rtMiroir);
      r.render(this.scene, this.camMiroir);
      this.miroirMesh.visible = true;
    }
    r.setRenderTarget(null);
  }

  // Qualité automatique : baisse la résolution si l'appareil peine, la remonte s'il a de la marge.
  qualiteAuto(dt) {
    if (this.options.qualite !== 'auto' || this.etat !== 'jeu') return;
    const m = this.mesure;
    m.t += dt; m.n++;
    if (m.t < 2.5) return;
    const moy = m.t / m.n * 1000;
    m.t = 0; m.n = 0;
    let e = this.echelleRes;
    if (moy > 24 && e > 0.55) e = Math.max(0.55, e - 0.15);
    else if (moy < 15 && e < 1) e = Math.min(1, e + 0.1);
    if (e !== this.echelleRes) { this.echelleRes = e; this.redimensionner(); }
  }
}

if ('serviceWorker' in navigator && location.protocol === 'https:' && location.hostname !== 'horschamp.local') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

const jeu = new Jeu();
window.__jeu = jeu;
jeu.demarrer();
