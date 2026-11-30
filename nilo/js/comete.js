// Aile-Comète : le pouvoir légendaire de Nilo.
// Ailes de lumière animées, halo, traînée d'aurore, charge, ruée de comète et supernova.
import { THREE, R } from './gfx.js';

const ADD = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide };
const AURORE = ['#ffd36a', '#ff8a3a', '#ff4fa0', '#b06aff', '#5ad8ff'];
const col = (c) => new THREE.Color(c);

// Plume de lumière : forme allongée, dégradé de couleur de la base à la pointe.
function geoPlume(long, larg, base, pointe) {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.quadraticCurveTo(larg, long * 0.35, larg * 0.4, long * 0.85); s.quadraticCurveTo(0.02, long * 1.05, 0, long);
  s.quadraticCurveTo(-larg * 0.15, long * 0.5, 0, 0);
  const g = new THREE.ShapeGeometry(s, 10);
  const p = g.attributes.position, c = new Float32Array(p.count * 3), a = col(base), b = col(pointe), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, p.getY(i) / long)); t.copy(a).lerp(b, k).multiplyScalar(1.1 - k * 0.35); c.set([t.r, t.g, t.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

// Les ailes (attachées au dos de Nilo) et le halo (au-dessus du bonnet).
export function creerAilesComete(corps, tete) {
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, side: THREE.DoubleSide, toneMapped: false, depthWrite: false });
  const lueur = new THREE.MeshBasicMaterial({ vertexColors: true, opacity: 0.35, ...ADD });
  const ailes = [];
  for (const s of [-1, 1]) {
    const aile = new THREE.Group(); aile.position.set(-s * 0.16, 0.5, -0.4); corps.add(aile);
    const plumes = [];
    for (let i = 0; i < 7; i++) {
      const long = 0.7 + Math.sin(i / 6 * Math.PI) * 0.8, pointe = ['#ff7a2a', '#ff3f8f', '#a35cff', '#2fc4ff'][i % 4];
      const piv = new THREE.Group(); aile.add(piv);
      const gp = geoPlume(long, 0.26, '#ffe9a8', pointe), m = new THREE.Mesh(gp, mat), gl = new THREE.Mesh(gp, lueur);
      gl.scale.setScalar(1.18); gl.position.z = -0.01; m.add(gl); piv.add(m); piv.userData.base = -0.3 + i * 0.25; plumes.push(piv);
    }
    aile.scale.set(s * 1.35, 1.35, 1.35); ailes.push({ aile, plumes, s });
  }
  const halo = new THREE.Group(); halo.position.set(0, 0.95, -0.05); tete.add(halo);
  halo.add(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 8, 40), new THREE.MeshBasicMaterial({ color: '#ffc23a', toneMapped: false })));
  halo.add(new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.012, 6, 40), new THREE.MeshBasicMaterial({ color: '#5ad8ff', opacity: 0.8, ...ADD })));
  for (let i = 0; i < 6; i++) { const e = new THREE.Mesh(new THREE.OctahedronGeometry(0.05), new THREE.MeshBasicMaterial({ color: AURORE[i % 5], ...ADD })); e.position.set(Math.cos(i * 1.047) * 0.44, 0, Math.sin(i * 1.047) * 0.44); halo.add(e); }
  halo.rotation.x = Math.PI / 2 - 0.25;
  const groupe = { ailes, halo, battement: 0, deploie: 0 };
  groupe.visible = (v) => { ailes.forEach((a) => (a.aile.visible = v)); halo.visible = v; };
  groupe.visible(false);
  return groupe;
}

// Animation des ailes, appelée par animerNilo. mode : repos, saut, plane, comete...
export function animerAiles(g, mode, t, dt, lacet = 0) {
  if (!g.halo.visible) return;
  g.battement = Math.max(0, g.battement - dt * 3);
  const cible = mode === 'comete' ? 1 : mode === 'charge' ? 0.7 : 0;
  g.deploie += (cible - g.deploie) * (1 - Math.exp(-dt * 10));
  const bat = Math.sin(t * (mode === 'repos' ? 2.2 : 7)) * (mode === 'repos' ? 0.12 : 0.28) + g.battement * Math.sin(t * 30) * 0.6;
  for (const { aile, plumes, s } of g.ailes) {
    // Les ailes restent face à la caméra, quel que soit le sens de Nilo.
    aile.rotation.y = -lacet + s * (0.25 + bat * 0.35 - g.deploie * 0.2);
    aile.rotation.z = s * (0.35 + bat * 0.45 + g.deploie * 0.35);
    plumes.forEach((p, i) => {
      p.rotation.z = p.userData.base * (1 + g.deploie * 0.35) + Math.sin(t * 5 + i * 0.7) * 0.05;
      p.children[0].scale.setScalar(1 + g.deploie * 0.25 + Math.sin(t * 9 + i) * 0.03);
    });
  }
  g.halo.rotation.z += dt * (mode === 'comete' ? 14 : 1.5);
  g.halo.position.y = 0.95 + Math.sin(t * 2.5) * 0.04;
}

// Objet à ramasser : graine-comète en orbite d'anneaux et d'étoiles.
export function creerObjetComete() {
  const g = new THREE.Group();
  const coeur = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 2), new THREE.MeshStandardMaterial({ color: '#fff2c0', emissive: '#ffb84a', emissiveIntensity: 2.2, roughness: 0.2 }));
  coeur.position.y = 0.42; g.add(coeur);
  const lueur = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), new THREE.MeshBasicMaterial({ color: '#ff8a3a', opacity: 0.35, ...ADD }));
  lueur.position.y = 0.42; g.add(lueur);
  const anneaux = [];
  for (let i = 0; i < 2; i++) {
    const a = new THREE.Mesh(new THREE.TorusGeometry(0.42 + i * 0.1, 0.02, 6, 32), new THREE.MeshBasicMaterial({ color: i ? '#5ad8ff' : '#ff4fa0', ...ADD }));
    a.position.y = 0.42; a.rotation.x = 1.2 + i * 0.6; g.add(a); anneaux.push(a);
  }
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(geoPlume(0.5, 0.15, '#fff2c0', '#ff8a3a'), new THREE.MeshBasicMaterial({ vertexColors: true, ...ADD }));
    p.position.set(s * 0.18, 0.45, 0); p.rotation.z = -s * 1.1; p.scale.x = s; g.add(p);
  }
  g.userData.anim = (t) => { anneaux[0].rotation.z = t * 3; anneaux[1].rotation.y = t * 2.2; lueur.scale.setScalar(1 + Math.sin(t * 6) * 0.15); coeur.rotation.y = t * 2; };
  return g;
}

// =====================================================================
// Effets du pouvoir dans le niveau : traînée, aura, lumière, charge, supernova.
// =====================================================================
const N = 46;
export class CometeFX {
  constructor(niv) {
    this.niv = niv; this.actif = false; this.hist = []; this.t = 0; this.ondes = [];
    // Traînée d'aurore (ruban dont les sommets suivent Nilo).
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(N * 2 * 3); this.cols = new Float32Array(N * 2 * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.cols, 3));
    const idx = []; for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx);
    this.ruban = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, ...ADD }));
    this.ruban.frustumCulled = false; niv.scene.add(this.ruban);
    // Aura de la comète et lumière qui éclaire le décor.
    this.aura = new THREE.Group(); niv.scene.add(this.aura);
    this.boule = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffb84a', opacity: 0.22, ...ADD }));
    this.coeur = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 14), new THREE.MeshBasicMaterial({ color: '#ffcf7a', opacity: 0.35, ...ADD }));
    this.aura.add(this.boule, this.coeur);
    this.anneauxCharge = [];
    for (let i = 0; i < 3; i++) { const a = new THREE.Mesh(new THREE.TorusGeometry(1, 0.04, 6, 40), new THREE.MeshBasicMaterial({ color: AURORE[i * 2], ...ADD })); this.aura.add(a); this.anneauxCharge.push(a); }
    this.aura.visible = false;
    this.lumiere = new THREE.PointLight('#ffb84a', 0, 14, 1.5); niv.scene.add(this.lumiere);
    this.etincelles = [];
  }

  // mode : null (simple traînée), 'charge', 'comete'
  update(dt, j, mode, dirX = 1, dirY = 0) {
    this.t += dt;
    const vis = this.actif;
    this.ruban.visible = vis;
    if (!vis) { this.aura.visible = false; this.lumiere.intensity = 0; this.majOndes(dt); return; }
    const cx = j.x, cy = j.y + j.h * 0.55;
    // Historique de positions pour la traînée.
    this.hist.unshift([cx, cy]); if (this.hist.length > N) this.hist.length = N;
    while (this.hist.length < N) this.hist.push([cx, cy]);
    const fort = mode === 'comete' ? 1 : 0.35;
    const p = this.pos, c = this.cols, tmp = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const [x, y] = this.hist[i], [x2, y2] = this.hist[Math.min(N - 1, i + 1)];
      let nx = -(y2 - y), ny = x2 - x; const l = Math.hypot(nx, ny);
      if (l < 1e-4) { nx = 0; ny = 1; } else { nx /= l; ny /= l; }
      const k = i / (N - 1), w = (mode === 'comete' ? 0.75 : 0.28) * (1 - k) * (0.85 + Math.sin(this.t * 20 - i * 0.6) * 0.15);
      p.set([x + nx * w, y + ny * w, -0.05, x - nx * w, y - ny * w, -0.05], i * 6);
      const ci = Math.min(AURORE.length - 1.001, k * AURORE.length), a = Math.floor(ci);
      tmp.set(AURORE[a]).lerp(col(AURORE[Math.min(AURORE.length - 1, a + 1)]), ci - a).multiplyScalar((1 - k) * fort * 1.6);
      if (i < 3) tmp.lerp(col('#ffffff'), 0.6 * fort);
      c.set([tmp.r, tmp.g, tmp.b, tmp.r, tmp.g, tmp.b], i * 6);
    }
    this.ruban.geometry.attributes.position.needsUpdate = true;
    this.ruban.geometry.attributes.color.needsUpdate = true;
    // Aura et lumière
    this.aura.visible = mode === 'charge' || mode === 'comete';
    this.aura.position.set(cx, cy, 0);
    const pul = 1 + Math.sin(this.t * 30) * 0.08;
    if (mode === 'charge') {
      const k = Math.min(1, j.cometeT / 0.32);
      this.boule.scale.setScalar((0.4 + k * 0.8) * pul); this.coeur.scale.setScalar(0.3 + k * 0.6);
      this.boule.material.color.set(AURORE[Math.floor(this.t * 12) % 5]);
      this.anneauxCharge.forEach((a, i) => { a.visible = true; a.scale.setScalar(Math.max(0.3, 3.2 - k * 2.6 - i * 0.3)); a.rotation.set(this.t * (3 + i), this.t * (2 - i), 0); });
      for (let i = 0; i < 3; i++) { const an = R(0, 6.28), d = R(2.5, 4); this.niv.particule(cx + Math.cos(an) * d, cy + Math.sin(an) * d, R(-0.5, 0.5), -Math.cos(an) * d * 4, -Math.sin(an) * d * 4, AURORE[Math.floor(R(0, 5))], 0.25, 0.6, 0, 3); }
      this.lumiere.intensity = 8 + k * 25;
    } else if (mode === 'comete') {
      this.boule.scale.set(1.25 * pul, 1.05 * pul, 1.05 * pul); this.coeur.scale.setScalar(0.75 * pul);
      this.boule.material.color.set('#ff9a3a');
      this.aura.rotation.z = Math.atan2(dirY, dirX);
      this.anneauxCharge.forEach((a, i) => { a.visible = true; a.scale.setScalar(1 + ((this.t * 4 + i / 3) % 1) * 1.2); a.rotation.set(0, Math.PI / 2, 0); a.material.opacity = 1 - ((this.t * 4 + i / 3) % 1); });
      for (let i = 0; i < 4; i++) this.niv.particule(cx - dirX * 0.6 + R(-0.4, 0.4), cy - dirY * 0.6 + R(-0.4, 0.4), R(-0.6, 0.6), -dirX * R(4, 10) + R(-2, 2), -dirY * R(4, 10) + R(-2, 2), AURORE[Math.floor(R(0, 5))], 0.5, R(0.6, 1.2), 0, 3);
      this.lumiere.intensity = 40;
    } else {
      this.lumiere.intensity = 3 + Math.sin(this.t * 3) * 1;
      if (Math.random() < dt * 14) this.niv.particule(cx + R(-0.5, 0.5), cy + R(-0.4, 0.6), -0.3, R(-0.5, 0.5), R(0.2, 1.2), AURORE[Math.floor(R(0, 5))], 0.7, 0.45, -0.5, 3);
    }
    this.lumiere.position.set(cx, cy, 1.2);
    this.majOndes(dt);
  }

  // Grosse explosion de lumière : anneaux, flash, rayons, éclats.
  supernova(x, y) {
    const sc = this.niv.scene, ondes = this.ondes;
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 64), new THREE.MeshBasicMaterial({ color: ['#ffb02a', '#ff3f8f', '#2fc4ff'][i], transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      m.position.set(x, y, 0.2); sc.add(m); ondes.push({ m, t: -i * 0.08, vie: 0.75, max: 8 + i * 1.5, type: 'anneau' });
    }
    const flash = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: '#ff9a4a', ...ADD }));
    flash.position.set(x, y, 0); sc.add(flash); ondes.push({ m: flash, t: 0, vie: 0.35, max: 2.6, type: 'flash' });
    for (let i = 0; i < 14; i++) {
      const r = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 1), new THREE.MeshBasicMaterial({ color: AURORE[i % 5], ...ADD }));
      r.geometry.translate(0, 0.5, 0); r.position.set(x, y, 0.1); r.rotation.z = i / 14 * Math.PI * 2 + R(-0.1, 0.1); sc.add(r);
      ondes.push({ m: r, t: 0, vie: 0.6, max: R(6, 10), type: 'rayon' });
    }
    for (let i = 0; i < 46; i++) { const a = R(0, 6.28), v = R(5, 16); this.niv.particule(x, y, R(-1, 1), Math.cos(a) * v, Math.sin(a) * v, AURORE[i % 5], R(0.5, 1), R(0.8, 1.6), 4, 3); }
    this.lumFlash = 1;
  }

  majOndes(dt) {
    for (const o of this.ondes) {
      o.t += dt; const k = Math.max(0, o.t / o.vie); if (o.t < 0) { o.m.visible = false; continue; } o.m.visible = true;
      const e = 1 - Math.pow(1 - Math.min(1, k), 3);
      if (o.type === 'anneau') { o.m.scale.setScalar(0.3 + e * o.max); o.m.material.opacity = 1 - k; }
      if (o.type === 'flash') { o.m.scale.setScalar(0.5 + e * o.max); o.m.material.opacity = (1 - k) * 0.5; }
      if (o.type === 'rayon') { o.m.scale.set(1 - k * 0.6, 0.2 + e * o.max, 1); o.m.material.opacity = 1 - k; }
      if (k >= 1) { this.niv.scene.remove(o.m); o.m.geometry.dispose(); o.fini = true; }
    }
    this.ondes = this.ondes.filter((o) => !o.fini);
    if (this.lumFlash > 0) { this.lumFlash = Math.max(0, this.lumFlash - dt * 2.5); this.lumiere.intensity = Math.max(this.lumiere.intensity, this.lumFlash * 140); }
  }
}
