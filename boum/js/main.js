// Boum Arena — démarrage, menus, rendu du match (la logique vit dans sim.js).
import * as THREE from '../vendor/three.module.js';
import { P, toon, OUTLINE, SPHERE, outline, GRAD } from './toon.js';
import { HEROES, HERO_IDS, buildHero } from './heroes.js';
import { buildArena } from './map.js';
import { createMatch } from './sim.js';
import { createFx } from './fx.js';
import { createInput } from './input.js';
import { initAudio, sfx, setAudio, audioSettings, setIntensity } from './audio.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const AUTO = params.has('auto'); // test : le joueur est piloté par un bot

// ---------- Sauvegarde (facultative) ----------
const save = { trophies: 0, hero: 'fleche', music: true, sfx: true };
try { Object.assign(save, JSON.parse(localStorage.getItem('boum-arena') || '{}')); } catch (_) {}
if (!HEROES[save.hero]) save.hero = 'fleche';
const persist = () => { try { localStorage.setItem('boum-arena', JSON.stringify(save)); } catch (_) {} };
setAudio('music', save.music); setAudio('sfx', save.sfx);

// ---------- Rendu ----------
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const mobile = matchMedia('(pointer: coarse)').matches;
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.75 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

function gradientTex(stops) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d'), lg = g.createLinearGradient(0, 0, 0, 256);
  stops.forEach(([o, col]) => lg.addColorStop(o, col));
  g.fillStyle = lg; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function raysTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.translate(256, 256);
  for (let i = 0; i < 16; i++) {
    g.rotate((Math.PI * 2) / 16);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(-40, -256); g.lineTo(40, -256); g.closePath();
    g.fillStyle = 'rgba(255,255,255,0.13)'; g.fill();
  }
  const rg = g.createRadialGradient(0, 0, 0, 0, 0, 256);
  rg.addColorStop(0, 'rgba(255,255,255,0.35)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg; g.fillRect(-256, -256, 512, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function addLights(scene, intensity = 2.2) {
  scene.add(new THREE.HemisphereLight(0xd6ecff, 0x6e8f4a, 1.15));
  const sun = new THREE.DirectionalLight(0xfff1d6, intensity);
  sun.castShadow = true;
  sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02;
  const sc = sun.shadow.camera; sc.left = sc.bottom = -15; sc.right = sc.top = 15; sc.near = 1; sc.far = 50;
  scene.add(sun, sun.target);
  return sun;
}

// ---------- Scène du menu ----------
const lobby = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(36, 1, 0.1, 100), hero: null, heroId: null, jump: 0, t: 0 };
lobby.scene.background = gradientTex([[0, '#1f6fe0'], [0.55, '#4fb3ff'], [1, '#9fdcff']]);
{
  const sun = addLights(lobby.scene, 2.4);
  sun.position.set(-3, 6, 5); sun.target.position.set(0, 0.5, 0);
  const sc = sun.shadow.camera; sc.left = sc.bottom = -4; sc.right = sc.top = 4; sc.updateProjectionMatrix();
  const rays = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshBasicMaterial({ map: raysTex(), transparent: true, depthWrite: false }));
  rays.position.set(0, 1.2, -4); lobby.rays = rays; lobby.scene.add(rays);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 0.4, 40), [toon(0x2b6fd6), toon(P.gold), toon(0x2b6fd6)]);
  ped.position.y = 0.2; ped.receiveShadow = ped.castShadow = true; outline(ped, 0.05);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.06, 8, 48), toon(0xffe58a)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.4;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(6, 48), new THREE.MeshToonMaterial({ color: 0x3f8fe8, gradientMap: GRAD }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  lobby.scene.add(ped, rim, floor);
}
function setLobbyHero(id) {
  if (lobby.heroId === id) return;
  if (lobby.hero) lobby.scene.remove(lobby.hero.root);
  lobby.hero = buildHero(id, P.gold);
  lobby.hero.ring.visible = false;
  lobby.hero.root.position.y = 0.4;
  lobby.hero.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  lobby.scene.add(lobby.hero.root);
  lobby.heroId = id; lobby.jump = 1;
  $('lobby-hero-name').textContent = HEROES[id].name;
  $('lobby-hero-role').textContent = HEROES[id].role;
  $('lobby-avatar').style.background = `linear-gradient(${HEROES[id].color}, ${HEROES[id].accent})`;
}

// ---------- Écrans ----------
let state = 'lobby';
const screens = ['lobby', 'select', 'hud', 'pause', 'settings', 'end'];
function show(...ids) { for (const s of screens) $(s).hidden = !ids.includes(s); }
const fadeEl = $('fade');
let fading = false;
function fade(fn) {
  if (fading) return;
  fading = true; fadeEl.classList.add('on');
  setTimeout(() => { try { fn(); } finally { fadeEl.classList.remove('on'); setTimeout(() => { fading = false; }, 300); } }, 300);
}
function updateTrophies() { $('trophies').textContent = save.trophies; }

function buildCards() {
  const cards = $('cards'); cards.innerHTML = '';
  for (const id of HERO_IDS) {
    const H = HEROES[id];
    const el = document.createElement('button');
    el.className = 'card' + (id === save.hero ? ' sel' : '');
    el.style.setProperty('--c1', H.color); el.style.setProperty('--c2', H.accent);
    el.innerHTML = `<div class="ol cn"></div><div class="ol cr"></div><div class="cd"></div>` +
      [['Vie', H.stats.vie], ['Dégâts', H.stats.degats], ['Portée', H.stats.portee]].map(([k, v]) =>
        `<div class="stat"><span class="ol">${k}</span><span class="bar"><i style="width:${v * 20}%"></i></span></div>`).join('');
    el.querySelector('.cn').textContent = H.name;
    el.querySelector('.cr').textContent = H.role + ' · Super : ' + H.super.name;
    el.querySelector('.cd').textContent = H.desc;
    el.addEventListener('click', () => {
      sfx.select(); save.hero = id; persist(); setLobbyHero(id);
      cards.querySelectorAll('.card').forEach((c) => c.classList.toggle('sel', c === el));
    });
    cards.appendChild(el);
  }
}

function toggleLabel(btn, label, on) { btn.classList.toggle('off', !on); btn.querySelector('span').textContent = `${label} : ${on ? 'oui' : 'non'}`; }
function refreshToggles() {
  const s = audioSettings();
  for (const id of ['tg-music', 'tg-music2']) toggleLabel($(id), 'Musique', s.music);
  for (const id of ['tg-sfx', 'tg-sfx2']) toggleLabel($(id), 'Sons', s.sfx);
}
function bindToggle(id, key) {
  $(id).addEventListener('click', () => { initAudio(); const on = !audioSettings()[key]; setAudio(key, on); save[key] = on; persist(); refreshToggles(); sfx.click(); });
}
['tg-music', 'tg-music2'].forEach((i) => bindToggle(i, 'music'));
['tg-sfx', 'tg-sfx2'].forEach((i) => bindToggle(i, 'sfx'));

$('btn-play').addEventListener('click', () => { sfx.click(); fade(startMatch); });
$('btn-heroes').addEventListener('click', () => { sfx.click(); state = 'select'; buildCards(); show('select'); });
$('btn-back').addEventListener('click', () => { sfx.click(); state = 'lobby'; show('lobby'); });
$('btn-settings').addEventListener('click', () => { sfx.click(); refreshToggles(); show('lobby', 'settings'); });
$('btn-close-settings').addEventListener('click', () => { sfx.click(); show('lobby'); });
$('btn-pause').addEventListener('click', () => { sfx.click(); pause(true); });
$('btn-resume').addEventListener('click', () => { sfx.click(); pause(false); });
$('btn-quit').addEventListener('click', () => { sfx.click(); fade(toLobby); });
$('btn-again').addEventListener('click', () => { sfx.click(); fade(startMatch); });
$('btn-lobby').addEventListener('click', () => { sfx.click(); fade(toLobby); });
const unlock = () => initAudio();
window.addEventListener('pointerdown', unlock, { capture: true });
window.addEventListener('keydown', unlock, { capture: true });
canvas.addEventListener('pointerdown', () => { if (state === 'lobby' || state === 'select') { lobby.jump = 1; sfx.select(); } });

// ---------- Match ----------
let M = null; // { sim, scene, camera, sun, arena, views, projViews, fx, ... }
let paused = false;
const input = createInput({ zone: $('zone'), joyL: $('joyL'), joyA: $('joyA'), joySuper: $('joySuper'), onFire });

function pickTeams() {
  const others = HERO_IDS.filter((h) => h !== save.hero);
  const shuffled = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
  const allies = shuffled(others);
  return [[save.hero, allies[0], allies[1]], shuffled(HERO_IDS.slice())];
}

function disposeScene(scene) {
  scene.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of ms) { if (m.map) m.map.dispose(); m.dispose(); }
  });
}

function startMatch() {
  if (M) endMatchCleanup();
  const sim = createMatch({ teams: pickTeams(), ai: true, seed: (Math.random() * 1e9) | 0, player: !AUTO, playerName: 'Toi' });
  if (AUTO) sim.brawlers[0].name = 'Toi';
  const scene = new THREE.Scene();
  scene.background = gradientTex([[0, '#4fb3ff'], [1, '#c4ebff']]);
  scene.fog = new THREE.Fog(0xc4ebff, 26, 48);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 120);
  const sun = addLights(scene);
  const arena = buildArena(scene, sim.level);
  const fx = createFx(scene, $('floats'));
  const views = sim.brawlers.map((b) => makeView(b, scene));
  const aim = makeAimIndicator(scene);
  M = { sim, scene, camera, sun, arena, fx, views, aim, proj: new Map(), pools: {}, camPos: new THREE.Vector3(), shake: 0, hitStop: 0,
    countdown: 3, endT: 0, endShown: false, feed: [], hintT: 7, lastBeep: null, player: sim.brawlers[0], timeScale: 1 };
  const p = M.player;
  M.camPos.set(p.x, 0, p.z - 1);
  resize();
  input.reset(); input.enabled = false; paused = false;
  state = 'match';
  show('hud');
  $('hint').style.opacity = '1';
  $('feed').innerHTML = '';
  buildPips();
  setIntensity(1);
}

function endMatchCleanup() {
  if (!M) return;
  for (const v of M.views) v.plate.remove();
  M.fx.clear();
  $('floats').innerHTML = '';
  disposeScene(M.scene);
  M = null;
}

function toLobby() {
  endMatchCleanup();
  state = 'lobby'; paused = false; input.enabled = false;
  setIntensity(0);
  updateTrophies();
  show('lobby');
}

function pause(on) {
  if (state !== 'match' || !M) return;
  paused = on;
  if (on) { input.reset(); refreshToggles(); show('hud', 'pause'); } else show('hud');
}
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'match' && M && !M.sim.ended) pause(true); });

// ----- Vues des combattants -----
function makeView(b, scene) {
  const teamColor = b.team === 0 ? (b.isPlayer || (AUTO && b.id === 0) ? P.gold : P.blue) : P.red;
  const model = buildHero(b.heroId, teamColor);
  scene.add(model.root);
  const bubble = new THREE.Mesh(SPHERE, new THREE.MeshBasicMaterial({ color: b.team === 0 ? 0x8cc8ff : 0xff9aa4, transparent: true, opacity: 0.3, depthWrite: false }));
  bubble.scale.setScalar(0.95); bubble.position.y = 0.7; model.root.add(bubble);
  const me = b.id === 0;
  const plate = document.createElement('div');
  plate.className = 'plate ' + (me ? 'me' : b.team === 0 ? 'ally' : 'enemy');
  plate.innerHTML = `<div class="pn ol"></div><div class="hb"><em></em><i></i><span class="hv ol"></span></div>` +
    (me ? '<div class="am"><span><i></i></span><span><i></i></span><span><i></i></span></div><div class="sr" hidden></div>' : '');
  plate.querySelector('.pn').textContent = b.name;
  plate.querySelector('.pn').style.color = me ? '#ffd23f' : b.team === 0 ? '#8cc8ff' : '#ff9aa4';
  $('plates').appendChild(plate);
  return {
    b, model, bubble, plate, hbI: plate.querySelector('.hb i'), hbE: plate.querySelector('.hb em'), hv: plate.querySelector('.hv'),
    am: [...plate.querySelectorAll('.am i')], sr: plate.querySelector('.sr'),
    face: b.face, walk: 0, kick: 0, flash: 0, lastHp: -1, lastPct: -1, deadShown: false,
  };
}

const tmpV = new THREE.Vector3();
function updateViews(dt, time) {
  const { sim, camera, views } = M;
  const Wp = innerWidth, Hp = innerHeight;
  for (const v of views) {
    const b = v.b, root = v.model.root, body = v.model.body;
    const visible = !b.dead && sim.visibleTo(0, b);
    root.visible = visible;
    v.plate.hidden = !visible;
    if (!visible) continue;
    root.position.set(b.x, 0, b.z);
    let da = b.face - v.face; da = Math.atan2(Math.sin(da), Math.cos(da));
    v.face += da * Math.min(1, dt * 16);
    root.rotation.y = v.face;
    const sp = Math.hypot(b.vx, b.vz);
    const moving = sp > 0.3;
    v.walk += dt * (moving ? 11 : 0);
    const S = b.H.scale;
    v.kick = Math.max(0, v.kick - dt * 6);
    const breathe = Math.sin(time * 2.6 + b.id) * 0.025;
    const hop = moving ? Math.abs(Math.sin(v.walk)) * 0.13 : 0;
    body.position.y = hop;
    body.rotation.x = (b.dash ? 0.45 : moving ? 0.14 : 0) - v.kick * 0.15;
    body.rotation.z = moving ? Math.sin(v.walk) * 0.06 : 0;
    const sq = moving && Math.abs(Math.sin(v.walk)) < 0.25 ? 0.06 : 0;
    body.scale.set(S * (1 + v.kick * 0.1 + sq), S * (1 + breathe - v.kick * 0.12 - sq), S * (1 + v.kick * 0.1 + sq));
    if (v.model.spark) v.model.spark.scale.setScalar(0.06 + Math.random() * 0.04);
    v.flash = Math.max(0, v.flash - dt * 7);
    const f = v.flash;
    for (const m of v.model.mats) m.emissive.setRGB(f, f, f);
    v.bubble.visible = b.invuln > 0;
    if (b.invuln > 0) v.bubble.material.opacity = 0.22 + Math.sin(time * 12) * 0.08;
    v.model.ring.material.opacity = b.inBush ? 0.5 : 0.9;

    // plaque
    tmpV.set(b.x, 1.55 * S + 0.25, b.z).project(camera);
    const sx = (tmpV.x * 0.5 + 0.5) * Wp, sy = (-tmpV.y * 0.5 + 0.5) * Hp;
    v.plate.style.transform = `translate(${sx.toFixed(1)}px,${(sy - 34).toFixed(1)}px)`;
    const hp = Math.ceil(b.hp);
    if (hp !== v.lastHp) {
      const pct = Math.max(0, (b.hp / b.maxHp) * 100).toFixed(1);
      v.hbI.style.width = pct + '%'; v.hbE.style.width = pct + '%';
      v.hv.textContent = hp; v.lastHp = hp;
    }
    if (v.am.length) {
      for (let i = 0; i < 3; i++) v.am[i].style.width = (Math.max(0, Math.min(1, b.ammo - i)) * 100).toFixed(0) + '%';
      v.sr.hidden = b.superC < 1;
    }
  }
}

// ----- Projectiles -----
const GEO = {
  pellet: new THREE.SphereGeometry(0.13, 10, 8),
  bolt: new THREE.CylinderGeometry(0.06, 0.06, 0.8, 8).rotateX(Math.PI / 2),
  pierce: new THREE.CylinderGeometry(0.17, 0.17, 1.7, 10).rotateX(Math.PI / 2),
  bomb: new THREE.SphereGeometry(0.22, 14, 10),
  shadow: new THREE.CircleGeometry(0.25, 20).rotateX(-Math.PI / 2),
  target: new THREE.RingGeometry(0.9, 1, 40).rotateX(-Math.PI / 2),
  targetFill: new THREE.CircleGeometry(0.9, 40).rotateX(-Math.PI / 2),
};
function makeProj(type, p) {
  const g = new THREE.Group();
  if (type === 'pellet') {
    const m = new THREE.Mesh(GEO.pellet, new THREE.MeshBasicMaterial({ color: 0xffc64a })); outline(m, 0.025); g.add(m);
  } else if (type === 'bolt') {
    const m = new THREE.Mesh(GEO.bolt, new THREE.MeshBasicMaterial({ color: 0x9ff7ff })); outline(m, 0.03); g.add(m);
  } else if (type === 'pierce') {
    const m = new THREE.Mesh(GEO.pierce, new THREE.MeshBasicMaterial({ color: 0x7ff3ff })); outline(m, 0.04); g.add(m);
    const core = new THREE.Mesh(GEO.bolt, new THREE.MeshBasicMaterial({ color: 0xffffff })); core.scale.set(1.5, 1.5, 1.8); g.add(core);
  } else {
    const big = type === 'bigbomb';
    const m = new THREE.Mesh(GEO.bomb, toon(big ? 0xff5a3a : 0x2b3a67)); m.castShadow = true; outline(m, 0.035); g.add(m);
    const sp = new THREE.Mesh(SPHERE, new THREE.MeshBasicMaterial({ color: P.gold })); sp.scale.setScalar(0.07); sp.position.set(0.08, 0.24, 0); g.add(sp);
    g.userData.spark = sp;
    if (big) g.scale.setScalar(1.7);
    const col = p.team === 0 ? 0x8cc8ff : 0xff5a6a;
    const tgt = new THREE.Group();
    tgt.add(new THREE.Mesh(GEO.target, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, depthWrite: false })));
    tgt.add(new THREE.Mesh(GEO.targetFill, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.22, depthWrite: false })));
    g.userData.target = tgt;
  }
  return g;
}
function syncProjectiles(time) {
  const { sim, scene, proj } = M;
  const seen = new Set();
  for (const p of sim.projectiles) {
    seen.add(p.id);
    let v = proj.get(p.id);
    if (!v) {
      v = makeProj(p.type, p); scene.add(v); proj.set(p.id, v);
      if (v.userData.target) { v.userData.target.position.set(p.tx, 0.04, p.tz); v.userData.target.scale.setScalar(p.radius); scene.add(v.userData.target); }
    }
    v.position.set(p.x, p.y, p.z);
    v.rotation.y = Math.atan2(p.dx, p.dz);
    if (v.userData.spark) { v.rotation.x = time * 8; v.userData.spark.scale.setScalar(0.05 + Math.random() * 0.05); }
    if (p.type === 'pellet' || p.type === 'bolt' || p.type === 'pierce') {
      if (Math.random() < 0.6) M.fx.emit(p.x, p.y, p.z, { count: 1, color: p.type === 'pellet' ? 0xffe08a : 0xbffcff, size: p.type === 'pierce' ? 0.35 : 0.16, life: 0.25, speed: 0.2, vy: 0.1, gravity: 0 });
    }
  }
  for (const [id, v] of proj) {
    if (seen.has(id)) continue;
    scene.remove(v);
    if (v.userData.target) scene.remove(v.userData.target);
    v.traverse((o) => { if (o.material && o.material !== OUTLINE && !o.material.gradientMap) o.material.dispose(); });
    proj.delete(id);
  }
}

// ----- Indicateur de visée -----
function makeAimIndicator(scene) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false });
  const rect = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), mat);
  const wedge = new THREE.Mesh(new THREE.CircleGeometry(1, 32, -Math.PI / 2 - 0.3, 0.6).rotateX(-Math.PI / 2), mat);
  const circle = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), mat);
  const dots = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), mat);
  g.add(rect, wedge, circle, dots);
  g.position.y = 0.05; g.visible = false; g.renderOrder = 5;
  scene.add(g);
  return { g, mat, rect, wedge, circle, dots };
}
const ray = new THREE.Raycaster(), groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ndc = new THREE.Vector2(), hitP = new THREE.Vector3();
function mouseGround() {
  if (!M || !input.mouse.has) return null;
  ndc.set((input.mouse.x / innerWidth) * 2 - 1, -(input.mouse.y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, M.camera);
  return ray.ray.intersectPlane(groundPlane, hitP) ? hitP : null;
}
function updateAim() {
  const A = M.aim, b = M.player;
  let show = false, kind = 'attack', dx = 0, dz = 0, mag = 1;
  if (input.enabled && !b.dead && !AUTO) {
    if (input.aim.active) { show = true; kind = input.aim.kind; dx = input.aim.x; dz = input.aim.z; mag = input.aim.mag; }
    else if (input.desktop && input.mouse.has) {
      const p = mouseGround();
      if (p) { show = true; dx = p.x - b.x; dz = p.z - b.z; const l = Math.hypot(dx, dz) || 1; mag = Math.min(1, l / b.H.range); dx /= l; dz /= l; }
    }
  }
  if (kind === 'super' && b.superC < 1) show = false;
  A.g.visible = show;
  if (!show) return;
  const spec = kind === 'super' ? b.H.super : b.H.attack;
  const range = kind === 'super' ? spec.range : b.H.range;
  A.mat.color.set(kind === 'super' ? P.gold : 0xffffff);
  A.mat.opacity = input.aim.active ? 0.42 : 0.22;
  A.g.position.set(b.x, 0.05, b.z);
  A.g.rotation.y = Math.atan2(dx, dz);
  A.rect.visible = A.wedge.visible = A.circle.visible = A.dots.visible = false;
  if (spec.type === 'spread') { A.wedge.visible = true; A.wedge.scale.setScalar(range); }
  else if (spec.type === 'lob' || spec.type === 'bigbomb') {
    const d = Math.max(0.8, range * mag);
    A.circle.visible = true; A.circle.scale.setScalar(spec.radius); A.circle.position.set(0, 0, d);
    A.dots.visible = true; A.dots.scale.set(0.12, 1, d);
  } else { A.rect.visible = true; A.rect.scale.set(spec.type === 'pierce' ? 0.7 : spec.type === 'charge' ? 1 : 0.35, 1, range); }
}

function onFire(kind, vec, source) {
  if (state !== 'match' || !M || paused || !input.enabled || AUTO) return;
  const b = M.player;
  if (b.dead) return;
  let dx = 0, dz = 0;
  if (source === 'mouse') {
    const p = mouseGround();
    if (p) { dx = p.x - b.x; dz = p.z - b.z; if (Math.hypot(dx, dz) < 0.25) dx = dz = 0; }
  } else if (vec) {
    const len = Math.hypot(vec.x, vec.z);
    if (len > 1e-3) {
      const range = kind === 'super' ? b.H.super.range : b.H.range;
      const d = range * Math.max(0.12, len);
      dx = (vec.x / len) * d; dz = (vec.z / len) * d;
    }
  }
  const ok = M.sim.fire(b, dx, dz, kind);
  if (!ok && kind === 'attack' && b.ammo < 1) { sfx.click(); M.fx.text(b.x, 1.6, b.z, 'Recharge…', 'hurt'); }
}

// ----- Événements de la simulation -> effets, sons, interface -----
const heroColor = (b) => new THREE.Color(HEROES[b.heroId].color).getHex();
function near(x, z) { const p = M.player; return Math.max(0.15, 1 - Math.hypot(p.x - x, p.z - z) / 16); }
function addShake(a) { M.shake = Math.min(0.6, M.shake + a); }
function feed(killer, victim) {
  const el = document.createElement('div');
  const kt = killer ? (killer.team === 0 ? 'b' : 'r') : '';
  el.innerHTML = `<span class="ol ${kt}"></span> <span class="ol">K.O.</span> <span class="ol ${victim.team === 0 ? 'b' : 'r'}"></span>`;
  const [a, , c] = el.querySelectorAll('span');
  a.textContent = killer ? killer.name : '';
  c.textContent = victim.name;
  const f = $('feed'); f.prepend(el);
  while (f.children.length > 4) f.lastChild.remove();
  setTimeout(() => el.remove(), 3800);
}
function handleEvents() {
  const { sim, fx, views, player } = M;
  for (const e of sim.drain()) {
    switch (e.type) {
      case 'shot': {
        const v = views[e.b.id];
        v.kick = 1;
        const vis = sim.visibleTo(0, e.b);
        if (vis) {
          v.model.root.updateMatrixWorld(true);
          v.model.muzzle.getWorldPosition(tmpV);
          fx.emit(tmpV.x, tmpV.y, tmpV.z, { count: e.shot === 'charge' ? 4 : 7, color: [0xffffff, P.gold, 0xff9a3a], size: 0.22, life: 0.25, speed: 2.5, vy: 1, gravity: 0 });
          if (e.shot === 'charge') fx.ring(e.b.x, e.b.z, 1.4, 0xffffff);
        }
        if (e.b === player || vis) sfx.shot(e.shot, e.b === player ? 1 : near(e.x, e.z) * 0.7);
        break;
      }
      case 'hit': {
        const tv = views[e.target.id];
        tv.flash = 1;
        const mine = e.src === player, hurt = e.target === player;
        if (sim.visibleTo(0, e.target) || hurt) {
          fx.text(e.target.x, 1.4 * e.target.H.scale, e.target.z, String(Math.round(e.dmg)), hurt ? 'hurt' : mine ? 'mine' : '');
          fx.emit(e.target.x, 0.7, e.target.z, { count: 6, color: [0xffffff, heroColor(e.target)], size: 0.2, life: 0.35, speed: 3, vy: 2 });
        }
        if (mine) sfx.hit(true);
        else if (hurt) { sfx.hurt(); addShake(0.12); }
        else if (near(e.x, e.z) > 0.6) sfx.hit(false);
        break;
      }
      case 'ko': {
        const mine = e.killer === player, me = e.victim === player;
        fx.emit(e.x, 0.7, e.z, { count: 26, color: [heroColor(e.victim), P.gold, 0xffffff], size: 0.32, life: 0.8, speed: 5, vy: 4, gravity: 9 });
        fx.emit(e.x, 0.3, e.z, { count: 10, color: 0xe8eef8, size: 0.55, life: 0.6, speed: 1.5, vy: 0.6, gravity: 0, drag: 3 });
        fx.ring(e.x, e.z, 2.2, e.victim.team === 0 ? P.blue : P.red, 0.5);
        sfx.ko(e.killer && e.killer.team === 0);
        if (mine) { fx.text(e.x, 2, e.z, 'K.O. !', 'big'); M.hitStop = 0.09; addShake(0.25); }
        if (me) addShake(0.35);
        feed(e.killer, e.victim);
        break;
      }
      case 'boom': {
        const n = near(e.x, e.z);
        fx.emit(e.x, 0.3, e.z, { count: e.big ? 40 : 22, color: [0xffd23f, 0xff8a2f, 0xff5a3a, 0xfff3c0], size: e.big ? 0.5 : 0.38, life: 0.55, speed: e.r * 4, vy: 3, gravity: 5, spread: e.r * 0.5 });
        fx.emit(e.x, 0.3, e.z, { count: e.big ? 16 : 8, color: 0x5a5f78, size: 0.6, life: 0.9, speed: e.r * 1.5, vy: 1.5, gravity: -0.5, drag: 2.5 });
        fx.ring(e.x, e.z, e.r * 1.25, 0xfff3c0, 0.4);
        sfx.boom(e.big);
        addShake((e.big ? 0.4 : 0.15) * n);
        break;
      }
      case 'crate':
        M.arena.removeCrate(e.c, e.r);
        fx.emit(e.x, 0.5, e.z, { count: 18, color: [P.wood, P.woodTop, P.woodDark], size: 0.3, life: 0.9, speed: 4, vy: 4, gravity: 12, spread: 0.6 });
        sfx.crate();
        break;
      case 'impact':
      case 'fizzle':
        fx.emit(e.x, 0.6, e.z, { count: e.type === 'impact' ? 5 : 3, color: 0xffffff, size: 0.22, life: 0.3, speed: 1.5, vy: 1, gravity: 0 });
        break;
      case 'spawn':
        fx.ring(e.b.x, e.b.z, 1.5, e.b.team === 0 ? P.blue : P.red, 0.5);
        if (e.b === player) sfx.spawn();
        break;
      case 'super-ready':
        if (e.b === player) { sfx.superReady(); fx.text(player.x, 2, player.z, 'SUPER PRÊT !', 'big'); }
        break;
      case 'end':
        onEnd(e.winner);
        break;
    }
  }
}

// ----- HUD -----
function buildPips() {
  for (const t of [0, 1]) { const el = $('pips' + t); el.innerHTML = '<i></i>'.repeat(M.sim.koToWin); }
}
let lastHud = '';
function updateHud(dt) {
  const { sim, player } = M;
  const t = Math.ceil(sim.timeLeft), mm = Math.floor(t / 60), ss = String(t % 60).padStart(2, '0');
  const key = `${sim.score[0]}|${sim.score[1]}|${t}`;
  if (key !== lastHud) {
    lastHud = key;
    $('score0').textContent = sim.score[0]; $('score1').textContent = sim.score[1];
    $('timer').textContent = `${mm}:${ss}`;
    $('timer').classList.toggle('hot', t <= 20);
    for (const tm of [0, 1]) [...$('pips' + tm).children].forEach((p, i) => p.classList.toggle('on', i < sim.score[tm]));
  }
  $('joySuper').style.setProperty('--p', player.superC.toFixed(3));
  $('joySuper').classList.toggle('ready', player.superC >= 1);
  const r = $('respawn');
  if (player.dead && !sim.ended) { r.hidden = false; r.textContent = `Retour dans ${Math.ceil(player.respawnT)}`; } else r.hidden = true;
  if (M.hintT > 0) { M.hintT -= dt; if (M.hintT <= 0) $('hint').style.opacity = '0'; }
}

function banner(text, color) {
  const el = $('banner');
  el.hidden = false; el.textContent = text; el.style.color = color || '';
  el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
}

function onEnd(winner) {
  input.enabled = false; input.reset();
  M.endT = 0;
  const res = winner === -1 ? 'draw' : winner === 0 ? 'win' : 'lose';
  M.result = res;
  banner(res === 'win' ? 'VICTOIRE !' : res === 'lose' ? 'DÉFAITE' : 'ÉGALITÉ', res === 'lose' ? '#ff7a86' : res === 'draw' ? '#ffffff' : '');
  if (res === 'win') sfx.win(); else sfx.lose();
  setIntensity(0);
  const delta = res === 'win' ? 8 : res === 'draw' ? 2 : -4;
  M.trophyDelta = Math.max(-save.trophies, delta);
  save.trophies += M.trophyDelta; persist();
}
function showEndScreen() {
  $('banner').hidden = true;
  const { sim, result } = M;
  const t = $('end-title');
  t.textContent = result === 'win' ? 'VICTOIRE !' : result === 'lose' ? 'DÉFAITE' : 'ÉGALITÉ';
  t.className = 'end-banner ol' + (result === 'lose' ? ' lose' : result === 'draw' ? ' draw' : '');
  $('end-s0').textContent = sim.score[0]; $('end-s1').textContent = sim.score[1];
  const st = $('end-stats'); st.innerHTML = '';
  const rows = [0, 1].flatMap((tm) => sim.brawlers.filter((b) => b.team === tm));
  // deux colonnes : bleus à gauche, rouges à droite
  const blues = rows.filter((b) => b.team === 0), reds = rows.filter((b) => b.team === 1);
  for (let i = 0; i < Math.max(blues.length, reds.length); i++) {
    for (const b of [blues[i], reds[i]]) {
      const d = document.createElement('div');
      if (!b) { st.appendChild(d); continue; }
      if (b.id === 0) d.className = 'me';
      d.innerHTML = '<span class="ol"></span><span class="ol"></span>';
      d.children[0].textContent = `${b.name} · ${HEROES[b.heroId].name}`;
      d.children[0].style.color = b.team === 0 ? '#8cc8ff' : '#ff9aa4';
      d.children[1].textContent = `${b.stats.ko} K.O. · ${Math.round(b.stats.dmg / 100) / 10}k`;
      st.appendChild(d);
    }
  }
  $('end-trophies').textContent = (M.trophyDelta >= 0 ? '+' : '') + M.trophyDelta;
  state = 'end';
  show('hud', 'end');
  if (result === 'win') for (let i = 0; i < 4; i++) setTimeout(() => M && M.fx.emit(M.player.x + (Math.random() - 0.5) * 6, 3, M.player.z - 2, { count: 30, color: [P.gold, P.blue, P.red, 0xffffff], size: 0.16, life: 1.4, speed: 4, vy: 6, gravity: 7 }), i * 250);
}

// ----- Boucle du match -----
const camOff = new THREE.Vector3();
function updateMatch(dt, time) {
  const { sim, camera, sun, player } = M;
  // compte à rebours
  if (M.countdown > 0) {
    M.countdown -= dt;
    const now = Math.max(0, Math.ceil(M.countdown));
    if (now !== M.lastBeep) {
      M.lastBeep = now;
      if (now > 0) { banner(String(now)); sfx.beep(false); }
      else { banner('BAGARRE !'); sfx.beep(true); input.enabled = true; setTimeout(() => { if (M && M.countdown <= 0 && !M.sim.ended) $('banner').hidden = true; }, 700); }
    }
  } else if (!sim.ended) {
    // simulation
    if (M.hitStop > 0) { M.hitStop -= dt; dt *= 0.08; }
    if (!AUTO) { const mv = input.enabled ? input.read() : { mx: 0, mz: 0 }; player.input.mx = mv.mx; player.input.mz = mv.mz; }
    const n = Math.max(1, Math.ceil(dt / (1 / 60)));
    for (let i = 0; i < n && !sim.ended; i++) sim.update(dt / n);
    handleEvents();
  } else {
    handleEvents();
    M.endT += dt;
    if (M.endT > 2.2 && state === 'match') showEndScreen();
  }

  // buissons transparents près de son équipe
  M.arena.updateBushes(dt, sim.brawlers.filter((b) => b.team === 0 && !b.dead));

  // caméra
  const aspect = innerWidth / innerHeight;
  const far = aspect < 0.8 ? 1.75 : aspect < 1.25 ? 1.3 : 1;
  const tx = Math.max(-4.5, Math.min(4.5, player.x)), tz = Math.max(-12.8, Math.min(12.8, player.z - 0.6));
  const k = 1 - Math.exp(-dt * 6);
  M.camPos.x += (tx - M.camPos.x) * k; M.camPos.z += (tz - M.camPos.z) * k;
  camOff.set(0, 13.5 * far, 7.6 * far);
  M.shake = Math.max(0, M.shake - dt * 1.8);
  const sh = M.shake * M.shake;
  camera.position.set(M.camPos.x + camOff.x + (Math.random() - 0.5) * sh, camOff.y + (Math.random() - 0.5) * sh, M.camPos.z + camOff.z + (Math.random() - 0.5) * sh);
  camera.lookAt(M.camPos.x, 0, M.camPos.z);
  sun.position.set(M.camPos.x - 7, 16, M.camPos.z + 6);
  sun.target.position.set(M.camPos.x, 0, M.camPos.z);

  updateViews(dt, time);
  syncProjectiles(time);
  updateAim();
  M.fx.update(dt, camera, innerWidth, innerHeight);
  updateHud(dt);
}

// ---------- Boucle principale ----------
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  lobby.camera.aspect = w / h;
  const narrow = w / h < 0.9, short = h < 480 && !narrow;
  lobby.camera.position.set(0, narrow ? 1.9 : short ? 1.5 : 1.55, narrow ? 6.4 : short ? 6.2 : 4.4);
  lobby.camera.lookAt(0, narrow ? 1.25 : short ? 1.0 : 0.95, 0);
  lobby.camera.updateProjectionMatrix();
  if (M) { M.camera.aspect = w / h; M.camera.updateProjectionMatrix(); }
}
addEventListener('resize', resize);

let last = performance.now(), time = 0, errors = 0;
// Qualité adaptative : si l'appareil peine (< 45 i/s), on baisse la résolution par paliers.
const perf = { frames: 0, t: 0, ratio: renderer.getPixelRatio() };
function adaptQuality(realDt) {
  perf.frames++; perf.t += realDt;
  if (perf.t < 2) return;
  const fps = perf.frames / perf.t;
  perf.frames = 0; perf.t = 0;
  if (fps < 45 && perf.ratio > 0.75) {
    perf.ratio = Math.max(0.75, perf.ratio - 0.25);
    renderer.setPixelRatio(perf.ratio); resize();
  }
}
function frame(now) {
  requestAnimationFrame(frame);
  const realDt = (now - last) / 1000;
  let dt = Math.min(0.05, realDt); last = now;
  if (dt <= 0) return;
  time += dt;
  if (!document.hidden && realDt < 1) adaptQuality(realDt);
  try {
    if (M && (state === 'match' || state === 'end')) {
      if (!paused) updateMatch(dt, time);
      renderer.render(M.scene, M.camera);
    } else {
      lobby.t += dt;
      const h = lobby.hero;
      if (h) {
        lobby.jump = Math.max(0, lobby.jump - dt * 2.2);
        const j = lobby.jump;
        h.root.position.y = 0.4 + Math.sin((1 - j) * Math.PI) * j * 0.6;
        h.root.rotation.y = Math.sin(lobby.t * 0.6) * 0.45 + (1 - j) * 0 + j * Math.PI * 2;
        const S = HEROES[lobby.heroId].scale;
        h.body.scale.set(S, S * (1 + Math.sin(lobby.t * 2.6) * 0.025), S);
        if (h.spark) h.spark.scale.setScalar(0.06 + Math.random() * 0.04);
      }
      lobby.rays.rotation.z += dt * 0.12;
      renderer.render(lobby.scene, lobby.camera);
    }
  } catch (err) {
    errors++;
    console.error(err);
    if (errors > 5 && M) { fade(toLobby); errors = 0; }
  }
}

// ---------- Démarrage ----------
setLobbyHero(save.hero);
updateTrophies();
refreshToggles();
resize();
show('lobby');
requestAnimationFrame(frame);
const fontReady = document.fonts ? Promise.race([document.fonts.load('40px "Lilita One"'), new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve();
fontReady.then(() => { const b = $('boot'); b.classList.add('gone'); setTimeout(() => b.remove(), 600); });

// Accès de test (Playwright) — lecture seule pour l'essentiel.
window.__boum = {
  get state() { return state; }, get scene() { return M && M.scene; }, get pixelRatio() { return perf.ratio; }, get info() { return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, progs: renderer.info.programs.length }; }, get match() { return M && M.sim; }, get paused() { return paused; },
  start: () => startMatch(), toLobby: () => toLobby(), input,
};
