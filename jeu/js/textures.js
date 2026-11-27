// Textures dessinées par le code (aucune image à télécharger, poids minimal).
import * as THREE from 'three';

function hex(c) { return '#' + c.toString(16).padStart(6, '0'); }

function toile(n = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  return [c, c.getContext('2d')];
}

function bruit(ctx, n, force, taille = 1, alpha = 0.5) {
  const img = ctx.getImageData(0, 0, n, n);
  const d = img.data;
  for (let y = 0; y < n; y += taille) {
    for (let x = 0; x < n; x += taille) {
      const v = (Math.random() - 0.5) * force;
      for (let yy = 0; yy < taille; yy++) {
        for (let xx = 0; xx < taille; xx++) {
          const i = ((y + yy) * n + (x + xx)) * 4;
          d[i] += v * alpha; d[i + 1] += v * alpha; d[i + 2] += v * alpha;
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

function finir(c, { repeter = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeter) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

const dessins = {
  moquette(P) {
    const [c, x] = toile(128);
    x.fillStyle = hex(P.moq); x.fillRect(0, 0, 128, 128);
    bruit(x, 128, 50, 1, 0.9);
    x.globalAlpha = 0.08; x.fillStyle = '#6b4a10';
    for (let i = 0; i < 5; i++) { x.beginPath(); x.ellipse(Math.random() * 128, Math.random() * 128, 10 + Math.random() * 20, 6 + Math.random() * 12, Math.random() * 3, 0, 7); x.fill(); }
    return finir(c);
  },
  mur(P) {
    const [c, x] = toile(128);
    x.fillStyle = hex(P.mur); x.fillRect(0, 0, 128, 128);
    x.fillStyle = 'rgba(160,120,30,0.10)';
    for (let i = 0; i < 128; i += 16) x.fillRect(i, 0, 6, 128);
    x.fillStyle = 'rgba(160,120,30,0.06)';
    for (let i = 8; i < 128; i += 16) x.fillRect(i, 0, 1, 128);
    bruit(x, 128, 18, 2, 0.7);
    return finir(c);
  },
  plafond(P) {
    const [c, x] = toile(128);
    x.fillStyle = '#f3ead0'; x.fillRect(0, 0, 128, 128);
    bruit(x, 128, 20, 1, 0.6);
    x.fillStyle = 'rgba(90,80,60,0.14)';
    for (let i = 0; i < 60; i++) x.fillRect(Math.random() * 128, Math.random() * 128, 1.5, 1.5);
    x.strokeStyle = '#b9ab83'; x.lineWidth = 3; x.strokeRect(0, 0, 128, 128);
    return finir(c);
  },
  carrelage(P) {
    const [c, x] = toile(128);
    x.fillStyle = '#e9f4ef'; x.fillRect(0, 0, 128, 128);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      x.fillStyle = (i + j) % 7 === 0 ? '#22a3a0' : hex(P.eau);
      x.fillRect(i * 32 + 2, j * 32 + 2, 28, 28);
    }
    bruit(x, 128, 14, 1, 0.6);
    return finir(c);
  },
  carrelageBlanc(P) {
    const [c, x] = toile(128);
    x.fillStyle = '#c9c0a0'; x.fillRect(0, 0, 128, 128);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { x.fillStyle = '#f7f1dc'; x.fillRect(i * 32 + 1.5, j * 32 + 1.5, 29, 29); }
    bruit(x, 128, 12, 1, 0.6);
    return finir(c);
  },
  bois(P) {
    const [c, x] = toile(128);
    x.fillStyle = '#c98f56'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++) {
      x.fillStyle = i % 2 ? '#bf844c' : '#d29a60';
      x.fillRect(0, i * 32, 128, 31);
      x.fillStyle = 'rgba(80,40,10,0.35)'; x.fillRect(0, i * 32 + 31, 128, 1);
    }
    x.strokeStyle = 'rgba(90,50,20,0.18)';
    for (let i = 0; i < 30; i++) { const y = Math.random() * 128; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(40, y + 3, 80, y - 3, 128, y); x.stroke(); }
    return finir(c);
  },
  carton(P) {
    const [c, x] = toile(64);
    x.fillStyle = '#d6a061'; x.fillRect(0, 0, 64, 64);
    bruit(x, 64, 30, 1, 0.6);
    x.fillStyle = 'rgba(242,92,69,0.85)'; x.fillRect(26, 0, 12, 64);
    x.strokeStyle = 'rgba(80,50,20,0.5)'; x.lineWidth = 2; x.strokeRect(1, 1, 62, 62);
    return finir(c, { repeter: false });
  },
  beton(P) {
    const [c, x] = toile(128);
    x.fillStyle = '#cfc3a2'; x.fillRect(0, 0, 128, 128);
    bruit(x, 128, 40, 2, 0.8);
    x.strokeStyle = 'rgba(70,60,40,0.25)'; x.lineWidth = 2; x.strokeRect(0, 0, 128, 128);
    return finir(c);
  },
  asphalte(P) {
    const [c, x] = toile(128);
    x.fillStyle = '#5a524a'; x.fillRect(0, 0, 128, 128);
    bruit(x, 128, 60, 1, 0.8);
    return finir(c);
  },
  herbe(P) {
    const [c, x] = toile(128);
    x.fillStyle = '#c9b24a'; x.fillRect(0, 0, 128, 128);
    bruit(x, 128, 50, 2, 0.9);
    x.strokeStyle = 'rgba(110,100,30,0.35)';
    for (let i = 0; i < 160; i++) { const a = Math.random() * 128, b = Math.random() * 128; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.random() * 3 - 1.5, b - 4); x.stroke(); }
    return finir(c);
  },
  grille(P) {
    const [c, x] = toile(128);
    x.fillStyle = '#1c1916'; x.fillRect(0, 0, 128, 128);
    x.strokeStyle = hex(P.eau); x.lineWidth = 3; x.strokeRect(0, 0, 128, 128);
    x.globalAlpha = 0.35; x.lineWidth = 1;
    x.beginPath(); x.moveTo(64, 0); x.lineTo(64, 128); x.moveTo(0, 64); x.lineTo(128, 64); x.stroke();
    return finir(c);
  },
  glitch(P) {
    const [c, x] = toile(64);
    for (let y = 0; y < 64; y += 4) {
      x.fillStyle = Math.random() < 0.5 ? hex(P.eau) : (Math.random() < 0.5 ? '#1c1916' : hex(P.mur));
      x.fillRect(0, y, 64, 4);
      if (Math.random() < 0.4) { x.fillStyle = hex(P.cor); x.fillRect(Math.random() * 64, y, 10 + Math.random() * 20, 4); }
    }
    return finir(c);
  },
  parefeu(P) {
    const [c, x] = toile(64);
    x.fillStyle = hex(P.cor); x.fillRect(0, 0, 64, 64);
    x.fillStyle = 'rgba(42,37,34,0.6)';
    for (let i = -64; i < 64; i += 16) { x.beginPath(); x.moveTo(i, 64); x.lineTo(i + 8, 64); x.lineTo(i + 72, 0); x.lineTo(i + 64, 0); x.fill(); }
    return finir(c);
  },
  // Flaque de lumière douce projetée au sol sous chaque néon.
  halo() {
    const [c, x] = toile(128);
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,250,225,0.55)');
    g.addColorStop(0.5, 'rgba(255,245,200,0.18)');
    g.addColorStop(1, 'rgba(255,240,190,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return finir(c, { repeter: false });
  },
  ombre() {
    const [c, x] = toile(64);
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(0,0,0,0.45)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return finir(c, { repeter: false });
  },
};

// Tailles réelles (en mètres) couvertes par une répétition de chaque texture.
export const TAILLE_TEXTURE = {
  moquette: 1.5, mur: 1.2, plafond: 0.6, carrelage: 1, carrelageBlanc: 0.8, bois: 1.6,
  beton: 2, asphalte: 3, herbe: 2, grille: 2, glitch: 1, parefeu: 1,
};

export function genererTextures(P, progression) {
  const noms = Object.keys(dessins);
  const t = {};
  noms.forEach((n, i) => {
    t[n] = dessins[n](P);
    if (progression) progression((i + 1) / noms.length);
  });
  return t;
}
