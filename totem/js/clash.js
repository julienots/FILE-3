// Simulation de Totem Clash : piles, cartes, unités, tours, Chefs, sorts, fin de match, bots. Aucun rendu.
import { W, H, toWorld, toTile, createLevel } from './layout.js';
import { CHIEFS, CARDS, BUILDINGS } from './data.js';
import { LEVEL_BONUS } from './progression.js';

const ASSIST = 20 * Math.PI / 180, MAX_E = 10, E_RATE = 1 / 2.8, START_E = 5, DEPLOY = 1, AGGRO = 6, CHIEF_RESPAWN = 5, DAWN = 60;
const DEFAULT_DECK = ['pions', 'nounours', 'toupie', 'avion', 'robot', 'catapulte', 'bille', 'petard'];

export function createClash(opts = {}) {
  const {
    chiefs = ['pompon', 'brikko'], decks = [DEFAULT_DECK, DEFAULT_DECK], ai = [false, true],
    seed = 1, duration = 180, shuffle = true, names = ['Toi', 'Bot'], levels = [{}, {}], botSkill = [0.6, 0.6], rng = null,
  } = opts;
  let s = Math.max(1, Math.floor(seed)) % 2147483647;
  const rand = rng || (() => (s = (s * 16807) % 2147483647) / 2147483647);
  const level = createLevel();
  const events = [];
  const units = [], projectiles = [], pending = [];
  let uid = 0, pid = 0;

  const buildings = level.buildings.map((b, i) => {
    const st = BUILDINGS[b.kind];
    return { ...b, id: 'b' + i, hp: st.hp, maxHp: st.hp, range: st.range, dmg: st.dmg, rate: st.rate, cd: 0, radius: st.radius, dead: false, isBuilding: true };
  });
  const totemOf = (t) => buildings.find((b) => b.team === t && b.kind === 'totem');
  const front = (t) => { const tt = totemOf(t); return { x: tt.x, z: tt.z + (t === 0 ? -2.4 : 2.4) }; };

  const players = [0, 1].map((t) => {
    let d = decks[t].slice();
    if (shuffle) d = d.map((v) => [rand(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    return { team: t, energy: START_E, hand: d.slice(0, 4), queue: d.slice(4), name: names[t], cards: 0 };
  });

  const chiefList = [0, 1].map((t) => {
    const C = CHIEFS[chiefs[t]];
    const f = front(t);
    return {
      id: 'chief' + t, team: t, heroId: chiefs[t], H: C, isChief: true, radius: C.radius, name: names[t],
      x: f.x, z: f.z, vx: 0, vz: 0, face: t === 0 ? Math.PI : 0, hp: C.hp, maxHp: C.hp, ammo: 3, fireCd: 0,
      dead: false, respawnT: 0, invuln: 0, lastCombat: -99, input: { mx: 0, mz: 0 }, superC: 0, dash: null, slowT: 0, slowF: 1,
      ai: { think: 0, react: 0.6, target: null, strafe: 1, goal: null },
    };
  });

  const m = {
    level, players, units, buildings, projectiles, events, chiefs: chiefList, rand,
    timeLeft: duration, clock: 0, ended: false, winner: null, dawn: false,
    destroyed: [0, 0], totemDamage: [0, 0], ai: ai.slice(),
    drain() { return events.splice(0, events.length); },
    place(e, x, z) { e.x = x; e.z = z; e.vx = e.vz = 0; },
    canPlace, playCard, fire, damage, update, nextStep, los,
  };

  // ---------- géométrie ----------
  // collisions cercle / cases : les poussées de toutes les cases touchées sont additionnées puis appliquées
  // (résultat indépendant de l'ordre de parcours, donc identique pour deux camps en miroir)
  function resolve(e) {
    const r = e.radius;
    for (let k = 0; k < 2; k++) {
      const { c: c0, r: r0 } = toTile(e.x, e.z);
      let px = 0, pz = 0;
      for (let rr = r0 - 1; rr <= r0 + 1; rr++) for (let cc = c0 - 1; cc <= c0 + 1; cc++) {
        if (!level.blocksGround(cc, rr)) continue;
        const { x: tx, z: tz } = toWorld(cc, rr);
        const nx = Math.max(tx - 0.5, Math.min(e.x, tx + 0.5)), nz = Math.max(tz - 0.5, Math.min(e.z, tz + 0.5));
        const dx = e.x - nx, dz = e.z - nz, d = Math.hypot(dx, dz);
        if (d >= r) continue;
        if (d > 1e-6) { px += (dx / d) * (r - d); pz += (dz / d) * (r - d); }
        else { const ox = e.x - tx, oz = e.z - tz; if (Math.abs(ox) > Math.abs(oz)) px += tx + Math.sign(ox || 1) * (0.5 + r) - e.x; else pz += tz + Math.sign(oz || 1) * (0.5 + r) - e.z; }
      }
      if (!px && !pz) break;
      e.x += px; e.z += pz;
    }
  }
  function move(e, dx, dz) {
    if (e.flying) { e.x = Math.max(-W / 2 + 0.3, Math.min(W / 2 - 0.3, e.x + dx)); e.z = Math.max(-H / 2 + 0.3, Math.min(H / 2 - 0.3, e.z + dz)); return; }
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.15));
    for (let i = 0; i < n; i++) { e.x += dx / n; resolve(e); e.z += dz / n; resolve(e); }
  }
  function los(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.2);
    for (let i = 1; i < n; i++) { const t = toTile(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n); const ch = level.at(t.c, t.r); if (ch === 'X' || ch === 'O') return false; }
    return true;
  }
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const edge = (a, b) => dist(a, b) - (a.radius || 0) - (b.radius || 0);

  // ---------- chemins : champ BFS multi-sources (une case ou un bâtiment) ----------
  const fields = new Map();
  let fv = -1;
  function field(key, seeds) {
    if (fv !== level.version) { fields.clear(); fv = level.version; }
    let f = fields.get(key);
    if (f) return f;
    f = new Int16Array(W * H).fill(-1);
    const q = [];
    for (const [c, r] of seeds) if (!level.blocksGround(c, r) && f[r * W + c] === -1) { f[r * W + c] = 0; q.push(r * W + c); }
    for (let qi = 0; qi < q.length; qi++) {
      const cur = q[qi], c = cur % W, r = (cur - c) / W;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dc && !dr) continue;
        const nc = c + dc, nr = r + dr;
        if (level.blocksGround(nc, nr) || (dc && dr && (level.blocksGround(c + dc, r) || level.blocksGround(c, r + dr)))) continue;
        const k = nr * W + nc;
        if (f[k] === -1) { f[k] = f[cur] + 1; q.push(k); }
      }
    }
    fields.set(key, f);
    return f;
  }
  function seedsFor(target) {
    if (target.isBuilding) {
      const out = [];
      for (const [c, r] of target.cells) for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) out.push([c + dc, r + dr]);
      return ['B' + target.id, out];
    }
    const t = toTile(target.x, target.z);
    return ['T' + (t.r * W + t.c), [[t.c, t.r]]];
  }
  // Prochain point vers la cible ; départage symétrique (distance BFS, puis à vol d'oiseau, puis côté droit).
  function nextStep(fx, fz, target) {
    const a = toTile(fx, fz);
    const [key, seeds] = seedsFor(target);
    const f = field(key, seeds);
    const here = level.blocksGround(a.c, a.r) ? -1 : f[a.r * W + a.c];
    if (here === 0) return { x: target.x, z: target.z };
    if (here < 0) return null;
    const hw = toWorld(a.c, a.r), gx = target.x - hw.x, gz = target.z - hw.z;
    let best = null, bk = null;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dc && !dr) continue;
      const nc = a.c + dc, nr = a.r + dr;
      if (level.blocksGround(nc, nr) || (dc && dr && (level.blocksGround(a.c + dc, a.r) || level.blocksGround(a.c, a.r + dr)))) continue;
      const v = f[nr * W + nc];
      if (v < 0 || v >= here) continue;
      const w = toWorld(nc, nr);
      const key2 = [v, Math.hypot(target.x - w.x, target.z - w.z), -(gx * dr - gz * dc)];
      if (!bk || key2[0] < bk[0] || (key2[0] === bk[0] && (key2[1] < bk[1] - 1e-9 || (Math.abs(key2[1] - bk[1]) <= 1e-9 && key2[2] < bk[2])))) { bk = key2; best = w; }
    }
    return best;
  }
  // déplacement voulu vers la cible (calculé sans bouger : appliqué après les décisions de tous)
  function steerVec(e, target, dt) {
    let tx = target.x, tz = target.z;
    if (!e.flying) { const n = nextStep(e.x, e.z, target); if (!n) return null; tx = n.x; tz = n.z; }
    const dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz);
    if (d < 1e-4) return null;
    const st = Math.min(d, e.speed * dt);
    e.face = Math.atan2(dx, dz);
    return [(dx / d) * st, (dz / d) * st];
  }
  function steer(e, target, dt) {
    let tx = target.x, tz = target.z;
    if (!e.flying) { const n = nextStep(e.x, e.z, target); if (!n) return; tx = n.x; tz = n.z; }
    const dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz);
    if (d < 1e-4) return;
    const st = Math.min(d, e.speed * dt);
    move(e, (dx / d) * st, (dz / d) * st);
    e.face = Math.atan2(dx, dz);
  }

  // ---------- cartes ----------
  function canPlace(team, cardId, x, z) {
    const card = CARDS[cardId];
    if (!card) return false;
    if (Math.abs(x) > W / 2 - 0.3 || Math.abs(z) > H / 2 - 0.3) return false;
    if (card.kind === 'spell') return true;
    if (team === 0 ? z <= 0.5 : z >= -0.5) return false;
    const t = toTile(x, z);
    return !level.blocksGround(t.c, t.r);
  }
  function playCard(team, i, x, z) {
    if (m.ended) return false;
    const P = players[team], id = P.hand[i], card = CARDS[id];
    if (!card || P.energy < card.cost || !canPlace(team, id, x, z)) return false;
    P.energy -= card.cost; P.cards++;
    const lv = 1 + LEVEL_BONUS * (((levels[team] || {})[id] || 1) - 1);
    P.hand[i] = P.queue.shift(); P.queue.push(id);
    if (card.kind === 'unit') {
      const offs = card.count === 3 ? [[0, -0.45], [-0.42, 0.25], [0.42, 0.25]] : [[0, 0]];
      for (const [ox, oz] of offs) {
        const U = card.unit;
        const u = { uid: ++uid, team, card: id, x: x + ox, z: z + (team === 0 ? oz : -oz), vx: 0, vz: 0, face: team === 0 ? Math.PI : 0,
          hp: Math.round(U.hp * lv), maxHp: Math.round(U.hp * lv), dmg: Math.round(U.dmg * lv), rate: U.rate, range: U.range, speed: U.speed, radius: U.radius,
          flying: !!U.flying, air: !!U.air, buildingsOnly: !!U.buildingsOnly, cd: 0.3, think: 0, target: null, deployT: DEPLOY, dead: false, slowT: 0, slowF: 1 };
        if (!u.flying) resolve(u);
        units.push(u);
      }
    } else if (card.spell.type === 'blast') {
      pending.push({ type: 'blast', team, x, z, t: card.spell.delay, ...card.spell, dmg: Math.round(card.spell.dmg * lv), bdmg: Math.round(card.spell.bdmg * lv) });
    } else if (card.spell.type === 'slow') {
      pending.push({ ...card.spell, type: 'slow', team, x, z, t: card.spell.delay });
    } else if (card.spell.type === 'roll') {
      projectiles.push({ id: ++pid, kind: 'roll', team, x, z, y: 0.5, dx: 0, dz: team === 0 ? -1 : 1, speed: card.spell.speed, range: card.spell.length, traveled: 0,
        r: card.spell.radius, dmg: Math.round(card.spell.dmg * lv), bdmg: Math.round(card.spell.bdmg * lv), hits: new Set(), owner: chiefList[team] });
    }
    events.push({ type: 'card', team, card: id, x, z });
    return true;
  }

  // ---------- dégâts ----------
  function damage(target, amount, src, cause) {
    if (m.ended || target.dead || (target.invuln > 0)) return false;
    if (target.deployT > 0) return false;
    target.hp -= amount;
    const srcTeam = src ? src.team : -1;
    if (target.isBuilding && target.kind === 'totem' && srcTeam >= 0) m.totemDamage[srcTeam] += target.hp < 0 ? amount + target.hp : amount;
    if (target.isChief) target.lastCombat = m.clock;
    if (src && src.isChief && cause !== 'super' && src.H.super && src.superC < 1) {
      src.superC = Math.min(1, src.superC + amount / src.H.super.charge);
      if (src.superC >= 1) events.push({ type: 'super-ready', src });
    }
    events.push({ type: 'hit', target, src, dmg: amount, x: target.x, z: target.z, cause });
    if (target.hp <= 0) kill(target, src);
    return true;
  }
  function kill(target, src) {
    target.hp = 0; target.dead = true;
    events.push({ type: 'down', target, src, x: target.x, z: target.z });
    if (target.isChief) target.respawnT = CHIEF_RESPAWN;
    else if (target.isBuilding) {
      level.clearCells(target.cells);
      if (src) m.destroyed[src.team]++;
      if (target.kind === 'totem') end(src ? src.team : 1 - target.team, 'totem');
    } else {
      const i = units.indexOf(target); if (i >= 0) units.splice(i, 1);
    }
  }
  function end(w, reason) {
    if (m.ended) return;
    m.ended = true; m.winner = w; m.endReason = reason;
    events.push({ type: 'end', winner: w, reason });
  }

  // ---------- ciblage ----------
  const canHit = (a, e) => !e.dead && !(e.deployT > 0) && e.team !== a.team && (a.buildingsOnly ? e.isBuilding : true) && (e.flying ? (a.air || a.isBuilding || a.isChief) : true);
  function acquire(a, aggro) {
    let best = null, bd = Infinity;
    // égalité de distance : chaque camp prend la cible à sa droite (règle identique pour les deux camps en miroir)
    const right = (e) => (a.team === 0 ? e.x : -e.x);
    const consider = (e, bonus = 0) => { if (!canHit(a, e)) return; const d = edge(a, e) + bonus; if (d < bd - 1e-9 || (Math.abs(d - bd) <= 1e-9 && best && right(e) > right(best))) { bd = d; best = e; } };
    if (!a.buildingsOnly) {
      for (const e of units) if (edge(a, e) <= aggro) consider(e);
      for (const c of chiefList) if (edge(a, c) <= aggro) consider(c, 0.3);
    }
    if (!best && !a.isBuilding) {
      // sinon : le bâtiment ennemi le plus proche (les tours avant le Totem)
      for (const b of buildings) if (b.team !== a.team && !b.dead) consider(b, b.kind === 'totem' && buildings.some((x) => x.team === b.team && x.kind === 'cube' && !x.dead && Math.sign(x.x) === Math.sign(a.x || (a.team === 0 ? -1e-4 : 1e-4))) ? 50 : 0);
    }
    return best;
  }

  // ---------- Chefs ----------
  function fire(c, dx = 0, dz = 0, kind = 'attack') {
    if (kind === 'super') return fireSuper(c, dx, dz);
    if (m.ended || c.dead || c.ammo < 1 || c.fireCd > 0) return false;
    const A = c.H.attack, range = c.H.range;
    let len = Math.hypot(dx, dz);
    if (!(len > 1e-6)) {
      const t = autoTarget(c);
      if (t) { dx = t.x - c.x; dz = t.z - c.z; } else { dx = Math.sin(c.face) * range * 0.7; dz = Math.cos(c.face) * range * 0.7; }
      len = Math.hypot(dx, dz) || 1;
    } else {
      const best = assistTarget(c, dx, dz);
      if (best) { dx = best.x - c.x; dz = best.z - c.z; len = Math.hypot(dx, dz); }
    }
    const ux = dx / len, uz = dz / len;
    c.face = Math.atan2(ux, uz); c.ammo -= 1; c.fireCd = 0.3; c.lastCombat = m.clock;
    const base = { team: c.team, owner: c, hits: new Set(), traveled: 0, y: 0.6, x: c.x + ux * 0.4, z: c.z + uz * 0.4 };
    if (A.type === 'spread') {
      for (let i = 0; i < A.pellets; i++) {
        const a = Math.atan2(ux, uz) + (i / (A.pellets - 1) - 0.5) * A.spread;
        projectiles.push({ ...base, id: ++pid, hits: new Set(), kind: 'pellet', dx: Math.sin(a), dz: Math.cos(a), speed: A.speed, range, dmg: A.dmg, r: 0.25 });
      }
    } else if (A.type === 'bolt') {
      projectiles.push({ ...base, id: ++pid, kind: 'bolt', dx: ux, dz: uz, speed: A.speed, range, dmg: A.dmg, r: 0.3 });
    } else {
      const d = Math.max(0.8, Math.min(len, range));
      projectiles.push({ ...base, id: ++pid, kind: 'lob', sx: c.x, sz: c.z, tx: c.x + ux * d, tz: c.z + uz * d, dx: ux, dz: uz, t: 0, T: 0.45 + d * 0.05, arc: 1.6 + d * 0.12, dmg: A.dmg, radius: A.radius });
    }
    events.push({ type: 'shot', src: c, kind: A.type, x: c.x, z: c.z });
    return true;
  }
  function fireSuper(c, dx, dz) {
    if (m.ended || c.dead || c.superC < 1 || c.dash) return false;
    const S = c.H.super, range = S.range || c.H.range * 1.15;
    let len = Math.hypot(dx, dz);
    if (!(len > 1e-6)) {
      const t = autoTarget(c) || acquire({ ...c, isChief: false, air: true }, 0);
      if (t) { dx = t.x - c.x; dz = t.z - c.z; } else { dx = Math.sin(c.face); dz = Math.cos(c.face); }
      len = Math.hypot(dx, dz) || 1;
    } else if (S.type !== 'charge') {
      const best = assistTarget(c, dx, dz);
      if (best) { dx = best.x - c.x; dz = best.z - c.z; len = Math.hypot(dx, dz); }
    }
    const ux = dx / len, uz = dz / len;
    c.superC = 0; c.face = Math.atan2(ux, uz); c.lastCombat = m.clock;
    const base = { team: c.team, owner: c, hits: new Set(), traveled: 0, y: 0.7, x: c.x + ux * 0.4, z: c.z + uz * 0.4, isSuper: true };
    if (S.type === 'barrage') {
      for (let i = 0; i < S.count; i++) {
        const a = Math.atan2(ux, uz) + (i / (S.count - 1) - 0.5) * S.spread;
        projectiles.push({ ...base, id: ++pid, hits: new Set(), kind: 'bolt', dx: Math.sin(a), dz: Math.cos(a), speed: S.speed, range, dmg: S.dmg, r: 0.32 });
      }
    } else if (S.type === 'charge') {
      c.dash = { dx: ux, dz: uz, t: S.range / 12, speed: 12, hit: new Set(), dmg: S.dmg };
    } else {
      const d = Math.max(1, Math.min(len, range));
      projectiles.push({ ...base, id: ++pid, kind: 'lob', big: true, sx: c.x, sz: c.z, tx: c.x + ux * d, tz: c.z + uz * d, dx: ux, dz: uz, t: 0, T: 0.55 + d * 0.05, arc: 2.4 + d * 0.15, dmg: S.dmg, bdmg: S.bdmg, radius: S.radius });
    }
    events.push({ type: 'super', src: c, kind: S.type, x: c.x, z: c.z });
    return true;
  }
  // la cible que toucherait un appui court (affichée sous l'ennemi)
  function autoTarget(c) {
    if (c.dead) return null;
    let best = null, bd = Infinity;
    for (const e of [...units, ...chiefList]) {
      if (e.team === c.team || e.dead || e.deployT > 0) continue;
      const d = edge(c, e);
      if (d <= c.H.range && d < bd) { bd = d; best = e; }
    }
    if (best) return best;
    for (const b of buildings) if (b.team !== c.team && !b.dead && edge(c, b) <= c.H.range) { const d = edge(c, b); if (d < bd) { bd = d; best = b; } }
    return best;
  }
  m.autoTarget = autoTarget;
  // aide à la visée : l'ennemi à portée le plus proche de la direction visée, à moins de 20°
  function assistTarget(c, dx, dz) {
    const range = c.H.range, a0 = Math.atan2(dx, dz);
    let best = null, bestA = ASSIST;
    for (const e of [...units, ...chiefList]) {
      if (e.team === c.team || e.dead || e.deployT > 0) continue;
      if (dist(c, e) > range * 1.1 + e.radius) continue;
      let da = Math.atan2(e.x - c.x, e.z - c.z) - a0; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
      if (da < bestA) { bestA = da; best = e; }
    }
    return best;
  }
  m.assistTarget = assistTarget;
  const hittables = (team) => [...units.filter((u) => u.team !== team && !(u.deployT > 0)), ...chiefList.filter((c) => c.team !== team && !c.dead), ...buildings.filter((b) => b.team !== team && !b.dead)];
  const chiefDmg = (e, d) => (e.isBuilding ? d * 0.35 : d);

  function updateProjectiles(dt) {
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      let alive = true;
      if (p.kind === 'lob') {
        p.t += dt; const k = Math.min(1, p.t / p.T);
        p.x = p.sx + (p.tx - p.sx) * k; p.z = p.sz + (p.tz - p.sz) * k; p.y = 0.6 + p.arc * 4 * k * (1 - k);
        if (k >= 1) {
          events.push({ type: 'boom', x: p.tx, z: p.tz, r: p.radius, team: p.team, big: !!p.big });
          for (const e of hittables(p.team)) if (!e.flying && dist(e, { x: p.tx, z: p.tz }) <= p.radius + e.radius * 0.6) damage(e, e.isBuilding && p.bdmg ? p.bdmg : chiefDmg(e, p.dmg), p.owner, p.isSuper ? 'super' : undefined);
          alive = false;
        }
      } else if (p.kind === 'tower') {
        const t = p.target;
        if (!t || t.dead || !(units.includes(t) || t.isChief)) alive = false;
        else {
          const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz), st = p.speed * dt;
          if (d <= st + 0.2) { damage(t, p.dmg, p.owner); alive = false; }
          else { p.x += (dx / d) * st; p.z += (dz / d) * st; p.dx = dx / d; p.dz = dz / d; }
        }
      } else {
        const total = p.speed * dt, n = Math.max(1, Math.ceil(total / 0.12));
        for (let j = 0; j < n && alive; j++) {
          const st = total / n;
          p.x += p.dx * st; p.z += p.dz * st; p.traveled += st;
          if (p.kind !== 'roll') {
            const t = toTile(p.x, p.z), ch = level.at(t.c, t.r);
            if (ch === 'X' || ch === 'O') { events.push({ type: 'impact', x: p.x, z: p.z }); alive = false; break; }
          }
          for (const e of hittables(p.team)) {
            if (p.hits.has(e) || (p.kind === 'roll' && e.flying)) continue;
            if (dist(e, p) < e.radius + p.r) {
              p.hits.add(e);
              if (p.kind === 'roll') damage(e, e.isBuilding ? p.bdmg : p.dmg, p.owner, 'roll');
              else { damage(e, chiefDmg(e, p.dmg), p.owner, p.isSuper ? 'super' : undefined); alive = false; break; }
            }
          }
          if (alive && p.traveled >= p.range) { events.push({ type: 'fizzle', x: p.x, z: p.z, kind: p.kind }); alive = false; }
        }
      }
      if (!alive) projectiles.splice(i, 1);
    }
  }

  // ---------- Bots ----------
  const mySide = (t, z) => (t === 0 ? z > 0 : z < 0);
  function chiefAI(c, dt) {
    const A = c.ai;
    A.think -= dt; A.react -= dt;
    if (A.think <= 0) {
      A.think = 0.25 + rand() * 0.15;
      let best = null, bd = Infinity;
      for (const e of [...units, ...chiefList]) {
        if (e.team === c.team || e.dead || e.deployT > 0) continue;
        const d = dist(c, e) - (mySide(c.team, e.z) ? 3 : 0);
        if (d < bd && dist(c, e) < 10) { bd = d; best = e; }
      }
      if (!best) best = acquire({ ...c, isChief: false, air: true }, 0);
      A.target = best;
      if (rand() < 0.2) A.strafe *= -1;
    }
    const T = A.target;
    let mx = 0, mz = 0;
    if (T && !T.dead && c.superC >= 1 && botSkill[c.team] >= 0.3 && edge(c, T) <= (c.H.super.range || c.H.range) * 0.85) fireSuper(c, T.x - c.x, T.z - c.z);
    if (c.hp < c.maxHp * 0.3) { const f = front(c.team); const g = { x: f.x, z: f.z }; const n = nextStep(c.x, c.z, g); if (n) { const d = Math.hypot(n.x - c.x, n.z - c.z) || 1; mx = (n.x - c.x) / d; mz = (n.z - c.z) / d; } }
    else if (T && !T.dead) {
      const d = edge(c, T), pref = c.H.range * 0.75;
      const lob = c.H.attack.type === 'lob';
      if (d > pref || (!lob && !los(c.x, c.z, T.x, T.z))) {
        const n = nextStep(c.x, c.z, T); if (n) { const dd = Math.hypot(n.x - c.x, n.z - c.z) || 1; mx = (n.x - c.x) / dd; mz = (n.z - c.z) / dd; }
      } else {
        const dd = dist(c, T) || 1;
        mx = (-(T.z - c.z) / dd) * A.strafe * 0.8; mz = ((T.x - c.x) / dd) * A.strafe * 0.8;
        if (d < pref * 0.5 && c.heroId !== 'brikko') { mx -= (T.x - c.x) / dd; mz -= (T.z - c.z) / dd; }
      }
      if (A.react <= 0 && c.ammo >= 1 && d <= c.H.range * 0.95 && (lob || los(c.x, c.z, T.x, T.z))) {
        const err = (rand() - 0.5) * 0.35, ax = T.x - c.x, az = T.z - c.z;
        fire(c, ax * Math.cos(err) - az * Math.sin(err), ax * Math.sin(err) + az * Math.cos(err));
        A.react = (0.7 + rand() * 0.7) * (1.7 - botSkill[c.team]);
      }
    }
    const l = Math.hypot(mx, mz); c.input.mx = l > 1 ? mx / l : mx; c.input.mz = l > 1 ? mz / l : mz;
  }

  const cardAIState = [{ t: 1 + rand() }, { t: 1 + rand() }];
  function cardAI(team, dt) {
    const S = cardAIState[team];
    S.t -= dt;
    if (S.t > 0) return;
    const sk = botSkill[team];
    S.t = (0.6 + rand() * 0.8) * (1.9 - sk * 1.1);
    const P = players[team], sgn = team === 0 ? 1 : -1;
    const enemies = units.filter((u) => u.team !== team && u.deployT <= 0);
    const threats = enemies.filter((u) => mySide(team, u.z));
    const play = (pred, x, z) => {
      const idx = P.hand.map((id, i) => [id, i]).filter(([id]) => CARDS[id].cost <= P.energy && pred(CARDS[id], id));
      if (!idx.length) return false;
      const [, i] = idx[Math.floor(rand() * idx.length)];
      return playCard(team, i, x, z);
    };
    // sort de zone sur un groupe
    for (const u of enemies) {
      const n = enemies.filter((v) => dist(u, v) < 2.2).length;
      if (n >= 3 && play((c) => c.kind === 'spell' && c.spell.type === 'blast', u.x, u.z)) return;
    }
    if (threats.length && rand() > 0.35 + sk * 0.65) return; // un bot débutant réagit en retard
    if (threats.length) {
      const t = threats.reduce((a, b) => (Math.abs(a.z) > Math.abs(b.z) ? a : b));
      const x = Math.max(-6.5, Math.min(6.5, t.x)), z = team === 0 ? Math.max(1.5, Math.min(12, t.z + 2)) : Math.min(-1.5, Math.max(-12, t.z - 2));
      if (t.flying ? play((c) => c.kind === 'unit' && c.unit.air, x, z) : play((c) => c.kind === 'unit' && !c.unit.buildingsOnly, x, z)) return;
      if (!t.flying && play((c) => c.kind === 'spell' && c.spell.type === 'roll', t.x, Math.max(-12, Math.min(12, t.z + sgn * 3)))) return;
      return;
    }
    if (P.energy >= 8.5 || (P.energy >= 6 && rand() < 0.25)) {
      const lanes = [-5.5, 0, 5.5].filter((x) => x === 0 || buildings.some((b) => b.team !== team && b.kind === 'cube' && !b.dead && Math.sign(b.x) === Math.sign(x)));
      const lx = lanes[Math.floor(rand() * lanes.length)] ?? 0;
      play((c) => c.kind === 'unit', lx, sgn * 6.5);
    }
  }

  // ---------- boucle ----------
  function update(dt) {
    if (m.ended) return;
    m.clock += dt; m.timeLeft -= dt;
    m.dawn = m.timeLeft <= DAWN;
    if (m.timeLeft <= 0) {
      m.timeLeft = 0;
      const [a, b] = m.destroyed, [ta, tb] = m.totemDamage;
      if (a !== b) end(a > b ? 0 : 1, 'towers'); else if (ta !== tb) end(ta > tb ? 0 : 1, 'damage'); else end(-1, 'draw');
      return;
    }
    for (const P of players) P.energy = Math.min(MAX_E, P.energy + dt * E_RATE * (m.dawn ? 2 : 1));

    // sorts en attente
    for (let i = pending.length - 1; i >= 0; i--) {
      const p = pending[i]; p.t -= dt;
      if (p.t > 0) continue;
      pending.splice(i, 1);
      if (p.type === 'slow') {
        events.push({ type: 'slow', x: p.x, z: p.z, r: p.radius, team: p.team });
        for (const e of [...units, ...chiefList]) if (e.team !== p.team && !e.dead && dist(e, p) <= p.radius + e.radius) { e.slowT = p.duration; e.slowF = p.factor; }
        continue;
      }
      events.push({ type: 'blast', x: p.x, z: p.z, r: p.radius, team: p.team });
      for (const e of hittables(p.team)) if (dist(e, p) <= p.radius + e.radius) damage(e, e.isBuilding ? p.bdmg : p.dmg, chiefList[p.team], 'blast');
    }

    // Chefs — résolution simultanée : 1) minuteurs, 2) toutes les IA décident sur la même image, 3) déplacements
    for (const c of chiefList) {
      c.fireCd = Math.max(0, c.fireCd - dt); c.invuln = Math.max(0, c.invuln - dt);
      if (c.dead) {
        c.respawnT -= dt;
        if (c.respawnT <= 0) { const f = front(c.team); Object.assign(c, { x: f.x, z: f.z, hp: c.maxHp, dead: false, ammo: 3, invuln: 1.5 }); events.push({ type: 'spawn', target: c }); }
        c._skip = true; continue;
      }
      c._skip = false;
    }
    for (const c of chiefList) if (!c._skip && !c.dead && !c.dash && m.ai[c.team]) chiefAI(c, dt);
    for (const c of chiefList) {
      if (c._skip || c.dead) continue;
      if (c.slowT > 0) c.slowT -= dt;
      const sf = c.slowT > 0 ? c.slowF : 1;
      c.ammo = Math.min(3, c.ammo + (dt * sf) / c.H.reload);
      const px = c.x, pz = c.z;
      if (c.dash) {
        const d = c.dash, st = d.speed * dt;
        move(c, d.dx * st, d.dz * st);
        for (const e of [...units, ...chiefList]) {
          if (e.team === c.team || e.dead || e.deployT > 0 || d.hit.has(e) || e.flying) continue;
          if (dist(c, e) < c.radius + e.radius + 0.2) { d.hit.add(e); if (damage(e, d.dmg, c, 'super') && !e.dead) move(e, d.dx * 1.4, d.dz * 1.4); }
        }
        d.t -= dt;
        if (d.t <= 0) c.dash = null;
      } else if (c.input.mx || c.input.mz) {
        move(c, c.input.mx * c.H.speed * sf * dt, c.input.mz * c.H.speed * sf * dt);
        if (c.fireCd <= 0) c.face = Math.atan2(c.input.mx, c.input.mz);
      }
      if (m.clock - c.lastCombat > 3 && c.hp < c.maxHp) c.hp = Math.min(c.maxHp, c.hp + c.maxHp * 0.08 * dt);
      c.vx = (c.x - px) / dt; c.vz = (c.z - pz) / dt;
    }

    // Unités — résolution simultanée : 1) chaque unité décide (cible, attaque ou pas) sur la même image, 2) attaques, 3) déplacements
    const strikes = [];
    for (const u of units) {
      u._mv = null;
      if (u.dead) continue;
      if (u.deployT > 0) { u.deployT -= dt; if (u.deployT <= 0) events.push({ type: 'land', target: u }); continue; }
      if (u.slowT > 0) u.slowT -= dt;
      const uf = u.slowT > 0 ? u.slowF : 1;
      u.cd -= dt * uf; u.think -= dt;
      if (u.target && (u.target.dead || (!u.target.isBuilding && edge(u, u.target) > AGGRO + 1))) u.target = null;
      if (!u.target || u.think <= 0) { u.think = 0.25; const t = acquire(u, AGGRO); if (t) u.target = t; }
      const T = u.target;
      if (!T) continue;
      if (edge(u, T) <= u.range) {
        u.face = Math.atan2(T.x - u.x, T.z - u.z);
        if (u.cd <= 0) { u.cd = u.rate; strikes.push([u, T]); }
      } else if (u.speed > 0) u._mv = steerVec(u, T, dt * uf);
    }
    for (const [u, T] of strikes) { events.push({ type: 'attack', src: u, target: T }); damage(T, u.dmg, u); }
    for (const u of units) {
      const px = u.x, pz = u.z;
      if (u._mv) { move(u, u._mv[0], u._mv[1]); u._mv = null; }
      u.vx = (u.x - px) / dt; u.vz = (u.z - pz) / dt;
    }
    // séparation douce (même couche : sol avec sol, volants avec volants)
    for (let i = 0; i < units.length; i++) for (let j = i + 1; j < units.length; j++) {
      const a = units[i], b = units[j];
      if (a.flying !== b.flying || a.deployT > 0 || b.deployT > 0) continue;
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), mn = a.radius + b.radius;
      if (d < mn && d > 1e-4) { const p = (mn - d) * 0.4; if (a.speed > 0) move(a, (-dx / d) * p, (-dz / d) * p); if (b.speed > 0) move(b, (dx / d) * p, (dz / d) * p); }
    }

    // Tours
    for (const b of buildings) {
      if (b.dead) continue;
      b.cd -= dt;
      if (b.cd > 0) continue;
      let best = null, bd = Infinity;
      for (const e of [...units, ...chiefList]) {
        if (e.team === b.team || e.dead || e.deployT > 0) continue;
        const d = edge(b, e);
        if (d <= b.range && d < bd) { bd = d; best = e; }
      }
      if (best) {
        b.cd = b.rate;
        projectiles.push({ id: ++pid, kind: 'tower', team: b.team, owner: b, target: best, x: b.x, z: b.z, y: b.kind === 'totem' ? 2.6 : 1.9, dx: 0, dz: 1, speed: 14, dmg: b.dmg });
        events.push({ type: 'tower-shot', src: b, target: best });
      }
    }

    updateProjectiles(dt);
    for (const t of [0, 1]) if (m.ai[t] && !m.ended) cardAI(t, dt);
  }

  return m;
}
