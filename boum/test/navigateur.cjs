const { chromium } = require('playwright');
const SP = process.argv[2] || require('os').tmpdir();
const BASE = process.env.BASE || 'http://localhost:8765';
require('fs').mkdirSync(SP + '/shots', { recursive: true });
const ok = (c, msg) => { console.log((c ? 'OK   ' : 'ÉCHEC ') + msg); if (!c) process.exitCode = 1; };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errs = [];
  const watch = (p) => { p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('pageerror: ' + e.message)); };
  const waitFor = async (page, fn, ms = 60000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await page.evaluate(fn)) return true; await page.waitForTimeout(200); } return false; };

  // ---- 1. Ordinateur ----
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  watch(page);
  await page.goto(BASE + '/index.html');
  await page.waitForTimeout(1500);
  await page.click('#btn-play');
  ok(await waitFor(page, () => window.__boum.input.enabled), 'le compte à rebours se termine et les commandes s\'activent');
  const P = () => page.evaluate(() => { const b = window.__boum.match.brawlers[0]; return { x: b.x, z: b.z, ammo: b.ammo, superC: b.superC, dead: b.dead }; });
  let a = await P();
  await page.keyboard.down('KeyW'); await page.waitForTimeout(2500); await page.keyboard.up('KeyW');
  let b = await P();
  ok(b.z < a.z - 0.3, `Z/W fait avancer (z ${a.z.toFixed(2)} → ${b.z.toFixed(2)})`);
  await page.mouse.move(640, 120); await page.waitForTimeout(200);
  a = await P(); await page.mouse.click(640, 120); await page.waitForTimeout(150); b = await P();
  ok(b.ammo < a.ammo - 0.5, `clic gauche tire (munitions ${a.ammo.toFixed(2)} → ${b.ammo.toFixed(2)})`);
  await page.evaluate(() => { window.__boum.match.brawlers[0].superC = 1; });
  await page.keyboard.press('KeyE'); await page.waitForTimeout(200);
  ok((await P()).superC === 0, 'E lance le super');
  await page.waitForTimeout(800);
  await page.screenshot({ path: SP + '/shots/d-action.png' });
  await page.click('#btn-pause'); await page.waitForTimeout(200);
  const t1 = await page.evaluate(() => window.__boum.match.timeLeft); await page.waitForTimeout(1200);
  const t2 = await page.evaluate(() => window.__boum.match.timeLeft);
  ok(t1 === t2 && await page.evaluate(() => window.__boum.paused), 'la pause fige le match');
  await page.screenshot({ path: SP + '/shots/d-pause.png' });
  await page.click('#btn-resume'); await page.waitForTimeout(600);
  ok(await page.evaluate(() => window.__boum.match.timeLeft) < t2, 'reprendre relance le chrono');
  await page.click('#btn-pause'); await page.click('#btn-quit');
  ok(await waitFor(page, () => window.__boum.state === 'lobby', 5000), 'quitter ramène au menu');
  await page.close();

  // ---- 2. Téléphone (doigts simulés) ----
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  const ph = await ctx.newPage(); watch(ph);
  await ph.goto(BASE + '/index.html');
  await ph.waitForTimeout(1500);
  await ph.screenshot({ path: SP + '/shots/m-lobby.png' });
  await ph.tap('#btn-play');
  ok(await waitFor(ph, () => window.__boum.input.enabled), 'téléphone : le match démarre');
  const touch = (type, id, x, y) => ph.evaluate(([type, id, x, y]) => {
    const z = document.getElementById('zone');
    z.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true, isPrimary: id === 1 }));
  }, [type, id, x, y]);
  const PP = () => ph.evaluate(() => { const b = window.__boum.match.brawlers[0]; return { x: b.x, z: b.z, ammo: b.ammo }; });
  a = await PP();
  await touch('pointerdown', 1, 120, 300); await touch('pointermove', 1, 120, 230);
  await ph.waitForTimeout(2500);
  b = await PP();
  ok(b.z < a.z - 0.3, `joystick gauche fait avancer (z ${a.z.toFixed(2)} → ${b.z.toFixed(2)})`);
  // viser avec le joystick de tir pendant qu'on bouge
  const atk = await ph.evaluate(() => { const r = document.getElementById('joyA').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  a = await PP();
  await touch('pointerdown', 2, atk.x, atk.y); await touch('pointermove', 2, atk.x - 10, atk.y - 60);
  await ph.waitForTimeout(300);
  ok(await ph.evaluate(() => window.__boum.input.aim.active), 'glisser depuis le bouton de tir affiche la visée');
  await ph.screenshot({ path: SP + '/shots/m-aim.png' });
  await touch('pointerup', 2, atk.x - 10, atk.y - 60);
  await ph.waitForTimeout(150);
  b = await PP();
  ok(b.ammo < a.ammo - 0.5, `relâcher tire (munitions ${a.ammo.toFixed(2)} → ${b.ammo.toFixed(2)})`);
  await touch('pointerup', 1, 120, 230);
  await ph.waitForTimeout(400);
  a = await PP(); await touch('pointerdown', 3, atk.x, atk.y); await touch('pointerup', 3, atk.x, atk.y); await ph.waitForTimeout(150); b = await PP();
  ok(b.ammo < a.ammo - 0.5, 'appui court sur le tir = visée automatique');
  await ph.waitForTimeout(1500);
  await ph.screenshot({ path: SP + '/shots/m-play.png' });
  await ctx.close();

  // ---- 3. Partie complète (joueur piloté par un bot) ----
  const pa = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(pa);
  await pa.goto(BASE + '/index.html?auto');
  await pa.waitForTimeout(1500);
  await pa.click('#btn-play');
  ok(await waitFor(pa, () => window.__boum.state === 'end', 400000), 'la partie va au bout et l\'écran de fin s\'affiche');
  await pa.waitForTimeout(800);
  await pa.screenshot({ path: SP + '/shots/e-end.png' });
  console.log('score final', JSON.stringify(await pa.evaluate(() => window.__boum.match.score)), 'trophées', await pa.evaluate(() => document.getElementById('trophies').textContent));
  await pa.click('#btn-again');
  ok(await waitFor(pa, () => window.__boum.state === 'match' && window.__boum.match.score[0] === 0 && window.__boum.match.timeLeft === 150, 5000), 'REJOUER relance une partie propre');
  ok(await pa.evaluate(() => document.querySelectorAll('.plate').length === 6 && document.querySelectorAll('.floater').length === 28), 'pas de fuite d\'éléments entre deux parties');
  await pa.evaluate(() => window.__boum.toLobby());
  ok(await pa.evaluate(() => window.__boum.state === 'lobby' && document.querySelectorAll('.plate').length === 0), 'retour au menu propre');
  await pa.waitForTimeout(600);
  await pa.screenshot({ path: SP + '/shots/e-lobby.png' });
  ok(errs.length === 0, 'aucune erreur console (' + errs.length + ')' + (errs.length ? '\n' + errs.slice(0, 8).join('\n') : ''));
  await browser.close();
})();
