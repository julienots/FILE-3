# Rapport qualité — Nilo et les Sept Gouttes 1.5.0

Tests faits dans Chromium sans carte graphique (rendu logiciel, environ 2,5 images/s). Aucun téléphone n'était disponible : **les performances réelles restent à mesurer sur un appareil d'entrée de gamme**.

| Grille | État | Détail |
|---|---|---|
| 1. Stabilité | En partie | Aucune erreur console sur : chargement, titre, carte, 8 niveaux de tous les mondes visités de bout en bout, salle bonus, mort, fin de niveau, boss. Rotation, appel entrant et retour système non testés sur appareil (pause automatique et coupure du son codées). |
| 2. Graphismes | Validé (navigateur) | Captures en 640×360, 844×390 et 915×412 : pas de texte coupé ni d'élément hors écran. Zones sûres prises en compte. Corrigé : bulle d'aide par-dessus le carton du niveau. |
| 3. Mécaniques | En partie | Testés par script : écrasement, bloc à pouvoir puis Nilo grandit, racine bonus aller-retour, perte d'une seule vie et réapparition, mât de fin puis déblocage du niveau suivant, boss vaincu et forteresse terminée. Corrigés pendant les tests : arrivée déclenchée par erreur dans la salle bonus, double perte de vie, retour immédiat dans la racine. **Pas encore de partie complète de 10 minutes jouée à la main**, ni de vérification que chaque saut des 35 niveaux est faisable. |
| 4. Contrôles | Validé | Boutons de 70 à 92 px (taille réglable), flèches glissables au pouce, course automatique en gardant une flèche. Clavier et manette. |
| 5. Performance | À mesurer | Qualité automatique (baisse si moins de 40 images/s), géométries instanciées, ombres coupées en qualité basse. Non mesuré sur téléphone. |
| 6. Données | Validé (code) | Sauvegarde versionnée, copie de secours, lecture protégée. |
| 7. Son | Validé (code) | Volumes musique et effets, muet, limiteur, reprise après mise en arrière-plan. |
| 8. Finitions | Validé | Écran de chargement avec vraie progression, lore, résultats, game over, fin, confirmations. |
| 9. Identité | En partie | Style cohérent, aucune emoji dans l'interface. **Intro studio inactive tant que les fichiers du logo officiel ne sont pas fournis.** |
| 10. Publication | En partie | Icônes, manifeste, politique de confidentialité, APK signé avec une clé de test. Captures du store, fiche et classification à faire ; vérifier les exigences Google Play en vigueur. |

## À tester sur téléphone
1. Lancer, jouer 1-1 jusqu'au mât, revenir sur la carte, entrer en 1-2.
2. Glisser le pouce de la flèche gauche à la flèche droite sans lever le doigt.
3. Garder Saut appuyé pour sauter plus haut ; sauter contre un mur puis ressauter (saut mural).
4. Mettre l'appli en arrière-plan en plein niveau, puis revenir : le jeu doit être en pause, le son revenu.
5. Tourner le téléphone en portrait : message « Tourne ton téléphone ».
6. Jouer 5 minutes et noter si le téléphone chauffe ou si l'image saccade.

## Version 1.1.0
- Saut moins puissant : environ 3,3 cases en marchant (avant 4,4) et 4,4 en courant (avant 5,8). Rebonds, saut mural, double saut et champis-ressorts réduits dans les mêmes proportions. Trois séquences de niveaux abaissées pour rester faisables.
- 5 nouveaux pouvoirs testés par script : Baie Éclair (ennemi traversé et vaincu), Hélice-Érable (propulsion de 4,3 cases), Feuille-Boomerang (ennemi vaincu, retour vers Nilo), Bulle-Savon (ennemi enfermé), Noisette-Aimant (graines attirées). Bug corrigé pendant les tests : le boomerang revenait aussitôt.

## Version 1.2.0
- Pouvoir légendaire Aile-Comète testé par script : triple saut (hauteurs 5,3 puis 7,6 puis 9,8), charge, ruée de 18 cases, supernova qui a vaincu 3 ennemis sur 3, aucun dégât pour Nilo. Corrigés pendant les tests : ailes invisibles (vues par la tranche et fondues dans le ciel), flash de la supernova trop gros.
- À vérifier sur téléphone : fluidité pendant la supernova (nombreuses particules et une lumière forte).

## Version 1.3.0
- Nouvelle bande originale : 14 morceaux écrits note par note. Toutes les partitions sont vérifiées automatiquement (chaque mesure complète, accords reconnus). Rendu des 14 morceaux sans saturation ni silence, volumes homogènes.
- Musique calculée une fois puis jouée en boucle (plus de calcul en direct, donc plus de craquements). Corrigés pendant les tests : rendu 40 fois trop lent (notes créées au fil du rendu), musique muette en niveau quand un autre morceau se calculait (file de rendu avec priorités et annulation).
- Vérifié dans le jeu : bon morceau au titre, sur la carte, en niveau ; accélération quand le temps presse ; Pollen Étoile.
- À vérifier sur téléphone : délai avant le début de la musique (une à deux secondes attendues) et fluidité pendant les calculs en arrière-plan.

## Version 1.4.0
- Fluidité : appels de dessin par image presque divisés par deux, mesurés sur le même niveau avant et après (502 → 258 en Prairie, 501 → 257 en Forêt, 609 → 351 à l'Usine). Moyens : décor fusionné par tronçons, particules instanciées, engrenages et nuages fusionnés, ombres réservées aux grandes pièces et zone d'ombre resserrée sur l'écran. La qualité automatique baisse d'abord la résolution d'un quart avant de couper les ombres. Les images par seconde ne sont pas mesurables ici (rendu logiciel) : à vérifier sur téléphone.
- Graphismes : heure du jour par niveau, nuit (lune, étoiles, aurore, lanterne), vent dans l'herbe et les feuillages, particules d'ambiance par monde, premier plan.
- 8 événements de monde et 3 nouveaux pouvoirs déclenchés et vérifiés dans le navigateur, sans erreur ; tests des mécaniques de base relancés : tous passent.

## Version 1.5.0
- Rendu « cinéma » (HDR, halo, étalonnage, vignette, anticrénelage), lumière de contour, eau et lave animées, ombres de contact. Captures vérifiées de jour, de nuit, sous l'eau, en forteresse et sur la carte.
- Nilo et les ennemis refaits en détail, avec yeux vivants et expressions. Corrigés pendant les tests : conflit de nom dans le shader final, Nilo trop de profil (tourné davantage vers la caméra), taches de la coccinelle qui flottaient.
- Tests des mécaniques, des événements et des pouvoirs relancés : tous passent, sans erreur.
- À vérifier sur téléphone : coût du post-traitement (actif en qualité moyenne et haute ; la qualité automatique peut le couper en passant en basse).
