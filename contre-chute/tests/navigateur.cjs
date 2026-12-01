// Test de bout en bout : lance le jeu dans Chromium (3 tailles d'écran), joue quelques bonds, capture l'écran.
// Usage : node tests/navigateur.cjs [dossier-captures]   (serveur local sur http://localhost:8765)
const { chromium } = require('playwright');
const out = process.argv[2] || 'captures';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const erreurs = [];
  for (const [w, h] of [[390, 844], [360, 640], [412, 915]]) {
    const pg = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true, deviceScaleFactor: 1, locale: 'fr-FR' });
    pg.on('console', (m) => { if (m.type() === 'error') erreurs.push(`${w}x${h} console: ${m.text()}`); });
    pg.on('pageerror', (e) => erreurs.push(`${w}x${h} page: ${e.message}`));
    await pg.goto('http://localhost:8765/index.html');
    await pg.waitForTimeout(2600);
    if (w === 390) await pg.screenshot({ path: `${out}/0-intro.png` });
    await pg.waitForSelector('#jouer:not(.cache)', { timeout: 30000 });
    if (w === 390) await pg.screenshot({ path: `${out}/1-chargement-${w}.png` });
    await pg.click('#jouer');
    await pg.waitForTimeout(900);
    await pg.screenshot({ path: `${out}/2-titre-${w}.png` });
    await pg.click('#b-continuer');
    await pg.waitForTimeout(800);
    await pg.screenshot({ path: `${out}/3-jeu-${w}.png` });
    // visée : poser le doigt, tirer vers le bas-gauche, lâcher
    const tirer = async (dx, dy, capture) => {
      await pg.mouse.move(w / 2, h * 0.6); await pg.mouse.down();
      for (let i = 1; i <= 8; i++) await pg.mouse.move(w / 2 + dx * i / 8, h * 0.6 + dy * i / 8);
      await pg.waitForTimeout(200);
      if (capture) await pg.screenshot({ path: capture });
      await pg.mouse.up();
    };
    await tirer(-40, 110, w === 390 ? `${out}/4-visee.png` : null);
    await pg.waitForTimeout(250);
    if (w === 390) await pg.screenshot({ path: `${out}/5-vol.png` });
    await pg.waitForTimeout(1500);
    await tirer(50, 120);
    await pg.waitForTimeout(1500);
    if (w === 390) await pg.screenshot({ path: `${out}/6-apres.png` });
    const alt = await pg.textContent('#h-alt');
    console.log(`${w}x${h} : altitude ${alt}`);
    await pg.click('#b-pause'); await pg.waitForTimeout(300);
    if (w === 390) await pg.screenshot({ path: `${out}/7-pause.png` });
    await pg.close();
  }
  await b.close();
  console.log(erreurs.length ? erreurs.join('\n') : 'Aucune erreur console');
})();
