// Parcours complet de l'interface avec le faux moteur, sur 3 tailles d'écran.
// Lancer : node nid/tests/parcours.js [dossier-captures]
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const WWW = 'file://' + path.resolve(__dirname, '../www/index.html');
const MOCK = fs.readFileSync(path.join(__dirname, 'mock.js'), 'utf8');
const SORTIE = process.argv[2] || path.join(__dirname, 'captures');
fs.mkdirSync(SORTIE, { recursive: true });

(async () => {
  const b = await chromium.launch();
  const erreurs = [];
  const problemes = [];
  for (const [w, h] of [[360, 640], [390, 844], [412, 915]]) {
    const pg = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
    pg.on('console', (m) => { if (m.type() === 'error') erreurs.push(`${w}: ${m.text()}`); });
    pg.on('pageerror', (e) => erreurs.push(`${w}: ${e}`));
    await pg.addInitScript(MOCK);
    await pg.goto(WWW);
    const cap = async (nom) => {
      await pg.waitForTimeout(350);
      // Texte qui déborde de l'écran ?
      const deb = await pg.evaluate(() => {
        const out = [];
        const W = window.innerWidth;
        document.querySelectorAll('body *').forEach((el) => {
          const r = el.getBoundingClientRect();
          const st = getComputedStyle(el);
          if (!r.width || st.display === 'none' || st.visibility === 'hidden') return;
          if (el.closest('.puces') || el.closest('svg') || el.closest('#intro')) return;
          if (r.right > W + 1 || r.left < -1) out.push(el.tagName + '.' + el.className + ' ' + Math.round(r.left) + '→' + Math.round(r.right));
        });
        // Cibles tactiles < 48 px
        document.querySelectorAll('button').forEach((el) => {
          const r = el.getBoundingClientRect();
          if (!r.width || getComputedStyle(el).display === 'none') return;
          if (el.closest('#toast')) return;
          if (r.height < 40 || r.width < 40) out.push('PETIT ' + el.className + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' ' + el.textContent.slice(0, 20));
        });
        return out;
      });
      if (deb.length) problemes.push(`${w}x${h} ${nom}: ${[...new Set(deb)].slice(0, 6).join(' | ')}`);
      await pg.screenshot({ path: path.join(SORTIE, `${w}x${h}-${nom}.png`) });
    };
    const clic = async (sel) => { await pg.locator(sel).first().click(); await pg.waitForTimeout(250); };
    const arriere = async () => { await pg.evaluate(() => window.nidArriere()); await pg.waitForTimeout(250); };

    await pg.waitForTimeout(600);
    await cap('01-chargement');
    await pg.waitForSelector('#ch-go:not(.cache)');
    await clic('#ch-go');
    await cap('02-acces');
    await clic('#b-acces');
    await pg.waitForSelector('.anneau', { timeout: 5000 });
    await cap('03-accueil');
    await pg.evaluate(() => document.querySelector('.vue').scrollTo(0, 99999));
    await cap('04-accueil-bas');
    await pg.evaluate(() => document.querySelector('.vue').scrollTo(0, 0));

    await clic('#b-tout');
    await cap('05-tout-ranger');
    await clic('#f-go');
    await pg.waitForSelector('#f-annuler', { timeout: 5000 });
    await cap('06-resultat');
    await clic('[data-fermer]');
    await pg.waitForSelector('.anneau');

    for (const outil of ['telechargements', 'captures', 'photos', 'inutiles', 'gros', 'vides', 'corbeille']) {
      await clic(`[data-ouvrir="${outil}"]`);
      await cap('10-' + outil);
      await arriere();
    }
    await clic('[data-ouvrir="doublons"]');
    await cap('11-doublons-vide');
    await clic('#b-chercher');
    await pg.waitForSelector('#b-go', { timeout: 5000 });
    await cap('12-doublons');
    // Essai tordu : tenter de tout cocher dans un groupe
    await pg.locator('[data-case]').first().click();
    await pg.waitForTimeout(200);
    const casesCochees = await pg.locator('.case.on').count();
    if (casesCochees !== 3) problemes.push(`${w}: doublons, garde d'un exemplaire attendu (cochées=${casesCochees})`);
    await clic('#b-go');
    await pg.waitForTimeout(600);
    await cap('13-doublons-apres');
    await arriere();
    await clic('[data-ouvrir="applis"]');
    await pg.waitForSelector('.elem', { timeout: 5000 });
    await cap('14-applis');
    await clic('#b-usage');
    await pg.waitForTimeout(500);
    await cap('15-applis-usage');
    await arriere();
    await clic('[data-ouvrir="corbeille"]');
    await clic('#b-toutsel');
    await cap('16-corbeille');
    await clic('#b-remettre');
    await pg.waitForTimeout(500);
    await arriere();

    await clic('[data-onglet="historique"]');
    await cap('20-historique');
    await clic('[data-annuler]');
    await cap('21-annuler');
    await clic('#f-ok');
    await pg.waitForTimeout(500);
    await clic('[data-onglet="reglages"]');
    await cap('30-reglages');
    await clic('[data-inter="autoNuit"]');
    await clic('[data-choix-r="seuilGrosMo"][data-val="100"]');
    await pg.evaluate(() => document.querySelector('.vue').scrollTo(0, 99999));
    await cap('31-reglages-bas');
    await clic('#b-confid');
    await cap('32-confidentialite');
    // Retour système : ferme la feuille, puis revient à l'accueil, puis quitte.
    const r1 = await pg.evaluate(() => window.nidArriere());
    const r2 = await pg.evaluate(() => window.nidArriere());
    const r3 = await pg.evaluate(() => window.nidArriere());
    if (!(r1 && r2 && !r3)) problemes.push(`${w}: retour système ${r1} ${r2} ${r3}`);
    await pg.close();
  }
  await b.close();
  console.log('Erreurs console :', erreurs.length ? erreurs : 'aucune');
  console.log('Problèmes de mise en page :', problemes.length ? '\n' + problemes.join('\n') : 'aucun');
})();
