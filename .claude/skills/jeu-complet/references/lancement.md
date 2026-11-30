# Lancement : accessibilité, localisation, monétisation, analytics, QA, store, live ops, légal

## 1. Accessibilité (base Game Accessibility Guidelines)
- Vision : taille texte réglable, contraste élevé, modes daltonisme (jamais l'info par la couleur seule), sous‑titres (taille, fond, nom du locuteur).
- Audition : sous‑titres + indicateurs visuels des sons importants.
- Moteur : remappage, maintien→bascule, pas de martèlement obligatoire, difficulté/assistance, tolérance de timing.
- Cognitif : objectifs rappelables, tutoriel rejouable, pas de limite de temps sur les menus.
- Photosensibilité : pas de flash > 3/s, option mouvement réduit (respecter `prefers-reduced-motion`), tremblements désactivables.

## 2. Localisation
Textes dans des fichiers (clé → texte), jamais en dur ; place pour +30 % de longueur (allemand) ; pluriels et genres ; formats dates/nombres ; polices avec tous les glyphes ; droite‑à‑gauche si arabe/hébreu ; langue système par défaut + choix dans options ; fiche store traduite. Priorités marché : EN, FR, ES, PT‑BR, DE, JA, KO, ZH, RU.

## 3. Monétisation (éthique)
Modèles : premium, gratuit + achats intégrés (cosmétiques, extensions, confort), pub récompensée (volontaire), abonnement/pass.
Règles : aucun pay‑to‑win masqué ; probabilités des loot boxes affichées (et interdites/encadrées selon pays : Belgique, etc.) ; prix réels visibles ; pas de dark patterns (faux minuteur, monnaie opaque) ; pas de pub ciblée ni d'achats incitatifs pour les enfants ; restauration des achats ; achats validés côté serveur (reçus).

## 4. Analytics & télémétrie
- Consentement (RGPD/ePrivacy) avant tout traceur non essentiel ; minimisation.
- Événements : `session_start/end`, `tutorial_step`, `level_start/complete/fail` (+ cause, durée), `purchase`, `ad_view`, `settings_change`, `error`.
- KPI : rétention J1/J7/J30, durée de session, sessions/jour, funnel tutoriel, taux d'échec par niveau (points de frustration), ARPDAU/conversion si F2P, crash‑free users (> 99,5 %).
- Rapports de crash (Crashlytics/Sentry) avec version.

## 5. QA
- Plan de test par domaine (voir skill `audit-app-jeu`).
- Automatique : tests unitaires des règles (économie, sauvegarde), scripts qui résolvent chaque niveau, fuzz d'entrées (appuis frénétiques), sauvegarde corrompue, rechargement brutal.
- Manuel : partie complète, sessions de 15 min (chauffe), vrais appareils (bas/milieu/haut de gamme, iOS/Android), différentes résolutions.
- Playtests : 5 joueurs neufs observés sans aide ; noter où ils bloquent/décrochent.
- Suivi des bugs : gravité (bloquant, majeur, mineur, cosmétique), étapes de reproduction, version.
- Critères de sortie : 0 bloquant, 0 crash connu, perfs atteintes sur appareil cible.

## 6. Publication store
- **Google Play** : AAB signé, `targetSdk` à jour, fiche (titre ≤ 30, courte ≤ 80, longue ≤ 4000), icône 512, bannière 1024×500, ≥ 2 captures (idéal 4‑8) + vidéo, classification IARC, section Sécurité des données, politique de confidentialité (URL), public cible/enfants, test fermé exigé pour nouveaux comptes perso (vérifier les règles actuelles).
- **App Store** : Xcode/TestFlight, captures par taille d'écran, étiquettes de confidentialité, Sign in with Apple si autre connexion sociale, revue.
- **Web** : itch.io, Poki/CrazyGames (SDK), PWA installable.
- **PC** : Steam (page 2 semaines avant, succès, cartes, capsule art), Epic, GOG.
- Vérifier toujours les exigences **actuelles** des stores (elles changent).
- ASO : mots‑clés, captures qui montrent le gameplay dès la 1re, vidéo 15‑30 s.

## 7. Live ops & communauté
Feuille de route post‑lancement ; correctifs rapides (hotfix) ; config distante pour équilibrage sans mise à jour ; événements saisonniers ; notes de version ; canal de retours (Discord, e‑mail) ; répondre aux avis ; mesurer après chaque mise à jour.

## 8. Légal
Politique de confidentialité, CGU, mentions légales, licences tierces (CREDITS), droits sur musique/polices/assets, marque/nom disponible, COPPA/RGPD‑K si enfants, classification d'âge (PEGI/ESRB/IARC), conformité loot boxes, accessibilité (European Accessibility Act pour certains services).
