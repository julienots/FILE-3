# Rapport qualité — Hors Champ v1.0.0 (2 décembre 2026)
Type : jeu · Plateformes : Android (APK WebView) + navigateur (PWA) · Techno : three.js r160, JavaScript, Web Audio, sans moteur physique externe

**Méthode** : tests automatiques Playwright sur Chromium (rendu WebGL logiciel SwiftShader). J'ai joué une partie complète scriptée, de l'épisode 1 jusqu'à la fin « Fin de diffusion », et testé séparément les deux autres fins. J'ai pris des captures de chaque zone, de l'interface en paysage 640×360, 844×390 et 915×412, des menus et des fins. Aucune erreur dans la console sur l'ensemble des passes. J'ai aussi construit l'APK et vérifié sa signature avec `apksigner verify`.
**Non testé** : un vrai téléphone (performances, chauffe, toucher réel, son sur haut-parleur, encoche) et un vrai GPU. Les mesures d'images par seconde sur SwiftShader ne veulent rien dire.

## Score : 45/63 (71 %, 21 domaines notés, 3 sans objet) — Verdict : Presque prêt (P0 = 0, P1 > 0)

| # | Domaine | Note 0‑3 | Preuve | Manque |
|---|---|---|---|---|
| 1 | Concept & piliers | 3 | `preview-hors-champ/FICHE.md` : pitch, 3 piliers, public, comparatif | — |
| 2 | Boucle cœur | 2 | Explorer → suivre ou casser le script → Audimat → couper l'Œil → chasse. Partie complète passée sans blocage | Pas encore testée par des débutants |
| 3 | Méta-boucle | 2 | 5 épisodes, 30 bandes, 3 fins, choix d'épisode (`ui.js` `listeEpisodes`) | Pas de récompense après la fin secrète |
| 4 | Contrôles | 2 | Joystick dynamique, zone morte, sprint au bord (`input.js`), bouton ŒIL ≥ 74 px, action contextuelle avec appui long et jauge | Pas de manette, pas de remappage clavier |
| 5 | Caméra | 3 | Rayon anti-mur et lissage qui ne passe jamais derrière un mur (`oeil.js:78`), Noé masqué si la caméra est collée à lui, secousse par trauma désactivable | — |
| 6 | Game feel | 2 | Son et retour visuel sur chaque action, glitch, vibrations, flash de coupure, rires enregistrés | Pas de particules (poussière de pas) |
| 7 | Level design | 2 | Introduire (ép. 1, regard) → tester (ép. 2, coupure) → combiner (ép. 3, gymnase) → maîtriser (ép. 4) | Ép. 5 court (choix final) |
| 8 | Difficulté | 2 | « Coupez ! » : retour au point sûr en 1,6 s sans perte, 2,5 s de flottement avant la chasse (`acteurs.js:96`), jamais enfermé (`main.js:453`) | Pas de mode facile |
| 9 | Économie | N/A | Pas de monnaie (jeu narratif) | — |
| 10 | Premier contact | 2 | On joue dans les 10 s, astuces contextuelles, tutoriel intégré à l'ép. 1 | — |
| 11 | UI/HUD | 2 | Cadre de visée, Audimat, script, pause partout, chargement réel, captures aux 3 tailles sans texte coupé | La phrase de lore du chargement est petite en 640×360 |
| 12 | Direction artistique | 3 | Palette de 5 couleurs, ombres en 3 paliers (MeshToon), motif du cadre de visée, symbole de l'Œil | — |
| 13 | Audio | 3 | Générique de sitcom qui se dérègle avec l'Audimat, nappe et cœur hors antenne, rires, applaudissements, chuchotements, volumes séparés et muet, coupure en arrière-plan | — |
| 14 | Narration | 3 | Lore en 30 bandes, dialogues par épisode, 3 fins | — |
| 15 | Sauvegarde | 3 | Versionnée, validée, copie de secours (`save.js:4`, `save.js:45`), sauvée à chaque bande, épisode et prise | — |
| 16 | Performance | 1 | Géométrie fusionnée par zone (`monde.js:532`), 48 appels de dessin dans la Régie, pas fixe 60 Hz, qualité auto (`main.js:910`), textures miroir et direct mises à jour une image sur deux et seulement à proximité | **À vérifier sur un téléphone d'entrée de gamme** |
| 17 | Stabilité | 2 | 0 erreur console sur toutes les passes, pause en arrière-plan (`main.js:222`), bouton retour Android (`main.js:226`) | Rotation et appel entrant non testés sur appareil |
| 18 | Accessibilité | 2 | Grand texte, secousses et flashs désactivables (désactivés si « réduire les animations »), inversion de la vue, sensibilité, aucune information portée par la couleur seule | Pas de mode daltonien dédié |
| 19 | Localisation | 1 | Textes regroupés dans `episodes.js` et `index.html` | Français seulement |
| 20 | Monétisation | N/A | Aucune (jeu complet, pas de publicité) | — |
| 21 | Analytics | N/A | Aucune collecte (voir `confidentialite.html`) | — |
| 22 | QA | 2 | Partie complète automatisée, test des fins, captures à 3 tailles | Pas de test sur un vrai appareil |
| 23 | Publication | 2 | Icônes (toutes densités), manifeste, politique de confidentialité, APK signé (clé de test) | Captures pour le store, classification d'âge (horreur psychologique : PEGI 12 conseillé), signature avec ta clé |
| 24 | Live ops | 1 | Version dans la sauvegarde et le service worker | Pas de plan de mises à jour écrit |

## Grille qualité mobile (skill du studio)
| Ligne | État | Reste à faire |
|---|---|---|
| 1. Stabilité | Validé en navigateur | Lancement à froid et à chaud, appel entrant et retour système à tester sur téléphone |
| 2. Graphismes | Validé (640×360, 844×390, 915×412) | Encoche réelle à vérifier |
| 3. Mécaniques | Partie complète sans impasse, 3 fins atteintes | Partie de 10 min par un humain |
| 4. Contrôles | Cibles ≥ 48 dp, aucun geste caché | Ressenti tactile à vérifier |
| 5. Performance | Optimisé, non mesuré | **Mesure sur téléphone d'entrée de gamme** |
| 6. Données | Versionnée, copie de secours | — |
| 7. Son | Volumes séparés, muet, reprise après arrière-plan | Écoute sur haut-parleur de téléphone |
| 8. Finitions | Chargement, états vides (bandes « ? ? ? »), aucun bouton mort | — |
| 9. Identité | Intro Super Essence avec le logo officiel, palette propre au jeu | — |
| 10. Publication | Icône, confidentialité | Captures pour le store, fiche, classification, vérifier les règles actuelles de Google Play |

## Actions priorisées
| Priorité | Action | Domaine | Effort |
|---|---|---|---|
| P1 | Tester l'APK sur un vrai téléphone (fps, chauffe, tactile, son) | 16, 17 | S |
| P1 | Signer avec ta propre clé avant le Play Store | 23 | S |
| P2 | Traduction anglaise | 19 | M |
| P2 | Particules de pas et de poussière dans les coulisses | 6 | S |
| P3 | Mode daltonien, remappage clavier | 18, 4 | M |

## À vérifier sur un vrai appareil (gestes à essayer)
1. Installer l'APK, lancer l'app, regarder l'intro, puis toucher « Entrer en scène ».
2. Joystick à gauche, vue à droite, pousser le joystick au bord pour courir.
3. Maintenir ŒIL : Noé se retourne, l'Audimat baisse, les marques rouges apparaissent au sol.
4. Épisode 2 : maintenir « Débrancher » sur les 3 boîtiers, puis jouer 40 s caméra coupée dans le noir.
5. Mettre l'app en arrière-plan pendant la musique, puis revenir : le jeu doit être en pause, et le son doit reprendre.
6. Appuyer sur le bouton retour Android : il doit fermer le panneau ouvert ou mettre en pause.
7. Jouer 10 minutes et noter si le téléphone chauffe ou saccade (sinon, mettre Qualité sur « Basse »).
