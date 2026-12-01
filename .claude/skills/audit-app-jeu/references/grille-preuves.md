# Grille de preuves : quoi chercher par domaine

Format : **Domaine** — grep/lecture · test/mesure · signe de niveau 3.

## Communs (app et jeu)
- **Stabilité** — `onerror|unhandledrejection|try|catch` · Playwright : console sans erreur sur tout le parcours, appuis frénétiques, rechargement brutal · 0 erreur, rapport de crash branché.
- **Sauvegarde/données** — `localStorage|indexedDB|save|migrat|version` · corrompre la sauvegarde puis recharger ; kill pendant écriture · versionnée + secours + migrations testées.
- **Performance** — `requestAnimationFrame|setInterval|renderer.info|dpr|pixelRatio` · fps mesuré, draw calls, Lighthouse (web), taille du bundle · budgets tenus sur appareil bas de gamme.
- **Interruptions** — `visibilitychange|pagehide|blur|webglcontextlost|backbutton|popstate|orientation` · simuler arrière-plan, rotation · pause auto + reprise propre.
- **UI/états** — chercher écrans chargement/erreur/vide/hors‑ligne · captures à 3 tailles (360×640, 390×844, 1280×800) et paysage · aucun texte coupé, zones sûres.
- **Contrôles/tactile** — taille des cibles (mesure `getBoundingClientRect` ≥ 48 px) · événements tactiles simulés · multitouch, retour haptique.
- **Accessibilité** — `aria-|alt=|prefers-reduced-motion|contentDescription|font-size` · axe/Lighthouse, navigation clavier · options a11y complètes.
- **Audio** — `AudioContext|volume|mute|suspend|resume` · volumes séparés, coupure arrière-plan · mixage avec limiteur, variations.
- **i18n** — textes en dur dans le code (grep de phrases), fichiers de langue · changer la langue · ≥ 2 langues complètes.
- **Sécurité** — `apiKey|secret|token|password|eval\(|innerHTML` · `npm audit`, en‑têtes HTTP, CSP · aucun secret, validation serveur.
- **Vie privée/légal** — fichiers confidentialité/CGU/LICENSE/CREDITS, traceurs (`gtag|analytics|firebase`) · consentement avant traceur · politique complète + licences.
- **Publication** — manifeste, icônes (tailles), `targetSdkVersion`, captures, fiche · validateur PWA / Play pre‑launch report · fiche complète.
- **Tests/CI** — dossiers `test|spec|e2e`, `.github/workflows` · lancer les tests · E2E du parcours principal en CI.
- **Analytics/monitoring** — événements, Sentry/Crashlytics · — · funnel + rétention + crash‑free mesurés.

## Spécifiques jeu
- **Boucle cœur / fun** — lire la mécanique principale · jouer 5 min (ou script) : action→feedback→récompense < 30 s · « encore une partie ».
- **Game feel** — `shake|particle|haptic|vibrate|hitstop|tween|ease` · compter les feedbacks par action (≥ 3) · juice réglable.
- **Caméra** — collision caméra (`raycast`), lissage · tourner contre un mur · jamais bloquée.
- **Level design / difficulté** — données niveaux, checkpoints, respawn · script qui finit chaque niveau ; chercher impasses · courbe introduire→combiner→maîtriser.
- **Progression/économie** — tables de données, monnaies · simulation tableur · objectifs 3 échelles, équilibre sources/puits.
- **FTUE** — premier écran jouable en combien de secondes ? · chrono · action < 10 s, pas de texte long.
- **DA** — palette (`config`/CSS), cohérence des assets · captures · style uniforme, silhouettes lisibles.
- **Narration/fin** — écrans de fin, crédits · atteindre une fin · fin satisfaisante.
- **Monétisation** — achats/pubs · parcours d'achat · éthique, restauration, probabilités affichées.

## Spécifiques app
- **Produit** — README/doc : problème, persona · — · métrique nord définie.
- **Parcours principal** — compter écrans/étapes · chrono E2E · ≤ 3 écrans.
- **Navigation** — routes, gestion retour, deep links · tester retour/rafraîchir · état préservé.
- **Formulaires** — `required|pattern|autocomplete|inputmode` · saisies invalides · validation en ligne, brouillons.
- **API** — client HTTP, timeouts/retry, gestion d'erreurs · couper le réseau · erreurs typées, retry, idempotence.
- **Hors‑ligne** — service worker, cache, file d'attente · mode avion · actions rejouées sans perte.
- **Auth** — parcours complets dont suppression de compte · tester chacun · passkeys/2FA.
- **Permissions** — demandes au lancement ? · refuser · demande contextuelle + mode dégradé.
- **Notifications / paiements** — opt‑in, canaux, reçus serveur · — · réglables, restauration.
