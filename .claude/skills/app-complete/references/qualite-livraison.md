# Qualité & livraison : perf, a11y, i18n, notifications, paiements, analytics, tests, CI/CD, store, support

## 1. Performance
- Mobile : démarrage à froid < 2 s, 60 i/s au scroll, pas de travail lourd sur le thread UI, images redimensionnées/cachées, listes virtualisées, taille APK/IPA surveillée, batterie (pas de réveils inutiles).
- Web (Core Web Vitals) : LCP < 2,5 s, INP < 200 ms, CLS < 0,1 ; JS critique < ~170 Ko compressé ; découpage du code ; images AVIF/WebP + `srcset` + lazy ; polices `font-display: swap` ; cache HTTP ; CDN.
- Backend : p95 < 300 ms ; index ; cache ; requêtes N+1 éliminées.
- Mesurer : Lighthouse, WebPageTest, Android Studio Profiler, Instruments, RUM.

## 2. Accessibilité (WCAG 2.2 AA)
Contraste ≥ 4,5:1 (texte) / 3:1 (grands textes, icônes) ; tout utilisable au clavier et au lecteur d'écran (TalkBack, VoiceOver, NVDA) ; libellés sur icônes/images (`contentDescription`, `aria-label`, `alt`) ; ordre de focus logique, focus visible ; cibles ≥ 44‑48 px ; texte agrandissable à 200 % sans casse ; pas d'info par la couleur seule ; sous‑titres vidéo ; `prefers-reduced-motion` ; formulaires avec erreurs annoncées. Tester avec axe/Lighthouse + manuel au lecteur d'écran.

## 3. Internationalisation
Chaînes externalisées (ICU MessageFormat : pluriels, genres), formats date/heure/nombre/devise via `Intl`/locale, fuseaux horaires (stocker UTC), RTL, expansion de texte +30 %, langue système par défaut + choix, fiche store traduite.

## 4. Notifications
Opt‑in contextuel (Android 13+ `POST_NOTIFICATIONS`), canaux/catégories réglables, contenu utile et actionnable, deep link vers le bon écran, fréquence limitée, heures calmes, désinscription facile ; e‑mails transactionnels avec lien de désabonnement pour le marketing.

## 5. Paiements & abonnements
Contenu numérique dans l'app → Google Play Billing / StoreKit (règles et exceptions régionales à vérifier) ; biens physiques/services → Stripe etc. ; vérification des reçus côté serveur, webhooks de renouvellement/annulation/remboursement ; restauration des achats ; essai gratuit clair ; gestion/annulation de l'abonnement accessible ; prix localisés ; factures si B2B.

## 6. Analytics
Plan de marquage écrit (événement, propriétés, but) ; funnel (installation → onboarding → première valeur → rétention) ; rétention J1/J7/J30 ; feature flags + A/B tests ; consentement ; pas de données personnelles dans les événements.

## 7. Tests
- Pyramide : unitaires (règles métier, formatage, validation) → intégration (repository + API simulée, base) → E2E (parcours principal : Playwright web, Espresso/Compose Test, XCUITest, Maestro).
- Cas à couvrir : vide, erreur réseau, hors‑ligne, données énormes, caractères spéciaux/emoji/RTL, rotation, kill du processus, permissions refusées, mise à jour depuis l'ancienne version.
- Tests visuels (captures) sur plusieurs tailles ; tests sur vrais appareils (bas de gamme inclus) ; bêta (TestFlight, test fermé Play).

## 8. CI/CD & versions
Build reproductible par script ; CI : lint, types, tests, build à chaque PR ; versionnage sémantique + `versionCode` croissant ; signature gérée de façon sûre ; déploiement progressif (1 % → 10 % → 100 %) ; feature flags ; rollback ; migrations compatibles avec l'ancienne version ; mise à jour forcée possible (version minimale) ; notes de version.

## 9. Monitoring en production
Crash reporting (Crashlytics/Sentry) avec symbolication ; ANR (Android) ; logs et alertes backend ; tableau de bord (crash‑free, latence, erreurs, conversions) ; page de statut.

## 10. Publication
- Play : AAB signé, `targetSdk` exigé, fiche (titre ≤ 30, courte ≤ 80), icône 512, bannière 1024×500, captures téléphone/tablette, Sécurité des données, politique (URL), classification, public cible, suppression de compte (URL web), test fermé pour nouveaux comptes perso.
- App Store : captures par taille, étiquettes de confidentialité, manifeste de confidentialité, raison des API sensibles, compte de démo pour la revue, Sign in with Apple si besoin.
- Web : domaine, HTTPS, SEO (titre, meta, Open Graph, sitemap), PWA installable, mentions légales/cookies.
- Toujours vérifier les exigences **actuelles** des stores.

## 11. Support & légal
FAQ/aide in‑app, contact (e‑mail/formulaire), feedback + signalement de bug avec infos techniques (version, appareil) jointes avec accord, demande d'avis au bon moment (après un succès, API in‑app review), réponses aux avis ; CGU, confidentialité, mentions légales, licences open source affichées, accessibilité (European Accessibility Act pour certains services depuis 2025).
