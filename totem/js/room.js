// La chambre de Noé, la nuit : parquet, grand tapis, ruban-rivière, ponts-règles, jouets géants, lumières.
import * as THREE from '../vendor/three.module.js';
import { plastic, outline, instanced, toon, GRAD, SPHERE } from './toon.js';
import { W, H, toWorld, RIVER_ROW } from './layout.js';

const hex = (n) => '#' + n.toString(16).padStart(6, '0');
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

export function buildRoom(scene, level) {
  // ----- Lumières : clair de lune bleu + veilleuse chaude -----
  scene.background = canvasTex(4, 256, (g) => { const lg = g.createLinearGradient(0, 0, 0, 256); lg.addColorStop(0, '#141a45'); lg.addColorStop(1, '#2b2f6b'); g.fillStyle = lg; g.fillRect(0, 0, 4, 256); });
  scene.fog = new THREE.Fog(0x1f2457, 34, 70);
  scene.add(new THREE.HemisphereLight(0xb8c8ff, 0x4a3a5e, 1.35));
  const moon = new THREE.DirectionalLight(0xd2e0ff, 2.1);
  moon.position.set(-9, 18, 7); moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.02;
  Object.assign(moon.shadow.camera, { left: -11, right: 11, top: 17, bottom: -17, near: 1, far: 60 });
  scene.add(moon, moon.target);
  const lampLight = new THREE.PointLight(0xffa64d, 60, 34, 1.6);
  lampLight.position.set(11.5, 4.5, 4); scene.add(lampLight);
  const fill = new THREE.PointLight(0xff8fd0, 25, 30, 1.8); fill.position.set(-11, 3.5, -8); scene.add(fill);

  // ----- Parquet -----
  const floorTex = canvasTex(512, 512, (g) => {
    const planks = 8, ph = 512 / planks;
    for (let i = 0; i < planks; i++) {
      const off = (i * 197) % 512;
      for (let x = -off; x < 512; x += 300) {
        const shade = 0xb8 + ((i * 37 + x) % 3) * 8;
        g.fillStyle = `rgb(${shade},${Math.floor(shade * 0.66)},${Math.floor(shade * 0.42)})`;
        g.fillRect(x, i * ph, 300, ph);
        g.fillStyle = 'rgba(60,30,10,0.55)'; g.fillRect(x, i * ph, 3, ph);
      }
      g.fillStyle = 'rgba(60,30,10,0.6)'; g.fillRect(0, i * ph, 512, 3);
      g.fillStyle = 'rgba(255,230,190,0.08)'; g.fillRect(0, i * ph + 5, 512, 6);
    }
  }, [10, 10]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshToonMaterial({ map: floorTex, gradientMap: GRAD }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.06; floor.receiveShadow = true; scene.add(floor);

  // ----- Tapis -----
  const px = 64;
  const rug = canvasTex(W * px + 2 * px, H * px + 2 * px, (g, cw, ch) => {
    g.fillStyle = '#f7d36b'; g.fillRect(0, 0, cw, ch); // bordure dorée
    g.fillStyle = '#e8564f'; g.fillRect(px * 0.35, px * 0.35, cw - px * 0.7, ch - px * 0.7);
    g.fillStyle = '#f7d36b'; g.fillRect(px * 0.6, px * 0.6, cw - px * 1.2, ch - px * 1.2);
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      const team = r > RIVER_ROW ? 0 : 1;
      const a = team === 0 ? ['#3e78d8', '#346bc9'] : ['#c4486a', '#b63e60'];
      g.fillStyle = a[(r + c) % 2]; g.fillRect(px + c * px, px + r * px, px, px);
    }
    // motifs : losanges et étoiles cousus
    g.globalAlpha = 0.18; g.fillStyle = '#ffffff';
    for (let r = 1; r < H; r += 3) for (let c = 1; c < W; c += 3) {
      const x = px + c * px + px / 2, y = px + r * px + px / 2;
      g.beginPath(); g.moveTo(x, y - 12); g.lineTo(x + 12, y); g.lineTo(x, y + 12); g.lineTo(x - 12, y); g.closePath(); g.fill();
    }
    g.globalAlpha = 1;
    // grain du tissu
    const img = g.getImageData(0, 0, cw, ch), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const n = ((i * 2654435761) >>> 0) % 23 - 11; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    g.putImageData(img, 0, 0);
    // coutures autour de chaque camp
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 3; g.setLineDash([10, 8]);
    g.strokeRect(px + 10, px + 10, W * px - 20, (RIVER_ROW) * px - 16);
    g.strokeRect(px + 10, px + (RIVER_ROW + 1) * px + 6, W * px - 20, (H - RIVER_ROW - 1) * px - 16);
    g.setLineDash([]);
    // couloirs en pointillés
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 4; g.setLineDash([14, 14]);
    for (const lx of [1.5, 7, 12.5]) { g.beginPath(); g.moveTo(px + (lx + 0.5) * px, px * 2); g.lineTo(px + (lx + 0.5) * px, ch - px * 2); g.stroke(); }
    g.setLineDash([]);
    // emblèmes de camp
    const emblem = (y, col) => { g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.arc(cw / 2, y, px * 2.2, 0, Math.PI * 2); g.fill(); g.strokeStyle = col; g.lineWidth = 6; g.stroke(); };
    emblem(px + 18.5 * px, '#9fd8ff'); emblem(px + 8.5 * px, '#ffb0c0');
  });
  const rugMesh = new THREE.Mesh(new THREE.BoxGeometry(W + 2, 0.08, H + 2), [toon(0xd9a93f), toon(0xd9a93f), new THREE.MeshToonMaterial({ map: rug, gradientMap: GRAD }), toon(0xd9a93f), toon(0xd9a93f), toon(0xd9a93f)]);
  rugMesh.position.y = -0.04; rugMesh.receiveShadow = true; scene.add(rugMesh);
  // franges
  const fringe = [];
  for (let i = 0; i < 34; i++) for (const s of [-1, 1]) fringe.push({ x: -W / 2 - 0.8 + (i / 33) * (W + 1.6), y: -0.03, z: s * (H / 2 + 1.25), s: [0.08, 0.04, 0.5] });
  instanced(scene, new THREE.BoxGeometry(1, 1, 1), 0xf7d36b, fringe, 0, false);

  // ----- Ruban-rivière et ponts-règles -----
  const ribbonTex = canvasTex(512, 64, (g) => {
    const lg = g.createLinearGradient(0, 0, 0, 64); lg.addColorStop(0, '#ff8cc0'); lg.addColorStop(0.45, '#ff5fa2'); lg.addColorStop(0.55, '#ff4b94'); lg.addColorStop(1, '#e03c80');
    g.fillStyle = lg; g.fillRect(0, 0, 512, 64);
    g.fillStyle = 'rgba(255,255,255,0.45)'; for (let x = 0; x < 512; x += 64) g.fillRect(x, 10, 34, 5);
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(0, 2, 512, 2); g.fillRect(0, 60, 512, 2);
  }, [3, 1]);
  const z0 = toWorld(0, RIVER_ROW).z;
  const ribbon = new THREE.Mesh(new THREE.BoxGeometry(W + 2.2, 0.06, 0.92), plastic(0xffffff, { map: ribbonTex, spec: 0, rim: 0.15 }));
  ribbon.position.set(0, 0.02, z0); ribbon.receiveShadow = true; scene.add(ribbon);
  const rulerTex = canvasTex(256, 64, (g) => {
    g.fillStyle = '#ffe07a'; g.fillRect(0, 0, 256, 64);
    g.fillStyle = '#7a5a20'; for (let i = 0; i <= 40; i++) g.fillRect(4 + i * 6.1, 0, 2, i % 5 ? 12 : 22);
    g.font = 'bold 14px Arial'; for (let i = 0; i <= 8; i++) g.fillText(String(i), 2 + i * 30.5, 38);
  });
  const bridges = [[1.5, 2.2], [7, 3.2], [12.5, 2.2]];
  for (const [c, w] of bridges) {
    const x = toWorld(c, 0).x;
    const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, 1.9), plastic(0xffffff, { map: rulerTex, spec: 0, rim: 0.2 }));
    r.position.set(x, 0.07, z0); r.rotation.y = 0; r.castShadow = r.receiveShadow = true; outline(r, 0.035); scene.add(r);
  }

  // ----- Obstacles : dés et cubes empilés -----
  const diceTex = canvasTex(128, 128, (g) => {
    g.fillStyle = '#fff8ee'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#e8434f';
    for (const [x, y] of [[32, 32], [96, 32], [64, 64], [32, 96], [96, 96]]) { g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.fill(); }
  });
  let k = 0;
  level.grid.forEach((row, r) => row.forEach((ch, c) => {
    if (ch !== 'X') return;
    const { x, z } = toWorld(c, r);
    const g = new THREE.Group(); g.position.set(x, 0, z);
    if (k++ % 2 === 0) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), plastic(0xffffff, { map: diceTex, spec: 0, rim: 0.25 }));
      d.position.y = 0.45; d.rotation.y = (r * 13 + c) % 7 * 0.2; d.castShadow = d.receiveShadow = true; outline(d, 0.04); g.add(d);
    } else {
      // tour d'anneaux à empiler
      const cols = [0xff4f5e, 0xffa63a, 0xffd84a, 0x5ee0a0, 0x4fb8ff];
      cols.forEach((cc, i) => {
        const t = new THREE.Mesh(new THREE.TorusGeometry(0.36 - i * 0.05, 0.12, 10, 24), plastic(cc, { spec: 0.8 }));
        t.rotation.x = Math.PI / 2; t.position.y = 0.12 + i * 0.2; t.castShadow = true; outline(t, 0.025); g.add(t);
      });
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.25, 12), plastic(0xd99a5b)); pole.position.y = 0.62; g.add(pole);
      const top = new THREE.Mesh(SPHERE, plastic(0xff4f5e, { spec: 0.9 })); top.scale.setScalar(0.13); top.position.y = 1.28; outline(top, 0.02); g.add(top);
    }
    scene.add(g);
  }));

  // ----- Décor géant autour du tapis -----
  const props = new THREE.Group(); scene.add(props);
  const P = (geo, color, pos, rot = [0, 0, 0], o = {}, t = 0.06) => {
    if (geo.type === 'BoxGeometry') o = { ...o, spec: 0 };
    const m = new THREE.Mesh(geo, plastic(color, o)); m.position.set(...pos); m.rotation.set(...rot); m.castShadow = m.receiveShadow = true; if (t) outline(m, t); props.add(m); return m;
  };
  // pile de livres (gauche)
  [[0x3e78d8, 0], [0xe8564f, 0.3], [0x5ee0a0, -0.2], [0xffd84a, 0.15]].forEach(([c, r], i) => P(new THREE.BoxGeometry(4.4, 0.7, 3), c, [-12.2, 0.35 + i * 0.72, -4], [0, r, 0], { spec: 0.3 }));
  // crayons géants
  [[0xff4f5e, -11.5, 6, 0.4], [0x5ee0a0, -10.6, 8.2, -0.2], [0xffa63a, 12.5, -10, 1.1]].forEach(([c, x, z, ry]) => {
    const g = new THREE.Group(); g.position.set(x, 0.32, z); g.rotation.y = ry; props.add(g);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 4, 6), plastic(c, { spec: 0.5 })); b.rotation.z = Math.PI / 2; b.castShadow = true; outline(b, 0.05); g.add(b);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.9, 6), plastic(0xf2c28a)); tip.rotation.z = -Math.PI / 2; tip.position.x = 2.45; tip.castShadow = true; outline(tip, 0.04); g.add(tip);
    const lead = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 6), plastic(c)); lead.rotation.z = -Math.PI / 2; lead.position.x = 2.85; g.add(lead);
  });
  // veilleuse champignon (droite) qui éclaire la scène
  P(new THREE.CylinderGeometry(0.6, 0.8, 2.6, 20), 0xfff3d6, [11.5, 1.3, 4], [0, 0, 0], { emissive: 0x6a4a20 });
  const cap = P(new THREE.SphereGeometry(2, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), 0xffa64d, [11.5, 2.5, 4], [0, 0, 0], { emissive: 0xc0601a, spec: 0.3 });
  [[0.8, 1.2, 0.7], [-0.7, 1.4, 0.5], [0.1, 1.8, -0.9], [1.2, 0.8, -0.5]].forEach(([x, y, z]) => { const d = new THREE.Mesh(SPHERE, new THREE.MeshBasicMaterial({ color: 0xfff6d8 })); d.scale.setScalar(0.32); d.position.set(x, y, z); cap.add(d); });
  // coffre à jouets (droite, au fond)
  P(new THREE.BoxGeometry(4, 2.6, 3), 0x8a4ee0, [12.6, 1.3, -4.5], [0, -0.2, 0], { spec: 0.4 });
  P(new THREE.BoxGeometry(4.2, 0.35, 3.2), 0xb46cff, [12.6, 2.75, -4.5], [0, -0.2, 0], { spec: 0.6 });
  // pied de lit + couverture (haut)
  P(new THREE.BoxGeometry(30, 2.4, 4), 0x5a63c8, [0, 1.2, -18.2], [0, 0, 0], { spec: 0.15 }, 0.08);
  P(new THREE.CylinderGeometry(0.7, 0.7, 4, 16), 0xd99a5b, [-10, 2, -16.4], [0, 0, 0], { spec: 0.4 });
  P(new THREE.CylinderGeometry(0.7, 0.7, 4, 16), 0xd99a5b, [10, 2, -16.4], [0, 0, 0], { spec: 0.4 });
  // cubes géants éparpillés (bas)
  [[0x4fb8ff, -9, 17, 0.3], [0xffd84a, -6.5, 17.6, -0.4], [0xff4f5e, 8, 17.2, 0.7], [0x5ee0a0, 10.4, 16.6, 0.1]].forEach(([c, x, z, ry]) => P(new THREE.BoxGeometry(2, 2, 2), c, [x, 1, z], [0, ry, 0], { spec: 0.5 }));
  // ballon (gauche bas)
  const ball = P(new THREE.SphereGeometry(1.4, 24, 16), 0xff4f5e, [-12.5, 1.4, 12.5], [0.3, 0.4, 0], { spec: 0.9 });
  const band = new THREE.Mesh(new THREE.TorusGeometry(1.41, 0.18, 8, 32), plastic(0xffffff, { spec: 0.9 })); band.rotation.x = Math.PI / 2; ball.add(band);

  // ----- Poussière de lune (ambiance) -----
  const n = 70, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 24; pos[i * 3 + 1] = 0.5 + Math.random() * 6; pos[i * 3 + 2] = (Math.random() - 0.5) * 32; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xfff1c2, size: 0.09, transparent: true, opacity: 0.7, depthWrite: false }));
  scene.add(dust);

  return {
    moon, lampLight,
    update(dt, t) {
      const p = dg.attributes.position.array;
      for (let i = 0; i < n; i++) { p[i * 3 + 1] += dt * 0.12; p[i * 3] += Math.sin(t * 0.5 + i) * dt * 0.05; if (p[i * 3 + 1] > 6.5) p[i * 3 + 1] = 0.4; }
      dg.attributes.position.needsUpdate = true;
      lampLight.intensity = 60 + Math.sin(t * 1.3) * 4;
    },
  };
}
