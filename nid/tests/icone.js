// Génère l'icône de lancement de Nid (le nid et la pie sur fond forêt) à toutes les tailles Android.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const dessins = fs.readFileSync(path.join(__dirname, '../www/js/dessins.js'), 'utf8');
const defs = dessins.match(/<svg width="0"[\s\S]*?<\/svg>/)[0];
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 512, height: 512 } });
  await pg.setContent(`<html><body style="margin:0;background:transparent">${defs}
  <svg width="512" height="512" viewBox="0 0 512 512">
    <rect x="8" y="8" width="496" height="496" rx="112" fill="#1F4536" stroke="#1C2620" stroke-width="16"/>
    <circle cx="256" cy="230" r="190" fill="#7BAE5E" opacity=".28"/>
    <use href="#emb-nid" x="56" y="86" width="400" height="340"/>
  </svg></body></html>`);
  const sortie = path.join(__dirname, '../android/res');
  for (const [d, t] of [['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192], ['', 512]]) {
    await pg.setViewportSize({ width: 512, height: 512 });
    const buf = await pg.locator('svg >> nth=1').screenshot({ omitBackground: true });
    const p2 = await b.newPage({ viewport: { width: t, height: t } });
    await p2.setContent(`<body style="margin:0;background:transparent"><img src="data:image/png;base64,${buf.toString('base64')}" width="${t}" height="${t}"></body>`);
    const out = d ? path.join(sortie, 'mipmap-' + d, 'ic_launcher.png') : path.join(__dirname, '../publication/icone-512.png');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    await p2.screenshot({ path: out, omitBackground: true, clip: { x: 0, y: 0, width: t, height: t } });
    await p2.close();
  }
  await b.close();
  console.log('icônes générées');
})();
