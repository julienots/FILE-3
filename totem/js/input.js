// Commandes : joystick de déplacement (gauche), joysticks de tir et de super (droite), clavier + souris.
const DEAD = 14, MAXR = 64;

export function createInput({ zone, joyL, joyA, joySuper, onFire }) {
  const st = { mx: 0, mz: 0, aim: { active: false, kind: 'attack', x: 0, z: -1, mag: 1 }, mouse: { has: false, x: 0, y: 0 }, desktop: false, enabled: false };
  const keys = new Set();
  const ptrs = new Map(); // pointerId -> { role, ox, oy, x, y }

  const center = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const setKnob = (el, dx, dy) => { const k = el.querySelector('.knob'); if (k) k.style.transform = `translate(${dx}px,${dy}px)`; };

  function within(el, x, y, pad = 0) { const r = el.getBoundingClientRect(); return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad; }

  function down(e) {
    if (!st.enabled) return;
    if (e.pointerType === 'mouse') {
      st.desktop = true;
      if (e.button === 0 && joySuper && within(joySuper, e.clientX, e.clientY)) onFire('super', null, 'tap');
      else if (e.button === 0 && within(joyA, e.clientX, e.clientY)) onFire('attack', null, 'tap');
      else if (e.button === 0) onFire('attack', null, 'mouse');
      else if (e.button === 2) onFire('super', null, 'mouse');
      return;
    }
    e.preventDefault();
    let role;
    if (joySuper && within(joySuper, e.clientX, e.clientY, 18)) role = 'super';
    else if (e.clientX > window.innerWidth * 0.5) role = 'attack';
    else role = 'move';
    for (const p of ptrs.values()) if (p.role === role) return; // un doigt par commande
    const o = role === 'move' ? { x: e.clientX, y: e.clientY } : center(role === 'super' ? joySuper : joyA);
    ptrs.set(e.pointerId, { role, ox: o.x, oy: o.y, x: e.clientX, y: e.clientY, t: performance.now() });
    try { zone.setPointerCapture(e.pointerId); } catch (_) {}
    if (role === 'move') { joyL.style.left = o.x + 'px'; joyL.style.top = o.y + 'px'; joyL.classList.add('on'); }
    else (role === 'super' ? joySuper : joyA).classList.add('on');
    move(e);
  }
  function move(e) {
    if (e.pointerType === 'mouse') { st.mouse.has = true; st.mouse.x = e.clientX; st.mouse.y = e.clientY; st.desktop = true; return; }
    const p = ptrs.get(e.pointerId);
    if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    let dx = p.x - p.ox, dy = p.y - p.oy;
    const d = Math.hypot(dx, dy);
    const k = d > MAXR ? MAXR / d : 1;
    const el = p.role === 'move' ? joyL : p.role === 'super' ? joySuper : joyA;
    setKnob(el, dx * k, dy * k);
    if (p.role === 'move') {
      if (d < 6) { st.mx = st.mz = 0; } else { const m = Math.min(1, d / (MAXR * 0.7)); st.mx = (dx / d) * m; st.mz = (dy / d) * m; }
    } else {
      st.aim.kind = p.role;
      st.aim.active = d > DEAD;
      if (d > 0) { st.aim.x = dx / d; st.aim.z = dy / d; }
      st.aim.mag = Math.min(1, d / MAXR);
    }
  }
  function up(e) {
    if (e.pointerType === 'mouse') return;
    const p = ptrs.get(e.pointerId);
    if (!p) return;
    ptrs.delete(e.pointerId);
    const el = p.role === 'move' ? joyL : p.role === 'super' ? joySuper : joyA;
    el.classList.remove('on'); setKnob(el, 0, 0);
    if (p.role === 'move') { st.mx = st.mz = 0; return; }
    const d = Math.hypot(p.x - p.ox, p.y - p.oy);
    const cancelled = e.type === 'pointercancel';
    if (!cancelled && st.enabled) {
      if (d > DEAD) onFire(p.role, { x: st.aim.x * st.aim.mag, z: st.aim.z * st.aim.mag }, 'stick');
      else onFire(p.role, null, 'tap');
    }
    st.aim.active = false;
  }

  zone.addEventListener('pointerdown', down);
  zone.addEventListener('pointermove', move);
  zone.addEventListener('pointerup', up);
  zone.addEventListener('pointercancel', up);
  zone.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') move(e); });

  const KEYMAP = { KeyW: 'u', KeyZ: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', KeyQ: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
  window.addEventListener('keydown', (e) => {
    const k = KEYMAP[e.code];
    if (k) { keys.add(k); e.preventDefault(); }
    if (!st.enabled || e.repeat) return;
    if (joySuper && (e.code === 'Space' || e.code === 'KeyE')) { e.preventDefault(); onFire('super', null, st.mouse.has ? 'mouse' : 'tap'); }
    if (e.code === 'KeyF' || e.code === 'Enter') onFire('attack', null, st.mouse.has ? 'mouse' : 'tap');
  });
  window.addEventListener('keyup', (e) => { const k = KEYMAP[e.code]; if (k) keys.delete(k); });
  window.addEventListener('blur', () => { keys.clear(); st.mx = st.mz = 0; });

  st.read = () => {
    if (keys.size) {
      let x = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0), z = (keys.has('d') ? 1 : 0) - (keys.has('u') ? 1 : 0);
      const l = Math.hypot(x, z) || 1;
      return { mx: x / l, mz: z / l };
    }
    return { mx: st.mx, mz: st.mz };
  };
  st.reset = () => {
    for (const [id, p] of ptrs) { const el = p.role === 'move' ? joyL : p.role === 'super' ? joySuper : joyA; el.classList.remove('on'); setKnob(el, 0, 0); ptrs.delete(id); }
    st.mx = st.mz = 0; st.aim.active = false; keys.clear();
  };
  return st;
}
