// Textures dessinées par le code (aucun fichier image) dans la palette du jeu.
import * as THREE from '../vendor/three.module.js';

export const PAL = { nuit: '#0B1416', pierre: '#3A4646', flamme: '#E07A2F', os: '#D8CFC0', rouille: '#9E2B1F' };

function toile(w, h, dessin) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); dessin(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
// Petit bruit déterministe pour que les textures soient identiques à chaque lancement.
function alea(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function grain(g, w, h, n, r, couleurs, rnd) {
  for (let i = 0; i < n; i++) { g.fillStyle = couleurs[Math.floor(rnd() * couleurs.length)]; g.globalAlpha = 0.05 + rnd() * 0.12;
    g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * r, 1 + rnd() * r); }
  g.globalAlpha = 1;
}

export function creerTextures() {
  const T = {};
  T.pierre = toile(256, 256, (g, w, h) => {
    const rnd = alea(11); g.fillStyle = '#3c4848'; g.fillRect(0, 0, w, h);
    const rang = 64;
    for (let y = 0; y < h; y += rang) {
      const dec = (y / rang) % 2 ? 64 : 0;
      for (let x = -dec; x < w; x += 128) {
        const l = 0.85 + rnd() * 0.3;
        g.fillStyle = `rgb(${72 * l | 0},${86 * l | 0},${86 * l | 0})`; g.fillRect(x + 3, y + 3, 122, rang - 6);
        g.fillStyle = 'rgba(216,207,192,.16)'; g.fillRect(x + 3, y + 3, 122, 5);
        g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 3, y + rang - 8, 122, 5);
      }
    }
    grain(g, w, h, 1600, 3, ['#000', '#D8CFC0', '#1b2626'], rnd);
  });
  T.mur = toile(256, 256, (g, w, h) => {
    const rnd = alea(23); g.fillStyle = '#26302f'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      const dec = (y / 32) % 2 ? 40 : 0;
      for (let x = -dec; x < w; x += 80) {
        const l = 0.8 + rnd() * 0.4;
        g.fillStyle = `rgb(${42 * l | 0},${52 * l | 0},${52 * l | 0})`; g.fillRect(x + 2, y + 2, 76, 28);
      }
    }
    grain(g, w, h, 1800, 3, ['#000', '#3A4646', '#D8CFC0'], rnd);
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2;
    for (let i = 0; i < 6; i++) { g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += (rnd() - 0.5) * 30; y += rnd() * 24; g.lineTo(x, y); } g.stroke(); }
  });
  T.bois = toile(256, 128, (g, w, h) => {
    const rnd = alea(5); g.fillStyle = '#4e3d2b'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      g.fillStyle = `rgba(0,0,0,${0.15 + rnd() * 0.2})`; g.fillRect(0, y, w, 3);
      for (let i = 0; i < 18; i++) { g.strokeStyle = `rgba(20,12,6,${0.15 + rnd() * 0.2})`; g.beginPath();
        const yy = y + 4 + rnd() * 26; g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + rnd() * 6 - 3, w * 0.6, yy + rnd() * 6 - 3, w, yy); g.stroke(); }
    }
    g.fillStyle = '#1a1310'; for (let i = 0; i < 6; i++) g.fillRect(10 + rnd() * (w - 20), 6 + Math.floor(rnd() * 4) * 32, 5, 5);
  });
  T.pourri = toile(256, 128, (g, w, h) => {
    const rnd = alea(9); g.fillStyle = '#3a2e22'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y, w, 4); }
    grain(g, w, h, 900, 5, ['#000', '#1d2a1f', '#5a4a35'], rnd);
    g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 2.5;
    for (let i = 0; i < 9; i++) { g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y);
      for (let k = 0; k < 4; k++) { x += (rnd() - 0.5) * 40; y += (rnd() - 0.5) * 20; g.lineTo(x, y); } g.stroke(); }
  });
  T.glace = toile(256, 256, (g, w, h) => {
    const rnd = alea(31); const d = g.createLinearGradient(0, 0, w, h);
    d.addColorStop(0, '#8fa3a4'); d.addColorStop(1, '#5d7172'); g.fillStyle = d; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(216,207,192,.45)'; g.lineWidth = 1.5;
    for (let i = 0; i < 14; i++) { g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y);
      for (let k = 0; k < 3; k++) { x += (rnd() - 0.5) * 70; y += (rnd() - 0.5) * 70; g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, 0, w, 10);
  });
  T.metal = toile(256, 128, (g, w, h) => {
    const rnd = alea(17); g.fillStyle = '#434c4c'; g.fillRect(0, 0, w, h);
    grain(g, w, h, 700, 8, ['#9E2B1F', '#5a2a1c', '#000'], rnd);
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3); g.fillRect(w / 2 - 1, 0, 3, h);
    for (let x = 10; x < w; x += 32) for (const y of [10, h - 12]) {
      g.fillStyle = '#262c2c'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
      g.fillStyle = 'rgba(216,207,192,.35)'; g.beginPath(); g.arc(x - 1, y - 1, 1.5, 0, 7); g.fill(); }
  });
  T.grille = toile(128, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = '#2c3434';
    for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 6, h);
    g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8);
  });
  T.fond = toile(512, 512, (g, w, h) => {
    const rnd = alea(41); g.fillStyle = '#121b1c'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 48) {
      const dec = (y / 48) % 2 ? 60 : 0;
      for (let x = -dec; x < w; x += 120) { const l = 0.75 + rnd() * 0.45;
        g.fillStyle = `rgb(${24 * l | 0},${34 * l | 0},${35 * l | 0})`; g.fillRect(x + 3, y + 3, 114, 42); }
    }
    grain(g, w, h, 2500, 4, ['#000', '#3A4646'], rnd);
    g.strokeStyle = 'rgba(216,207,192,.05)'; g.lineWidth = 3;
    for (const r of [60, 100, 140]) { g.beginPath(); g.arc(380, 150, r, 0, 7); g.stroke(); }
  });
  T.suie = toile(64, 256, (g, w, h) => {
    const d = g.createLinearGradient(0, 0, 0, h);
    d.addColorStop(0, 'rgba(10,4,3,0)'); d.addColorStop(0.18, 'rgba(40,10,6,.55)'); d.addColorStop(0.3, 'rgba(8,4,4,.92)'); d.addColorStop(1, 'rgba(2,2,2,1)');
    g.fillStyle = d; g.fillRect(0, 0, w, h);
  });
  T.halo = toile(128, 128, (g, w, h) => {
    const d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    d.addColorStop(0, 'rgba(255,190,120,1)'); d.addColorStop(0.25, 'rgba(224,122,47,.55)'); d.addColorStop(1, 'rgba(224,122,47,0)');
    g.fillStyle = d; g.fillRect(0, 0, w, h);
  });
  T.halo.wrapS = T.halo.wrapT = THREE.ClampToEdgeWrapping;
  T.suie.wrapT = THREE.ClampToEdgeWrapping;
  return T;
}

// Plaque gravée « 125 M » pour les repères d'altitude.
export function texturePlaque(texte) {
  return toile(256, 96, (g, w, h) => {
    g.fillStyle = '#1a2324'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#3A4646'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
    g.font = '700 46px Cinzel, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#05090a'; g.fillText(texte, w / 2 + 2, h / 2 + 4);
    g.fillStyle = '#8d958f'; g.fillText(texte, w / 2, h / 2 + 2);
  });
}
