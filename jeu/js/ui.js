// Interface : écrans, HUD, dialogues, annonces, roue et écran des pouvoirs, options.
import { POUVOIRS, PAR_ID, ICONES, NOMS_COUCHES, COUT_AMELIORATION } from './powers.js';
import { ENERGIE_MAX, DUREE_BOUCLE } from './config.js';

const $ = (id) => document.getElementById(id);

export class Interface {
  constructor(jeu) {
    this.jeu = jeu;
    this.fileDialogue = [];
    this.dialogueT = 0;
    this.annonceT = 0;
    this.hudT = 0;
    this.selPouvoir = 'telekinesie';
    this.retourOptions = null;
    this.retourPouvoirs = null;
    this.alerteBoucle = false;
    this.brancher();
  }

  montrer(id) { $(id).classList.remove('cache'); }
  cacher(id) { $(id).classList.add('cache'); }

  // Bouton : réagit au premier contact (pas d'attente du « clic »), avec son et vibration.
  bouton(id, fn, { son = true } = {}) {
    const el = typeof id === 'string' ? $(id) : id;
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (el.disabled) return;
      el.classList.add('appui');
      if (son) this.jeu.son.jouer('clic');
      this.jeu.vibrer(8);
    });
    const relacher = () => el.classList.remove('appui');
    el.addEventListener('pointerup', relacher);
    el.addEventListener('pointerleave', relacher);
    el.addEventListener('pointercancel', relacher);
    el.addEventListener('click', (e) => { e.stopPropagation(); if (!el.disabled) fn(e); });
  }

  brancher() {
    const j = this.jeu;
    // Boutons de jeu : action immédiate au toucher (réactivité).
    const immediat = (id, nom) => {
      const el = $(id);
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        el.classList.add('appui');
        j.entrees.emettre(nom);
      });
      const off = () => el.classList.remove('appui');
      el.addEventListener('pointerup', off);
      el.addEventListener('pointerleave', off);
      el.addEventListener('pointercancel', off);
    };
    immediat('btn-action', 'action');
    immediat('btn-saut', 'saut');
    immediat('btn-roue', 'roue');
    immediat('btn-pause', 'pause');


    this.bouton('btn-jouer', () => j.toucherPourJouer());
    this.bouton('btn-continuer', () => j.continuer());
    this.bouton('btn-nouvelle', () => j.nouvellePartie());
    this.bouton('btn-menu-pouvoirs', () => this.ouvrirPouvoirs('menu'));
    this.bouton('btn-menu-options', () => this.ouvrirOptions('menu'));
    this.bouton('btn-reprendre', () => j.reprendre());
    this.bouton('btn-pause-pouvoirs', () => this.ouvrirPouvoirs('pause'));
    this.bouton('btn-pause-options', () => this.ouvrirOptions('pause'));
    this.bouton('btn-point-sur', () => { j.reprendre(); j.retourPointSur(); });
    this.bouton('btn-recommencer', () => this.confirmer('Recommencer la boucle ? Les objets reviennent à leur place. Tes pouvoirs et fragments restent.', () => { j.reprendre(); j.finBoucle(true); }));
    this.bouton('btn-quitter', () => j.allerMenu());
    this.bouton('pouvoirs-fermer', () => this.fermerPouvoirs());
    this.bouton('options-fermer', () => this.fermerOptions());
    this.bouton('roue-fermer', () => this.fermerRoue());
    this.bouton('confirm-non', () => this.cacher('confirm'));
    this.bouton('confirm-oui', () => { this.cacher('confirm'); if (this.surConfirm) this.surConfirm(); });
    this.bouton('btn-sortir', () => j.fin('sortie'));
    this.bouton('btn-rester', () => j.fin('reste'));
    this.bouton('btn-fin-menu', () => j.allerMenu());
    this.bouton('btn-fin-rejouer', () => j.rejouerApresFin());

    // Options.
    const o = j.options;
    const sync = () => { j.appliquerOptions(); };
    const curseur = (id, cle) => {
      const el = $(id);
      el.value = o[cle];
      el.addEventListener('input', () => { o[cle] = Number(el.value); sync(); });
      el.addEventListener('pointerdown', (e) => e.stopPropagation());
    };
    curseur('opt-sensi', 'sensi');
    curseur('opt-musique', 'volMusique');
    curseur('opt-effets', 'volEffets');
    const segments = (id, cle) => {
      const el = $(id);
      const maj = () => el.querySelectorAll('button').forEach((b) => b.classList.toggle('actif', b.dataset.v === o[cle]));
      el.querySelectorAll('button').forEach((b) => this.bouton(b, () => { o[cle] = b.dataset.v; maj(); sync(); }));
      maj();
    };
    segments('opt-camera', 'camera');
    segments('opt-qualite', 'qualite');
    const inter = (id, cle) => {
      const el = $(id);
      const maj = () => { el.classList.toggle('actif', !!o[cle]); el.setAttribute('aria-checked', String(!!o[cle])); };
      this.bouton(el, () => { o[cle] = !o[cle]; maj(); sync(); });
      maj();
    };
    inter('opt-muet', 'muet');
    inter('opt-inverser', 'inverserY');
    inter('opt-vibration', 'vibration');
    $('version').textContent = j.version;
  }

  // ---------- Chargement ----------
  progression(p) {
    $('barre-remplissage').style.width = `${Math.round(p)}%`;
    document.querySelector('#chargement .barre').setAttribute('aria-valuenow', String(Math.round(p)));
  }

  lore(texte) {
    const el = $('lore');
    el.style.opacity = 0;
    setTimeout(() => { el.textContent = texte; el.style.opacity = 1; }, 220);
  }

  // ---------- HUD ----------
  majHUD(dt) {
    const j = this.jeu;
    const p = j.pouvoirs;
    // Énergie à chaque image (fluide), le reste 8 fois par seconde.
    $('energie-remplissage').style.width = `${(p.energie / ENERGIE_MAX) * 100}%`;
    $('energie-remplissage').classList.toggle('bas', p.energie < 25);
    const ret = $('reticule');
    ret.classList.toggle('tenu', !!p.tenu);
    ret.classList.toggle('valide', !p.tenu && p.cibleValide(p.visee));

    if (this.dialogueT > 0) {
      this.dialogueT -= dt;
      if (this.dialogueT <= 0) this.ligneSuivante();
    }
    if (this.annonceT > 0) {
      this.annonceT -= dt;
      if (this.annonceT <= 0) this.cacher('annonce');
    }

    this.hudT -= dt;
    if (this.hudT > 0) return;
    this.hudT = 0.12;
    const reste = Math.max(0, DUREE_BOUCLE - j.tempsBoucle);
    const minutes = 42 + Math.floor(j.tempsBoucle / 60);
    const heure = `07:${String(Math.min(59, minutes)).padStart(2, '0')}`;
    const b = $('hud-boucle');
    b.textContent = `Boucle ${j.partie.boucle} · ${heure}`;
    b.classList.toggle('alerte', reste < 30);
    if (reste < 30 && !this.alerteBoucle) {
      this.alerteBoucle = true;
      this.toast('La boucle va se refermer…', 'refus');
      j.son.jouer('alerte');
    }
    if (reste > 30) this.alerteBoucle = false;
    $('hud-fragments').querySelector('span').textContent = String(j.partie.fragments.length - j.partie.depense);

    const effets = p.effetsActifs();
    const cle = effets.map((e) => e[0] + Math.ceil(e[1])).join();
    if (cle !== this.cleEffets) {
      this.cleEffets = cle;
      $('effets').innerHTML = effets.map(([id, t]) => `<div class="effet"><svg viewBox="0 0 44 44">${ICONES[id]}</svg>${t >= 0 ? Math.ceil(t) + ' s' : ''}</div>`).join('');
    }
    this.majAction();
  }

  majAction() {
    const p = this.jeu.pouvoirs;
    const el = $('btn-action');
    const id = p.choisi;
    const cleAction = `${id}|${!!p.tenu}|${p.filaire}|${p.energie >= (id ? p.cout(id) : 0)}`;
    if (cleAction === this.cleAction) return;
    this.cleAction = cleAction;
    if (!id) {
      $('action-icone').innerHTML = '<circle cx="22" cy="22" r="13" fill="none" stroke="#2A2522" stroke-width="4" stroke-dasharray="5 5"/><path d="M22 16v8" stroke="#2A2522" stroke-width="4" stroke-linecap="round"/><circle cx="22" cy="29" r="2.5" fill="#2A2522"/>';
      $('action-cout').textContent = '';
      el.className = 'vide';
      el.setAttribute('aria-label', 'Aucun pouvoir');
      return;
    }
    $('action-icone').innerHTML = ICONES[id];
    const c = p.cout(id);
    let texte = c ? `${c}` : '';
    if (id === 'telekinesie' && p.tenu) texte = 'Lancer';
    if (id === 'filaire') texte = p.filaire ? 'Couper' : 'Activer';
    $('action-cout').textContent = texte;
    el.className = p.tenu && id === 'telekinesie' ? 'tenu' : (p.energie < c ? 'indispo' : '');
    el.setAttribute('aria-label', `Utiliser ${PAR_ID[id].nom}`);
  }

  indicesTactiles(visible) { $('indices').classList.toggle('disparu', !visible); }

  titreCouche(index, nom) {
    const el = $('couche-titre');
    el.querySelector('small').textContent = `COUCHE ${index + 1}`;
    el.querySelector('span').textContent = nom;
    el.classList.add('visible');
    clearTimeout(this.titreTimer);
    this.titreTimer = setTimeout(() => el.classList.remove('visible'), 2600);
  }

  // ---------- Dialogues ----------
  dire(lignes) {
    this.fileDialogue.push(...lignes);
    if (this.dialogueT <= 0) this.ligneSuivante();
  }

  ligneSuivante() {
    const l = this.fileDialogue.shift();
    if (!l) { this.cacher('dialogue'); this.dialogueT = 0; return; }
    $('dialogue-texte').textContent = l;
    this.montrer('dialogue');
    this.dialogueT = 1.6 + l.length * 0.045;
  }

  viderDialogues() { this.fileDialogue = []; this.dialogueT = 0; this.cacher('dialogue'); }

  toast(texte, type = '') {
    const zone = $('toasts');
    if (zone.lastChild && zone.lastChild.textContent === texte) return;
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.textContent = texte;
    zone.appendChild(t);
    while (zone.children.length > 3) zone.firstChild.remove();
    setTimeout(() => t.remove(), 2200);
  }

  annoncePouvoir(id) {
    const d = PAR_ID[id];
    $('annonce-icone').innerHTML = ICONES[id];
    $('annonce-nom').textContent = d.nom;
    $('annonce-desc').textContent = d.desc;
    this.montrer('annonce');
    const el = $('annonce');
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
    this.annonceT = 5;
  }

  // ---------- Roue ----------
  tuile(p, { verrou, choisi, niveau }) {
    const d = document.createElement('button');
    d.className = `tuile${verrou ? ' verrou' : ''}${choisi ? ' choisi' : ''}`;
    const pts = [1, 2, 3].map((n) => `<i class="${n <= niveau ? 'plein' : ''}"></i>`).join('');
    d.innerHTML = verrou
      ? `<svg viewBox="0 0 44 44"><rect x="12" y="19" width="20" height="16" rx="3" fill="#2A2522"/><path d="M16 19v-4a6 6 0 0 1 12 0v4" stroke="#2A2522" stroke-width="4" fill="none"/></svg><b>???</b><small>${NOMS_COUCHES[p.couche].toUpperCase()}</small>`
      : `<svg viewBox="0 0 44 44">${ICONES[p.id]}</svg><b>${p.nom}</b><div class="niveaux">${pts}</div>`;
    d.setAttribute('aria-label', verrou ? 'Pouvoir verrouillé' : p.nom);
    return d;
  }

  ouvrirRoue() {
    const j = this.jeu;
    const g = $('roue-grille');
    g.innerHTML = '';
    for (const p of POUVOIRS) {
      const n = j.pouvoirs.niveau(p.id);
      const t = this.tuile(p, { verrou: !n, choisi: j.pouvoirs.choisi === p.id, niveau: n });
      if (n) this.bouton(t, () => { j.pouvoirs.choisir(p.id); this.fermerRoue(); });
      else t.disabled = true;
      g.appendChild(t);
    }
    j.etat = 'roue';
    j.entrees.actif = false;
    j.entrees.relacher();
    this.montrer('roue');
  }

  fermerRoue() {
    this.cacher('roue');
    this.jeu.etat = 'jeu';
    this.jeu.entrees.actif = true;
  }

  // ---------- Écran des pouvoirs (améliorations) ----------
  ouvrirPouvoirs(depuis) {
    this.retourPouvoirs = depuis;
    if (depuis === 'pause') this.cacher('pause');
    else this.cacher('menu');
    const debloques = POUVOIRS.filter((p) => this.jeu.pouvoirs.niveau(p.id));
    if (!this.jeu.pouvoirs.niveau(this.selPouvoir) && debloques.length) this.selPouvoir = debloques[0].id;
    this.dessinerPouvoirs();
    this.montrer('ecran-pouvoirs');
  }

  fermerPouvoirs() {
    this.cacher('ecran-pouvoirs');
    this.montrer(this.retourPouvoirs === 'pause' ? 'pause' : 'menu');
    this.jeu.majInfosPause();
  }

  dessinerPouvoirs() {
    const j = this.jeu;
    const dispo = j.partie.fragments.length - j.partie.depense;
    $('pouvoirs-fragments').innerHTML = `<svg viewBox="0 0 20 20" width="16" height="16"><path d="M10 1 18 10 10 19 2 10Z" fill="#F25C45" stroke="#2A2522" stroke-width="2"/></svg> ${dispo} fragment${dispo > 1 ? 's' : ''}`;
    const g = $('pouvoirs-grille');
    g.innerHTML = '';
    for (const p of POUVOIRS) {
      const n = j.pouvoirs.niveau(p.id);
      const t = this.tuile(p, { verrou: !n, choisi: this.selPouvoir === p.id && n, niveau: n });
      this.bouton(t, () => { this.selPouvoir = p.id; this.dessinerPouvoirs(); });
      g.appendChild(t);
    }
    const d = $('pouvoir-detail');
    const p = PAR_ID[this.selPouvoir];
    const n = j.pouvoirs.niveau(p.id);
    if (!n) {
      d.innerHTML = `<h3>Verrouillé</h3><p>Trouve ce noyau de code dans la couche « ${NOMS_COUCHES[p.couche]} ».</p>`;
      return;
    }
    const cout = COUT_AMELIORATION[n];
    const max = n >= 3;
    d.innerHTML = `<h3>${p.nom} · Niv ${n}</h3><p>${p.desc}</p><ul>${p.niv.map((t, i) => `<li class="${i + 1 === n ? 'actuel' : ''}">Niv ${i + 1} : ${t}</li>`).join('')}</ul>
      <button class="bouton b-corail" id="btn-ameliorer" ${max || dispo < cout ? 'disabled' : ''}>${max ? 'Niveau maximum' : `Améliorer · ${cout} fragments`}</button>`;
    if (!max) this.bouton('btn-ameliorer', () => { if (j.ameliorer(p.id)) this.dessinerPouvoirs(); });
  }

  // ---------- Options ----------
  ouvrirOptions(depuis) {
    this.retourOptions = depuis;
    this.cacher(depuis === 'pause' ? 'pause' : 'menu');
    this.montrer('options');
  }

  fermerOptions() {
    this.cacher('options');
    this.montrer(this.retourOptions === 'pause' ? 'pause' : 'menu');
    this.jeu.sauverOptions();
  }

  confirmer(texte, oui) {
    $('confirm-texte').textContent = texte;
    this.surConfirm = oui;
    this.montrer('confirm');
  }

  voile(actif) { $('voile').classList.toggle('actif', actif); }
}
