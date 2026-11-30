---
name: tests-automatises
description: Use when il faut tester automatiquement une app ou un jeu — tests unitaires, d'intégration, de bout en bout (E2E), Playwright, Cypress, Espresso, XCUITest, Maestro, tests visuels par captures, robots qui jouent au jeu, tests de performance, de charge, de sauvegarde, de réseau coupé, tests sur mobile simulé, intégration continue (CI, GitHub Actions) — ou quand des bugs reviennent, quand on n'ose plus modifier le code, ou avant une publication.
---

# Tests automatisés — prouver que ça marche, à chaque changement

## Principe
Un test utile **échoue quand le comportement casse** et **passe sinon**, rapidement et toujours de la même façon. On teste ce que l'utilisateur vit (parcours, règles, données), pas les détails internes. Les tests tournent **à chaque changement** (CI), sinon ils pourrissent.

## Quoi tester, par niveau
| Niveau | Cible | Outils | Part |
|---|---|---|---|
| Unitaire | Règles pures : formules de dégâts, économie, validation, sauvegarde (sérialisation/migration), génération à graine | Vitest/Jest, node:test, pytest, JUnit, XCTest | Beaucoup, < 1 s chacun |
| Intégration | Modules ensemble : repository + base, API avec serveur simulé, physique + contrôleur | mêmes outils + base de test, MSW | Moyen |
| Bout en bout | Parcours réels dans le vrai rendu | Playwright (web/PWA/jeu canvas), Espresso/Compose Test, XCUITest, Maestro (mobile) | Peu, les parcours critiques |
| Visuel | Pas de régression d'affichage | captures Playwright `toHaveScreenshot` (seuil), plusieurs tailles d'écran | Écrans clés |
| Perf | Budgets tenus | Lighthouse CI, mesure fps/`renderer.info` scriptée, Macrobenchmark | Quelques scénarios |
| Charge (serveur) | Tient le nombre d'utilisateurs visé | k6, Artillery | Avant lancement |

## Tester un jeu (canvas/WebGL) avec Playwright
- **Exposer un crochet de test** en mode test seulement (`window.__jeu = { etat, joueur, teleporter, resoudre, fps }`) : le test lit l'état et pilote sans viser des pixels.
- **Robot joueur** : script qui enchaîne les actions (avancer, sauter, utiliser un pouvoir) et vérifie l'état attendu (niveau terminé, porte ouverte). Un script par énigme/niveau = garantie qu'aucun niveau n'est impossible.
- **Fuzz** : entrées aléatoires (graine fixe) pendant 2‑5 min → aucune erreur console, joueur jamais sous le sol, jamais coincé > 10 s.
- **Robustesse** : sauvegarde corrompue, rechargement en pleine partie, `visibilitychange`, rotation (viewport), perte de contexte WebGL (`WEBGL_lose_context`), réseau coupé (`context.setOffline(true)`).
- **Tactile** : `hasTouch: true`, appareils émulés (`devices['Pixel 7']`), événements tactiles simulés.
- **Temps déterministe** : pas fixe + possibilité d'avancer N frames ; RNG à graine en test.
- Collecter `page.on('console')` et `page.on('pageerror')` : tout message d'erreur = échec.

## Exemple (Playwright, jeu web)
```js
// tests/parcours.spec.js — lancer : npx playwright test --trace off
import { test, expect } from '@playwright/test';
test('du menu à la fin du niveau 1 sans erreur', async ({ page }) => {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
  await page.goto('/?test=1');                       // active le crochet window.__jeu
  await page.getByRole('button', { name: /jouer/i }).click();
  await page.waitForFunction(() => window.__jeu?.etat === 'jeu');
  await page.evaluate(() => window.__jeu.resoudre('niveau-1'));   // robot joueur scripté
  await expect.poll(() => page.evaluate(() => window.__jeu.etat), { timeout: 30_000 }).toBe('niveau-termine');
  expect(erreurs).toEqual([]);
});
```

## Tester une app
Parcours principal (inscription → tâche principale → déconnexion), formulaires (valeurs invalides, limites, caractères spéciaux, emoji, RTL), états (vide, chargement lent, erreur serveur 500, hors‑ligne), autorisations refusées, mise à jour depuis l'ancienne version (migration de données), accessibilité automatisée (axe‑core dans Playwright), plusieurs tailles d'écran et thème sombre.

## Bonnes pratiques
- Sélecteurs par **rôle/texte/label** (`getByRole`), pas par classes CSS fragiles.
- Attendre des **conditions** (`waitForFunction`, `expect.poll`), jamais des `sleep` fixes.
- Tests indépendants (état initial propre à chaque test) et rapides ; données de test dédiées.
- Un bug corrigé = un test qui le reproduit d'abord (rouge), puis passe (vert).
- Test instable (« flaky ») = bug à corriger, pas à ignorer ni à désactiver.

## Intégration continue
GitHub Actions : à chaque push/PR → installer, lint, types, unitaires, build, E2E (navigateur headless), rapport + captures en artefacts en cas d'échec ; bloquer la fusion si rouge ; tests longs (charge, appareils réels via Firebase Test Lab/BrowserStack) la nuit.

## Erreurs fréquentes
- Tester seulement le cas heureux.
- `waitForTimeout(3000)` partout → lent et instable.
- Tests liés au détail d'implémentation → cassent à chaque refactor sans bug réel.
- Pas de CI → les tests ne sont jamais lancés.
- Déclarer « testé » quand seul le navigateur sans écran a été utilisé : préciser ce qui reste à vérifier sur vrai appareil.
