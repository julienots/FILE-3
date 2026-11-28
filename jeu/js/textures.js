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
  // ---------- Design détaillé ----------
  tuiles(P) {
    const [c, x] = toile(128);
    x.fillStyle = '#b8402e'; x.fillRect(0, 0, 128, 128);
    for (let r = 0; r < 4; r++) {
      for (let i = -1; i < 5; i++) {
        const ox = i * 32 + (r % 2) * 16;
        const g = x.createLinearGradient(0, r * 32, 0, r * 32 + 32);
        g.addColorStop(0, hex(P.cor)); g.addColorStop(1, '#a5382a');
        x.fillStyle = g;
        x.beginPath(); x.moveTo(ox + 1, r * 32); x.lineTo(ox + 31, r * 32); x.lineTo(ox + 31, r * 32 + 24); x.quadraticCurveTo(ox + 16, r * 32 + 34, ox + 1, r * 32 + 24); x.fill();
      }
    }
    bruit(x, 128, 22, 2, 0.6);
    return finir(c);
  },
  bardage(P) {
    const [c, x] = toile(128);
    x.fillStyle = hex(P.mur); x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 8; i++) {
      x.fillStyle = 'rgba(120,90,20,0.22)'; x.fillRect(0, i * 16 + 13, 128, 3);
      x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(0, i * 16, 128, 2);
    }
    bruit(x, 128, 16, 2, 0.6);
    return finir(c);
  },
  bardageEau(P) {
    const [c, x] = toile(128);
    x.fillStyle = '#9fd8d2'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 8; i++) {
      x.fillStyle = 'rgba(20,80,80,0.25)'; x.fillRect(0, i * 16 + 13, 128, 3);
      x.fillStyle = 'rgba(255,255,255,0.3)'; x.fillRect(0, i * 16, 128, 2);
    }
    bruit(x, 128, 16, 2, 0.6);
    return finir(c);
  },
  brique(P) {
    const [c, x] = toile(128);
    x.fillStyle = '#d8c8a8'; x.fillRect(0, 0, 128, 128);
    for (let r = 0; r < 8; r++) {
      for (let i = -1; i < 5; i++) {
        x.fillStyle = (r * 7 + i * 3) % 5 === 0 ? '#9c4a36' : '#b5563f';
        x.fillRect(i * 32 + (r % 2) * 16 + 1.5, r * 16 + 1.5, 29, 13);
      }
    }
    bruit(x, 128, 26, 2, 0.6);
    return finir(c);
  },
  fenetre(P) {
    const [c, x] = toile(128);
    const g = x.createRadialGradient(64, 70, 5, 64, 64, 90);
    g.addColorStop(0, '#fff7d6'); g.addColorStop(1, '#f2c36b');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    x.fillStyle = 'rgba(242,92,69,0.35)'; x.fillRect(8, 8, 26, 112); x.fillRect(94, 8, 26, 112); // rideaux
    x.strokeStyle = '#f6efe0'; x.lineWidth = 10; x.strokeRect(5, 5, 118, 118);
    x.lineWidth = 6; x.beginPath(); x.moveTo(64, 0); x.lineTo(64, 128); x.moveTo(0, 64); x.lineTo(128, 64); x.stroke();
    x.strokeStyle = '#2A2522'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, 125, 125);
    return finir(c, { repeter: false });
  },
  fenetreOmbre(P) {
    const [c, x] = toile(128);
    const g = x.createRadialGradient(64, 70, 5, 64, 64, 90);
    g.addColorStop(0, '#ffe9b0'); g.addColorStop(1, '#e8a54e');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    // Une silhouette immobile derrière la vitre.
    x.fillStyle = 'rgba(42,37,34,0.92)';
    x.beginPath(); x.arc(70, 46, 13, 0, 7); x.fill();
    x.beginPath(); x.moveTo(48, 128); x.quadraticCurveTo(50, 64, 70, 62); x.quadraticCurveTo(90, 64, 92, 128); x.fill();
    x.strokeStyle = '#f6efe0'; x.lineWidth = 10; x.strokeRect(5, 5, 118, 118);
    x.lineWidth = 6; x.beginPath(); x.moveTo(64, 0); x.lineTo(64, 128); x.moveTo(0, 64); x.lineTo(128, 64); x.stroke();
    x.strokeStyle = '#2A2522'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, 125, 125);
    return finir(c, { repeter: false });
  },
  fenetreNoire(P) {
    const [c, x] = toile(128);
    x.fillStyle = '#1d2a2a'; x.fillRect(0, 0, 128, 128);
    x.fillStyle = 'rgba(143,220,216,0.18)'; x.beginPath(); x.moveTo(10, 120); x.lineTo(60, 10); x.lineTo(80, 10); x.lineTo(30, 120); x.fill();
    x.strokeStyle = '#f6efe0'; x.lineWidth = 10; x.strokeRect(5, 5, 118, 118);
    x.lineWidth = 6; x.beginPath(); x.moveTo(64, 0); x.lineTo(64, 128); x.moveTo(0, 64); x.lineTo(128, 64); x.stroke();
    return finir(c, { repeter: false });
  },
  porte(P) {
    const [c2, y] = toile(128);
    y.fillStyle = '#c94a37'; y.fillRect(0, 0, 128, 128);
    y.strokeStyle = 'rgba(42,37,34,0.45)'; y.lineWidth = 5;
    y.strokeRect(22, 12, 84, 44); y.strokeRect(22, 70, 84, 48);
    y.fillStyle = '#f2c94c'; y.beginPath(); y.arc(100, 66, 6, 0, 7); y.fill();
    bruit(y, 128, 14, 2, 0.5);
    return finir(c2, { repeter: false });
  },
  caisse(P) {
    const [c, x] = toile(128);
    x.fillStyle = '#c58c52'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#b98048' : '#cf9659'; x.fillRect(0, i * 32, 128, 30); }
    x.fillStyle = '#8d5a2b';
    x.fillRect(0, 0, 128, 14); x.fillRect(0, 114, 128, 14); x.fillRect(0, 0, 14, 128); x.fillRect(114, 0, 14, 128);
    x.save(); x.translate(64, 64); x.rotate(Math.PI / 4); x.fillRect(-90, -7, 180, 14); x.restore();
    x.fillStyle = '#3b2a1c'; for (const [a, b] of [[7, 7], [121, 7], [7, 121], [121, 121]]) { x.beginPath(); x.arc(a, b, 3, 0, 7); x.fill(); }
    bruit(x, 128, 20, 2, 0.6);
    return finir(c, { repeter: false });
  },
  livres(P) {
    const [c, x] = toile(128);
    x.fillStyle = '#5a3b22'; x.fillRect(0, 0, 128, 128);
    const cols = ['#F25C45', '#2FB8B3', '#F6E7A8', '#E2B93B', '#2A2522', '#c94a37', '#1f8f8b'];
    for (let r = 0; r < 4; r++) {
      let px = 2;
      while (px < 124) {
        const w = 5 + Math.floor(Math.random() * 8);
        const h = 18 + Math.floor(Math.random() * 9);
        x.fillStyle = cols[Math.floor(Math.random() * cols.length)];
        x.fillRect(px, r * 32 + 30 - h, w - 1, h);
        x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(px + 1, r * 32 + 32 - h, w - 3, 2);
        px += w;
      }
      x.fillStyle = '#3d2716'; x.fillRect(0, r * 32 + 29, 128, 3);
    }
    return finir(c, { repeter: false });
  },
  ecran(P) {
    const [c, x] = toile(64);
    const img = x.createImageData(64, 64);
    for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 200 + 30; img.data[i] = v * 0.6; img.data[i + 1] = v; img.data[i + 2] = v * 0.95; img.data[i + 3] = 255; }
    x.putImageData(img, 0, 0);
    x.fillStyle = 'rgba(42,37,34,0.5)'; for (let y = 0; y < 64; y += 3) x.fillRect(0, y, 64, 1);
    return finir(c);
  },
  tapis(P) {
    const [c, x] = toile(128);
    x.fillStyle = '#c94a37'; x.fillRect(0, 0, 128, 128);
    x.strokeStyle = hex(P.mur); x.lineWidth = 6; x.strokeRect(8, 8, 112, 112);
    x.strokeStyle = hex(P.eau); x.lineWidth = 4; x.strokeRect(20, 20, 88, 88);
    x.fillStyle = hex(P.mur); x.beginPath(); x.moveTo(64, 36); x.lineTo(92, 64); x.lineTo(64, 92); x.lineTo(36, 64); x.fill();
    x.fillStyle = hex(P.eau); x.beginPath(); x.moveTo(64, 50); x.lineTo(78, 64); x.lineTo(64, 78); x.lineTo(50, 64); x.fill();
    bruit(x, 128, 30, 1, 0.7);
    return finir(c, { repeter: false });
  },
  // Portrait de famille… sans visage.
  tableau(P) {
    const [c, x] = toile(128);
    x.fillStyle = '#c99a3a'; x.fillRect(0, 0, 128, 128);
    x.fillStyle = '#6f8f6a'; x.fillRect(12, 12, 104, 104);
    x.fillStyle = '#3e5a4a'; x.fillRect(12, 80, 104, 36);
    x.fillStyle = '#f3dcc0'; x.beginPath(); x.ellipse(64, 52, 20, 25, 0, 0, 7); x.fill();
    x.fillStyle = '#2A2522'; x.beginPath(); x.moveTo(30, 116); x.quadraticCurveTo(64, 70, 98, 116); x.fill();
    x.fillStyle = '#4a3020'; x.beginPath(); x.ellipse(64, 34, 22, 12, 0, Math.PI, 0); x.fill();
    x.strokeStyle = '#8f6a20'; x.lineWidth = 8; x.strokeRect(4, 4, 120, 120);
    bruit(x, 128, 18, 2, 0.6);
    return finir(c, { repeter: false });
  },
  horloge(P) {
    const [c, x] = toile(128);
    x.fillStyle = '#2A2522'; x.fillRect(0, 0, 128, 128);
    x.fillStyle = '#F6E7A8'; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill();
    x.strokeStyle = '#2A2522'; x.lineWidth = 6; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.lineWidth = 4; x.beginPath(); x.moveTo(64 + Math.sin(a) * 46, 64 - Math.cos(a) * 46); x.lineTo(64 + Math.sin(a) * 52, 64 - Math.cos(a) * 52); x.stroke(); }
    const aig = (ang, l, w) => { x.lineWidth = w; x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + Math.sin(ang) * l, 64 - Math.cos(ang) * l); x.stroke(); };
    aig((7 + 42 / 60) / 12 * Math.PI * 2, 28, 7); // 07:42, pour toujours
    x.strokeStyle = '#F25C45'; aig(42 / 60 * Math.PI * 2, 42, 4);
    return finir(c, { repeter: false });
  },
  panneau(P) {
    const [c, x] = toile(256);
    x.fillStyle = '#F6E7A8'; x.fillRect(0, 0, 256, 128);
    x.strokeStyle = '#F25C45'; x.lineWidth = 10; x.strokeRect(5, 5, 246, 118);
    x.fillStyle = '#2A2522'; x.font = 'bold 34px sans-serif'; x.textAlign = 'center';
    x.fillText('NE PAS', 128, 56); x.fillText('COURIR', 128, 96);
    return finir(c, { repeter: false });
  },
  feuillage(P) {
    const [c, x] = toile(64);
    x.fillStyle = '#5f8a3a'; x.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 90; i++) { x.fillStyle = Math.random() < 0.5 ? '#6f9c44' : '#4c7430'; x.beginPath(); x.arc(Math.random() * 64, Math.random() * 64, 2 + Math.random() * 4, 0, 7); x.fill(); }
    return finir(c);
  },
  ecorce(P) {
    const [c, x] = toile(64);
    x.fillStyle = '#6b4a30'; x.fillRect(0, 0, 64, 64);
    x.strokeStyle = 'rgba(30,20,10,0.4)'; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(Math.random() * 64, 0); x.lineTo(Math.random() * 64, 64); x.stroke(); }
    return finir(c);
  },
  ballon(P) {
    const [c, x] = toile(64);
    for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? hex(P.mur) : hex(P.cor); x.fillRect(i * 16, 0, 16, 64); }
    return finir(c, { repeter: false });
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
  tuiles: 1.2, bardage: 1.6, bardageEau: 1.6, brique: 1.2, feuillage: 1.5, ecorce: 1, ecran: 0.5,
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
