// Totem Clash — démarrage, menus, rendu du duel (la logique vit dans clash.js).
import * as THREE from '../vendor/three.module.js';
import { plastic, outline, SPHERE } from './toon.js';
import { CHIEFS, CHIEF_IDS, CARDS, CARD_IDS } from './data.js';
import { unlockedAt, nextUnlock, reward, upgradeCost, MAX_LEVEL, LEVEL_BONUS, validDeck, botProfile, migrate } from './progression.js';
import { createLevel } from './layout.js';
import { createClash } from './clash.js';
import { buildRoom } from './room.js';
import { buildChief, buildUnit, buildBuilding, TEAM } from './toys.js';
import { createFx } from './fx.js';
import { createInput } from './input.js';
import { initAudio, sfx, setAudio, audioSettings, playMusic, stopMusic, sting, musicState } from './audio.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const AUTO = params.has('auto'); // test : ton camp est joué par un bot
const DUREE = Math.max(20, Math.min(600, Number(params.get('duree')) || 180)); // test : durée du duel en secondes
const CLAN_NAMES = ['Peluches', 'Briques'];

// ---------- Sauvegarde ----------
let saved = {};
try { saved = JSON.parse(localStorage.getItem('totem-clash') || '{}'); } catch (_) {}
const save = migrate(saved);
const persist = () => { try { localStorage.setItem('totem-clash', JSON.stringify(save)); } catch (_) {} };
setAudio('music', save.music); setAudio('sfx', save.sfx);

// ---------- Rendu ----------
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const mobile = matchMedia('(pointer: coarse)').matches;
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.75 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

// ---------- Illustrations des cartes (rendues depuis les vrais modèles) ----------
function spellModel(id) {
  const g = new THREE.Group();
  if (id === 'bille') {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.55, 28, 20), plastic(0x4fb8ff, { spec: 0.9, rim: 0.6 })); b.position.y = 0.55; outline(b, 0.04); g.add(b);
    const sw = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.1, 10, 28), plastic(0xffffff, { spec: 0.9 })); sw.position.y = 0.55; sw.rotation.set(0.6, 0.3, 0); g.add(sw);
  } else if (id === 'musique') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.65), plastic(0xff8cc0, { spec: 0 })); box.position.y = 0.3; outline(box, 0.04); g.add(box);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.67), plastic(0xffd84a, { spec: 0 })); lid.position.set(0, 0.75, -0.2); lid.rotation.x = -0.9; outline(lid, 0.03); g.add(lid);
    const bal = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 14), plastic(0xffffff)); bal.position.set(0, 0.75, 0); g.add(bal);
    const crank = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 8), plastic(0xffd84a)); crank.rotation.z = Math.PI / 2; crank.position.set(0.58, 0.32, 0); g.add(crank);
    for (const [x, y] of [[-0.35, 1.05], [0.3, 1.2]]) { const n = new THREE.Mesh(SPHERE, plastic(0x4fb8ff)); n.scale.set(0.09, 0.07, 0.07); n.position.set(x, y, 0.2); outline(n, 0.02); g.add(n); }
  } else {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.95, 20), plastic(0xff4f5e, { spec: 0.7 })); c.position.y = 0.5; c.rotation.z = 0.25; outline(c, 0.04); g.add(c);
    for (const y of [0.25, 0.75]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.1, 20), plastic(0xffd84a)); b.position.set(-0.06 + (y - 0.5) * -0.25, y, 0); b.rotation.z = 0.25; g.add(b); }
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 8), plastic(0xe7d3a1)); f.position.set(-0.17, 1.1, 0); f.rotation.z = 0.5; g.add(f);
    const sp = new THREE.Mesh(SPHERE, new THREE.MeshBasicMaterial({ color: 0xffd84a })); sp.scale.setScalar(0.11); sp.position.set(-0.27, 1.27, 0); g.add(sp);
  }
  return g;
}
const ART = {};
function renderArt() {
  const size = 180;
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(size, size); r.outputColorSpace = THREE.SRGBColorSpace; r.setClearColor(0x000000, 0);
  const s = new THREE.Scene();
  s.add(new THREE.HemisphereLight(0xd8e4ff, 0x6a4a6e, 1.6));
  const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(-2, 4, 5); s.add(d);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  const shoot = (key, obj, h, y = null) => {
    s.add(obj);
    const box = new THREE.Box3().setFromObject(obj), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
    const dist = Math.max(sz.y, sz.x) * 2.1 + 0.4;
    cam.position.set(c.x + dist * 0.25, (y ?? c.y) + dist * 0.28, c.z + dist); cam.lookAt(c.x, y ?? c.y, c.z);
    r.render(s, cam); ART[key] = r.domElement.toDataURL('image/png'); s.remove(obj);
  };
  try {
    for (const id of CARD_IDS) {
      const o = CARDS[id].kind === 'spell' ? spellModel(id) : buildUnit(id, 0).root;
      if (id === 'avion') o.children[0].position.y = 0.4;
      if (id === 'ballon') o.children[0].position.y = 0.6;
      if (id === 'pions') { const g = new THREE.Group(); [[-0.3, 0], [0.3, 0], [0, -0.45]].forEach(([x, z]) => { const u = buildUnit('pions', 0).root; u.position.set(x, 0, z); g.add(u); }); shoot(id, g); continue; }
      o.rotation.y = 0.5; shoot(id, o);
    }
    for (const id of CHIEF_IDS) { const o = buildChief(id, 0).root; o.rotation.y = 0.4; shoot('chief-' + id, o); }
  } catch (e) { console.warn('illustrations', e); }
  r.dispose(); r.forceContextLoss();
}

function cardEl(id, mini = false, showLevel = false) {
  const C = CARDS[id];
  const el = document.createElement('div');
  el.className = 'tcard' + (C.kind === 'spell' ? ' spell' : '') + (mini ? ' mini' : '');
  el.innerHTML = `<img alt=""><div class="cost ol"></div><div class="nm ol"></div>` + (showLevel ? `<div class="lvl ol">Niv. ${save.levels[id] || 1}</div>` : '');
  if (ART[id]) el.querySelector('img').src = ART[id];
  el.querySelector('.cost').textContent = C.cost;
  el.querySelector('.nm').textContent = C.name;
  el.dataset.card = id;
  return el;
}

// ---------- Scène du menu : la chambre, le Chef sur un cube ----------
const lobby = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(38, 1, 0.1, 120), chief: null, chiefId: null, t: 0, jump: 0 };
lobby.room = buildRoom(lobby.scene, createLevel());
{
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.45, 32), plastic(0xffd84a, { spec: 0.7 }));
  ped.position.set(0, 0.22, 3); ped.castShadow = ped.receiveShadow = true; outline(ped, 0.05); lobby.scene.add(ped);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(2.2, 40), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.18, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2; glow.position.set(0, 0.02, 3); lobby.scene.add(glow);
  for (const [id, x, z, ry] of [['nounours', -2.6, 1.6, 0.6], ['robot', 2.5, 1.4, -0.5], ['pions', -1.6, 4.6, 0.3], ['toupie', 1.9, 4.4, 0]]) {
    const u = buildUnit(id, x < 0 ? 0 : 1); u.root.position.set(x, 0, z); u.root.rotation.y = ry; u.ring.visible = false; lobby.scene.add(u.root);
    lobby[id] = u;
  }
}
function setLobbyChief(id) {
  if (lobby.chiefId === id) return;
  if (lobby.chief) lobby.scene.remove(lobby.chief.root);
  lobby.chief = buildChief(id, 0);
  lobby.chief.ring.visible = false;
  lobby.chief.root.position.set(0, 0.45, 3);
  lobby.chief.root.scale.setScalar(1.25);
  lobby.scene.add(lobby.chief.root);
  lobby.chiefId = id; lobby.jump = 1;
  $('lobby-name').textContent = CHIEFS[id].name;
  $('lobby-role').textContent = `${CHIEFS[id].clan} · ${CHIEFS[id].role}`;
  $('lobby-avatar').style.background = ART['chief-' + id] ? `url(${ART['chief-' + id]}) center/130% no-repeat, linear-gradient(${CHIEFS[id].color}, ${CHIEFS[id].accent})` : `linear-gradient(${CHIEFS[id].color}, ${CHIEFS[id].accent})`;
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
function updateTrophies() {
  $('trophies').textContent = save.trophies;
  $('gold').textContent = save.gold; $('gold2').textContent = save.gold;
  const nx = nextUnlock(save.trophies);
  const prev = [0, 30, 60, 90, 120, 150, 200].filter((t) => t <= save.trophies).pop();
  if (nx) {
    $('road-fill').style.width = Math.max(4, ((save.trophies - prev) / (nx.at - prev)) * 100).toFixed(0) + '%';
    $('road-lbl').textContent = `Prochain à ${nx.at} trophées`;
    const n = $('road-next'); n.innerHTML = '';
    const img = document.createElement('img'); img.src = ART[nx.kind === 'chief' ? 'chief-' + nx.id : nx.id] || ''; img.alt = '';
    const t = document.createElement('span'); t.className = 'ol'; t.textContent = nx.kind === 'chief' ? CHIEFS[nx.id].name : CARDS[nx.id].name;
    n.append(img, t);
  } else { $('road-fill').style.width = '100%'; $('road-lbl').textContent = 'Route des trophées terminée !'; $('road-next').innerHTML = ''; }
  // pastille si une amélioration est payable
  $('deck-badge').hidden = !save.deck.some((id) => (save.levels[id] || 1) < MAX_LEVEL && upgradeCost(save.levels[id] || 1) <= save.gold);
}

function buildChiefCards() {
  const un = unlockedAt(save.trophies);
  const wrap = $('chief-cards'); wrap.innerHTML = '';
  for (const id of CHIEF_IDS) {
    const C = CHIEFS[id], locked = !un.chiefs.includes(id);
    const el = document.createElement('button');
    el.className = 'chief-card' + (id === save.chief ? ' sel' : '') + (locked ? ' locked' : '');
    el.style.setProperty('--c1', C.color); el.style.setProperty('--c2', C.accent);
    el.innerHTML = `<img alt=""><div class="ol cn"></div><div class="ol cl"></div><div class="cs"></div>`;
    el.querySelector('img').src = ART['chief-' + id] || '';
    el.querySelector('.cn').textContent = C.name;
    el.querySelector('.cl').textContent = locked ? `Débloqué à ${[60, 150][['brikko', 'ressort'].indexOf(id)]} trophées` : `${C.role}`;
    el.querySelector('.cs').textContent = `Super : ${C.super.name}`;
    el.addEventListener('click', () => {
      if (locked) { sfx.click(); return; }
      sfx.select(); save.chief = id; persist(); setLobbyChief(id); buildChiefCards();
    });
    wrap.appendChild(el);
  }
  const row = $('deck-row'); row.innerHTML = '';
  for (const id of save.deck) { const c = cardEl(id, false, true); c.addEventListener('click', () => toggleDeck(id)); row.appendChild(c); }
  for (let i = save.deck.length; i < 8; i++) { const e = document.createElement('div'); e.className = 'tcard empty'; row.appendChild(e); }
  $('deck-count').textContent = `${save.deck.length}/8`;
  const col = $('collection'); col.innerHTML = '';
  for (const id of CARD_IDS) {
    if (save.deck.includes(id)) continue;
    const c = cardEl(id, false, true);
    if (!un.cards.includes(id)) { c.classList.add('locked'); const at = { voiture: 30, musique: 90, ballon: 120, dino: 200 }[id]; c.querySelector('.lvl').textContent = `${at} tr.`; }
    c.addEventListener('click', () => toggleDeck(id));
    col.appendChild(c);
  }
  $('gold2').textContent = save.gold;
  $('btn-back').classList.toggle('disabled', save.deck.length !== 8);
}
function toggleDeck(id) {
  const un = unlockedAt(save.trophies);
  if (!un.cards.includes(id)) { sfx.click(); showCardInfo(id); return; }
  if (save.deck.includes(id)) { save.deck = save.deck.filter((x) => x !== id); sfx.click(); }
  else if (save.deck.length < 8) { save.deck.push(id); sfx.select(); }
  else { showCardInfo(id); return; }
  if (validDeck(save.deck, un.cards)) persist();
  buildChiefCards(); showCardInfo(id);
}
function showCardInfo(id) {
  const C = CARDS[id], lv = save.levels[id] || 1, cost = upgradeCost(lv), box = $('card-info');
  const un = unlockedAt(save.trophies).cards.includes(id);
  box.hidden = false; box.innerHTML = '';
  const t = document.createElement('div'); t.className = 'ol ci-title'; t.textContent = `${C.name} · niveau ${lv}`;
  const d = document.createElement('div'); d.className = 'ci-desc';
  const u = C.unit; const k = 1 + LEVEL_BONUS * (lv - 1);
  d.textContent = C.desc + (u ? ` Vie ${Math.round(u.hp * k)} · dégâts ${Math.round(u.dmg * k)}${u.flying ? ' · volant' : ''}${u.buildingsOnly ? ' · vise les tours' : ''}.` : '');
  box.append(t, d);
  if (un && lv < MAX_LEVEL) {
    const b = document.createElement('button'); b.className = 'btn btn-yellow up-btn';
    b.innerHTML = `<span class="ol">AMÉLIORER</span> <span class="coin"></span><b class="ol"></b>`; b.querySelector('b').textContent = cost;
    if (cost > save.gold) b.classList.add('disabled');
    b.addEventListener('click', () => {
      if (save.gold < cost) { sfx.click(); return; }
      save.gold -= cost; save.levels[id] = lv + 1; persist(); sfx.superReady(); buildChiefCards(); showCardInfo(id); updateTrophies();
    });
    box.append(b);
  } else if (un) { const m = document.createElement('div'); m.className = 'ol ci-max'; m.textContent = 'Niveau maximum !'; box.append(m); }
}
function toggleLabel(btn, label, on) { btn.classList.toggle('off', !on); btn.querySelector('span').textContent = `${label} : ${on ? 'oui' : 'non'}`; }
function refreshToggles() { const s = audioSettings(); for (const i of ['tg-music', 'tg-music2']) toggleLabel($(i), 'Musique', s.music); for (const i of ['tg-sfx', 'tg-sfx2']) toggleLabel($(i), 'Sons', s.sfx); }
function bindToggle(id, key) { $(id).addEventListener('click', () => { initAudio(); const on = !audioSettings()[key]; setAudio(key, on); save[key] = on; persist(); refreshToggles(); sfx.click(); }); }
['tg-music', 'tg-music2'].forEach((i) => bindToggle(i, 'music'));
['tg-sfx', 'tg-sfx2'].forEach((i) => bindToggle(i, 'sfx'));

$('btn-play').addEventListener('click', () => { sfx.click(); fade(startMatch); });
$('btn-chiefs').addEventListener('click', () => { sfx.click(); state = 'select'; buildChiefCards(); show('select'); });
$('btn-back').addEventListener('click', () => {
  if (save.deck.length !== 8) { sfx.click(); $('deck-count').classList.add('warn'); setTimeout(() => $('deck-count').classList.remove('warn'), 600); return; }
  sfx.click(); persist(); $('card-info').hidden = true; state = 'lobby'; updateTrophies(); show('lobby');
});
$('btn-settings').addEventListener('click', () => { sfx.click(); refreshToggles(); show('lobby', 'settings'); });
$('btn-close-settings').addEventListener('click', () => { sfx.click(); show('lobby'); });
$('btn-pause').addEventListener('click', () => { sfx.click(); pause(true); });
$('btn-resume').addEventListener('click', () => { sfx.click(); pause(false); });
$('btn-quit').addEventListener('click', () => { sfx.click(); fade(toLobby); });
$('btn-again').addEventListener('click', () => { sfx.click(); fade(startMatch); });
$('btn-lobby').addEventListener('click', () => { sfx.click(); fade(toLobby); });
window.addEventListener('pointerdown', () => initAudio(), { capture: true });
window.addEventListener('keydown', () => initAudio(), { capture: true });
canvas.addEventListener('pointerdown', () => { if (state === 'lobby' || state === 'select') { lobby.jump = 1; sfx.select(); } });

// ---------- Duel ----------
let M = null, paused = false;
const input = createInput({ zone: $('zone'), joyL: $('joyL'), joyA: $('joyA'), joySuper: $('joySuper'), onFire });

function disposeScene(scene) {
  scene.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of ms) { if (m.map) m.map.dispose(); m.dispose(); }
  });
}

function startMatch() {
  if (M) cleanup();
  const enemyChief = CHIEF_IDS.filter((c) => c !== save.chief)[Math.floor(Math.random() * 2)];
  const prof = botProfile(save.trophies);
  const pool = unlockedAt(save.trophies + 60).cards;
  const botDeck = pool.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]).slice(0, 8);
  const botLevels = Object.fromEntries(pool.map((c) => [c, prof.level]));
  const deck = validDeck(save.deck, unlockedAt(save.trophies).cards) ? save.deck : unlockedAt(0).cards;
  const sim = createClash({ chiefs: [save.chief, enemyChief], ai: [AUTO, true], seed: (Math.random() * 1e9) | 0, duration: DUREE,
    decks: [deck, botDeck], levels: [save.levels, botLevels], botSkill: [0.6, prof.skill], names: ['Toi', 'Bot ' + CHIEFS[enemyChief].name.split(' ').pop()] });
  const scene = new THREE.Scene();
  const room = buildRoom(scene, sim.level);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 150);
  const fx = createFx(scene, $('floats'));
  M = { sim, scene, room, camera, fx, units: new Map(), proj: new Map(), tracers: [], shake: 0, hitStop: 0,
    countdown: 3, lastBeep: null, endT: 0, dawnShown: false, hintT: 8, sel: -1, drag: null, starsShown: [0, 0] };
  M.chiefs = sim.chiefs.map((c) => makeChiefView(c));
  M.buildings = sim.buildings.map((b) => makeBuildingView(b));
  M.ghost = makeGhost(scene);
  M.aim = makeAim(scene);
  for (let i = 0; i < 24; i++) {
    const m = new THREE.Mesh(SPHERE, new THREE.MeshBasicMaterial({ color: 0xffffff })); m.visible = false; scene.add(m);
    M.tracers.push({ m, t: 1, T: 1, a: new THREE.Vector3(), b: new THREE.Vector3(), arc: 0 });
  }
  $('name0').textContent = 'Toi'; $('name1').textContent = CLAN_NAMES[1];
  resize();
  input.reset(); input.enabled = false; paused = false;
  state = 'match';
  show('hud');
  $('hint').style.opacity = '1';
  $('timer').classList.remove('dawn');
  buildHand(true);
  playMusic('tapis');
  M.coach = save.tuto || AUTO ? null : { step: 0, t: 0 };
  $('coach').hidden = true;
  if (M.coach) $('hint').style.opacity = '0';
  $('sup-lbl').textContent = CHIEFS[save.chief].super.name.toUpperCase();
}

function cleanup() {
  if (!M) return;
  $('plates').innerHTML = ''; $('floats').innerHTML = '';
  M.fx.clear();
  disposeScene(M.scene);
  M = null;
}
function toLobby() { cleanup(); state = 'lobby'; paused = false; input.enabled = false; playMusic('veilleuse'); updateTrophies(); show('lobby'); }
function pause(on) {
  if (state !== 'match' || !M) return;
  paused = on;
  if (on) { input.reset(); cancelDrag(); refreshToggles(); show('hud', 'pause'); } else show('hud');
}
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'match' && M && !M.sim.ended) pause(true); });

// ----- orientation : sur écran large, le tapis est couché (ton camp à gauche) -----
const isLand = () => innerWidth > innerHeight * 1.05;
function screenToWorld(sx, sy) { return isLand() ? { x: sy, z: -sx } : { x: sx, z: sy }; }
function placeCamera() {
  const c = M.camera, a = innerWidth / innerHeight;
  if (isLand()) {
    // caméra plus basse et plus proche : plus de relief ; recule si l'écran est moins large
    const k = Math.max(1, 2.05 / a), short = innerHeight < 480;
    const z = short ? 1.14 : 1; c.position.set(12.2 * k * z, 16.4 * k * z, 0); c.up.set(0, 1, 0); c.lookAt(short ? 2.2 : 1.7, 0, 0);
  } else {
    const k = Math.max(1, 0.8 / a);
    c.position.set(0, 25 * k, 13 * k); c.lookAt(0, 0, 2.6);
  }
}

// ----- vues -----
function plate(cls, name, color) {
  const el = document.createElement('div');
  el.className = cls;
  el.innerHTML = `<div class="pn ol"></div><div class="hb"><em></em><i></i><span class="hv ol"></span></div>`;
  el.querySelector('.pn').textContent = name || '';
  if (color) el.querySelector('.pn').style.color = color;
  $('plates').appendChild(el);
  return { el, i: el.querySelector('.hb i'), e: el.querySelector('.hb em'), v: el.querySelector('.hv'), last: -1 };
}
function makeChiefView(c) {
  const v = buildChief(c.heroId, c.team);
  v.root.scale.setScalar(1.25);
  M.scene.add(v.root);
  const me = c.team === 0;
  const p = plate('plate ' + (me ? 'me' : 'enemy'), me ? 'Toi' : CHIEFS[c.heroId].name.split(' ').pop(), me ? '#ffd84a' : '#ff9aa4');
  const bubble = new THREE.Mesh(SPHERE, new THREE.MeshBasicMaterial({ color: TEAM[c.team], transparent: true, opacity: 0.25, depthWrite: false }));
  bubble.scale.setScalar(0.95); bubble.position.y = 0.75; v.root.add(bubble);
  return { e: c, v, p, bubble, face: c.face, walk: 0, kick: 0, flash: 0 };
}
function makeBuildingView(b) {
  const v = buildBuilding(b.kind, b.team);
  v.root.position.set(b.x, 0, b.z);
  M.scene.add(v.root);
  const p = plate('plate bplate ' + (b.team === 0 ? 'ally' : 'enemy'), '', null);
  p.el.querySelector('.pn').remove();
  return { e: b, v, p, flash: 0, fall: 0 };
}
function makeUnitView(u) {
  const v = buildUnit(u.card, u.team);
  v.root.scale.setScalar(1.3);
  M.scene.add(v.root);
  const bar = document.createElement('div'); bar.className = 'uplate ' + (u.team === 0 ? 'b' : 'r'); bar.innerHTML = '<i></i>'; bar.hidden = true;
  $('plates').appendChild(bar);
  return { e: u, v, bar, bi: bar.firstChild, face: u.face, walk: 0, kick: 0, flash: 0, landed: false, lastPct: -1 };
}
function makeGhost(scene) {
  const g = new THREE.Group(); g.visible = false;
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false });
  const circle = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), mat);
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, -0.5), mat);
  g.add(circle, lane); g.position.y = 0.05; scene.add(g);
  const forbid = new THREE.Mesh(new THREE.PlaneGeometry(15, 13.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff3048, transparent: true, opacity: 0.22, depthWrite: false }));
  forbid.position.set(0, 0.06, -6.8); forbid.visible = false; scene.add(forbid);
  return { g, mat, circle, lane, forbid };
}

const tmpV = new THREE.Vector3();
function project(x, y, z) { tmpV.set(x, y, z).project(M.camera); return [(tmpV.x * 0.5 + 0.5) * innerWidth, (-tmpV.y * 0.5 + 0.5) * innerHeight, tmpV.z]; }
function setPlate(p, e, y) {
  const [sx, sy] = project(e.x, y, e.z);
  p.el.style.transform = `translate(${sx.toFixed(1)}px,${(sy - 30).toFixed(1)}px)`;
  const hp = Math.ceil(e.hp);
  if (hp !== p.last) { const pct = Math.max(0, (e.hp / e.maxHp) * 100).toFixed(1); p.i.style.width = pct + '%'; p.e.style.width = pct + '%'; p.v.textContent = hp; p.last = hp; }
}
function animateBody(view, e, dt, time, scale = 1) {
  const body = view.v.body, root = view.v.root;
  let da = e.face - view.face; da = Math.atan2(Math.sin(da), Math.cos(da));
  view.face += da * Math.min(1, dt * 14); root.rotation.y = view.face;
  const sp = Math.hypot(e.vx || 0, e.vz || 0), moving = sp > 0.25;
  view.walk += dt * (moving ? 10 : 0);
  view.kick = Math.max(0, view.kick - dt * 6);
  const hop = moving ? Math.abs(Math.sin(view.walk)) * 0.1 : 0;
  body.position.y = (body.userData.baseY ?? (body.userData.baseY = body.position.y)) + hop;
  body.rotation.x = (moving ? 0.12 : 0) - view.kick * 0.18;
  body.rotation.z = moving ? Math.sin(view.walk) * 0.05 : 0;
  const br = Math.sin(time * 2.6 + (e.uid || 0)) * 0.025;
  body.scale.set(scale * (1 + view.kick * 0.1), scale * (1 + br - view.kick * 0.1), scale * (1 + view.kick * 0.1));
  view.flash = Math.max(0, view.flash - dt * 7);
  const sl = e.slowT > 0 ? 0.25 : 0;
  for (const m of view.v.mats) m.emissive.setRGB(view.flash, view.flash + sl * 0.5, view.flash + sl);
}

function updateViews(dt, time) {
  const { sim } = M;
  for (const cv of M.chiefs) {
    const c = cv.e;
    cv.v.root.visible = !c.dead; cv.p.el.hidden = c.dead;
    if (c.dead) continue;
    if (c.dash) M.fx.emit(c.x, 0.4, c.z, { count: 3, color: [0xffd84a, 0xff6a5a, 0xffffff], size: 0.4, life: 0.4, speed: 1, vy: 0.5, gravity: 0 });
    cv.v.root.position.set(c.x, 0, c.z);
    animateBody(cv, c, dt, time, c.H.scale);
    cv.bubble.visible = c.invuln > 0;
    setPlate(cv.p, c, (1.75 * c.H.scale + 0.3) * 1.25);
  }
  for (const bv of M.buildings) {
    const b = bv.e;
    if (b.dead) {
      bv.p.el.hidden = true;
      if (bv.fall < 1) {
        bv.fall = Math.min(1, bv.fall + dt * 1.6);
        const k = bv.fall;
        bv.v.body.scale.set(1 + k * 0.15, 1 - k * 0.72, 1 + k * 0.15);
        bv.v.body.rotation.z = k * 0.25;
        if (bv.v.star) bv.v.star.visible = k < 0.3;
        if (bv.v.turret) bv.v.turret.visible = k < 0.3;
      }
      continue;
    }
    bv.flash = Math.max(0, bv.flash - dt * 6);
    for (const m of bv.v.mats) m.emissive && m.emissive.setRGB(bv.flash * 0.6, bv.flash * 0.6, bv.flash * 0.6);
    if (bv.v.star) { bv.v.star.rotation.y = time * 1.2; bv.v.star.position.y = 5.9 + Math.sin(time * 2) * 0.1; }
    if (bv.v.turret && b.aim) { const a = Math.atan2(b.aim.x - b.x, b.aim.z - b.z); let d = a - bv.v.turret.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); bv.v.turret.rotation.y += d * Math.min(1, dt * 10); }
    if (bv.v.root.userData.flag) bv.v.root.userData.flag.rotation.y = Math.sin(time * 3) * 0.3;
    const full = b.hp >= b.maxHp;
    bv.p.el.hidden = false;
    bv.p.el.style.opacity = full ? '0.75' : '1';
    setPlate(bv.p, b, b.kind === 'totem' ? 6.4 : 3.0);
  }
  // unités : création / suppression
  const seen = new Set();
  for (const u of sim.units) {
    seen.add(u.uid);
    let uv = M.units.get(u.uid);
    if (!uv) { uv = makeUnitView(u); M.units.set(u.uid, uv); }
    const root = uv.v.root;
    root.position.set(u.x, 0, u.z);
    if (u.deployT > 0) {
      const k = 1 - u.deployT; // chute depuis le ciel
      root.position.y = (1 - k * k) * 7; root.rotation.y = u.face + (1 - k) * 3;
      uv.face = u.face;
      uv.bar.hidden = true;
      continue;
    }
    root.position.y = 0;
    animateBody(uv, u, dt, time);
    if (uv.v.spin) uv.v.spin.rotation.y += dt * 22;
    if (uv.v.prop) uv.v.prop.rotation.z += dt * (u.card === 'robot' ? 4 : 0);
    if (u.card === 'avion') uv.v.body.position.y = 1.9 + Math.sin(time * 3 + u.uid) * 0.15;
    const pct = Math.round((u.hp / u.maxHp) * 100);
    uv.bar.hidden = pct >= 100;
    if (!uv.bar.hidden) {
      const [sx, sy] = project(u.x, (u.flying ? 3.2 : 1.75), u.z);
      uv.bar.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)`;
      if (pct !== uv.lastPct) { uv.bi.style.width = pct + '%'; uv.lastPct = pct; }
    }
  }
  for (const [id, uv] of M.units) {
    if (seen.has(id)) continue;
    M.scene.remove(uv.v.root); uv.bar.remove(); M.units.delete(id);
  }
}

// ----- projectiles et traçantes -----
const PGEO = { ball: new THREE.SphereGeometry(0.16, 14, 10), brick: new THREE.BoxGeometry(0.3, 0.2, 0.3), bomb: new THREE.SphereGeometry(0.3, 16, 12), marble: new THREE.SphereGeometry(0.62, 24, 16), tgt: new THREE.RingGeometry(0.86, 1, 44).rotateX(-Math.PI / 2), fill: new THREE.CircleGeometry(1, 44).rotateX(-Math.PI / 2) };
// Couleurs de traînée par type de tir
const TRAIL = { pellet: [0xffd84a, 0xff6a5a], bolt: [0xffb3cf, 0xffffff], tower: [0xffffff], roll: [0xffffff, 0x9fd8ff], lob: [0xffd84a, 0xff8a2f] };
function makeProj(p) {
  const g = new THREE.Group();
  if (p.kind === 'tower') { const m = new THREE.Mesh(PGEO.ball, plastic(p.team === 0 ? 0x9fd8ff : 0xff9aa4, { spec: 0.3 })); m.scale.setScalar(1.45); outline(m, 0.035); g.add(m); }
  else if (p.kind === 'pellet') {
    // Brikko : éclats de briques qui tournoient
    const m = new THREE.Mesh(PGEO.brick, plastic(Math.random() < 0.5 ? 0xffd84a : 0xff5a5a)); outline(m, 0.03); g.add(m); g.userData.tumble = m;
  } else if (p.kind === 'bolt') {
    // Pompon : gros pompon rose et blanc
    const m = new THREE.Mesh(PGEO.ball, plastic(0xff7fae, { spec: 0.15 })); m.scale.setScalar(2.1); outline(m, 0.04); g.add(m);
    const w = new THREE.Mesh(PGEO.ball, plastic(0xffffff, { spec: 0.1 })); w.scale.setScalar(1.3); w.position.set(-0.12, 0.12, -0.08); g.add(w); g.userData.tumble = m;
  } else if (p.kind === 'roll') { const m = new THREE.Mesh(PGEO.marble, plastic(0x4fb8ff, { spec: 0.9, rim: 0.6 })); outline(m, 0.04); g.add(m); const sw = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.1, 8, 24), plastic(0xffffff, { spec: 0.9 })); m.add(sw); g.userData.spin = m; }
  else {
    const m = new THREE.Mesh(PGEO.bomb, plastic(0x2b2f4f, { spec: 0.8 })); outline(m, 0.035); g.add(m); g.userData.tumble = m;
    const sp = new THREE.Mesh(SPHERE, new THREE.MeshBasicMaterial({ color: 0xffd84a })); sp.scale.setScalar(0.1); sp.position.y = 0.34; m.add(sp);
    // zone d'impact : anneau + disque qui se remplit jusqu'à l'explosion
    const col = TEAM[p.team], t = new THREE.Group();
    t.add(new THREE.Mesh(PGEO.tgt, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95, depthWrite: false })));
    const fill = new THREE.Mesh(PGEO.fill, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, depthWrite: false })); t.add(fill);
    t.position.set(p.tx, 0.07, p.tz); t.scale.setScalar(p.radius); g.userData.target = t; g.userData.fill = fill;
  }
  return g;
}
function syncProjectiles(dt) {
  const { sim, scene, proj } = M;
  const seen = new Set();
  for (const p of sim.projectiles) {
    seen.add(p.id);
    let v = proj.get(p.id);
    if (!v) { v = makeProj(p); scene.add(v); if (v.userData.target) scene.add(v.userData.target); proj.set(p.id, v); }
    const y = p.kind === 'roll' ? 0.62 : p.kind === 'tower' ? p.y : Math.max(0.75, p.y);
    v.position.set(p.x, y, p.z);
    v.rotation.y = Math.atan2(p.dx || 0, p.dz || 1);
    if (v.userData.spin) v.userData.spin.rotation.x -= dt * 14 * (p.dz || 1);
    if (v.userData.tumble) { v.userData.tumble.rotation.x += dt * 12; v.userData.tumble.rotation.z += dt * 7; }
    if (v.userData.fill) { const k = Math.min(1, p.t / p.T); v.userData.fill.scale.setScalar(Math.max(0.05, k)); v.userData.target.rotation.y += dt * 2; }
    if (p.kind === 'tower' && p.owner) p.owner.aim = p.target;
    const cols = TRAIL[p.kind] || [0xffffff];
    M.fx.emit(p.x, p.kind === 'roll' ? 0.35 : y, p.z, { count: p.kind === 'pellet' ? 1 : 2, color: cols, size: p.kind === 'roll' ? 0.4 : p.kind === 'bolt' ? 0.34 : 0.26, life: 0.32, speed: 0.4, vy: 0.3, gravity: 0, spread: 0.12 });
  }
  for (const [id, v] of proj) {
    if (seen.has(id)) continue;
    scene.remove(v); if (v.userData.target) scene.remove(v.userData.target);
    proj.delete(id);
  }
  for (const t of M.tracers) {
    if (!t.m.visible) continue;
    t.t += dt; const k = t.t / t.T;
    if (k >= 1) {
      t.m.visible = false;
      M.fx.emit(t.b.x, t.b.y, t.b.z, { count: 7, color: [t.col, 0xffffff], size: 0.28, life: 0.3, speed: 3, vy: 1.5, gravity: 2 });
      continue;
    }
    t.m.position.lerpVectors(t.a, t.b, k); t.m.position.y += Math.sin(k * Math.PI) * t.arc;
    M.fx.emit(t.m.position.x, t.m.position.y, t.m.position.z, { count: 1, color: t.col, size: t.m.scale.x * 1.4, life: 0.22, speed: 0.2, vy: 0, gravity: 0 });
  }
}
function tracer(a, b, color, size, arc, T) {
  const t = M.tracers.find((x) => !x.m.visible) || M.tracers[0];
  t.a.set(a.x, a.flying ? 2.4 : 0.9, a.z); t.b.set(b.x, b.flying ? 2.4 : (b.isBuilding ? 1.4 : 0.7), b.z);
  t.m.material.color.set(color); t.col = color; t.m.scale.setScalar(size); t.arc = arc; t.T = T; t.t = 0; t.m.visible = true;
}

// ----- visée : zone de tir + cible verrouillée -----
function makeAim(scene) {
  const g = new THREE.Group(); g.visible = false; g.renderOrder = 5;
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false });
  const rect = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), mat);
  const wedge = new THREE.Mesh(new THREE.CircleGeometry(1, 32, -Math.PI / 2 - 0.3, 0.6).rotateX(-Math.PI / 2), mat);
  const circle = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), mat);
  const dots = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), mat);
  g.add(rect, wedge, circle, dots); scene.add(g);
  // réticule sous la cible (rouge = sera touchée)
  const lock = new THREE.Group(); lock.visible = false;
  const lm = new THREE.MeshBasicMaterial({ color: 0xff3048, transparent: true, opacity: 0.95, depthWrite: false });
  lock.add(new THREE.Mesh(new THREE.RingGeometry(0.72, 0.98, 40).rotateX(-Math.PI / 2), lm));
  lock.add(new THREE.Mesh(new THREE.CircleGeometry(0.72, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff3048, transparent: true, opacity: 0.18, depthWrite: false })));
  for (let i = 0; i < 4; i++) { const tri = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.4, 3).rotateX(Math.PI / 2), lm); tri.position.set(Math.sin(i * Math.PI / 2) * 1.22, 0, Math.cos(i * Math.PI / 2) * 1.22); tri.lookAt(0, 0, 0); lock.add(tri); }
  lock.position.y = 0.06; scene.add(lock);
  return { g, mat, rect, wedge, circle, dots, lock };
}
function updateAim(dt, time) {
  const A = M.aim, c = M.sim.chiefs[0];
  let show = false, dx = 0, dz = 0, mag = 1;
  if (input.enabled && !c.dead && !AUTO) {
    if (input.aim.active) { const w = screenToWorld(input.aim.x, input.aim.z); dx = w.x; dz = w.z; mag = input.aim.mag; show = true; }
    else if (input.desktop && input.mouse.has) {
      const p = groundAt(input.mouse.x, input.mouse.y);
      if (p) { dx = p.x - c.x; dz = p.z - c.z; const l = Math.hypot(dx, dz) || 1; mag = Math.min(1, l / c.H.range); dx /= l; dz /= l; show = true; }
    }
  }
  // cible : aimantée pendant la visée, sinon celle d'un appui court
  const isSup = input.aim.active && input.aim.kind === 'super';
  if (isSup && c.superC < 1) show = false;
  let target = null;
  if (input.enabled && !c.dead && !AUTO && !(isSup && c.H.super.type === 'charge')) target = show ? M.sim.assistTarget(c, dx, dz) : M.sim.autoTarget(c);
  if (target && show) { dx = target.x - c.x; dz = target.z - c.z; const l = Math.hypot(dx, dz) || 1; if (c.H.attack.type === 'lob') mag = Math.min(1, l / c.H.range); dx /= l; dz /= l; }
  A.lock.visible = !!target;
  if (target) {
    A.lock.position.set(target.x, 0.06, target.z);
    const s = (target.isBuilding ? target.radius * 1.15 : 0.95) * (1 + Math.sin(time * 8) * 0.06);
    A.lock.scale.setScalar(s); A.lock.rotation.y = time * 1.5;
    A.lock.children[0].material.color.set(show ? 0xff3048 : 0xffa63a);
  }
  A.g.visible = show;
  if (!show) return;
  const spec = isSup ? { ...c.H.super, type: { barrage: 'spread', charge: 'bolt', bigbomb: 'lob' }[c.H.super.type], spread: c.H.super.spread } : c.H.attack;
  const range = isSup ? (c.H.super.range || c.H.range * 1.15) : c.H.range;
  A.mat.color.set(isSup ? 0xffd84a : target ? 0xffd84a : 0xffffff);
  A.mat.opacity = input.aim.active ? 0.5 : 0.28;
  A.g.position.set(c.x, 0.06, c.z); A.g.rotation.y = Math.atan2(dx, dz);
  A.rect.visible = A.wedge.visible = A.circle.visible = A.dots.visible = false;
  if (spec.type === 'spread') { A.wedge.visible = true; A.wedge.scale.setScalar(range); }
  else if (spec.type === 'lob') { const d = Math.max(0.8, range * mag); A.circle.visible = true; A.circle.scale.setScalar(spec.radius); A.circle.position.set(0, 0, d); A.dots.visible = true; A.dots.scale.set(0.14, 1, d); }
  else { A.rect.visible = true; A.rect.scale.set(0.95, 1, range); }
}

// ----- tirs du Chef -----
const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ndc = new THREE.Vector2(), hitP = new THREE.Vector3();
function groundAt(x, y) {
  if (!M) return null;
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, M.camera);
  return ray.ray.intersectPlane(ground, hitP) ? hitP.clone() : null;
}
function onFire(kind, vec, source) {
  if (state !== 'match' || !M || paused || !input.enabled || AUTO) return;
  const c = M.sim.chiefs[0];
  if (c.dead) return;
  let dx = 0, dz = 0;
  if (source === 'mouse' && input.mouse.has) {
    const p = groundAt(input.mouse.x, input.mouse.y);
    if (p) { dx = p.x - c.x; dz = p.z - c.z; if (Math.hypot(dx, dz) < 0.3) dx = dz = 0; }
  } else if (vec) {
    const len = Math.hypot(vec.x, vec.z);
    const rg = kind === 'super' ? (c.H.super.range || c.H.range * 1.15) : c.H.range;
    if (len > 1e-3) { const w = screenToWorld(vec.x / len, vec.z / len), d = rg * Math.max(0.15, len); dx = w.x * d; dz = w.z * d; }
  }
  if (kind === 'super') { if (!M.sim.fire(c, dx, dz, 'super')) { sfx.click(); M.fx.text(c.x, 1.8, c.z, 'Super pas prêt', 'hurt'); } return; }
  if (!M.sim.fire(c, dx, dz) && c.ammo < 1) { sfx.click(); M.fx.text(c.x, 1.8, c.z, 'Recharge…', 'hurt'); }
  if (M.coach && M.coach.step === 1) coachNext();
}

// ----- main de cartes : glisser-déposer ou toucher puis toucher le tapis -----
function buildHand(force) {
  const P = M.sim.players[0];
  const hand = $('hand');
  const key = P.hand.join(',');
  if (!force && hand.dataset.key === key) return;
  hand.dataset.key = key; hand.innerHTML = '';
  P.hand.forEach((id, i) => {
    const el = cardEl(id);
    el.addEventListener('pointerdown', (e) => startDrag(e, i, el));
    hand.appendChild(el);
  });
  const nx = $('next-card'); nx.innerHTML = ''; nx.appendChild(cardEl(P.queue[0], true));
  M.sel = -1;
}
function startDrag(e, i, el) {
  if (!M || paused || !input.enabled || AUTO) return;
  e.preventDefault(); e.stopPropagation();
  try { el.setPointerCapture(e.pointerId); } catch (_) {}
  M.drag = { i, el, id: M.sim.players[0].hand[i], x0: e.clientX, y0: e.clientY, moved: false, pid: e.pointerId };
  const move = (ev) => {
    const d = M && M.drag; if (!d || ev.pointerId !== d.pid) return;
    if (!d.moved && Math.hypot(ev.clientX - d.x0, ev.clientY - d.y0) > 12) { d.moved = true; el.classList.add('dragging'); const gh = $('drag-ghost'); gh.innerHTML = ''; gh.appendChild(cardEl(d.id)); gh.hidden = false; }
    if (d.moved) { const gh = $('drag-ghost'); gh.style.left = ev.clientX + 'px'; gh.style.top = ev.clientY + 'px'; updateGhost(d.id, ev.clientX, ev.clientY); }
  };
  const up = (ev) => {
    const d = M && M.drag; if (!d || ev.pointerId !== d.pid) return;
    el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
    if (d.moved && ev.type === 'pointerup') tryPlace(d.i, ev.clientX, ev.clientY);
    else if (!d.moved) selectCard(M.sel === d.i ? -1 : d.i);
    cancelDrag(true);
  };
  el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
function cancelDrag(keepSel) {
  if (!M) return;
  if (M.drag) M.drag.el.classList.remove('dragging');
  M.drag = null; $('drag-ghost').hidden = true;
  if (!keepSel || M.sel < 0) { M.ghost.g.visible = false; M.ghost.forbid.visible = false; }
}
function selectCard(i) {
  M.sel = i;
  [...$('hand').children].forEach((c, k) => c.classList.toggle('sel', k === i));
  M.ghost.forbid.visible = i >= 0 && CARDS[M.sim.players[0].hand[i]].kind === 'unit';
  if (i < 0) M.ghost.g.visible = false;
  if (i >= 0) sfx.select();
}
function updateGhost(id, sx, sy) {
  const p = groundAt(sx, sy), G = M.ghost, C = CARDS[id];
  G.forbid.visible = C.kind === 'unit';
  if (!p) { G.g.visible = false; return; }
  const ok = M.sim.canPlace(0, id, p.x, p.z);
  G.g.visible = true; G.g.position.set(p.x, 0.05, p.z);
  G.mat.color.set(ok ? 0xffffff : 0xff3048);
  G.circle.visible = true; G.lane.visible = false;
  if (C.kind === 'spell' && C.spell.type === 'blast') G.circle.scale.setScalar(C.spell.radius);
  else if (C.kind === 'spell') { G.circle.visible = false; G.lane.visible = true; G.lane.scale.set(C.spell.radius * 2, 1, C.spell.length); }
  else G.circle.scale.setScalar(C.count === 3 ? 0.9 : 0.75);
}
function tryPlace(i, sx, sy) {
  const p = groundAt(sx, sy);
  const id = M.sim.players[0].hand[i];
  if (!p) return false;
  const P = M.sim.players[0];
  if (P.energy < CARDS[id].cost) { M.fx.text(p.x, 1, p.z, 'Pas assez de piles', 'hurt'); sfx.click(); return false; }
  if (!M.sim.canPlace(0, id, p.x, p.z)) { M.fx.text(p.x, 1, p.z, 'Pas ici !', 'hurt'); sfx.click(); return false; }
  const ok = M.sim.playCard(0, i, p.x, p.z);
  if (ok) { selectCard(-1); buildHand(true); }
  return ok;
}
// toucher le tapis quand une carte est choisie = la poser (avant le joystick)
window.addEventListener('pointerdown', (e) => {
  if (!M || state !== 'match' || paused || M.sel < 0 || !$('zone').contains(e.target)) return;
  e.stopPropagation(); e.preventDefault();
  tryPlace(M.sel, e.clientX, e.clientY);
  selectCard(-1);
}, { capture: true });
window.addEventListener('pointermove', (e) => { if (M && M.sel >= 0 && !M.drag && e.pointerType === 'mouse') updateGhost(M.sim.players[0].hand[M.sel], e.clientX, e.clientY); });
window.addEventListener('keydown', (e) => {
  if (!M || state !== 'match' || paused || !input.enabled) return;
  const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
  if (n >= 0) selectCard(M.sel === n ? -1 : n);
  if (e.code === 'Escape') selectCard(-1);
});

// ----- événements -> effets -----
const hexCol = (c) => new THREE.Color(c).getHex();
function addShake(a) { M.shake = Math.min(0.7, M.shake + a); }
function handleEvents() {
  const { sim, fx } = M;
  const me = sim.chiefs[0];
  for (const e of sim.drain()) {
    switch (e.type) {
      case 'card':
        sfx.shot(CARDS[e.card].kind === 'spell' ? 'lob' : 'bolt', 0.5);
        if (e.team === 1) fx.text(e.x, 1.5, e.z, CARDS[e.card].name, 'hurt');
        fx.ring(e.x, e.z, 1.2, TEAM[e.team], 0.4);
        break;
      case 'land': {
        const u = e.target;
        fx.emit(u.x, 0.2, u.z, { count: 8, color: 0xe8ecff, size: 0.4, life: 0.45, speed: 2, vy: 0.8, gravity: 0, drag: 3 });
        if (!u.flying) sfx.crate();
        break;
      }
      case 'attack': {
        const s = e.src, uv = M.units.get(s.uid);
        if (uv) uv.kick = 1;
        if (s.range >= 1) {
          const cat = s.card === 'catapulte';
          tracer(s, e.target, s.card === 'avion' ? 0xe8eef8 : s.card === 'robot' ? 0x7ff3ff : 0xd99a5b, cat ? 0.34 : 0.17, cat ? 2.4 : 0.25, cat ? 0.5 : 0.2);
        } else {
          // coup au corps à corps : petite étoile d'impact sur la cible
          const t = e.target;
          fx.emit(t.x, t.isBuilding ? 1.2 : 0.7, t.z, { count: 6, color: [0xffffff, 0xffd84a], size: 0.3, life: 0.25, speed: 3.5, vy: 1, gravity: 0 });
        }
        break;
      }
      case 'hit': {
        const t = e.target;
        const view = t.isChief ? M.chiefs[t.team] : t.isBuilding ? M.buildings[sim.buildings.indexOf(t)] : M.units.get(t.uid);
        if (view) view.flash = 1;
        const mine = e.src && e.src.team === 0, hurt = t === me;
        if (t.isChief || t.isBuilding || mine) fx.text(t.x, t.isBuilding ? (t.kind === 'totem' ? 5 : 3) : 1.6, t.z, String(Math.round(e.dmg)), hurt ? 'hurt' : mine ? 'mine' : '');
        const byChief = e.src && e.src.isChief;
        fx.emit(t.x, t.isBuilding ? 1.5 : 0.8, t.z, { count: byChief ? 14 : 5, color: [0xffffff, 0xffd84a, TEAM[t.team]], size: byChief ? 0.36 : 0.22, life: byChief ? 0.4 : 0.3, speed: byChief ? 4.5 : 2.5, vy: 2 });
        if (byChief) fx.ring(t.x, t.z, 1.1, 0xffffff, 0.25);
        if (hurt) { sfx.hurt(); addShake(0.14); } else if (e.src === me) { sfx.hit(true); addShake(0.05); }
        break;
      }
      case 'down': {
        const t = e.target;
        if (t.isBuilding) {
          fx.emit(t.x, 1.5, t.z, { count: 40, color: [0xffd84a, 0x4fb8ff, 0xff4f5e, 0x5ee0a0, 0xffffff], size: 0.35, life: 1.1, speed: 6, vy: 6, gravity: 9, spread: 1 });
          fx.ring(t.x, t.z, 3.5, 0xffd84a, 0.6);
          sfx.boom(true); addShake(0.5); M.hitStop = 0.12;
          banner(t.team === 1 ? '★ TOUR DÉTRUITE !' : 'TA TOUR EST TOMBÉE', t.team === 1 ? '' : '#ff7a86', 1100);
        } else if (t.isChief) {
          fx.emit(t.x, 0.8, t.z, { count: 26, color: [TEAM[t.team], 0xffd84a, 0xffffff], size: 0.32, life: 0.8, speed: 5, vy: 4 });
          fx.ring(t.x, t.z, 2.2, TEAM[t.team], 0.5);
          sfx.ko(t.team === 1);
          if (t.team === 1) fx.text(t.x, 2, t.z, 'K.O. !', 'big');
          addShake(0.25);
        } else {
          fx.emit(t.x, t.flying ? 1.9 : 0.5, t.z, { count: 12, color: [TEAM[t.team], 0xffffff, 0xffd84a], size: 0.26, life: 0.55, speed: 3.5, vy: 3 });
          if (Math.random() < 0.6) sfx.hit(false);
        }
        break;
      }
      case 'boom':
        fx.emit(e.x, 0.3, e.z, { count: 22, color: [0xffd84a, 0xff8a2f, 0xfff3c0], size: 0.38, life: 0.55, speed: e.r * 4, vy: 3, spread: e.r * 0.5 });
        fx.ring(e.x, e.z, e.r * 1.2, 0xfff3c0, 0.4); sfx.boom(false); addShake(0.12);
        break;
      case 'blast':
        fx.emit(e.x, 0.4, e.z, { count: 60, color: [0xff5fa2, 0xffd84a, 0x4fb8ff, 0x5ee0a0, 0xb46cff, 0xffffff], size: 0.32, life: 1.0, speed: e.r * 4.2, vy: 6, gravity: 8, spread: 0.6 });
        fx.ring(e.x, e.z, e.r * 1.15, 0xff5fa2, 0.45); sfx.boom(true); addShake(0.35);
        break;
      case 'shot': {
        const cv = M.chiefs[e.src.team]; cv.kick = 1;
        sfx.shot(e.kind, e.src === me ? 1 : 0.5);
        // éclair de départ devant le Chef
        const f = e.src.face, mx = e.src.x + Math.sin(f) * 0.7, mz = e.src.z + Math.cos(f) * 0.7;
        fx.emit(mx, 0.9, mz, { count: 9, color: [0xffffff, 0xffd84a, 0xff9a3a], size: 0.32, life: 0.22, speed: 3, vy: 0.6, gravity: 0 });
        fx.ring(mx, mz, 0.8, 0xffffff, 0.18);
        break;
      }
      case 'impact': case 'fizzle':
        fx.emit(e.x, 0.6, e.z, { count: 4, color: 0xffffff, size: 0.2, life: 0.3, speed: 1.5, vy: 1, gravity: 0 });
        break;
      case 'spawn':
        fx.ring(e.target.x, e.target.z, 1.5, TEAM[e.target.team], 0.5);
        if (e.target === me) sfx.spawn();
        break;
      case 'super': {
        const c = e.src, cv = M.chiefs[c.team]; cv.kick = 1; cv.flash = 0.8;
        fx.ring(c.x, c.z, 2.6, 0xffd84a, 0.45); fx.ring(c.x, c.z, 1.4, 0xffffff, 0.3);
        fx.emit(c.x, 1, c.z, { count: 30, color: [0xffd84a, 0xffffff, TEAM[c.team]], size: 0.36, life: 0.6, speed: 6, vy: 3, gravity: 3 });
        fx.text(c.x, 2.4, c.z, CHIEFS[c.heroId].super.name.toUpperCase() + ' !', 'big');
        sfx.superReady(); sfx.shot(e.kind === 'charge' ? 'charge' : e.kind === 'bigbomb' ? 'bigbomb' : 'pierce', 1);
        addShake(0.25);
        if (c === me && M.coach && M.coach.step === 2) coachNext();
        break;
      }
      case 'super-ready':
        if (e.src === me) { sfx.superReady(); fx.text(me.x, 2.2, me.z, 'SUPER PRÊT !', 'big'); $('joySuper').classList.add('pop'); setTimeout(() => $('joySuper').classList.remove('pop'), 600); }
        break;
      case 'slow':
        fx.ring(e.x, e.z, e.r * 1.1, 0x7fd6ff, 0.6); fx.ring(e.x, e.z, e.r * 0.7, 0xffffff, 0.5);
        fx.emit(e.x, 1.4, e.z, { count: 26, color: [0x7fd6ff, 0xffffff, 0xff8cc0], size: 0.34, life: 1.6, speed: 2, vy: 1.2, gravity: -0.4, spread: e.r });
        sfx.superReady();
        break;
      case 'end': onEnd(e.winner); break;
    }
  }
}

function banner(text, color, ms) {
  const el = $('banner');
  el.hidden = false; el.textContent = text; el.style.color = color || '';
  el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
  clearTimeout(banner.t);
  if (ms) banner.t = setTimeout(() => { if (state === 'match' && M && !M.sim.ended) el.hidden = true; }, ms);
}

// ----- HUD -----
let lastKey = '';
function updateHud(dt) {
  const { sim } = M, P = sim.players[0];
  const t = Math.ceil(sim.timeLeft), key = `${t}|${sim.destroyed[0]}|${sim.destroyed[1]}`;
  if (key !== lastKey) {
    lastKey = key;
    $('timer').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    $('stars0').textContent = sim.destroyed[0]; $('stars1').textContent = sim.destroyed[1];
  }
  if (sim.dawn && !M.dawnShown) { M.dawnShown = true; $('timer').classList.add('dawn'); banner("L'AUBE ! PILES ×2", '#ffb36b', 1600); sfx.superReady(); playMusic('aube', 0.5); }
  $('energy-fill').style.width = (P.energy * 10).toFixed(1) + '%';
  $('energy-num').textContent = Math.floor(P.energy);
  buildHand(false);
  [...$('hand').children].forEach((c, i) => c.classList.toggle('poor', CARDS[P.hand[i]].cost > P.energy));
  const c0 = sim.chiefs[0], pips = $('joyA').querySelectorAll('.ammo i');
  pips.forEach((pp, i) => pp.style.setProperty('--f', Math.max(0, Math.min(1, c0.ammo - i)).toFixed(2)));
  $('joyA').classList.toggle('empty', c0.ammo < 1 || c0.dead);
  $('joySuper').style.setProperty('--p', c0.superC.toFixed(3));
  $('joySuper').classList.toggle('ready', c0.superC >= 1 && !c0.dead);
  if (M.coach) updateCoach(dt);
  const r = $('respawn'), c = sim.chiefs[0];
  if (c.dead && !sim.ended) { r.hidden = false; r.textContent = `Ton Chef revient dans ${Math.ceil(c.respawnT)}`; } else r.hidden = true;
  if (M.hintT > 0) { M.hintT -= dt; if (M.hintT <= 0) $('hint').style.opacity = '0'; }
}

// ----- tutoriel du premier duel : trois bulles d'aide qui avancent quand tu fais l'action -----
const COACH = [
  { txt: 'Glisse une carte sur TON côté du tapis pour appeler des renforts !', at: 'hand' },
  { txt: 'Bouge ton Chef avec le joystick, et tire avec le bouton orange !', at: 'atk' },
  { txt: "Touche l'ennemi pour remplir l'étoile, puis lance ton SUPER !", at: 'sup' },
];
function coachNext() { if (!M || !M.coach) return; M.coach.step++; M.coach.t = 0; if (M.coach.step >= COACH.length) { M.coach = null; $('coach').hidden = true; save.tuto = true; persist(); } }
function updateCoach(dt) {
  const C = M.coach, el = $('coach');
  if (!input.enabled || M.sim.ended) { el.hidden = true; return; }
  C.t += dt;
  const step = COACH[C.step];
  el.hidden = false; el.dataset.at = step.at;
  if ($('coach-txt').textContent !== step.txt) $('coach-txt').textContent = step.txt;
  if (C.step === 0 && M.sim.players[0].cards > 0) coachNext();
  if (C.step === 2 && C.t > 4 && M.sim.chiefs[0].superC < 1) M.sim.chiefs[0].superC = Math.max(M.sim.chiefs[0].superC, Math.min(1, C.t / 12));
}

function onEnd(winner) {
  input.enabled = false; input.reset(); cancelDrag(); selectCard(-1);
  M.endT = 0;
  const res = winner === -1 ? 'draw' : winner === 0 ? 'win' : 'lose';
  M.result = res;
  banner(res === 'win' ? 'VICTOIRE !' : res === 'lose' ? 'DÉFAITE' : 'ÉGALITÉ', res === 'lose' ? '#ff7a86' : res === 'draw' ? '#ffffff' : '');
  if (!sting(res === 'win' ? 'victoire' : 'defaite')) { if (res === 'win') sfx.win(); else sfx.lose(); }
  const before = unlockedAt(save.trophies);
  const rw = reward(res, M.sim.destroyed[0]);
  M.trophyDelta = Math.max(-save.trophies, rw.trophies);
  M.goldDelta = rw.gold;
  save.trophies += M.trophyDelta; save.gold += rw.gold; save.best = Math.max(save.best || 0, save.trophies);
  const after = unlockedAt(save.trophies);
  M.unlocked = [...after.chiefs.filter((c) => !before.chiefs.includes(c)).map((c) => CHIEFS[c].name), ...after.cards.filter((c) => !before.cards.includes(c)).map((c) => CARDS[c].name)];
  if (!AUTO) save.tuto = true;
  persist();
}
function showEnd() {
  $('banner').hidden = true;
  const { sim, result } = M;
  const t = $('end-title');
  t.textContent = result === 'win' ? 'VICTOIRE !' : result === 'lose' ? 'DÉFAITE' : 'ÉGALITÉ';
  t.className = 'end-banner ol' + (result === 'lose' ? ' lose' : result === 'draw' ? ' draw' : '');
  $('end-s0').textContent = sim.destroyed[0]; $('end-s1').textContent = sim.destroyed[1];
  const win = result === 'win';
  $('end-line').textContent = {
    totem: win ? 'Le Totem des Briques est tombé. Les Peluches dorment sur le lit !' : 'Ton Totem est tombé… les Briques gardent le lit cette nuit.',
    towers: win ? "À l'aube, tu as fait tomber plus de tours." : "À l'aube, les Briques ont fait tomber plus de tours.",
    damage: win ? "Autant de tours tombées, mais tu as plus abîmé leur Totem." : "Autant de tours tombées, mais les Briques ont plus abîmé ton Totem.",
    draw: "L'aube se lève, personne n'a cédé.",
  }[sim.endReason] || '';
  $('end-trophies').textContent = (M.trophyDelta >= 0 ? '+' : '') + M.trophyDelta;
  $('end-gold').textContent = '+' + M.goldDelta;
  const un = $('unlock');
  un.hidden = !M.unlocked.length;
  if (M.unlocked.length) un.textContent = 'Nouveau : ' + M.unlocked.join(', ') + ' !';
  // le coffre à jouets saute, s'ouvre, et les récompenses en sortent
  const chest = $('chest'), rws = $('rewards');
  chest.className = 'chest' + (result === 'win' ? ' gold' : '');
  rws.classList.remove('out'); un.classList.remove('out');
  setTimeout(() => { chest.classList.add('bounce'); sfx.crate(); }, 350);
  setTimeout(() => { chest.classList.add('open'); rws.classList.add('out'); sfx.superReady(); if (M.unlocked.length) { un.classList.add('out'); setTimeout(() => sfx.win(), 300); } }, 1100);
  state = 'end';
  show('hud', 'end');
  if (result === 'win') for (let i = 0; i < 4; i++) setTimeout(() => M && M.fx.emit((Math.random() - 0.5) * 8, 4, (Math.random() - 0.5) * 8, { count: 30, color: [0xffd84a, 0x4fb8ff, 0xff5fa2, 0xffffff], size: 0.22, life: 1.4, speed: 4, vy: 6, gravity: 7 }), i * 250);
}

function updateMatch(dt, time) {
  const { sim } = M;
  if (M.countdown > 0) {
    M.countdown -= dt;
    const now = Math.max(0, Math.ceil(M.countdown));
    if (now !== M.lastBeep) {
      M.lastBeep = now;
      if (now > 0) { banner(String(now)); sfx.beep(false); }
      else { banner('AU TAPIS !', '', 800); sfx.beep(true); input.enabled = true; }
    }
  } else if (!sim.ended) {
    if (M.hitStop > 0) { M.hitStop -= dt; dt *= 0.1; }
    const c = sim.chiefs[0];
    if (!AUTO) { const mv = input.enabled ? input.read() : { mx: 0, mz: 0 }; const w = screenToWorld(mv.mx, mv.mz); c.input.mx = w.x; c.input.mz = w.z; }
    const n = Math.max(1, Math.ceil(dt / (1 / 60)));
    for (let i = 0; i < n && !sim.ended; i++) sim.update(dt / n);
    handleEvents();
  } else {
    handleEvents();
    M.endT += dt;
    if (M.endT > 2.4 && state === 'match') showEnd();
  }
  placeCamera();
  M.shake = Math.max(0, M.shake - dt * 1.8);
  const sh = M.shake * M.shake;
  M.camera.position.x += (Math.random() - 0.5) * sh; M.camera.position.y += (Math.random() - 0.5) * sh; M.camera.position.z += (Math.random() - 0.5) * sh;
  M.room.update(dt, time);
  updateViews(dt, time);
  syncProjectiles(dt);
  updateAim(dt, time);
  if (M.sel >= 0 && !M.drag && !input.mouse.has) M.ghost.g.visible = false;
  M.fx.update(dt, M.camera, innerWidth, innerHeight);
  updateHud(dt);
}

// ---------- Boucle ----------
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  lobby.camera.aspect = w / h;
  const narrow = w / h < 0.9, short = h < 480 && !narrow;
  lobby.camera.position.set(0, narrow ? 3.2 : short ? 2.6 : 2.7, narrow ? 12.5 : short ? 9.4 : 8.6);
  lobby.camera.lookAt(0, narrow ? 1.5 : short ? 1.25 : 1.2, 2.6);
  lobby.camera.updateProjectionMatrix();
  if (M) { M.camera.aspect = w / h; M.camera.updateProjectionMatrix(); placeCamera(); }
}
addEventListener('resize', resize);

const perf = { frames: 0, t: 0, ratio: renderer.getPixelRatio() };
function adaptQuality(realDt) {
  perf.frames++; perf.t += realDt;
  if (perf.t < 2) return;
  const fps = perf.frames / perf.t; perf.frames = 0; perf.t = 0;
  if (fps < 45 && perf.ratio > 0.75) { perf.ratio = Math.max(0.75, perf.ratio - 0.25); renderer.setPixelRatio(perf.ratio); resize(); }
}
let last = performance.now(), time = 0, errors = 0;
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
      const h = lobby.chief;
      if (h) {
        lobby.jump = Math.max(0, lobby.jump - dt * 2.2);
        const j = lobby.jump;
        h.root.position.y = 0.45 + Math.sin((1 - j) * Math.PI) * j * 0.7;
        h.root.rotation.y = Math.sin(lobby.t * 0.6) * 0.4 + j * Math.PI * 2;
        h.body.scale.set(1, 1 + Math.sin(lobby.t * 2.6) * 0.03, 1);
      }
      if (lobby.toupie && lobby.toupie.spin) lobby.toupie.spin.rotation.y += dt * 18;
      for (const k of ['nounours', 'robot', 'pions']) if (lobby[k]) lobby[k].body.position.y = Math.abs(Math.sin(lobby.t * 2 + k.length)) * 0.06;
      lobby.room.update(dt, lobby.t);
      renderer.render(lobby.scene, lobby.camera);
    }
  } catch (err) {
    errors++; console.error(err);
    if (errors > 5 && M) { fade(toLobby); errors = 0; }
  }
}

// ---------- Démarrage ----------
const fontReady = document.fonts ? Promise.race([document.fonts.load('40px "Lilita One"'), new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve();
fontReady.then(() => {
  renderArt();
  lobby.chiefId = null; setLobbyChief(save.chief);
  updateTrophies(); refreshToggles(); resize(); show('lobby');
  const b = $('boot'); b.classList.add('gone'); setTimeout(() => b.remove(), 600);
});
setLobbyChief(save.chief);
resize();
show('lobby');
requestAnimationFrame(frame);

// Bouton Retour d'Android : renvoie true si le jeu a géré l'appui (sinon l'appli se ferme)
window.__retour = () => {
  if (state === 'match' && M && !M.sim.ended) { pause(!paused); return true; }
  if (state === 'end') { fade(toLobby); return true; }
  if (state === 'select' || !$('settings').hidden) { state = 'lobby'; show('lobby'); return true; }
  return false;
};

// Accès de test (Playwright)
window.__totem = {
  get state() { return state; }, get match() { return M && M.sim; }, get paused() { return paused; }, input,
  get info() { return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; }, music: () => musicState(), get pixelRatio() { return perf.ratio; },
  start: () => startMatch(), toLobby: () => toLobby(), place: (i, sx, sy) => tryPlace(i, sx, sy),
  screenOf: (x, z) => (M ? project(x, 0, z) : null),
};
