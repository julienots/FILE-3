// Test de bout en bout dans Chromium. Lancer d'abord un serveur : (cd .. && python3 -m http.server 8766)
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8766/totem';
const SHOTS = process.argv[2] || require('os').tmpdir();
require('fs').mkdirSync(SHOTS + '/shots', { recursive: true });
const ok = (c, msg) => { console.log((c ? 'OK   ' : 'ÉCHEC ') + msg); if (!c) process.exitCode = 1; };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errs = [];
  const watch = (p) => { p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('pageerror: ' + e.message)); };
  const waitFor = async (page, fn, ms = 60000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await page.evaluate(fn)) return true; await page.waitForTimeout(200); } return false; };

  // ---- 1. Ordinateur : cartes, Chef, pause ----
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(page);
  await page.goto(BASE + '/index.html'); await page.waitForTimeout(2500);
  ok(await page.evaluate(() => [...document.querySelectorAll('#lobby-avatar')].length === 1 && document.getElementById('lore').textContent.includes('veilleuse')), 'menu affiché avec le lore');
  // écran Deck : impossible de repartir avec 7 cartes, retour possible à 8
  await page.click('#btn-chiefs'); await page.waitForTimeout(400);
  await page.click('#deck-row .tcard:nth-child(1)'); await page.waitForTimeout(150);
  await page.click('#btn-back'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => window.__totem.state === 'select' && document.getElementById('deck-count').textContent === '7/8'), 'Deck : impossible de repartir avec 7 cartes');
  await page.click('#collection .tcard:not(.locked)'); await page.waitForTimeout(150);
  await page.click('#btn-back'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => window.__totem.state === 'lobby'), 'Deck : retour au menu avec 8 cartes');
  await page.mouse.click(640, 300); // premier geste : le son démarre
  ok(await waitFor(page, () => window.__totem.music().current === 'veilleuse', 20000), 'la musique du menu « La Veilleuse » joue');
  await page.click('#btn-play');
  ok(await waitFor(page, () => window.__totem.input.enabled), 'le compte à rebours se termine');
  ok(await waitFor(page, () => window.__totem.music().current === 'tapis', 10000), 'la musique de duel « Bataille sur le tapis » joue');
  ok(await page.evaluate(() => !document.getElementById('coach').hidden), 'premier duel : la bulle du tutoriel s\'affiche');
  // Super : charge pleine puis appui sur le bouton étoile
  await page.evaluate(() => { const m = window.__totem.match; m.chiefs[0].superC = 1; });
  await page.waitForTimeout(200);
  ok(await page.evaluate(() => document.getElementById('joySuper').classList.contains('ready')), 'le bouton Super brille quand il est chargé');
  const sbx = await (await page.$('#joySuper')).boundingBox();
  await page.mouse.click(sbx.x + sbx.width / 2, sbx.y + sbx.height / 2); await page.waitForTimeout(200);
  ok(await page.evaluate(() => window.__totem.match.chiefs[0].superC === 0), 'appuyer sur le bouton étoile lance le Super');
  await page.evaluate(() => { window.__totem.match.players[0].energy = 10; });
  // glisser-déposer réel de la 1re carte sur son côté du tapis
  const card = await page.$('#hand .tcard:nth-child(1)');
  const cb = await card.boundingBox();
  const target = await page.evaluate(() => window.__totem.screenOf(-4.5, 6));
  const before = await page.evaluate(() => ({ e: window.__totem.match.players[0].energy, n: window.__totem.match.players[0].cards }));
  await page.mouse.move(cb.x + cb.width / 2, cb.y + cb.height / 2); await page.mouse.down();
  for (let i = 1; i <= 12; i++) await page.mouse.move(cb.x + cb.width / 2 + (target[0] - cb.x - cb.width / 2) * i / 12, cb.y + cb.height / 2 + (target[1] - cb.y - cb.height / 2) * i / 12);
  await page.screenshot({ path: SHOTS + '/shots/n-drag.png' });
  await page.mouse.up(); await page.waitForTimeout(200);
  const after = await page.evaluate(() => ({ e: window.__totem.match.players[0].energy, n: window.__totem.match.players[0].cards }));
  ok(after.n === before.n + 1 && after.e < before.e, `glisser une carte la joue (piles ${before.e.toFixed(1)} → ${after.e.toFixed(1)})`);
  // poser chez l'adversaire : refusé
  await page.evaluate(() => { const m = window.__totem.match; m.players[0].energy = 10; m.players[0].hand[1] = 'nounours'; });
  const enemy = await page.evaluate(() => window.__totem.screenOf(0, -6));
  const n0 = await page.evaluate(() => window.__totem.match.players[0].cards);
  const c2 = await (await page.$('#hand .tcard:nth-child(2)')).boundingBox();
  await page.mouse.move(c2.x + 20, c2.y + 20); await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(c2.x + 20 + (enemy[0] - c2.x - 20) * i / 10, c2.y + 20 + (enemy[1] - c2.y - 20) * i / 10);
  await page.mouse.up(); await page.waitForTimeout(200);
  ok(await page.evaluate(() => window.__totem.match.players[0].cards) === n0, 'poser une unité chez l\'adversaire est refusé');
  // toucher une carte puis toucher le tapis
  await page.evaluate(() => { window.__totem.match.players[0].energy = 10; });
  const n1 = await page.evaluate(() => window.__totem.match.players[0].cards);
  await page.click('#hand .tcard:nth-child(3)'); await page.waitForTimeout(100);
  const t3 = await page.evaluate(() => window.__totem.screenOf(4.5, 6));
  await page.mouse.click(t3[0], t3[1]); await page.waitForTimeout(200);
  ok(await page.evaluate(() => window.__totem.match.players[0].cards) === n1 + 1, 'toucher une carte puis le tapis la joue');
  // Chef : clavier (sur écran large le tapis est couché : D = vers l'adversaire)
  const z0 = await page.evaluate(() => window.__totem.match.chiefs[0].z);
  await page.keyboard.down('KeyD'); await page.waitForTimeout(2000); await page.keyboard.up('KeyD');
  const z1 = await page.evaluate(() => window.__totem.match.chiefs[0].z);
  ok(z1 < z0 - 0.5, `la touche D avance le Chef vers l'adversaire (z ${z0.toFixed(1)} → ${z1.toFixed(1)})`);
  const a0 = await page.evaluate(() => window.__totem.match.chiefs[0].ammo);
  await page.mouse.move(800, 300); await page.mouse.click(800, 300); await page.waitForTimeout(100);
  ok(await page.evaluate(() => window.__totem.match.chiefs[0].ammo) < a0 - 0.5, 'clic = tir du Chef');
  await page.waitForTimeout(3000);
  await page.screenshot({ path: SHOTS + '/shots/n-play.png' });
  await page.click('#btn-pause');
  const tp = await page.evaluate(() => window.__totem.match.timeLeft); await page.waitForTimeout(1000);
  ok(tp === await page.evaluate(() => window.__totem.match.timeLeft), 'la pause fige le duel');
  await page.click('#btn-resume'); await page.waitForTimeout(500);
  await page.click('#btn-pause'); await page.click('#btn-quit');
  ok(await waitFor(page, () => window.__totem.state === 'lobby', 5000), 'abandonner ramène au menu');
  await page.close();

  // ---- 2. Téléphone : doigt sur une carte ----
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  const ph = await ctx.newPage(); watch(ph);
  await ph.goto(BASE + '/index.html'); await ph.waitForTimeout(2500);
  await ph.tap('#btn-play');
  ok(await waitFor(ph, () => window.__totem.input.enabled), 'téléphone : le duel démarre');
  await ph.evaluate(() => { window.__totem.match.players[0].energy = 10; });
  const n2 = await ph.evaluate(() => window.__totem.match.players[0].cards);
  await ph.tap('#hand .tcard:nth-child(1)'); await ph.waitForTimeout(100);
  const tt = await ph.evaluate(() => window.__totem.screenOf(-3, 5));
  await ph.touchscreen.tap(tt[0], tt[1]); await ph.waitForTimeout(200);
  ok(await ph.evaluate(() => window.__totem.match.players[0].cards) === n2 + 1, 'téléphone : toucher une carte puis le tapis la joue');
  // visée : zone affichée en glissant depuis le bouton, tir légèrement décalé aimanté sur l'ennemi
  await ph.evaluate(() => { const m = window.__totem.match; m.ai[1] = false; m.place(m.chiefs[0], 0, 7); m.place(m.chiefs[1], 0.6, 3); m.chiefs[1].input.mx = m.chiefs[1].input.mz = 0; m.chiefs[0].ammo = 3; });
  const atk = await ph.evaluate(() => { const r = document.getElementById('joyA').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  const touch = (type, x, y) => ph.evaluate(([type, x, y]) => document.getElementById('zone').dispatchEvent(new PointerEvent(type, { pointerId: 9, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true })), [type, x, y]);
  await touch('pointerdown', atk.x, atk.y); await touch('pointermove', atk.x + 55, atk.y + 12); await ph.waitForTimeout(300);
  ok(await ph.evaluate(() => window.__totem.input.aim.active), 'téléphone : la zone de visée s\'affiche en glissant depuis le bouton de tir');
  const hpBefore = await ph.evaluate(() => window.__totem.match.chiefs[1].hp);
  await touch('pointerup', atk.x + 55, atk.y + 12); await ph.waitForTimeout(1000);
  ok(await ph.evaluate(() => window.__totem.match.chiefs[1].hp) < hpBefore, 'téléphone : un tir légèrement décalé est aimanté et touche');
  await ctx.close();

  // ---- 3. Partie complète (ton camp joué par un bot) ----
  const pa = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(pa);
  await pa.goto(BASE + '/index.html?auto&duree=60'); await pa.waitForTimeout(2500);
  await pa.click('#btn-play');
  let busy = false;
  const t0 = Date.now();
  while (Date.now() - t0 < 900000) {
    const st = await pa.evaluate(() => ({ s: window.__totem.state, u: window.__totem.match ? window.__totem.match.units.length : 0 }));
    if (!busy && st.u >= 6) { busy = true; await pa.screenshot({ path: SHOTS + '/shots/n-busy.png' }); }
    if (st.s === 'end') break;
    await pa.waitForTimeout(500);
  }
  ok(await pa.evaluate(() => window.__totem.state === 'end'), 'le duel va au bout et l\'écran de fin s\'affiche');
  await pa.waitForTimeout(800);
  await pa.waitForTimeout(1200);
  await pa.screenshot({ path: SHOTS + '/shots/n-end.png' });
  ok(await pa.evaluate(() => document.getElementById('chest').classList.contains('open') && document.getElementById('rewards').classList.contains('out')), 'fin : le coffre s\'ouvre et montre les récompenses');
  ok(await pa.evaluate(() => /^\+\d+$/.test(document.getElementById('end-gold').textContent)), 'fin : de l\'or est gagné');
  console.log('résultat', JSON.stringify(await pa.evaluate(() => ({ w: window.__totem.match.winner, d: window.__totem.match.destroyed, t: Math.round(window.__totem.match.timeLeft) }))));
  await pa.click('#btn-again');
  ok(await waitFor(pa, () => window.__totem.state === 'match' && window.__totem.match.timeLeft === 60, 5000), 'REJOUER relance un duel propre');
  ok(await pa.evaluate(() => document.querySelectorAll('.floater').length === 28 && document.querySelectorAll('.uplate').length === 0), 'pas de fuite d\'éléments entre deux duels');
  await pa.evaluate(() => window.__totem.toLobby());
  ok(await pa.evaluate(() => window.__totem.state === 'lobby' && document.querySelectorAll('.plate').length === 0), 'retour au menu propre');
  ok(errs.length === 0, 'aucune erreur console (' + errs.length + ')' + (errs.length ? '\n' + errs.slice(0, 8).join('\n') : ''));
  await browser.close();
})();
