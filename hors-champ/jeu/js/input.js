// Commandes : joystick dynamique (moitié gauche), regard au doigt (moitié droite),
// boutons à l'écran, et clavier + souris pour jouer ou tester sur ordinateur.
// Le clavier utilise les codes physiques : ZQSD (AZERTY) et WASD (QWERTY) marchent tous deux.
export class Entrees {
  constructor(zone, joyEl, joyBouton) {
    this.zone = zone;
    this.joyEl = joyEl;
    this.joyBouton = joyBouton;
    this.mouv = { x: 0, y: 0 };
    this.regard = { dx: 0, dy: 0 };
    this.sprintTactile = false;
    this.touches = new Set();
    this.evenements = [];
    this.joyId = null;
    this.regardId = null;
    this.joyOrigine = { x: 0, y: 0 };
    this.regardDernier = { x: 0, y: 0 };
    this.rayon = 58;
    this.actif = false;
    this.verrou = false;
    this.regardBouton = false; // bouton « Regard caméra » maintenu
    this.regardSouris = false;
    window.addEventListener('mouseup', (e) => { if (e.button === 2) this.regardSouris = false; });
    zone.addEventListener('contextmenu', (e) => e.preventDefault());

    zone.addEventListener('pointerdown', (e) => this._bas(e));
    zone.addEventListener('pointermove', (e) => this._bouge(e));
    zone.addEventListener('pointerup', (e) => this._haut(e));
    zone.addEventListener('pointercancel', (e) => this._haut(e));
    zone.addEventListener('lostpointercapture', (e) => this._haut(e));

    window.addEventListener('keydown', (e) => this._clavier(e, true));
    window.addEventListener('keyup', (e) => this._clavier(e, false));
    window.addEventListener('blur', () => this.relacher());
    document.addEventListener('pointerlockchange', () => { this.verrou = document.pointerLockElement === zone; });
    document.addEventListener('mousemove', (e) => {
      if (this.verrou && this.actif) { this.regard.dx += e.movementX * 0.9; this.regard.dy += e.movementY * 0.9; }
    });
  }

  relacher() {
    this.touches.clear();
    this.mouv.x = this.mouv.y = 0;
    this.sprintTactile = false;
    this.regardBouton = this.regardSouris = false;
    this.joyId = this.regardId = null;
    this.joyEl.classList.remove('visible', 'sprint');
  }

  emettre(nom, valeur) { if (this.actif) this.evenements.push([nom, valeur]); }
  vider() { const e = this.evenements; this.evenements = []; return e; }

  _bas(e) {
    if (!this.actif) return;
    if (e.pointerType === 'mouse') {
      if (!this.verrou && this.zone.requestPointerLock) {
        try { const p = this.zone.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (err) { /* refusé */ }
      } else if (this.verrou) {
        if (e.button === 2) this.regardSouris = true; else this.emettre('action');
      }
      return;
    }
    const w = this.zone.clientWidth;
    if (e.clientX < w * 0.42 && this.joyId === null) {
      this.joyId = e.pointerId;
      this.joyOrigine.x = e.clientX;
      this.joyOrigine.y = e.clientY;
      this.joyEl.style.left = e.clientX + 'px';
      this.joyEl.style.top = e.clientY + 'px';
      this.joyBouton.style.transform = 'translate(0px,0px)';
      this.joyEl.classList.add('visible');
    } else if (this.regardId === null) {
      this.regardId = e.pointerId;
      this.regardDernier.x = e.clientX;
      this.regardDernier.y = e.clientY;
    } else return;
    try { this.zone.setPointerCapture(e.pointerId); } catch (err) { /* rien */ }
  }

  _bouge(e) {
    if (e.pointerId === this.joyId) {
      let dx = e.clientX - this.joyOrigine.x;
      let dy = e.clientY - this.joyOrigine.y;
      const d = Math.hypot(dx, dy);
      const r = this.rayon;
      // Le joystick suit le doigt s'il dépasse le cercle : pas besoin de revenir au centre.
      if (d > r * 1.35) {
        const f = (d - r * 1.35) / d;
        this.joyOrigine.x += dx * f; this.joyOrigine.y += dy * f;
        this.joyEl.style.left = this.joyOrigine.x + 'px';
        this.joyEl.style.top = this.joyOrigine.y + 'px';
        dx = e.clientX - this.joyOrigine.x; dy = e.clientY - this.joyOrigine.y;
      }
      const dd = Math.min(Math.hypot(dx, dy), r);
      const a = Math.atan2(dy, dx);
      const mx = Math.cos(a) * dd, my = Math.sin(a) * dd;
      this.joyBouton.style.transform = `translate(${mx}px,${my}px)`;
      const m = dd / r;
      const mort = 0.12;
      const mm = m < mort ? 0 : (m - mort) / (1 - mort);
      this.mouv.x = Math.cos(a) * mm;
      this.mouv.y = -Math.sin(a) * mm;
      this.sprintTactile = Math.hypot(dx, dy) > r * 1.05;
      this.joyEl.classList.toggle('sprint', this.sprintTactile);
    } else if (e.pointerId === this.regardId) {
      this.regard.dx += e.clientX - this.regardDernier.x;
      this.regard.dy += e.clientY - this.regardDernier.y;
      this.regardDernier.x = e.clientX;
      this.regardDernier.y = e.clientY;
    }
  }

  _haut(e) {
    if (e.pointerId === this.joyId) {
      this.joyId = null;
      this.mouv.x = this.mouv.y = 0;
      this.sprintTactile = false;
      this.joyEl.classList.remove('visible', 'sprint');
    } else if (e.pointerId === this.regardId) {
      this.regardId = null;
    }
  }

  _clavier(e, bas) {
    const c = e.code;
    if (bas) {
      if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(c)) e.preventDefault();
      if (!this.touches.has(c)) {
        if (c === 'KeyE' || c === 'KeyF' || c === 'Enter' || c === 'Space') this.emettre('action');
        else if (c === 'Escape' || c === 'KeyP') this.emettre('pause');
      }
      this.touches.add(c);
    } else this.touches.delete(c);
  }

  // Mouvement combiné clavier + joystick.
  mouvement() {
    const t = this.touches;
    let x = this.mouv.x, y = this.mouv.y;
    if (t.has('KeyW') || t.has('ArrowUp')) y += 1;
    if (t.has('KeyS') || t.has('ArrowDown')) y -= 1;
    if (t.has('KeyA') || t.has('ArrowLeft')) x -= 1;
    if (t.has('KeyD') || t.has('ArrowRight')) x += 1;
    const m = Math.hypot(x, y);
    if (m > 1) { x /= m; y /= m; }
    return { x, y, sprint: this.sprintTactile || t.has('ShiftLeft') || t.has('ShiftRight') };
  }

  // « Regard caméra » : R, clic droit maintenu ou bouton à l'écran.
  regardCamera() {
    return this.regardBouton || this.regardSouris || this.touches.has('KeyR');
  }

  prendreRegard() {
    const r = { dx: this.regard.dx, dy: this.regard.dy };
    this.regard.dx = this.regard.dy = 0;
    return r;
  }
}
