---
name: app-complete
description: Use when concevoir, construire, améliorer ou finir une application (mobile Android/iOS, web, PWA, desktop, SaaS, outil interne) qui doit avoir tous les aspects d'une vraie app en production — produit, parcours UX, design system, états vides/chargement/erreur/hors-ligne, authentification, données et synchro, API, sécurité, RGPD, performance, accessibilité, i18n, notifications, paiements, analytics, crash reporting, tests, CI/CD, publication store, support. Aussi quand une app « fait prototype », plante, est lente, confuse ou pas prête pour les utilisateurs.
---

# App complète — tous les aspects d'une vraie application

## Principe
Une vraie app = **un problème utilisateur résolu en moins d'étapes qu'avant** + **tous les états gérés** (pas seulement le cas heureux) + **confiance** (données sûres, sécurité, vie privée, fiabilité). Chaque domaine a un minimum publiable (MP). Ne jamais livrer sous le MP d'un domaine applicable.

## Méthode
1. **Produit** : problème, persona, tâche principale (« job to be done »), métrique de succès, périmètre MVP. → `references/produit-ux.md`
2. **Parcours & écrans** : flux principal, navigation, tous les états. → `references/produit-ux.md`
3. **Design system** : tokens, composants, thème clair/sombre. → `references/produit-ux.md`
4. **Architecture & données** : modèle, API, stockage local, synchro, hors‑ligne. → `references/architecture-donnees.md`
5. **Sécurité & vie privée** : auth, permissions, chiffrement, RGPD. → `references/securite-confidentialite.md`
6. **Qualité & livraison** : tests, perf, a11y, i18n, CI/CD, monitoring, store, support. → `references/qualite-livraison.md`
7. **Auditer** avec `audit-app-jeu` et écrire `RAPPORT-QUALITE.md`.

Charger seulement la référence de l'étape en cours.

## Carte des domaines
| # | Domaine | Minimum publiable |
|---|---|---|
| 1 | Produit | Problème + persona + tâche principale + métrique écrits |
| 2 | Parcours | Tâche principale en ≤ 3 écrans/ ≤ 60 s, onboarding passable |
| 3 | Navigation | Retour cohérent (Android back, geste iOS, historique web), liens profonds |
| 4 | États | Chargement (squelette), vide (action proposée), erreur (message + réessayer), hors‑ligne, succès |
| 5 | Formulaires | Validation en ligne, messages clairs, clavier adapté, autoremplissage, pas de perte de saisie |
| 6 | Design system | Tokens couleurs/espaces/typo, composants réutilisés, clair/sombre |
| 7 | Responsive | Téléphone, tablette, bureau, paysage, zones sûres |
| 8 | Données | Modèle versionné, migrations, sauvegarde/export, pas de perte |
| 9 | API | Contrat (OpenAPI), erreurs typées, pagination, idempotence, timeouts/retry |
| 10 | Hors‑ligne & synchro | Cache, file d'attente d'actions, résolution de conflits |
| 11 | Auth | Inscription/connexion/déconnexion/mot de passe oublié/suppression de compte |
| 12 | Sécurité | OWASP Top 10 / MASVS, secrets hors du code, HTTPS, validation serveur |
| 13 | Vie privée | RGPD : consentement, minimisation, export/suppression, politique |
| 14 | Permissions | Demandées au moment utile, avec explication, refus géré |
| 15 | Performance | Démarrage < 2 s, interaction < 100 ms, web LCP < 2,5 s / INP < 200 ms / CLS < 0,1 |
| 16 | Accessibilité | WCAG 2.2 AA : contraste, lecteur d'écran, focus, taille texte, cibles ≥ 44‑48 px |
| 17 | i18n | Textes externalisés, formats locaux, pluriels |
| 18 | Notifications | Opt‑in, utiles, réglables par catégorie, deep link |
| 19 | Paiements | Store billing si contenu numérique, reçus vérifiés serveur, restauration |
| 20 | Analytics | Funnel + rétention, consentement |
| 21 | Monitoring | Crash reporting, logs, alertes, crash‑free > 99,5 % |
| 22 | Tests | Unitaires + intégration + E2E du parcours principal |
| 23 | CI/CD | Build reproductible, tests auto, versions, déploiement progressif, rollback |
| 24 | Publication | Fiche store, captures, confidentialité, classification, conformité |
| 25 | Support | Aide/FAQ, contact, feedback in‑app, notes de version |

## Erreurs fréquentes
- Ne coder que le cas heureux (pas d'état vide/erreur/hors‑ligne).
- Demander toutes les permissions au lancement.
- Forcer la création de compte avant de montrer la valeur.
- Valider seulement côté client ; secrets/clé API dans l'app.
- Pas de suppression de compte (obligatoire Play/App Store).
- Déclarer « fini » sans test sur vrai appareil/navigateurs : marquer « à vérifier ».
