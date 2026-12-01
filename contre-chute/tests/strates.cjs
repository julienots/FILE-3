// Captures de chaque strate (vérification visuelle des mécaniques). Usage : node tests/strates.cjs dossier
const { chromium } = require('playwright');
const out = process.argv[2] || 'captures';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'fr-FR' });
  const err = []; pg.on('pageerror', (e) => err.push(e.message)); pg.on('console', (m) => m.type() === 'error' && err.push(m.text()));
  await pg.goto('http://localhost:8765/index.html?test');
  await pg.waitForSelector('#jouer:not(.cache)', { timeout: 30000 });
  await pg.click('#jouer'); await pg.waitForTimeout(600);
  await pg.click('#b-continuer'); await pg.waitForTimeout(500);
  for (const y of [90, 160, 240, 310, 390, 470, 545]) {
    await pg.evaluate((y) => window.__cc.teleporter(y), y);
    await pg.waitForTimeout(1600);
    await pg.screenshot({ path: `${out}/strate-${y}.png` });
  }
  await pg.evaluate(() => window.__cc.victoire());
  await pg.waitForTimeout(2500); await pg.screenshot({ path: `${out}/victoire-a.png` });
  await pg.waitForTimeout(3000); await pg.screenshot({ path: `${out}/victoire-b.png` });
  console.log(err.length ? err.join('\n') : 'Aucune erreur console');
  await b.close();
})();
