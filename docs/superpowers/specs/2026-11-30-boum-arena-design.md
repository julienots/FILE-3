# Boum Arena — design

## Intention
Un jeu mobile original au look « Supercell » : brawler 3v3 vu de dessus, personnages trapus et expressifs,
rendu cartoon brillant à contours épais, typographie grasse type Lilita One. Jouable tout de suite dans le
navigateur (téléphone et ordinateur), réutilisable en APK avec la chaîne Android de Hors Boucle.

- Objectifs : une partie complète (menu → choix du héros → match → victoire/défaite → menu), qui « sent » le jeu fini.
- Non-objectifs : multijoueur en ligne, boutique, progression longue.
- Anti-objectifs : copier Brawl Stars (noms, personnages, cartes, icônes) ; un rendu « primitives grises ».

## Bible artistique (craft-game-floors / art-direction)
1. **Style** : arène cartoon « chunky » — cel-shading 3 bandes, contours bleu nuit épais, tout est arrondi, soleil de midi.
2. **Palette** : herbe `#86D05A` / `#76C24C` · bordure `#5AA53C` · caisses `#E7A356` (dessus `#F7CD7E`) · pierre `#AAB7CF` ·
   buissons `#3FA83D` · eau `#3DB7F2` · équipe bleue `#2E8BFF` · équipe rouge `#FF3B4E` · ombre `#2B3A67` ·
   contour `#1B1F3B` · accent or `#FFD23F`.
3. **Ambiance** : soleil chaud haut à gauche, ombres bleutées (lumière hémisphérique ciel/herbe), ciel en dégradé.

## Approches envisagées
- **Three.js + rendu toon maison (retenu)** : déjà utilisé dans le dépôt (vendor, APK), contrôle total du style.
- Canvas 2D : plus simple mais ne donne pas le relief 3D Supercell.
- Unity : meilleur outillage, mais pas d'éditeur ici et pas de réutilisation de la chaîne existante.

## Contenu
- 3 héros originaux : **Bouldo** (golem tank, tir dispersé, super : charge qui casse les caisses),
  **Flèche** (archère, tir long, super : carreau perçant), **Mèche** (artificier, bombes en cloche, super : méga-bombe).
- Mode **Bagarre 3v3** : 10 K.O. ou plus haut score à la fin des 2 min 30. Réapparition 3 s, bulle de protection.
- Buissons (cachent), caisses (cassables par les supers), murs de pierre, eau (bloque la marche, pas les tirs).
- Bots : choix de cible, distance préférée, esquive latérale, retraite à faible vie, chemin par BFS sur la grille.
- Commandes : joystick gauche, joystick de tir (glisser = viser, appui court = visée auto), bouton super ;
  clavier ZQSD/WASD + souris (clic gauche tir, clic droit/E/Espace super).

## Planchers « craft » appliqués
Toon frame-wide + contours inverted hull · ciel en dégradé · caméra suiveuse amortie + tremblement ·
game feel (flash d'impact, squash, chiffres de dégâts, hit-stop, barres animées) · VFX en particules
palette · audio synthétisé (tirs, impacts, K.O., jingle victoire, musique en boucle) · menu, pause, réglages,
écran de fin. Validation : captures notées sur les 6 axes de la grille + zéro erreur console.
