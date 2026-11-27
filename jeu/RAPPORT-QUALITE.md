# Rapport qualité — Hors Boucle v1.0.0

Grille du skill « qualité jeu mobile ». Tests automatiques faits dans Chromium sans écran (rendu logiciel SwiftShader), avec des scripts Playwright qui pilotent le jeu. **Aucun test n'a été fait sur un vrai téléphone** : les lignes qui en dépendent sont marquées « à vérifier ».

| # | Ligne | État | Ce qui a été testé / ce qui reste |
|---|---|---|---|
| 1 | Stabilité | Validé en navigateur | Aucune erreur console sur : chargement, menu, les 4 couches, les 12 pouvoirs, pause, retour au menu, passage en arrière-plan (mise en pause automatique), fin de boucle, chute dans le vide, appuis frénétiques sur tous les boutons, sauvegarde corrompue, rechargement brutal. **À vérifier sur appareil** : appel entrant, rotation pendant le jeu, retour système Android. |
| 2 | Graphismes | Validé en navigateur | Captures en 640×360, 844×390 et 915×412 (paysage) : aucun bouton hors écran, aucun texte coupé dans les menus. En portrait, un écran demande de tourner le téléphone. Zones sûres (encoche, barre de gestes) gérées avec `env(safe-area-inset-*)`. **À vérifier** sur un téléphone avec encoche. |
| 3 | Mécaniques | Validé par scripts | Chaque énigme a été résolue par un script : cible de la Maison, pont caché, mur bugué, Gel (on tient debout sur un objet figé), plaque de 150 kg avec Masse, portail à deux plaques avec Copier-Coller, sortie du grand bain avec Gravité, Ralenti (temps ×0,3), pont fragile + Rembobinage, saut + Saut Lag au-dessus de 7 m de vide, Double sur une plaque, Effacer sur un pare-feu, gel du gardien, choix final et fins. Aucune impasse : « Point sûr » et « Nouvelle boucle » dans la pause débloquent toute situation. **Non fait** : une partie complète de 10 minutes jouée à la main. |
| 4 | Contrôles | Validé | Toutes les cibles tactiles font au moins 48 px (mesuré). Joystick et regard tactiles testés avec des événements tactiles simulés. Le joystick suit le doigt, pas de geste caché (indications à l'écran au début). **À vérifier** : confort réel à deux pouces. |
| 5 | Performance | À vérifier | Scène légère : 18 à 88 appels de dessin et moins de 2 300 triangles par couche, géométrie fusionnée, une seule passe d'effets, objets physiques mis en veille. Résolution ajustée automatiquement pour viser 60 i/s (repli vers 30). **Non mesuré** sur un téléphone d'entrée de gamme ; la chauffe n'a pas pu être vérifiée. |
| 6 | Données | Validé | Sauvegarde versionnée (`v: 1`) avec copie de secours, validée à la lecture. Une sauvegarde corrompue est ignorée sans plantage. Reprise correcte après rechargement brutal (couche, pouvoirs, fragments). Écriture à chaque événement important, en pause et à la fermeture. |
| 7 | Son | Partiel | Volumes musique et effets séparés, bouton « Son coupé », son suspendu en arrière-plan et repris au retour. **À vérifier à l'oreille** : l'équilibre des volumes n'a pas pu être écouté ici. |
| 8 | Finitions | Validé | Écran de chargement relié aux vraies étapes, messages d'erreur lisibles (énergie, cible, WebGL absent), confirmation avant d'effacer une partie, textes relus, aucun bouton mort. |
| 9 | Identité | Partiel | Intro Super Essence Studio programmée selon le skill (minutage, toucher pour passer après un premier visionnage, mouvement réduit) et testée avec des images de substitution non livrées. **Le logo officiel manque** : à ajouter dans `assets/` (voir README). Palette de 5 couleurs, police arrondie, boutons en relief, icônes dessinées (pas d'emoji). |
| 10 | Publication | Partiel | Icônes 192 et 512 px (dont une « maskable »), manifeste, mode hors ligne, politique de confidentialité, aucune permission. **Reste** : captures pour la boutique, emballage Android (Bubblewrap ou Capacitor), classification, vérification des exigences actuelles de Google Play. |

## Gestes à essayer sur un vrai téléphone

1. Lancer le jeu, le passer en arrière-plan pendant l'intro, revenir.
2. En jeu : marcher, courir (joystick au bord), sauter, tourner la caméra en même temps.
3. Recevoir un appel (ou mettre une alarme) en pleine partie, puis reprendre.
4. Tourner le téléphone en portrait en pleine partie, puis revenir en paysage.
5. Appuyer sur le bouton retour Android dans le jeu et dans les menus.
6. Jouer 15 minutes et toucher l'arrière du téléphone : chauffe ? fluidité ?
7. Dans les Options, passer la qualité de « Auto » à « Basse » puis « Haute » et comparer.
8. Couper le son du téléphone, puis le remettre.
9. Fermer l'application de force en plein jeu, la relancer et choisir « Continuer ».
