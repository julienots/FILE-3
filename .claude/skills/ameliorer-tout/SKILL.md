---
name: ameliorer-tout
description: Use when l'utilisateur demande d'améliorer, perfectionner, polir, rendre pro, « ultra bien fait », « plus beau », « plus fluide », « mieux » n'importe quoi — jeu, app, site, code, interface, texte, document, design, vidéo, son, présentation, processus — ou quand un résultat fonctionne mais paraît moyen, amateur, plat ou inachevé.
---

# Améliorer tout — boucle d'amélioration mesurée

## Principe
« Mieux » n'existe que **mesuré contre une référence**. Chaque passe : trouver le plus gros écart avec le niveau pro, le corriger, **prouver** l'amélioration, recommencer. Jamais d'amélioration au hasard, jamais de régression cachée.

## La boucle (répéter jusqu'au critère de fin)
1. **Cadrer** : quoi améliorer, pour qui, critère de fin (« niveau d'un produit publié du même genre », « 60 i/s », « lisible en 5 s »…). Si l'utilisateur n'en donne pas : niveau pro du marché.
2. **Référence** : décrire en 3‑5 points ce que fait le meilleur exemple du genre (sans le copier).
3. **Diagnostiquer** sur les 8 axes ci‑dessous ; noter chaque axe 0‑3 avec une preuve (capture, mesure, `fichier:ligne`, test).
4. **Prioriser** : impact × visibilité ÷ effort. Commencer par ce qui casse (bugs, crash, perte), puis ce qui se voit en premier (premières 10 secondes), puis le reste.
5. **Améliorer** une chose à la fois, avec le skill spécialisé (tableau « Aiguillage »).
6. **Vérifier** : refaire la mesure/capture ; comparer avant/après ; vérifier qu'aucun autre axe n'a baissé (tests, perf, accessibilité).
7. **Consigner** : avant → après, preuve, ce qui reste. Recommencer à 3.

## Les 8 axes universels
| Axe | Question | Preuve typique |
|---|---|---|
| Fonction | Ça marche dans tous les cas, y compris les bords ? | tests, cas limites |
| Clarté | On comprend quoi faire en 5 s sans aide ? | test avec un novice, capture |
| Ressenti | Chaque action a une réponse immédiate et agréable ? | latence, feedbacks par action |
| Esthétique | Cohérent, aligné, contrasté, hiérarchisé ? | captures, grille, palette |
| Performance | Rapide, fluide, léger ? | fps, temps de chargement, taille |
| Robustesse | Résiste aux erreurs, interruptions, données bizarres ? | fuzz, hors‑ligne, corruption |
| Accessibilité | Utilisable par tous (vue, ouïe, motricité, cognition) ? | contraste, clavier, lecteur d'écran |
| Finition | Aucun détail oublié (textes, états, transitions, icônes) ? | relecture écran par écran |

## Aiguillage vers les skills spécialisés
| Besoin | Skill |
|---|---|
| Marcher, courir, sauter, déplacer un personnage/véhicule | `mouvement-personnage` |
| Particules, impacts, lumière, shaders, post‑effets, juice | `effets-visuels` |
| Transitions, micro‑interactions, animations d'interface | `animation-interface` |
| Lenteur, saccades, chauffe, poids, chargement | `optimisation-performance` |
| Problème difficile, bug mystérieux, choix d'architecture | `resolution-experte` |
| Jeu entier / app entière | `jeu-complet` / `app-complete` |
| Note globale avec rapport | `audit-app-jeu` |

## Leviers rapides à fort impact (vérifier en premier)
- **Les 10 premières secondes** (écran d'accueil, premier geste) : c'est ce qui juge tout le reste.
- **Feedback** sur chaque action (visuel + son + état).
- **Espacement et alignement** cohérents (échelle 4/8 px), hiérarchie typographique 3 niveaux max.
- **Easing** partout où ça bouge (jamais linéaire).
- **États manquants** : chargement, vide, erreur, succès.
- **Textes** : courts, verbes d'action, sans faute.
- **Couleur** : palette réduite, une couleur d'accent, contraste vérifié.

## Règles
- Une amélioration non vérifiée n'est pas une amélioration : dire « non vérifié ».
- Préserver ce qui marche et ce que l'utilisateur aime ; demander avant de changer l'identité (style, nom, mécanique cœur).
- Petites étapes réversibles (commit par amélioration).
- Ne pas empiler les effets : plus n'est pas mieux ; chaque ajout doit servir la clarté ou le ressenti.

## Erreurs fréquentes
- Ajouter des fonctionnalités au lieu de finir celles qui existent.
- Polir un détail invisible alors que l'écran d'accueil est moyen.
- Améliorer le visuel en cassant la performance ou l'accessibilité.
- Juger « mieux » sans capture/mesure avant‑après.
