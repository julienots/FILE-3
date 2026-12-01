# Ressac — la guerre des marées

Jeu de stratégie au tour par tour pour mobile (Super Essence Studio), de la même famille que les dames et les échecs, avec ses propres règles.

- `www/` : le jeu (HTML/CSS/JS, sans dépendance). Ouvrir avec un petit serveur : `python3 -m http.server -d www`.
- `android/` : l'enveloppe Android (WebView) et `construire.sh`, qui produit l'APK sans Gradle.
- `apk/Ressac-1.0.0.apk` : l'APK de test, signé avec une clé de test.
- `REGLES.md` : règles et légende complètes.
- `tests/` : `simulation.mjs` (parties IA contre IA, vérifie que chaque coup est légal), `navigateur.cjs` (parcours dans Chromium avec captures), `icones.cjs` (génère les icônes).

Contenu : intro Super Essence Studio, écran de chargement, menu, IA en 3 niveaux (Mousse, Matelot, Amiral) qui calcule dans un fil séparé, duel à deux sur le même téléphone, règles illustrées, légende, sauvegarde automatique de la partie, annulation du dernier coup, sons synthétisés, bruit de la mer, vibrations, options.
