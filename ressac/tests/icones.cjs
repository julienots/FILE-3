// Génère les icônes PNG (web + Android) à partir de icons/icone.svg.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const www = path.join(__dirname, '../www'), res = path.join(__dirname, '../android/res');
(async () => {
  const b = await chromium.launch();
  const svg = fs.readFileSync(path.join(www, 'icons/icone.svg'), 'utf8');
  const rendre = async (taille, fichier, rond) => {
    const p = await b.newPage({ viewport: { width: taille, height: taille } });
    await p.setContent(`<html><body style="margin:0;background:transparent"><div style="width:${taille}px;height:${taille}px;${rond ? 'border-radius:22%;overflow:hidden' : ''}">${svg.replace('<svg ', `<svg width="${taille}" height="${taille}" `)}</div></body></html>`);
    fs.mkdirSync(path.dirname(fichier), { recursive: true });
    await p.screenshot({ path: fichier, omitBackground: true });
    await p.close();
  };
  await rendre(192, path.join(www, 'icons/icone-192.png'), true);
  await rendre(512, path.join(www, 'icons/icone-512.png'), true);
  await rendre(512, path.join(www, 'icons/icone-masquable-512.png'), false);
  for (const [d, t] of [['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]])
    await rendre(t, path.join(res, `mipmap-${d}/ic_launcher.png`), true);
  await b.close();
  console.log('icônes générées');
})();
