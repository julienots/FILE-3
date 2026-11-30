// Simulation de Boum Arena : règles, collisions, tirs, K.O., bots. Aucun rendu ici.
import { W, H, toWorld, toTile, createLevel } from './layout.js';
import { HEROES } from './data.js';

const BOT_NAMES = ['Pépito', 'Lulu', 'Max Boum', 'Nina', 'Gros Bill', 'Zaza', 'Tonio', 'Mimi', 'Kiki', 'Rico'];
const REGEN_DELAY = 3, REGEN_RATE = 0.13, RESPAWN = 3, SPAWN_SHIELD = 2, MAX_AMMO = 3;
const BUSH_SIGHT = 2.3, REVEAL_ON_FIRE = 1.0;

export function createMatch(opts = {}) {
  const {
    teams = [['fleche', 'bouldo', 'meche'], ['meche', 'fleche', 'bouldo']],
    ai = true, seed = 1, duration = 150, koToWin = 10, player = false, playerName = 'Toi',
  } = opts;
  let s = Math.max(1, Math.floor(seed)) % 2147483647;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;

  const level = createLevel();
  const events = [];
  const brawlers = [];
  const projectiles = [];
  let projId = 0;
  const names = BOT_NAMES.slice().sort(() => rand() - 0.5);

  teams.forEach((list, team) => list.forEach((heroId, i) => {
    const Hd = HEROES[heroId];
    const sp = level.spawns[team][i % level.spawns[team].length];
    const isPlayer = !!player && team === 0 && i === 0;
    brawlers.push({
      id: brawlers.length, team, heroId, H: Hd, radius: Hd.radius,
      name: isPlayer ? playerName : names[brawlers.length % names.length], isPlayer,
      x: sp.x, z: sp.z, vx: 0, vz: 0, face: team === 0 ? Math.PI : 0,
      hp: Hd.hp, maxHp: Hd.hp, ammo: MAX_AMMO, superC: 0,
      dead: false, respawnT: 0, invuln: 0, lastCombat: -99, revealT: 0, fireCd: 0,
      input: { mx: 0, mz: 0 }, dash: null, inBush: false, spawnIndex: i,
      stats: { ko: 0, deaths: 0, dmg: 0 },
      ai: { think: rand() * 0.3, target: null, goal: null, strafe: rand() < 0.5 ? 1 : -1, react: 0.6 + rand() * 0.6, wander: null, wanderT: 0 },
    });
  }));

  const m = {
    brawlers, projectiles, level, events, rand,
    score: [0, 0], timeLeft: duration, clock: 0, ended: false, winner: null, koToWin,
    drain() { return events.splice(0, events.length); },
    place(b, x, z) { b.x = x; b.z = z; b.vx = b.vz = 0; },
    moveCircle, fire, damage, visibleTo, nextStep, los, update,
    enemiesOf: (b) => brawlers.filter((e) => e.team !== b.team),
  };

  // ---------- Collisions cercle / grille ----------
  function resolve(b) {
    const r = b.radius;
    const { c: c0, r: r0 } = toTile(b.x, b.z);
    for (let k = 0; k < 2; k++) {
      for (let rr = r0 - 1; rr <= r0 + 1; rr++) for (let cc = c0 - 1; cc <= c0 + 1; cc++) {
        if (!level.blocksMove(cc, rr)) continue;
        const { x: tx, z: tz } = toWorld(cc, rr);
        const nx = Math.max(tx - 0.5, Math.min(b.x, tx + 0.5));
        const nz = Math.max(tz - 0.5, Math.min(b.z, tz + 0.5));
        let dx = b.x - nx, dz = b.z - nz;
        const d = Math.hypot(dx, dz);
        if (d >= r) continue;
        if (d > 1e-6) { b.x += (dx / d) * (r - d); b.z += (dz / d) * (r - d); }
        else {
          // centre dans la case : sortir par le côté le plus proche
          const ox = b.x - tx, oz = b.z - tz;
          if (Math.abs(ox) > Math.abs(oz)) b.x = tx + Math.sign(ox || 1) * (0.5 + r);
          else b.z = tz + Math.sign(oz || 1) * (0.5 + r);
        }
      }
    }
  }
  function moveCircle(b, dx, dz) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.15));
    for (let i = 0; i < n; i++) {
      b.x += dx / n; resolve(b);
      b.z += dz / n; resolve(b);
    }
  }

  // ---------- Vision ----------
  function visibleTo(team, e) {
    if (e.team === team) return true;
    if (e.dead) return false;
    if (!e.inBush || e.revealT > 0) return true;
    return brawlers.some((a) => a.team === team && !a.dead && Math.hypot(a.x - e.x, a.z - e.z) < BUSH_SIGHT);
  }
  function los(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.2);
    for (let i = 1; i < n; i++) {
      const t = toTile(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n);
      if (level.blocksShot(t.c, t.r)) return false;
    }
    return true;
  }

  // ---------- Chemins (champ BFS par case-but, invalidé quand une caisse casse) ----------
  const fields = new Map();
  let fieldVersion = -1;
  function field(gc, gr) {
    if (fieldVersion !== level.version) { fields.clear(); fieldVersion = level.version; }
    const key = gr * W + gc;
    let f = fields.get(key);
    if (f) return f;
    f = new Int16Array(W * H).fill(-1);
    if (level.blocksMove(gc, gr)) { fields.set(key, f); return f; }
    const q = [key]; f[key] = 0;
    for (let qi = 0; qi < q.length; qi++) {
      const cur = q[qi], c = cur % W, r = (cur - c) / W;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dc && !dr) continue;
        const nc = c + dc, nr = r + dr;
        if (level.blocksMove(nc, nr)) continue;
        if (dc && dr && (level.blocksMove(c + dc, r) || level.blocksMove(c, r + dr))) continue;
        const k = nr * W + nc;
        if (f[k] === -1) { f[k] = f[cur] + 1; q.push(k); }
      }
    }
    fields.set(key, f);
    return f;
  }
  function nextStep(fx, fz, tx, tz) {
    const a = toTile(fx, fz), g = toTile(tx, tz);
    if (a.c === g.c && a.r === g.r) return { x: tx, z: tz };
    const f = field(g.c, g.r);
    const here = level.blocksMove(a.c, a.r) ? -1 : f[a.r * W + a.c];
    if (here <= 0) return null;
    // Départage symétrique (identique pour les deux camps par rotation de 180°) :
    // 1) distance BFS, 2) distance à vol d'oiseau au but, 3) côté droit de la direction du but.
    const here_w = toWorld(a.c, a.r), gx = tx - here_w.x, gz = tz - here_w.z;
    let best = null, bk = null;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dc && !dr) continue;
      const nc = a.c + dc, nr = a.r + dr;
      if (level.blocksMove(nc, nr)) continue;
      if (dc && dr && (level.blocksMove(a.c + dc, a.r) || level.blocksMove(a.c, a.r + dr))) continue;
      const v = f[nr * W + nc];
      if (v < 0 || v >= here) continue;
      const w = toWorld(nc, nr);
      const key = [v, Math.hypot(tx - w.x, tz - w.z), -(gx * dr - gz * dc)];
      if (!bk || key[0] < bk[0] || (key[0] === bk[0] && (key[1] < bk[1] - 1e-9 || (Math.abs(key[1] - bk[1]) <= 1e-9 && key[2] < bk[2])))) { bk = key; best = w; }
    }
    return best;
  }

  // ---------- Combat ----------
  function nearestVisibleEnemy(b, maxD) {
    let best = null, bd = maxD;
    for (const e of brawlers) {
      if (e.team === b.team || e.dead || !visibleTo(b.team, e)) continue;
      const d = Math.hypot(e.x - b.x, e.z - b.z);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  function fire(b, dx = 0, dz = 0, kind = 'attack') {
    if (m.ended || b.dead || b.dash) return false;
    const isSuper = kind === 'super';
    if (isSuper ? b.superC < 1 : (b.ammo < 1 || b.fireCd > 0)) return false;
    const spec = isSuper ? b.H.super : b.H.attack;
    const range = isSuper ? spec.range : b.H.range;
    let len = Math.hypot(dx, dz);
    if (!(len > 1e-6)) {
      const t = nearestVisibleEnemy(b, range * 1.15);
      if (t) { dx = t.x - b.x; dz = t.z - b.z; }
      else { dx = Math.sin(b.face) * range * 0.7; dz = Math.cos(b.face) * range * 0.7; }
      len = Math.hypot(dx, dz) || 1;
    }
    const ux = dx / len, uz = dz / len;
    b.face = Math.atan2(ux, uz);
    b.revealT = REVEAL_ON_FIRE;
    b.lastCombat = m.clock;
    if (isSuper) b.superC = 0; else { b.ammo -= 1; b.fireCd = 0.3; }
    const base = { team: b.team, owner: b, hits: new Set(), traveled: 0, y: 0.6 };
    const ox = b.x + ux * b.radius * 0.8, oz = b.z + uz * b.radius * 0.8;
    const add = (p) => { p.id = ++projId; projectiles.push(p); };

    switch (spec.type) {
      case 'spread': {
        const n = spec.pellets;
        for (let i = 0; i < n; i++) {
          const a = Math.atan2(ux, uz) + (n === 1 ? 0 : (i / (n - 1) - 0.5) * spec.spread);
          add({ ...base, hits: new Set(), type: 'pellet', x: ox, z: oz, dx: Math.sin(a), dz: Math.cos(a), speed: spec.speed, range, dmg: spec.dmg, charge: spec.charge, r: 0.14 });
        }
        break;
      }
      case 'bolt':
        add({ ...base, type: 'bolt', x: ox, z: oz, dx: ux, dz: uz, speed: spec.speed, range, dmg: spec.dmg, charge: spec.charge, r: 0.16 });
        break;
      case 'pierce':
        add({ ...base, type: 'pierce', x: ox, z: oz, dx: ux, dz: uz, speed: spec.speed, range, dmg: spec.dmg, charge: 0, r: 0.35 });
        break;
      case 'lob':
      case 'bigbomb': {
        const dist = Math.max(0.8, Math.min(len, range));
        const big = spec.type === 'bigbomb';
        add({ ...base, type: big ? 'bigbomb' : 'lob', sx: b.x, sz: b.z, tx: b.x + ux * dist, tz: b.z + uz * dist,
          x: b.x, z: b.z, dx: ux, dz: uz, t: 0, T: 0.45 + dist * 0.05, arc: 1.6 + dist * 0.12,
          dmg: spec.dmg, radius: spec.radius, charge: big ? 0 : spec.charge, breaks: big });
        break;
      }
      case 'charge':
        b.dash = { dx: ux, dz: uz, t: 0.42, speed: spec.range / 0.42, hit: new Set(), dmg: spec.dmg };
        break;
    }
    events.push({ type: 'shot', b, kind, shot: spec.type, x: b.x, z: b.z });
    return true;
  }

  function damage(target, amount, src, charge = 0) {
    if (m.ended || target.dead || target.invuln > 0) return false;
    target.hp -= amount;
    target.lastCombat = m.clock;
    if (src) {
      src.lastCombat = m.clock;
      src.stats.dmg += amount;
      if (charge > 0 && src.superC < 1) {
        src.superC = Math.min(1, src.superC + charge);
        if (src.superC >= 1) events.push({ type: 'super-ready', b: src });
      }
    }
    events.push({ type: 'hit', target, src, dmg: amount, x: target.x, z: target.z });
    if (target.hp <= 0) ko(target, src);
    return true;
  }

  function ko(victim, killer) {
    victim.hp = 0; victim.dead = true; victim.respawnT = RESPAWN; victim.dash = null;
    victim.stats.deaths++;
    events.push({ type: 'ko', victim, killer, x: victim.x, z: victim.z });
    if (killer && killer.team !== victim.team) {
      m.score[killer.team]++;
      killer.stats.ko++;
      if (m.score[killer.team] >= koToWin) end(killer.team);
    }
  }

  function end(winner) {
    if (m.ended) return;
    m.ended = true; m.winner = winner;
    events.push({ type: 'end', winner });
  }

  function respawn(b) {
    const list = level.spawns[b.team];
    const sp = list[b.spawnIndex % list.length];
    b.x = sp.x; b.z = sp.z; b.vx = b.vz = 0;
    b.hp = b.maxHp; b.dead = false; b.invuln = SPAWN_SHIELD; b.ammo = MAX_AMMO; b.dash = null;
    b.face = b.team === 0 ? Math.PI : 0;
    events.push({ type: 'spawn', b });
  }

  function breakAt(x, z) {
    const t = toTile(x, z);
    if (level.breakCrate(t.c, t.r)) {
      const w = toWorld(t.c, t.r);
      events.push({ type: 'crate', c: t.c, r: t.r, x: w.x, z: w.z });
    }
  }

  function explode(p) {
    events.push({ type: 'boom', x: p.tx, z: p.tz, r: p.radius, big: p.breaks, team: p.team });
    for (const e of brawlers) {
      if (e.team === p.team || e.dead) continue;
      if (Math.hypot(e.x - p.tx, e.z - p.tz) <= p.radius + e.radius * 0.5) damage(e, p.dmg, p.owner, p.charge);
    }
    if (p.breaks) {
      const t = toTile(p.tx, p.tz), R = Math.ceil(p.radius);
      for (let r = t.r - R; r <= t.r + R; r++) for (let c = t.c - R; c <= t.c + R; c++) {
        const w = toWorld(c, r);
        if (Math.hypot(w.x - p.tx, w.z - p.tz) <= p.radius + 0.3) breakAt(w.x, w.z);
      }
    }
  }

  function updateProjectiles(dt) {
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      let alive = true;
      if (p.type === 'lob' || p.type === 'bigbomb') {
        p.t += dt;
        const k = Math.min(1, p.t / p.T);
        p.x = p.sx + (p.tx - p.sx) * k; p.z = p.sz + (p.tz - p.sz) * k;
        p.y = 0.6 + p.arc * 4 * k * (1 - k);
        if (k >= 1) { explode(p); alive = false; }
      } else {
        const total = p.speed * dt, n = Math.max(1, Math.ceil(total / 0.12));
        for (let j = 0; j < n && alive; j++) {
          const st = total / n;
          p.x += p.dx * st; p.z += p.dz * st; p.traveled += st;
          const t = toTile(p.x, p.z);
          if (level.blocksShot(t.c, t.r)) {
            events.push({ type: 'impact', x: p.x, z: p.z, p });
            alive = false; break;
          }
          for (const e of brawlers) {
            if (e.team === p.team || e.dead || p.hits.has(e)) continue;
            if (Math.hypot(e.x - p.x, e.z - p.z) < e.radius + p.r) {
              p.hits.add(e);
              damage(e, p.dmg, p.owner, p.charge);
              if (p.type !== 'pierce') { alive = false; break; }
            }
          }
          if (alive && p.traveled >= p.range) { events.push({ type: 'fizzle', x: p.x, z: p.z, p }); alive = false; }
        }
      }
      if (!alive) projectiles.splice(i, 1);
    }
  }

  // ---------- Bots ----------
  function walkable(x, z) { const t = toTile(x, z); return !level.blocksMove(t.c, t.r); }
  function pickWander(b) {
    for (let k = 0; k < 20; k++) {
      const x = (rand() - 0.5) * (W - 3);
      const zc = b.team === 0 ? -3 : 3; // vers le camp adverse
      const z = zc + (rand() - 0.5) * 12;
      if (walkable(x, z)) return { x, z };
    }
    return { x: 0, z: 0 };
  }
  function updateBot(b, dt) {
    const A = b.ai;
    A.think -= dt; A.react -= dt; A.wanderT -= dt;
    if (A.think <= 0) {
      A.think = 0.2 + rand() * 0.15;
      let best = null, bs = Infinity;
      for (const e of brawlers) {
        if (e.team === b.team || e.dead || !visibleTo(b.team, e)) continue;
        const d = Math.hypot(e.x - b.x, e.z - b.z);
        const sc = d - (e.hp / e.maxHp < 0.4 ? 2 : 0) - (e === A.target ? 1 : 0);
        if (sc < bs && d < 14) { bs = sc; best = e; }
      }
      A.target = best;
      const low = b.hp < b.maxHp * 0.3;
      const tank = b.heroId === 'bouldo';
      A.goal = null; A.hold = false;
      if (low && (!best || Math.hypot(best.x - b.x, best.z - b.z) > 2.5)) {
        A.goal = level.spawns[b.team][b.spawnIndex % 3];
      } else if (best) {
        const d = Math.hypot(best.x - b.x, best.z - b.z);
        const pref = b.H.range * (tank ? 0.4 : 0.72);
        const lob = b.H.attack.type === 'lob';
        const canSee = lob || los(b.x, b.z, best.x, best.z);
        if (d > pref || !canSee) A.goal = { x: best.x, z: best.z };
        else if (!tank && d < pref * 0.55) {
          const ax = b.x + ((b.x - best.x) / d) * 2, az = b.z + ((b.z - best.z) / d) * 2;
          A.goal = walkable(ax, az) ? { x: ax, z: az } : null;
          A.hold = !A.goal;
        } else A.hold = true;
      } else {
        if (!A.wander || A.wanderT <= 0 || Math.hypot(A.wander.x - b.x, A.wander.z - b.z) < 1) { A.wander = pickWander(b); A.wanderT = 4 + rand() * 3; }
        A.goal = A.wander;
      }
      if (rand() < 0.2) A.strafe *= -1;
    }

    let mx = 0, mz = 0;
    if (A.goal) {
      const n = nextStep(b.x, b.z, A.goal.x, A.goal.z);
      if (n) { const d = Math.hypot(n.x - b.x, n.z - b.z); if (d > 0.05) { mx = (n.x - b.x) / d; mz = (n.z - b.z) / d; } }
    }
    const T = A.target;
    if (T && !T.dead && (A.hold || A.goal)) {
      const d = Math.hypot(T.x - b.x, T.z - b.z) || 1;
      const px = -(T.z - b.z) / d, pz = (T.x - b.x) / d;
      const k = A.hold ? 0.9 : 0.35;
      mx += px * A.strafe * k; mz += pz * A.strafe * k;
    }
    const ml = Math.hypot(mx, mz);
    b.input.mx = ml > 1 ? mx / ml : mx; b.input.mz = ml > 1 ? mz / ml : mz;

    if (T && !T.dead && visibleTo(b.team, T)) {
      const d = Math.hypot(T.x - b.x, T.z - b.z);
      const lob = b.H.attack.type === 'lob';
      const sees = lob || los(b.x, b.z, T.x, T.z);
      if (b.superC >= 1 && sees && d <= b.H.super.range * 0.85) {
        fire(b, T.x - b.x, T.z - b.z, 'super');
      } else if (A.react <= 0 && b.ammo >= 1 && sees && d <= b.H.range * 0.98) {
        const speed = b.H.attack.speed || 10;
        const lead = lob ? 0.45 + d * 0.05 : d / speed;
        let ax = T.x + T.vx * lead * 0.8 - b.x, az = T.z + T.vz * lead * 0.8 - b.z;
        const err = (rand() - 0.5) * 0.4, ca = Math.cos(err), sa = Math.sin(err);
        [ax, az] = [ax * ca - az * sa, ax * sa + az * ca];
        fire(b, ax, az);
        A.react = 0.75 + rand() * 0.8;
      }
    }
  }

  // ---------- Boucle ----------
  function update(dt) {
    if (m.ended) return;
    m.clock += dt;
    m.timeLeft -= dt;
    if (m.timeLeft <= 0) {
      m.timeLeft = 0;
      end(m.score[0] === m.score[1] ? -1 : (m.score[0] > m.score[1] ? 0 : 1));
      return;
    }
    for (const b of brawlers) {
      b.invuln = Math.max(0, b.invuln - dt);
      b.revealT = Math.max(0, b.revealT - dt);
      b.fireCd = Math.max(0, b.fireCd - dt);
      if (b.dead) {
        b.respawnT -= dt;
        if (b.respawnT <= 0) respawn(b);
        continue;
      }
      b.ammo = Math.min(MAX_AMMO, b.ammo + dt / b.H.reload);
      const px = b.x, pz = b.z;
      if (b.dash) {
        const d = b.dash, st = d.speed * dt;
        for (const side of [-0.6, 0, 0.6]) {
          breakAt(b.x + d.dx * (b.radius + 0.2) - d.dz * side * b.radius, b.z + d.dz * (b.radius + 0.2) + d.dx * side * b.radius);
        }
        moveCircle(b, d.dx * st, d.dz * st);
        for (const e of brawlers) {
          if (e.team === b.team || e.dead || d.hit.has(e)) continue;
          if (Math.hypot(e.x - b.x, e.z - b.z) < b.radius + e.radius + 0.15) {
            d.hit.add(e);
            if (damage(e, d.dmg, b) && !e.dead) moveCircle(e, d.dx * 1.4, d.dz * 1.4);
          }
        }
        d.t -= dt;
        if (d.t <= 0) b.dash = null;
      } else {
        if (m.ai && !b.isPlayer) updateBot(b, dt);
        const sp = b.H.speed;
        if (b.input.mx || b.input.mz) {
          moveCircle(b, b.input.mx * sp * dt, b.input.mz * sp * dt);
          if (b.fireCd <= 0) b.face = Math.atan2(b.input.mx, b.input.mz);
        }
      }
      if (m.clock - b.lastCombat > REGEN_DELAY && b.hp < b.maxHp) b.hp = Math.min(b.maxHp, b.hp + b.maxHp * REGEN_RATE * dt);
      const t = toTile(b.x, b.z);
      b.inBush = level.isBush(t.c, t.r);
      b.vx = (b.x - px) / dt; b.vz = (b.z - pz) / dt;
    }
    // séparation douce entre combattants
    for (let i = 0; i < brawlers.length; i++) for (let j = i + 1; j < brawlers.length; j++) {
      const a = brawlers[i], c = brawlers[j];
      if (a.dead || c.dead) continue;
      const dx = c.x - a.x, dz = c.z - a.z, d = Math.hypot(dx, dz), min = a.radius + c.radius;
      if (d < min && d > 1e-4) {
        const push = (min - d) * 0.5;
        moveCircle(a, (-dx / d) * push, (-dz / d) * push);
        moveCircle(c, (dx / d) * push, (dz / d) * push);
      }
    }
    updateProjectiles(dt);
  }

  m.ai = ai;
  return m;
}
