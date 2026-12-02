// Textures entièrement dessinées par le code (aucun fichier image) : poids minimal pour l'APK.
import * as THREE from 'three';

const cache = new Map();

function toile(w, h, dessin) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  dessin(g, w, h);
  return c;
}

function tex(cle, w, h, dessin, rx = 1, ry = 1) {
  if (cache.has(cle)) return cache.get(cle);
  const t = new THREE.CanvasTexture(toile(w, h, dessin));
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  cache.set(cle, t);
  return t;
}

// Petit générateur pseudo-aléatoire stable : les textures sont identiques à chaque lancement.
function alea(graine) {
  let s = graine >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function bruit(g, w, h, n, couleurs, taille, graine) {
  const r = alea(graine);
  for (let i = 0; i < n; i++) {
    g.fillStyle = couleurs[Math.floor(r() * couleurs.length)];
    g.fillRect(r() * w, r() * h, taille * (0.5 + r()), taille * (0.5 + r()));
  }
}

export const T = {
  // Gazon trop parfait : bandes de tonte régulières.
  herbe: () => tex('herbe', 256, 256, (g, w, h) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#86c2a4' : '#7bb89a'; g.fillRect(0, i * 32, w, 32); }
    bruit(g, w, h, 900, ['#6fae90', '#93cdb0', '#8ac6a8'], 2, 7);
  }),
  pave: () => tex('pave', 256, 256, (g, w, h) => {
    g.fillStyle = '#e9dcc0'; g.fillRect(0, 0, w, h);
    bruit(g, w, h, 500, ['#e0d2b4', '#f1e6cd'], 3, 3);
    g.strokeStyle = '#cbb991'; g.lineWidth = 3;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); }
  }),
  asphalte: () => tex('asphalte', 256, 256, (g, w, h) => {
    g.fillStyle = '#6d6873'; g.fillRect(0, 0, w, h);
    bruit(g, w, h, 1800, ['#625d68', '#78737e', '#5a5560'], 2, 11);
  }),
  bardage: (coul, ombre) => tex('bardage' + coul, 128, 128, (g, w, h) => {
    g.fillStyle = coul; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) { g.fillStyle = ombre; g.fillRect(0, y + 13, w, 3); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, y, w, 2); }
  }),
  tuiles: (coul) => tex('tuiles' + coul, 128, 128, (g, w, h) => {
    g.fillStyle = coul; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,.18)';
    for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? -8 : 0; x < w; x += 16) g.fillRect(x, y + 12, 14, 4);
  }),
  parquet: () => tex('parquet', 256, 256, (g, w, h) => {
    const r = alea(5);
    for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? -40 : 0; x < w; x += 80) {
      const l = 70 + r() * 25; g.fillStyle = `hsl(32,${45 + r() * 10}%,${l * 0.6}%)`; g.fillRect(x, y, 78, 30);
    }
    g.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 200; i++) g.fillRect(r() * w, r() * h, 20, 1);
  }),
  papierPeint: () => tex('papier', 128, 128, (g, w, h) => {
    g.fillStyle = '#f2e4c4'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#dcc79a'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 10, h);
    g.fillStyle = '#7FB8A4'; for (let y = 16; y < h; y += 32) for (let x = 21; x < w; x += 32) { g.beginPath(); g.arc(x, y, 4, 0, 6.3); g.fill(); }
  }),
  carrelage: () => tex('carrelage', 128, 128, (g, w, h) => {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#2B2233' : '#F2D9A0'; g.fillRect(x * 32, y * 32, 32, 32); }
  }),
  // Contreplaqué des décors : fil du bois et pochoir de numéro de décor.
  contreplaque: () => tex('contre', 256, 256, (g, w, h) => {
    g.fillStyle = '#c9a877'; g.fillRect(0, 0, w, h);
    const r = alea(21);
    for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(110,70,30,${0.08 + r() * 0.12})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const y = r() * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + r() * 20 - 10, w * 0.6, y + r() * 20 - 10, w, y + r() * 8 - 4); g.stroke(); }
    g.fillStyle = 'rgba(43,34,51,.55)'; g.font = 'bold 26px sans-serif'; g.fillText('DÉCOR 14-B', 20, 60);
    g.font = 'bold 16px sans-serif'; g.fillText('CÔTÉ CAMÉRA →', 20, 220);
  }),
  beton: () => tex('beton', 256, 256, (g, w, h) => {
    g.fillStyle = '#3a3340'; g.fillRect(0, 0, w, h);
    bruit(g, w, h, 1400, ['#332d39', '#433b4a', '#2f2935'], 3, 17);
    g.fillStyle = 'rgba(242,217,160,.5)'; g.fillRect(0, 120, w, 6);
  }),
  // Ciel peint : dégradé chaud et nuages ronds, volontairement trop « carte postale ».
  ciel: () => tex('ciel', 1024, 512, (g, w, h) => {
    const d = g.createLinearGradient(0, 0, 0, h);
    d.addColorStop(0, '#9fd3e0'); d.addColorStop(0.55, '#d8ecd8'); d.addColorStop(0.78, '#f7e3b3'); d.addColorStop(1, '#f2d9a0');
    g.fillStyle = d; g.fillRect(0, 0, w, h);
    const r = alea(42);
    for (let i = 0; i < 14; i++) {
      const x = r() * w, y = 80 + r() * 200, s = 30 + r() * 40;
      g.fillStyle = 'rgba(255,255,255,.85)';
      for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + k * s * 0.6, y + Math.sin(k) * 8, s * (0.6 + r() * 0.5), 0, 6.3); g.fill(); }
    }
  }),
  // Visages : un masque plat posé sur la tête (les figurants « portent » leur rôle).
  visage: (type, peau = '#f0c9a5') => tex('visage' + type + peau, 128, 128, (g, w, h) => {
    g.fillStyle = peau; g.beginPath(); g.arc(64, 64, 63, 0, 6.3); g.fill();
    g.fillStyle = '#1d1418';
    if (type === 'sourire') {
      g.beginPath(); g.ellipse(42, 54, 7, 9, 0, 0, 6.3); g.ellipse(86, 54, 7, 9, 0, 0, 6.3); g.fill();
      g.fillStyle = 'rgba(232,64,47,.35)'; g.beginPath(); g.arc(30, 76, 9, 0, 6.3); g.arc(98, 76, 9, 0, 6.3); g.fill();
      g.strokeStyle = '#1d1418'; g.lineWidth = 6; g.lineCap = 'round';
      g.beginPath(); g.arc(64, 64, 34, 0.25, Math.PI - 0.25); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 30, 0.45, Math.PI - 0.45); g.closePath(); g.fill();
    } else if (type === 'vide') {
      g.beginPath(); g.arc(42, 56, 4, 0, 6.3); g.arc(86, 56, 4, 0, 6.3); g.fill();
      g.fillRect(52, 90, 24, 3);
    } else if (type === 'cri') {
      g.beginPath(); g.ellipse(42, 50, 8, 12, 0, 0, 6.3); g.ellipse(86, 50, 8, 12, 0, 0, 6.3); g.fill();
      g.beginPath(); g.ellipse(64, 92, 14, 22, 0, 0, 6.3); g.fill();
    } else if (type === 'noe') {
      g.beginPath(); g.ellipse(42, 58, 6, 7, 0, 0, 6.3); g.ellipse(86, 58, 6, 7, 0, 0, 6.3); g.fill();
      g.fillStyle = '#5b3b2b'; g.fillRect(30, 40, 22, 5); g.fillRect(76, 40, 22, 5);
      g.strokeStyle = '#1d1418'; g.lineWidth = 4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(52, 92); g.quadraticCurveTo(64, 96, 76, 92); g.stroke();
    } else if (type === 'casque') {
      g.beginPath(); g.ellipse(42, 58, 5, 6, 0, 0, 6.3); g.ellipse(86, 58, 5, 6, 0, 0, 6.3); g.fill();
      g.fillRect(50, 92, 28, 4);
      g.fillStyle = '#111'; g.fillRect(0, 40, 14, 40); g.fillRect(114, 40, 14, 40);
    } else if (type === 'lisse') {
      g.fillStyle = 'rgba(0,0,0,.08)'; g.beginPath(); g.arc(64, 70, 50, 0, 6.3); g.fill();
    }
  }),
  panneau: (texte, fond = '#F6F1E7', encre = '#2B2233', l = 512, hh = 128) => tex('pan' + texte + fond, l, hh, (g, w, h) => {
    g.fillStyle = fond; g.fillRect(0, 0, w, h);
    g.strokeStyle = encre; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = encre; g.textAlign = 'center'; g.textBaseline = 'middle';
    let t = Math.floor(h * 0.5); g.font = `900 ${t}px sans-serif`;
    while (g.measureText(texte).width > w - 40 && t > 10) { t -= 2; g.font = `900 ${t}px sans-serif`; }
    g.fillText(texte, w / 2, h / 2 + 2);
  }),
  // Mire d'incident technique.
  mire: () => tex('mire', 256, 144, (g, w, h) => {
    const c = ['#F6F1E7', '#F2D9A0', '#7FB8A4', '#6fbf6a', '#c56ab0', '#E8402F', '#3c5fb0'];
    c.forEach((k, i) => { g.fillStyle = k; g.fillRect(i * w / 7, 0, w / 7 + 1, h * 0.72); });
    g.fillStyle = '#2B2233'; g.fillRect(0, h * 0.72, w, h);
    g.fillStyle = '#F6F1E7'; g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.fillText('INCIDENT TECHNIQUE', w / 2, h * 0.88);
  }),
  // Marque de placement au sol (visible seulement en regardant la caméra).
  marque: (nom) => tex('marque' + nom, 256, 256, (g, w, h) => {
    g.strokeStyle = '#E8402F'; g.lineWidth = 22; g.lineCap = 'butt';
    g.beginPath(); g.moveTo(40, 40); g.lineTo(216, 216); g.moveTo(216, 40); g.lineTo(40, 216); g.stroke();
    g.fillStyle = '#F6F1E7'; g.font = '900 30px sans-serif'; g.textAlign = 'center'; g.fillText(nom, 128, 140);
  }),
  affiche: (l1, l2, fond) => tex('aff' + l1, 256, 360, (g, w, h) => {
    g.fillStyle = fond; g.fillRect(0, 0, w, h);
    g.fillStyle = '#F6F1E7'; g.beginPath(); g.arc(128, 130, 70, 0, 6.3); g.fill();
    g.fillStyle = '#2B2233'; g.beginPath(); g.arc(104, 115, 9, 0, 6.3); g.arc(152, 115, 9, 0, 6.3); g.fill();
    g.lineWidth = 8; g.strokeStyle = '#2B2233'; g.beginPath(); g.arc(128, 135, 38, 0.3, Math.PI - 0.3); g.stroke();
    g.fillStyle = '#F6F1E7'; g.textAlign = 'center'; g.font = '900 34px sans-serif'; g.fillText(l1, 128, 260);
    g.font = '800 20px sans-serif'; g.fillText(l2, 128, 300);
  }),
  // Halo rond pour les lumières et l'ombre du drone.
  halo: (coul = '255,255,255') => tex('halo' + coul, 64, 64, (g, w, h) => {
    const d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    d.addColorStop(0, `rgba(${coul},1)`); d.addColorStop(0.4, `rgba(${coul},.45)`); d.addColorStop(1, `rgba(${coul},0)`);
    g.fillStyle = d; g.fillRect(0, 0, w, h);
  }),
  bande: () => tex('bande', 128, 64, (g, w, h) => {
    g.fillStyle = '#2B2233'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#F2D9A0'; g.fillRect(8, 8, w - 16, 18);
    g.fillStyle = '#111'; g.beginPath(); g.arc(40, 44, 12, 0, 6.3); g.arc(88, 44, 12, 0, 6.3); g.fill();
    g.fillStyle = '#E8402F'; g.font = 'bold 13px sans-serif'; g.fillText('REC', 14, 22);
  }),
};
