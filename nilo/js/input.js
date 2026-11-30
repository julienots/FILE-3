// Commandes : clavier (AZERTY et QWERTY), manette et boutons tactiles.
// Les boutons tactiles suivent le doigt : on peut glisser de « gauche » à « droite » sans lever le pouce.

const TOUCHES = {
  ArrowLeft: 'gauche', KeyA: 'gauche', KeyQ: 'gauche',
  ArrowRight: 'droite', KeyD: 'droite',
  ArrowUp: 'haut', KeyW: 'haut', KeyZ: 'haut',
  ArrowDown: 'bas', KeyS: 'bas',
  Space: 'saut', KeyK: 'saut', KeyX: 'saut',
  ShiftLeft: 'action', ShiftRight: 'action', KeyJ: 'action', KeyC: 'action', KeyE: 'action', KeyF: 'action',
  KeyR: 'reserve', Tab: 'reserve',
  Escape: 'pause', KeyP: 'pause', Enter: 'valider',
};
const NOMS = ['gauche', 'droite', 'haut', 'bas', 'saut', 'action', 'reserve', 'pause', 'valider'];

export class Entrees {
  constructor() {
    this.clavier = {}; this.tactile = {}; this.manette = {};
    this.etat = {}; this.avant = {}; this.fronts = {};
    this.tactileActif = false;
    this.dureeDir = 0;
    for (const n of NOMS) { this.etat[n] = false; this.avant[n] = false; }
    addEventListener('keydown', (e) => {
      const n = TOUCHES[e.code]; if (!n) return;
      if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
      if (!this.clavier[n]) this.fronts[n] = true;
      this.clavier[n] = true; this.tactileActif = false;
    });
    addEventListener('keyup', (e) => { const n = TOUCHES[e.code]; if (n) this.clavier[n] = false; });
    addEventListener('blur', () => this.vider());
    this.pointeurs = new Map();
  }

  // Branche les boutons tactiles (éléments avec data-cmd).
  brancherTactile(zone) {
    const trouver = (x, y) => { const el = document.elementFromPoint(x, y); const b = el && el.closest('[data-cmd]'); return b && zone.contains(b) ? b : null; };
    const maj = () => {
      const t = {};
      for (const b of this.pointeurs.values()) if (b) t[b.dataset.cmd] = true;
      for (const n of NOMS) { if (t[n] && !this.tactile[n]) this.fronts[n] = true; }
      this.tactile = t;
      zone.querySelectorAll('[data-cmd]').forEach((b) => b.classList.toggle('appui', !!t[b.dataset.cmd]));
    };
    zone.addEventListener('pointerdown', (e) => {
      const b = trouver(e.clientX, e.clientY); if (!b) return;
      e.preventDefault(); this.tactileActif = true;
      try { zone.setPointerCapture(e.pointerId); } catch (er) { /* rien */ }
      this.pointeurs.set(e.pointerId, b); maj();
      if (navigator.vibrate && this.vibrer) navigator.vibrate(8);
    });
    zone.addEventListener('pointermove', (e) => {
      if (!this.pointeurs.has(e.pointerId)) return;
      const b = trouver(e.clientX, e.clientY);
      const ancien = this.pointeurs.get(e.pointerId);
      // Seules les flèches se « glissent » ; les autres boutons restent tenus.
      if (b !== ancien && (!ancien || ['gauche', 'droite', 'bas'].includes(ancien.dataset.cmd)) && (!b || ['gauche', 'droite', 'bas'].includes(b.dataset.cmd))) { this.pointeurs.set(e.pointerId, b); maj(); }
    });
    const fin = (e) => { if (this.pointeurs.delete(e.pointerId)) maj(); };
    zone.addEventListener('pointerup', fin); zone.addEventListener('pointercancel', fin); zone.addEventListener('lostpointercapture', fin);
  }

  lireManette() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const m = {};
    for (const p of pads) {
      if (!p) continue;
      const b = (i) => p.buttons[i] && p.buttons[i].pressed;
      const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
      m.gauche = m.gauche || b(14) || ax < -0.4; m.droite = m.droite || b(15) || ax > 0.4;
      m.haut = m.haut || b(12) || ay < -0.5; m.bas = m.bas || b(13) || ay > 0.5;
      m.saut = m.saut || b(0) || b(1); m.action = m.action || b(2) || b(7) || b(5);
      m.reserve = m.reserve || b(3); m.pause = m.pause || b(9); m.valider = m.valider || b(0);
    }
    for (const n of NOMS) if (m[n] && !this.manette[n]) this.fronts[n] = true;
    this.manette = m;
  }

  maj(dt) {
    this.lireManette();
    for (const n of NOMS) { this.avant[n] = this.etat[n]; this.etat[n] = !!(this.clavier[n] || this.tactile[n] || this.manette[n]); }
    this.appuis = this.fronts; this.fronts = {};
    // Au tactile, garder une direction plus de 0,35 s fait courir (pas de bouton « course » à tenir).
    const dir = this.etat.gauche !== this.etat.droite;
    this.dureeDir = dir ? this.dureeDir + dt : 0;
    this.course = this.etat.action || (this.tactileActif && this.dureeDir > 0.35);
  }

  appuye(n) { return !!(this.appuis && this.appuis[n]); }
  consommer(n) { if (this.appuis) this.appuis[n] = false; }
  vider() {
    this.clavier = {}; this.tactile = {}; this.pointeurs && this.pointeurs.clear(); this.fronts = {};
    for (const n of NOMS) this.etat[n] = false;
  }
}
