# Présentation : DA, UI/HUD, FTUE, audio, narration

## 1. Direction artistique
- **Moodboard** de *sensations* (lumière, matière, couleur), pas de copie d'un jeu.
- Palette 4‑6 couleurs + 1 couleur signal pour l'interactif ; contraste valeur clair/sombre testé en niveaux de gris.
- Silhouettes reconnaissables en noir pur ; échelle cohérente ; forme = fonction (rond = ami, pointu = danger).
- Éclairage : 1 lumière principale, ambiance, fog pour la profondeur ; post‑effets légers (bloom, vignette) désactivables.
- Cohérence : même niveau de détail partout, même épaisseur de contour, même style d'icônes (dessinées, pas d'emoji).
- Assets : licences vérifiées et listées (fichier LICENSE/CREDITS).

## 2. UI / HUD
- **Flux d'écrans** dessiné : splash → chargement → titre → (choix sauvegarde) → jeu → pause → options → fin/résultats → crédits.
- **Écrans obligatoires** : titre, pause (reprendre, options, recommencer, quitter), options (son musique/effets, qualité graphique, contrôles, langue, accessibilité), crédits, confirmation avant action destructive, écran de résultats.
- HUD minimal : seulement ce qui sert à décider maintenant ; coins de l'écran ; se masque si inutile.
- Lisibilité : texte ≥ 16 px mobile (UI) ; contraste ≥ 4,5:1 ; ombre/contour sur texte en jeu.
- Zones sûres : `env(safe-area-inset-*)`, encoches, barre de gestes ; tester 16:9, 19.5:9, 4:3, tablettes.
- États : chargement (barre reliée à de vraies étapes), erreur (message humain + action), vide, hors‑ligne.
- Feedback UI : état pressé, désactivé, sélectionné ; navigation manette/clavier dans les menus ; transitions 150‑300 ms.
- Polices : 2 max, licences OK, glyphes accentués et langues cibles.

## 3. FTUE / tutoriel
- Le joueur **agit dans les 10 premières secondes**.
- Apprendre en faisant : une mécanique à la fois, dans un espace sûr, indication contextuelle courte (icône + 3‑5 mots).
- Pas de mur de texte, pas d'inscription/compte avant de jouer.
- Récompense tôt (première victoire < 1 min).
- Tutoriel passable/rejouable ; aide accessible depuis la pause.
- Mesurer : % qui finissent chaque étape (analytics).

## 4. Audio
- **Musique** : thèmes par zone/état (exploration, tension, combat, victoire), boucles sans couture, transitions en fondu/stems.
- **SFX** : chaque action, chaque UI, ambiance de fond ; variations (pitch ±5‑10 %, 2‑4 variantes) pour éviter la répétition.
- **Mixage** : bus musique/effets/voix/UI séparés, ducking de la musique sur événements, limiteur pour éviter la saturation (crépitements), normalisation.
- Mobile : déverrouiller l'audio au premier toucher, suspendre en arrière-plan, respecter le mode silencieux si possible, buffer assez grand (pas de grésillement).
- Spatialisation 3D (panner) pour sons localisés ; atténuation par distance.
- Options : volumes séparés + coupure globale ; sous‑titres pour les voix et sons importants.

## 5. Narration
- Pourquoi je joue ? Qui suis‑je ? Qu'est‑ce qui est en jeu ? — répondu en < 1 min.
- Raconter par l'environnement et l'action plutôt que par cinématiques longues ; dialogues passables.
- Arc : situation → déclencheur → montée → climax → résolution (même pour un jeu d'arcade : « fin » de session).
- Fins : satisfaisantes ; fins multiples si choix ; crédits.
- Ton cohérent avec la DA et l'audio.

## 6. Identité studio
Splash studio court (≤ 3 s, passable après 1er visionnage), logo, icône d'app distinctive à petite taille, nom unique vérifié (stores + marques).
