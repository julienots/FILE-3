// Hors Boucle — chef d'orchestre : démarrage, boucle de jeu, rendu, états, sauvegarde.
import * as THREE from 'three';
import { PALETTE as P, VERSION, DUREE_BOUCLE, ENERGIE_MAX } from './config.js';
import { chargerPartie, sauverPartie, partieVide, effacerPartie, chargerOptions, sauverOptions } from './save.js';
import { Son } from './audio.js';
import { genererTextures } from './textures.js';
import { PostFX } from './fx.js';
import { CameraVivante } from './camera.js';
import { Entrees } from './input.js';
import { Monde } from './world.js';
import { Joueur } from './player.js';
import { Pouvoirs, POUVOIRS, PAR_ID, COUT_AMELIORATION } from './powers.js';
import { COUCHES, LORE, TOTAL_FRAGMENTS } from './levels.js';
import { Interface } from './ui.js';
import { jouerIntro } from './splash.js';

const $ = (id) => document.getElementById(id);
const attendreImage = () => new Promise((r) => requestAnimationFrame(() => r()));
const PARAMS = new URLSearchParams(location.search);

const QUALITE = {
  basse: { pr: 0.75, fx: false },
  moyenne: { pr: 1.25, fx: true },
  haute: { pr: 2, fx: true },
  auto: { pr: 1.5, fx: true },
};

class Jeu {
  constructor() {
    this.version = VERSION;
    this.options = chargerOptions();
    if (!localStorage_aDesOptions() && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) this.options.camera = 'doux';
    this.partie = chargerPartie() || partieVide();
    this.aUneSauvegarde = !!chargerPartie();
    this.son = new Son(this.options);
    this.etat = 'chargement';
    this.temps = 0;
    this.tempsBoucle = 0;
    this.echelleTemps = 1;
    this.glitch = 0;
    this.flash = 0;
    this.echelleRes = 1;
    this.perfT = 0;
    this.perfN = 0;
    this.perfSomme = 0;
    this.coucheActive = -1;
    this.checkpoint = null;
    this.aBouge = false;
    this.aRegarde = false;
  }

  vibrer(ms) {
    if (!this.options.vibration || !navigator.vibrate) return;
    try { navigator.vibrate(ms); } catch (e) { /* non supporté */ }
  }

  // ---------- Démarrage ----------
  async demarrer() {
    this.ui = new Interface(this);
    let iLore = 0;
    this.ui.lore(LORE[0]);
    this.loreTimer = setInterval(() => { iLore = (iLore + 1) % LORE.length; this.ui.lore(LORE[iLore]); }, 3200);
    if (!PARAMS.has('sansintro')) {
      this.cacherChargement(true);
      await jouerIntro();
      this.cacherChargement(false);
    }
    try {
      await this.charger();
    } catch (e) {
      console.warn(e);
      $('erreur-chargement').textContent = 'Le jeu n\'a pas pu démarrer : la 3D (WebGL) semble indisponible sur cet appareil.';
      $('erreur-chargement').classList.remove('cache');
      return;
    }
    $('btn-jouer').classList.remove('cache');
    if (PARAMS.has('auto')) this.toucherPourJouer();
  }

  cacherChargement(c) { $('chargement').style.visibility = c ? 'hidden' : 'visible'; }

  async charger() {
    const ui = this.ui;
    ui.progression(3);
    await attendreImage();
    const canvas = $('vue');
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.cameraThree = new THREE.PerspectiveCamera(74, 1, 0.05, 220);
    this.camera = new CameraVivante(this.cameraThree);
    this.fx = new PostFX();
    this.matFilaire = new THREE.MeshBasicMaterial({ color: P.eau, wireframe: true, fog: true });
    this.lumiere = new THREE.DirectionalLight(0xffffff, 1);
    this.lumiere.position.set(0.4, 1, 0.25);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
    this.ambiante = new THREE.AmbientLight(0xffffff, 0.5);
    this.scene.add(this.lumiere, this.hemi, this.ambiante);
    this.scene.fog = new THREE.Fog(P.mur, 6, 40);
    ui.progression(12);
    await attendreImage();

    this.textures = genererTextures(P, (f) => ui.progression(12 + f * 40));
    await attendreImage();

    this.entrees = new Entrees($('zone-tactile'), $('joystick'), $('joy-bouton'));
    this.joueur = new Joueur();
    this.pouvoirs = new Pouvoirs(this);
    this.camera.surPas = (v) => this.son.jouer('pas', v > 4 ? 1 : 0);
    this.joueur.surSaut = () => { this.son.jouer('saut'); this.camera.coup(1.5); };
    this.joueur.surAtterrissage = (v) => {
      this.camera.atterrir(v);
      if (v > 4) { this.son.jouer('atterrir', v); this.vibrer(Math.min(40, v * 3)); }
      if (v > 11) this.camera.secouer(Math.min(0.5, (v - 11) * 0.06));
    };
    this.appliquerOptions();
    window.addEventListener('resize', () => this.redimensionner());
    window.addEventListener('orientationchange', () => setTimeout(() => this.redimensionner(), 250));
    document.addEventListener('visibilitychange', () => this.visibilite());
    window.addEventListener('pagehide', () => this.sauver());
    const portrait = window.matchMedia('(orientation: portrait) and (pointer: coarse)');
    const surPortrait = () => { if (portrait.matches && this.etat === 'jeu') this.pause(); };
    if (portrait.addEventListener) portrait.addEventListener('change', surPortrait);
    this.redimensionner();
    ui.progression(58);
    await attendreImage();

    // Décor du menu : la maison, construite et compilée dès maintenant.
    this.chargerCouche(0, { menu: true });
    ui.progression(82);
    await attendreImage();
    try { this.renderer.compile(this.scene, this.cameraThree); } catch (e) { /* compilation paresseuse */ }
    this.fx.rendre(this.renderer, this.scene, this.cameraThree);
    ui.progression(100);
    this.derniere = performance.now();
    requestAnimationFrame((t) => this.boucle(t));
  }

  toucherPourJouer() {
    this.son.init();
    this.son.ambiance(0);
    clearInterval(this.loreTimer);
    const tactile = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (tactile) {
      const el = document.documentElement;
      try {
        const p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : null;
        if (p && p.then) p.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {});
      } catch (e) { /* plein écran refusé */ }
    }
    this.ui.cacher('chargement');
    this.allerMenu();
  }

  // ---------- Options ----------
  appliquerOptions() {
    const o = this.options;
    this.son.o = o;
    this.son.appliquerVolumes();
    this.camera.intensite = o.camera === 'fort' ? 1 : o.camera === 'doux' ? 0.35 : 0;
    const q = QUALITE[o.qualite] || QUALITE.auto;
    this.fx.actif = q.fx;
    if (o.qualite !== 'auto') this.echelleRes = 1;
    if (this.renderer) this.redimensionner();
  }

  sauverOptions() { sauverOptions(this.options); }

  redimensionner() {
    if (!this.renderer) return;
    const w = window.innerWidth, h = window.innerHeight;
    const q = QUALITE[this.options.qualite] || QUALITE.auto;
    const pr = Math.min(window.devicePixelRatio || 1, q.pr) * this.echelleRes;
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    this.fx.taille(w * pr, h * pr);
    this.cameraThree.aspect = w / h;
    this.cameraThree.updateProjectionMatrix();
  }

  // Ajustement automatique de la résolution pour garder ~60 i/s (repli 30).
  surveillerPerf(dt) {
    if (this.options.qualite !== 'auto' || this.etat !== 'jeu') return;
    this.perfSomme += dt;
    this.perfN++;
    this.perfT += dt;
    if (this.perfT < 1.5) return;
    const moy = this.perfSomme / this.perfN;
    this.perfT = this.perfSomme = this.perfN = 0;
    let s = this.echelleRes;
    if (moy > 1 / 45 && s > 0.5) s = Math.max(0.5, s * 0.85);
    else if (moy < 1 / 57 && s < 1) s = Math.min(1, s * 1.08);
    if (s !== this.echelleRes) { this.echelleRes = s; this.redimensionner(); }
  }

  visibilite() {
    if (document.hidden) {
      if (this.etat === 'jeu' || this.etat === 'roue') { if (this.etat === 'roue') this.ui.fermerRoue(); this.pause(); }
      this.son.suspendre();
      this.sauver();
    } else {
      this.son.reprendre();
      this.derniere = performance.now();
    }
  }

  // ---------- Couches ----------
  chargerCouche(i, { menu = false } = {}) {
    if (this.monde) {
      this.pouvoirs.reinitialiser();
      this.monde.detruire();
    }
    const def = COUCHES[i];
    this.monde = new Monde(this, this.textures, def);
    this.coucheActive = i;
    const depart = def.construire(this.monde, this);
    this.monde.finaliser();
    this.scene.add(this.monde.racine);
    this.joueur.attacher(this.monde);
    this.monde.phys.addEventListener('preStep', () => {
      this.joueur.avantPas(this.echelleTemps, this.pouvoirs.graviteJoueur());
      this.pouvoirs.avantPas();
    });
    this.depart = depart;
    this.checkpoint = { ...depart };
    this.joueur.placer(depart.x, depart.y, depart.z, depart.yaw);
    // Lumières physiques : intensités ×π environ pour un rendu « néon » franc et coloré.
    this.lumiere.color.setHex(def.lumiere[0]);
    this.lumiere.intensity = def.lumiere[1] * 1.7;
    this.hemi.color.setHex(def.hemi[0]);
    this.hemi.groundColor.setHex(def.hemi[1]);
    this.hemi.intensity = def.hemi[2] * 2.6;
    this.ambiante.color.setHex(def.hemi[0]);
    this.ambiante.intensity = 0.55;
    this.majAmbiance();
    this.tempsBoucle = 0;
    this.echelleTemps = 1;
    if (!menu) {
      this.son.ambiance(def.ambiance);
      this.ui.titreCouche(i, def.nom);
    }
  }

  majAmbiance() {
    const def = COUCHES[this.coucheActive];
    if (!def) return;
    const filaire = this.pouvoirs && this.pouvoirs.filaire;
    const c = filaire ? P.enc : def.brouillard[0];
    this.scene.fog.color.setHex(c);
    this.scene.fog.near = filaire ? 2 : def.brouillard[1];
    this.scene.fog.far = filaire ? 30 : def.brouillard[2];
    this.scene.background = new THREE.Color(filaire ? P.enc : def.fond);
  }

  // ---------- Menus et états ----------
  allerMenu() {
    this.sauver();
    for (const id of ['pause', 'ecran-pouvoirs', 'options', 'confirm', 'choix', 'fin', 'roue']) this.ui.cacher(id);
    this.ui.cacher('hud');
    this.ui.viderDialogues();
    this.ui.cacher('annonce');
    this.entrees.actif = false;
    this.entrees.relacher();
    if (document.pointerLockElement) document.exitPointerLock();
    if (this.coucheActive !== 0 || this.etat !== 'menu') this.chargerCouche(0, { menu: true });
    this.son.ambiance(0);
    this.son.definirTension(0);
    this.etat = 'menu';
    this.aUneSauvegarde = !!chargerPartie();
    $('btn-continuer').disabled = !this.aUneSauvegarde;
    $('btn-continuer').classList.toggle('cache', !this.aUneSauvegarde);
    $('menu-sous').textContent = this.aUneSauvegarde
      ? `Boucle ${this.partie.boucle} · ${COUCHES[this.partie.couche].nom} · ${this.partie.fragments.length}/${TOTAL_FRAGMENTS} fragments`
      : 'Jour 1 · encore.';
    $('btn-menu-pouvoirs').disabled = !Object.keys(this.partie.pouvoirs).length;
    this.ui.montrer('menu');
    this.menuT = 0;
  }

  continuer() {
    this.partie = chargerPartie() || partieVide();
    this.lancerPartie();
  }

  nouvellePartie() {
    const go = () => {
      effacerPartie();
      this.partie = partieVide();
      this.debug();
      sauverPartie(this.partie);
      this.lancerPartie();
    };
    if (this.aUneSauvegarde) this.ui.confirmer('Commencer une nouvelle partie ? La sauvegarde actuelle sera effacée.', go);
    else go();
  }

  // Paramètres d'URL pour tester : ?couche=2&tout=1
  debug() {
    if (PARAMS.has('couche')) this.partie.couche = Math.max(0, Math.min(3, Number(PARAMS.get('couche')) || 0));
    if (PARAMS.has('tout')) for (const p of POUVOIRS) this.partie.pouvoirs[p.id] = 1;
  }

  lancerPartie() {
    this.ui.cacher('menu');
    this.ui.voile(true);
    setTimeout(() => {
      this.chargerCouche(this.partie.couche);
      const dispo = this.pouvoirs.debloques();
      this.pouvoirs.choisi = dispo.length ? dispo[dispo.length - 1].id : null;
      this.ui.montrer('hud');
      this.ui.indicesTactiles(!this.aBouge);
      this.ui.majAction();
      this.etat = 'jeu';
      this.entrees.actif = true;
      this.entrees.vider();
      this.ui.voile(false);
      this.glitch = 0.8;
      this.son.jouer('glitch');
    }, 450);
  }

  pause() {
    if (this.etat !== 'jeu') return;
    this.etat = 'pause';
    this.entrees.actif = false;
    this.entrees.relacher();
    if (document.pointerLockElement) document.exitPointerLock();
    this.majInfosPause();
    this.ui.montrer('pause');
    this.sauver();
  }

  majInfosPause() {
    const d = COUCHES[this.coucheActive];
    $('pause-info').textContent = `${d ? d.nom : ''} · Boucle ${this.partie.boucle} · ${this.partie.fragments.length}/${TOTAL_FRAGMENTS} fragments`;
  }

  reprendre() {
    this.ui.cacher('pause');
    this.etat = 'jeu';
    this.entrees.actif = true;
    this.entrees.vider();
    this.derniere = performance.now();
  }

  sauver() {
    if (this.etat === 'chargement') return;
    sauverPartie(this.partie);
  }

  // ---------- Événements de jeu ----------
  dire(lignes) { this.ui.dire(lignes); }

  definirCheckpoint(pos) {
    const c = this.checkpoint;
    if (c && c.x === pos.x && c.z === pos.z) return;
    this.checkpoint = { ...pos };
  }

  retourPointSur() {
    const c = this.checkpoint || this.depart;
    this.pouvoirs.lacher(false);
    this.joueur.placer(c.x, c.y, c.z, c.yaw);
    this.glitch = 1;
    this.son.jouer('glitch');
  }

  ramasserFragment(id) {
    if (!this.partie.fragments.includes(id)) this.partie.fragments.push(id);
    this.sauver();
    this.son.jouer('fragment');
    this.vibrer(20);
    this.flash = 0.25;
    const n = this.partie.fragments.length;
    this.ui.toast(`Fragment de code · ${n}/${TOTAL_FRAGMENTS}`, 'ok');
    if (n === 1) this.dire(['Un fragment de code. Je peux m\'en servir pour améliorer mes pouvoirs (menu Pause).']);
  }

  obtenirPouvoir(id) {
    this.partie.pouvoirs[id] = Math.max(1, this.partie.pouvoirs[id] || 0);
    this.sauver();
    this.pouvoirs.choisir(id);
    this.son.jouer('nouveau');
    this.glitch = 1;
    this.flash = 0.5;
    this.camera.coup(10);
    this.camera.secouer(0.3);
    this.vibrer(60);
    this.ui.annoncePouvoir(id);
    if (Object.keys(this.partie.pouvoirs).length === 2) this.dire(['Deux pouvoirs. Le bouton à quatre carrés permet de choisir lequel utiliser.']);
  }

  ameliorer(id) {
    const n = this.pouvoirs.niveau(id);
    const cout = COUT_AMELIORATION[n];
    const dispo = this.partie.fragments.length - this.partie.depense;
    if (!n || n >= 3 || dispo < cout) return false;
    this.partie.depense += cout;
    this.partie.pouvoirs[id] = n + 1;
    this.sauver();
    this.son.jouer('nouveau');
    this.ui.toast(`${PAR_ID[id].nom} · niveau ${n + 1}`, 'ok');
    return true;
  }

  // Attrapé par un Correcteur : retour au dernier point sûr.
  corriger() {
    this.picTension = 0.9;
    this.son.jouer('corrige');
    this.glitch = 1.2;
    this.camera.secouer(0.8);
    this.vibrer(120);
    this.ui.toast('Corrigé ! Retour au point sûr', 'refus');
    this.pouvoirs.lacher(false);
    const c = this.checkpoint || this.depart;
    this.joueur.placer(c.x, c.y, c.z, c.yaw);
  }

  // Fin de la boucle : le monde se réinitialise, Ilan garde ce qu'il a appris.
  finBoucle(volontaire = false) {
    this.son.jouer('reset');
    this.glitch = 1.5;
    this.flash = 0.8;
    this.camera.secouer(0.6);
    this.monde.reinitialiser();
    this.pouvoirs.reinitialiser();
    this.joueur.placer(this.depart.x, this.depart.y, this.depart.z, this.depart.yaw);
    this.checkpoint = { ...this.depart };
    this.tempsBoucle = 0;
    this.partie.boucle += 1;
    this.sauver();
    this.ui.toast(`Boucle ${this.partie.boucle}`, 'refus');
    if (!volontaire) this.dire(['07:42. Mardi. Encore.', 'Le Correcteur a tout remis en place. Mais moi, je me souviens.']);
  }

  terminerCouche() {
    if (this.etat !== 'jeu') return;
    this.etat = 'transition';
    this.entrees.actif = false;
    this.entrees.relacher();
    this.son.jouer('glitch');
    this.glitch = 1.6;
    this.camera.coup(25);
    this.ui.voile(true);
    this.ui.viderDialogues();
    setTimeout(() => {
      this.partie.couche = Math.min(3, this.coucheActive + 1);
      this.sauver();
      this.chargerCouche(this.partie.couche);
      this.etat = 'jeu';
      this.entrees.actif = true;
      this.entrees.vider();
      this.ui.voile(false);
      this.glitch = 1;
    }, 700);
  }

  choixFinal() {
    if (this.etat !== 'jeu') return;
    this.etat = 'choix';
    this.entrees.actif = false;
    this.entrees.relacher();
    if (document.pointerLockElement) document.exitPointerLock();
    this.ui.montrer('choix');
  }

  fin(type) {
    this.ui.cacher('choix');
    this.ui.cacher('hud');
    this.ui.viderDialogues();
    this.etat = 'fin';
    if (!this.partie.fins.includes(type)) this.partie.fins.push(type);
    const tout = this.partie.fragments.length >= TOTAL_FRAGMENTS;
    const el = $('fin');
    el.classList.toggle('sombre', type === 'reste');
    if (type === 'sortie') {
      $('fin-titre').innerHTML = 'HORS<span>BOUCLE</span>';
      $('fin-texte').textContent = tout
        ? 'Ilan franchit la Porte. Dehors, il fait jour. Un vrai jour. Dans ses bras, Miette ne clignote plus : elle a toujours su où était la sortie.'
        : 'Ilan franchit la Porte. Dehors, il fait jour. Un vrai jour, qui ne recommence pas. Derrière lui, quelque part, une chatte miaule encore dans le code.';
      this.partie.couche = 3;
    } else {
      $('fin-titre').innerHTML = 'BOUCLE<span>CHOISIE</span>';
      $('fin-texte').textContent = 'Ilan referme la Porte. 07:42. Mardi. Encore. Mais cette fois, il sait. Et chaque matin, il peut tout changer.';
    }
    $('fin-sur').textContent = type === 'sortie' ? (tout ? 'Fin complète' : 'Fin') : 'Autre fin';
    $('fin-stats').textContent = `${this.partie.boucle} boucle${this.partie.boucle > 1 ? 's' : ''} · ${this.partie.fragments.length}/${TOTAL_FRAGMENTS} fragments · ${Object.keys(this.partie.pouvoirs).length}/12 pouvoirs · Fins vues : ${this.partie.fins.length}/2`;
    this.sauver();
    this.son.jouer('fin');
    this.ui.montrer('fin');
  }

  // Nouvelle boucle « + » : on recommence à la Maison en gardant pouvoirs et fragments.
  rejouerApresFin() {
    this.ui.cacher('fin');
    this.partie.couche = 0;
    this.partie.boucle += 1;
    this.sauver();
    this.lancerPartie();
  }

  dansMurGlitch() {
    const p = this.joueur.corps.position;
    for (const g of this.monde.glitchs) {
      if (Math.abs(p.x - g.x) < g.w / 2 + 0.36 && Math.abs(p.z - g.z) < g.d / 2 + 0.36 && p.y + 1.5 > g.y0 && p.y < g.y0 + g.h) return true;
    }
    return false;
  }

  // ---------- Boucle principale ----------
  boucle(t) {
    requestAnimationFrame((tt) => this.boucle(tt));
    if (document.hidden) return;
    const dt = Math.min(0.05, Math.max(0, (t - this.derniere) / 1000));
    this.derniere = t;
    this.temps += dt;
    if (this.etat === 'jeu') this.majJeu(dt);
    else if (this.etat === 'menu') this.majMenu(dt);
    else if (this.etat === 'transition' && this.monde) this.monde.animerVisuels(dt);

    this.glitch = Math.max(0, this.glitch - dt * 1.6);
    this.flash = Math.max(0, this.flash - dt * 2.2);
    const u = this.fx.u;
    u.uT.value = this.temps;
    const passe = this.pouvoirs.passe > 0 ? 0.25 : 0;
    u.uGlitch.value = Math.min(1, this.glitch + passe + (this.pouvoirs.filaire ? 0.05 : 0));
    u.uLent.value = Math.min(1, (1 - this.echelleTemps) / 0.7);
    u.uFlash.value = this.flash;
    u.uAber.value = 0.0018 + (this.joueur.sprint ? 0.002 : 0);
    this.fx.rendre(this.renderer, this.scene, this.cameraThree);
    this.surveillerPerf(dt);
  }

  majMenu(dt) {
    // Caméra qui « marche » lentement dans le couloir de la maison.
    this.menuT = (this.menuT || 0) + dt;
    this.monde.animerVisuels(dt);
    const k = (this.menuT * 0.35) % 11;
    const x = 5.6 + k;
    const oeil = new THREE.Vector3(x, 1.62, 2.5);
    this.camera.maj(dt, {
      vitesseH: 1.1, auSol: true, lateral: 0, deltaYaw: 0, deltaPitch: 0, sprint: false, lent: false,
      enAir: false, vy: 0, yaw: -Math.PI / 2 + Math.sin(this.menuT * 0.3) * 0.25, pitch: Math.sin(this.menuT * 0.2) * 0.06, oeil,
    });
  }

  majJeu(dt) {
    const j = this.joueur;
    const e = this.entrees;
    for (const [nom, v] of e.vider()) {
      if (nom === 'saut') j.sautDemande();
      else if (nom === 'action') this.pouvoirs.utiliser();
      else if (nom === 'roue') { this.ui.ouvrirRoue(); return; }
      else if (nom === 'pause') { this.pause(); return; }
      else if (nom === 'choix') { const d = this.pouvoirs.debloques()[v]; if (d) this.pouvoirs.choisir(d.id); }
    }

    // Regard.
    const r = e.prendreRegard();
    const s = 0.0042 * this.options.sensi;
    const dYaw = -r.dx * s;
    const dPitch = -r.dy * s * (this.options.inverserY ? -1 : 1);
    j.yaw += dYaw;
    j.pitch = Math.max(-1.45, Math.min(1.45, j.pitch + dPitch));
    const mouv = e.mouvement();
    if (!this.aBouge && Math.hypot(mouv.x, mouv.y) > 0.3) { this.aBouge = true; }
    if (!this.aRegarde && Math.abs(r.dx) + Math.abs(r.dy) > 20) this.aRegarde = true;
    if (this.aBouge && this.aRegarde) this.ui.indicesTactiles(false);

    // Échelle de temps (Ralenti).
    const cibleTs = this.pouvoirs.ralenti > 0 ? 0.3 : 1;
    this.echelleTemps += (cibleTs - this.echelleTemps) * Math.min(1, dt * 6);
    if (Math.abs(this.echelleTemps - cibleTs) < 0.01) this.echelleTemps = cibleTs;
    const ts = this.echelleTemps;

    j.maj(dt, ts, mouv);
    this.pouvoirs.maj(dt);
    this.monde.phys.step(ts / 60, dt * ts, 6);
    this.monde.maj(dt, ts, j);
    if (this.etat !== 'jeu') return;

    // Chute dans le vide.
    if (j.corps.position.y < this.monde.mortJoueur) {
      this.ui.toast('Chute dans le code…', 'refus');
      this.son.jouer('glitch');
      this.retourPointSur();
    }

    // Tension musicale : couche, Correcteur en chasse, boucle qui se referme, capture récente.
    const chasse = this.monde.acteurs.some((a) => a.etat === 'chasse' && !a.etourdi && !a.gele);
    const reste = DUREE_BOUCLE - this.tempsBoucle;
    this.picTension = Math.max(0, (this.picTension || 0) - dt * 0.25);
    this.son.definirTension([0, 0.1, 0.15, 0.28][this.coucheActive] + (chasse ? 0.65 : 0) + (reste < 90 ? (1 - reste / 90) * 0.6 : 0) + this.picTension);

    // Chrono de la boucle.
    this.tempsBoucle += dt;
    if (this.tempsBoucle >= DUREE_BOUCLE) this.finBoucle();

    j.oeil.set(j.corps.position.x, j.corps.position.y + j.hauteurOeil, j.corps.position.z);
    this.camera.maj(dt, {
      vitesseH: j.vitesseH(ts), auSol: j.auSol, lateral: j.lateral, deltaYaw: dYaw / Math.max(dt, 0.001) * 0.016,
      deltaPitch: dPitch / Math.max(dt, 0.001) * 0.016, sprint: j.sprint, lent: ts < 0.9,
      enAir: !j.auSol, vy: j.corps.velocity.y * ts, yaw: j.yaw, pitch: j.pitch, oeil: j.oeil,
    });
    this.ui.majHUD(dt);
  }
}

function localStorage_aDesOptions() {
  try { return !!localStorage.getItem('horsboucle.options'); } catch (e) { return false; }
}

const jeu = new Jeu();
window.__jeu = jeu;
jeu.demarrer();

// Bouton « retour » d'Android : ferme ce qui est ouvert, met en pause, ou laisse quitter (menu).
window.__retour = () => {
  const ui = jeu.ui;
  if (!ui || jeu.etat === 'chargement') return false;
  const ouvert = (id) => !document.getElementById(id).classList.contains('cache');
  if (ouvert('confirm')) { ui.cacher('confirm'); return true; }
  if (ouvert('options')) { ui.fermerOptions(); return true; }
  if (ouvert('ecran-pouvoirs')) { ui.fermerPouvoirs(); return true; }
  if (jeu.etat === 'roue') { ui.fermerRoue(); return true; }
  if (jeu.etat === 'jeu') { jeu.pause(); return true; }
  if (jeu.etat === 'pause') { jeu.reprendre(); return true; }
  if (jeu.etat === 'fin' || jeu.etat === 'choix') { jeu.allerMenu(); return true; }
  return false;
};

// Mode hors ligne du navigateur (inutile dans l'application Android, qui embarque déjà tout).
if ('serviceWorker' in navigator && location.protocol === 'https:' && location.hostname !== 'horsboucle.local') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
