# Rapport qualité — Contre-Chute v1.0.0 (1er décembre 2026)
Type : jeu · Plateformes : Android (APK, WebView) et navigateur (PWA) · Techno : three.js r160, moteur physique maison déterministe, Web Audio.

**Méthode :**
- 16 tests de logique sous Node (`tests/logique.mjs`).
- Tests de bout en bout dans Chromium sans écran (rendu WebGL logiciel SwiftShader), en 360x640, 390x844 et 412x915 (`tests/navigateur.cjs`).
- Captures de chaque strate et de la fin du jeu (`tests/strates.cjs`).
- APK construit et signé (clé de test).

**Non testé :** aucun vrai téléphone (performances, chauffe, son, vibrations, retour Android, encoche), aucune partie humaine complète de 600 m, aucun joueur débutant.

## Score : 54/72 (75 %) — Verdict : Presque prêt (P0 = 0, P1 > 0)

| # | Domaine | Note | Preuve | Manque |
|---|---|---|---|---|
| 1 | Concept & piliers | 3 | `preview/fiche.md` : pitch, boucles, 3 références, lore propre au jeu | — |
| 2 | Boucle cœur | 3 | Viser, bondir, s'agripper ; trajectoire réelle simulée, rejouable au geste près (puissance et angle affichés, `js/entree.js`) | — |
| 3 | Méta-boucle | 2 | 8 strates, 24 lanternes, records, fantôme par strate, mode Sans lanterne, Tronçon du jour (`js/main.js`) | Pas de succès ni d'objectifs secondaires |
| 4 | Contrôles | 2 | Boutons de 48 px minimum (`css/style.css` `.carre`, `.btn`), zone morte de 12 px, sensibilité réglable, jouable d'une main | Ressenti au doigt à vérifier sur appareil |
| 5 | Caméra | 2 | Avance vers le haut, rattrape vite les chutes, la largeur du puits tient toujours à l'écran (`js/rendu.js` `redimensionner`) | Pas de vue d'ensemble « regarder plus haut » |
| 6 | Game feel | 3 | Écrasement et étirement du personnage, poussière, secousses, flamme qui faiblit en chute, son et vibration sur chaque action (`js/audio.js`) | — |
| 7 | Level design | 2 | Générateur vérifié par simulation : chaque plateforme est atteinte par de vrais bonds (`js/generateur.js`), une règle nouvelle par strate | Placement automatique : moins « écrit » qu'un niveau dessiné à la main |
| 8 | Difficulté | 2 | Réussite des bonds de 5 % (strate I) à 1,9 % (strate VIII) ; paliers qui arrêtent les chutes ; 3 retours à la lanterne par strate ; aide « trajectoire longue » | Jamais joué par des débutants : à faire tester |
| 9 | Économie | N/A | Aucune monnaie ni boutique, par choix | — |
| 10 | Prise en main | 2 | Jouable en moins de 10 s après le menu, consignes affichées au bon moment (viser, petit pas, paroi, chute, 2 accroches maximum, suie) | Pas de démonstration animée du geste |
| 11 | Interface & HUD | 2 | Altitude, strate, chutes, chrono du tronçon, alerte suie, pause partout ; captures sans texte coupé aux 3 tailles | — |
| 12 | Direction artistique | 3 | 5 couleurs, silhouette sans visage, lumière unique de la lanterne, 3 plans de profondeur, final du phare (captures) | — |
| 13 | Audio | 2 | Musique d'ambiance par strate, 15 effets synthétisés, volumes séparés, son coupé en arrière-plan, limiteur contre la saturation (`js/audio.js:10`) | Rendu sonore jamais écouté sur téléphone |
| 14 | Narration | 2 | Lore de 5 phrases pendant le chargement, noms de strates, texte de fin | Pas de récit pendant l'ascension |
| 15 | Sauvegarde | 3 | Versionnée, copie de secours, réparation d'un fichier abîmé, enregistrement en arrière-plan et à la fermeture (4 tests `tests/logique.mjs`) | — |
| 16 | Performance | 1 | Physique à 120 pas par seconde ; décor fusionné par strate ; strates éloignées non dessinées ; résolution plafonnée et réduite si le jeu rame (`js/main.js:533`) | **Aucune mesure sur vrai téléphone** |
| 17 | Stabilité | 2 | 0 erreur console aux 3 tailles ; pause automatique en arrière-plan ; retour Android géré (`js/main.js:508`) ; perte du contexte WebGL signalée | Appel entrant et rotation à vérifier sur appareil |
| 18 | Accessibilité | 1 | Mouvement réduit (intro et secousses), vibrations désactivables, dangers lisibles par la forme (pics) et pas seulement par la couleur | Pas de réglage de taille du texte ; contraste du texte gris à mesurer |
| 19 | Localisation | 2 | Français et anglais, tous les textes dans `js/textes.js`, langue détectée automatiquement | — |
| 20 | Monétisation | N/A | Gratuit, sans publicité ni achat | — |
| 21 | Analytics | N/A | Aucune collecte, par choix (voir `confidentialite.html`) | — |
| 22 | QA | 2 | 16 tests de logique, 2 scripts Playwright, rejeu de bonds réels sur la route | Pas de test sur appareil ; aucune partie complète simulée de bout en bout |
| 23 | Publication | 2 | Icônes (5 densités Android + PWA + masquable), politique de confidentialité, APK signé | Captures pour le store, classification d'âge, clé de production, et format AAB, demandé par Google Play |
| 24 | Live ops | 1 | Tronçon du jour qui change chaque jour, graine de génération fixe et modifiable | Pas de plan de mises à jour ni de canal de retours joueurs |

Score sur 21 domaines notés (3 N/A) : 54/63 = 86 %. Score sur 24 domaines, les N/A comptés à 0 : 54/72 = 75 %.

## Actions priorisées
| Priorité | Action | Domaine | Effort |
|---|---|---|---|
| P1 | Tester sur un téléphone d'entrée de gamme : images par seconde, chauffe, son, vibrations | Performance, Audio | S |
| P1 | Faire jouer 3 débutants à la strate I et noter où ils abandonnent | Difficulté | S |
| P1 | Générer un AAB et signer avec une clé de production gardée hors du dépôt | Publication | M |
| P2 | Réglage de taille du texte ; contraste du gris `#8d958f` sur fond sombre à mesurer | Accessibilité | S |
| P2 | Geste « regarder plus haut » (glisser à deux doigts) pour préparer un enchaînement | Caméra | M |
| P2 | Petite animation de la main au premier lancement | Prise en main | S |
| P3 | Succès (strate sans chute, phare en moins d'une heure…) | Méta-boucle | M |
| P3 | Fragments de lore cachés sur les paliers | Narration | M |

## À vérifier sur vrai appareil / par un humain
1. Lancement à froid puis à chaud de l'APK : l'intro Super Essence s'affiche, le chargement atteint 100 %, le bouton « Toucher pour jouer » répond.
2. Viser et bondir 20 fois : réponse immédiate, aucun geste perdu, le pourcentage affiché correspond à la sensation.
3. Petit pas (toucher bref) à gauche et à droite du personnage.
4. Passer en arrière-plan pendant un bond, puis revenir : le jeu est en pause et le son reprend.
5. Bouton retour : depuis le jeu (pause), depuis la pause (reprise), depuis les réglages (fermeture), depuis le menu (le jeu quitte).
6. Recevoir un appel pendant la partie.
7. Fluidité dans les strates III (vent), V (jets) et VII (suie) : ce sont les plus chargées en particules.
8. Écouter la musique et les effets au casque et sur le haut-parleur : pas de craquement, volumes équilibrés.
9. Encoche et barre de gestes : HUD et boutons jamais masqués.
10. Fermer l'application de force pendant une montée, la relancer : « Continuer » reprend à la dernière position sûre.
