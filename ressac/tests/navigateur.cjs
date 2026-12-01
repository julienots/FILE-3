// Parcours automatique dans Chromium : intro, menu, règles, partie contre l'IA, captures d'écran.
const { chromium } = require('playwright');
const out = process.argv[2] || '.';
(async () => {
  const b = await chromium.launch();
  const erreurs = [];
  for (const [w, h] of [[360, 640], [390, 844], [412, 915]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true });
    p.on('console', (m) => { if (m.type() === 'error') erreurs.push(`${w}: ${m.text()}`); });
    p.on('pageerror', (e) => erreurs.push(`${w}: ${e.message}`));
    await p.goto('http://localhost:8765/index.html');
    await p.waitForTimeout(1200);
    if (w === 360) await p.screenshot({ path: `${out}/0-intro.png` });
    await p.waitForSelector('#go.montre', { timeout: 15000 });
    await p.screenshot({ path: `${out}/${w}-1-chargement.png` });
    await p.click('#go');
    await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/${w}-2-menu.png` });
    if (w === 360) {
      await p.click('#b-regles'); await p.waitForTimeout(300);
      await p.screenshot({ path: `${out}/3-regles.png`, fullPage: false });
      await p.evaluate(() => document.querySelector('#regles').scrollTop = 1300); await p.waitForTimeout(200);
      await p.screenshot({ path: `${out}/3-regles-b.png` });
      await p.click('#regles [data-retour]');
      await p.click('#b-legende'); await p.waitForTimeout(300);
      await p.screenshot({ path: `${out}/4-legende.png` });
      await p.click('#legende [data-retour]');
    }
    await p.click('#b-solo'); await p.waitForTimeout(300);
    await p.screenshot({ path: `${out}/${w}-5-config.png` });
    await p.click('[data-v="moyen"]');
    await p.click('#b-lancer'); await p.waitForTimeout(500);
    await p.screenshot({ path: `${out}/${w}-6-bienvenue.png` });
    await p.click('[data-ferme]'); await p.waitForTimeout(200);
    // Joue des coups aléatoires côté humain jusqu'à la fin ou 40 coups.
    for (let t = 0; t < 40; t++) {
      const fin = await p.evaluate(() => !document.querySelector('#voile').classList.contains('cache'));
      if (fin) break;
      await p.waitForFunction(() => /touche|choisis|marée/.test(document.querySelector('#consigne').textContent), null, { timeout: 15000 }).catch(() => {});
      const ok = await p.evaluate(async () => {
        const pl = document.querySelector('#plateau'); const r = pl.getBoundingClientRect();
        const cel = parseFloat(getComputedStyle(pl).getPropertyValue('--cellule'));
        const pions = [...pl.querySelectorAll('.pion.c1')];
        const tap = (el) => { const b = el.getBoundingClientRect(); pl.dispatchEvent(new PointerEvent('pointerdown', { clientX: b.left + b.width / 2, clientY: b.top + b.height / 2, bubbles: true })); };
        for (const pi of pions.sort(() => Math.random() - .5)) {
          tap(pi); await new Promise((r) => setTimeout(r, 30));
          const c = [...pl.querySelectorAll('.cible')];
          if (c.length) { tap(c[Math.floor(Math.random() * c.length)]); return true; }
        }
        return false;
      });
      if (t === 2) await p.screenshot({ path: `${out}/${w}-7-partie.png` });
      if (!ok) await p.waitForTimeout(300);
      await p.waitForTimeout(900);
      if (t === 12 && w === 412) await p.screenshot({ path: `${out}/${w}-8-partie-milieu.png` });
    }
    await p.waitForTimeout(800);
    await p.screenshot({ path: `${out}/${w}-9-fin.png` });
    await p.close();
  }
  await b.close();
  console.log(erreurs.length ? erreurs.join('\n') : 'Aucune erreur console');
})();
