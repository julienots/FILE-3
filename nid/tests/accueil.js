// Teste l'écran d'accueil de Nid (dossiers, dock, recherche, options, tiroir) sur 3 tailles, avec un faux fond d'écran.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const PAGE = 'file://' + path.resolve(__dirname, '../www/accueil.html');
const MOCK = fs.readFileSync(path.join(__dirname, 'mock.js'), 'utf8');
const SORTIE = process.argv[2] || path.join(__dirname, 'captures');
fs.mkdirSync(SORTIE, { recursive: true });
const FOND = `document.addEventListener('DOMContentLoaded',()=>{document.documentElement.style.background='linear-gradient(160deg,#87b5d8,#f0c58a 55%,#5d7a4a)';});`;

(async () => {
  const b = await chromium.launch();
  const erreurs = [], problemes = [];
  for (const [w, h] of [[360, 640], [390, 844], [412, 915]]) {
    for (const usage of [false, true]) {
      const pg = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
      pg.on('console', (m) => { if (m.type() === 'error') erreurs.push(`${w}: ${m.text()}`); });
      pg.on('pageerror', (e) => erreurs.push(`${w}: ${e}`));
      await pg.addInitScript(MOCK + `;window.__nidMock.perms.fichiers=true;window.__nidMock.perms.usage=${usage};` + FOND);
      await pg.goto(PAGE);
      await pg.waitForTimeout(500);
      const nom = `${w}x${h}-${usage ? 'usage' : 'simple'}`;
      const cap = async (n) => {
        await pg.waitForTimeout(300);
        const deb = await pg.evaluate(() => {
          const out = [], W = innerWidth;
          document.querySelectorAll('body *').forEach((el) => {
            const r = el.getBoundingClientRect();
            if (!r.width || getComputedStyle(el).display === 'none' || el.closest('svg') || el.closest('.puces')) return;
            if (r.right > W + 1 || r.left < -1) out.push(el.tagName + '.' + el.className);
          });
          document.querySelectorAll('button').forEach((el) => {
            const r = el.getBoundingClientRect();
            if (!r.width || el.closest('#toast') || getComputedStyle(el).display === 'none') return;
            if (r.height < 44 || r.width < 44) out.push('PETIT ' + el.className + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
          });
          return out;
        });
        if (deb.length) problemes.push(`${nom} ${n}: ${[...new Set(deb)].slice(0, 5).join(' | ')}`);
        await pg.screenshot({ path: path.join(SORTIE, `accueil-${nom}-${n}.png`) });
      };
      await cap('01-bienvenue');
      await pg.click('#feuille [data-fermer]');
      await cap('02-maison');
      await pg.click('[data-dossier="jeux"]');
      await cap('03-dossier');
      // Appui long sur une appli du dossier -> options
      const t = pg.locator('#feuille [data-appli]').first();
      const bx = await t.boundingBox();
      await pg.mouse.move(bx.x + 20, bx.y + 20); await pg.mouse.down(); await pg.waitForTimeout(650); await pg.mouse.up();
      await cap('04-options');
      await pg.click('[data-vers="divers"]');
      await pg.waitForTimeout(200);
      const dansDivers = await pg.evaluate(() => JSON.parse(window.NidNatif.accueilChoix()).dossiers);
      if (!Object.values(dansDivers || {}).includes('divers')) problemes.push(nom + ': déplacement de dossier non enregistré');
      await pg.click('#b-toutes');
      await cap('05-toutes');
      await pg.click('#feuille [data-opt]');
      await pg.click('#o-masquer');
      await pg.waitForTimeout(200);
      await pg.click('#b-chercher');
      await pg.fill('#r-champ', 'spo');
      await cap('06-recherche');
      const n1 = await pg.locator('#r-resultats [data-appli]').count();
      if (n1 !== 1) problemes.push(`${nom}: recherche « spo » -> ${n1} résultats`);
      await pg.fill('#r-champ', 'echec');
      if (await pg.locator('#r-resultats [data-appli]').count() !== 1) problemes.push(nom + ': recherche sans accents ratée');
      await pg.evaluate(() => window.nidArriere());
      await pg.click('#b-reglages');
      await cap('07-reglages');
      const ret = await pg.evaluate(() => [window.nidArriere(), document.getElementById('feuille').classList.contains('cache')]);
      if (!ret[0] || !ret[1]) problemes.push(nom + ': retour ne ferme pas la feuille');
      await pg.close();
    }
  }
  await b.close();
  console.log('Erreurs console :', erreurs.length ? erreurs : 'aucune');
  console.log('Problèmes :', problemes.length ? '\n' + problemes.join('\n') : 'aucun');
})();
