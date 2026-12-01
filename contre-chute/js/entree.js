// Visée au lance-pierre : on pose le doigt n'importe où, on tire vers l'arrière, on lâche.
// Toucher bref (sans glisser) : petit pas du côté touché. Un 2e doigt annule la visée.
const ZONE_MORTE = 12;

export class Entree {
  constructor(el, calque, cb) {
    this.el = el; this.calque = calque; this.g = calque.getContext('2d'); this.cb = cb;
    this.doigt = null; this.sensibilite = 1; this.actif = false;
    el.addEventListener('pointerdown', (e) => this.bas(e));
    el.addEventListener('pointermove', (e) => this.bouge(e));
    el.addEventListener('pointerup', (e) => this.haut(e));
    el.addEventListener('pointercancel', () => this.annuler());
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    this.redimensionner();
  }
  redimensionner() {
    const r = Math.min(2, window.devicePixelRatio || 1);
    this.calque.width = window.innerWidth * r; this.calque.height = window.innerHeight * r;
    this.g.setTransform(r, 0, 0, r, 0, 0);
  }
  get tirageMax() { return Math.min(window.innerHeight * 0.3, 230) / this.sensibilite; }

  bas(e) {
    if (!this.actif) return;
    if (this.doigt) { this.annuler(); return; }
    this.el.setPointerCapture && this.el.setPointerCapture(e.pointerId);
    this.doigt = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t0: performance.now(), loin: false };
    this.cb.debut && this.cb.debut();
  }
  bouge(e) {
    const d = this.doigt; if (!d || e.pointerId !== d.id) return;
    d.x = e.clientX; d.y = e.clientY;
    if (Math.hypot(d.x - d.x0, d.y - d.y0) > ZONE_MORTE) d.loin = true;
  }
  haut(e) {
    const d = this.doigt; if (!d || e.pointerId !== d.id) return;
    const v = this.visee();
    this.doigt = null;
    const duree = performance.now() - d.t0;
    if (v.valide) this.cb.lancer(v);
    else if (!d.loin && duree < 280) this.cb.pas(d.x0);
    this.cb.fin && this.cb.fin();
  }
  annuler() { this.doigt = null; this.cb.fin && this.cb.fin(); }

  // Vecteur de visée en coordonnées du monde (y vers le haut) et puissance 0..1.
  visee() {
    const d = this.doigt;
    if (!d) return null;
    const dx = d.x0 - d.x, dy = d.y0 - d.y, l = Math.hypot(dx, dy);
    const puissance = Math.max(0, Math.min(1, (l - ZONE_MORTE) / (this.tirageMax - ZONE_MORTE)));
    return { dx, dy: -dy, puissance, valide: l > ZONE_MORTE, l, doigt: d };
  }

  dessiner(visee, peut) {
    const g = this.g; g.clearRect(0, 0, window.innerWidth, window.innerHeight);
    if (!visee || !visee.valide) return;
    const d = visee.doigt, a = peut ? 1 : 0.35;
    const ang = Math.atan2(visee.dy, visee.dx);
    g.save(); g.globalAlpha = a;
    // ancre et anneau de puissance
    g.strokeStyle = 'rgba(216,207,192,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(d.x0, d.y0, 30, 0, 7); g.stroke();
    g.strokeStyle = visee.puissance >= 0.999 ? '#9E2B1F' : '#E07A2F'; g.lineWidth = 4;
    g.beginPath(); g.arc(d.x0, d.y0, 30, -Math.PI / 2, -Math.PI / 2 + visee.puissance * Math.PI * 2); g.stroke();
    for (let i = 0; i < 10; i++) { const b = -Math.PI / 2 + i * Math.PI / 5; g.strokeStyle = 'rgba(216,207,192,.5)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(d.x0 + Math.cos(b) * 34, d.y0 + Math.sin(b) * 34); g.lineTo(d.x0 + Math.cos(b) * 38, d.y0 + Math.sin(b) * 38); g.stroke(); }
    // élastique
    g.strokeStyle = 'rgba(216,207,192,.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(d.x0, d.y0); g.lineTo(d.x, d.y); g.stroke();
    g.fillStyle = 'rgba(216,207,192,.6)'; g.beginPath(); g.arc(d.x, d.y, 11, 0, 7); g.fill();
    // flèche de direction (sens du bond)
    g.strokeStyle = '#D8CFC0'; g.lineWidth = 2;
    const fx = d.x0 + Math.cos(-ang) * 56, fy = d.y0 + Math.sin(-ang) * 56;
    g.beginPath(); g.moveTo(d.x0 + Math.cos(-ang) * 42, d.y0 + Math.sin(-ang) * 42); g.lineTo(fx, fy); g.stroke();
    // valeurs exactes : puissance et angle (pour rejouer un saut à l'identique)
    const deg = Math.round(((ang * 180 / Math.PI) + 360) % 360);
    g.font = '700 15px Barlow, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#D8CFC0';
    g.fillText(`${Math.round(visee.puissance * 100)} % · ${deg}°`, d.x0, d.y0 - 48);
    g.restore();
  }
}
