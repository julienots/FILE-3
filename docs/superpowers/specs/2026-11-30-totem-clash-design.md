# Totem Clash — design

## Intention
Un concept de jeu **nouveau**, avec l'ADN Supercell (parties de 3 min, facile à prendre, dur à maîtriser,
personnages à collectionner), plus beau que Boum Arena. Choisi par l'utilisateur parmi trois concepts.
Remplace Boum Arena comme jeu principal (le dossier `boum/` reste dans l'historique git).

## Lore
Chaque nuit, quand la veilleuse s'allume dans la chambre de Noé, les jouets se réveillent.
Au milieu du grand tapis, deux clans dressent leur **Totem** — une pile de cubes surmontée d'une étoile
qui brille. **Les Peluches** (bleu, douces et têtues) contre **les Briques** (rouge, carrées et fières).
Le clan dont le Totem tient jusqu'à l'aube gagne le droit de dormir sur le lit.
Chaque clan a un **Chef** que le joueur incarne directement, et appelle des renforts avec des **Cartes**
payées en **Piles** (l'énergie des jouets à remontoir).

## Boucle de jeu (1 contre 1 face à un bot)
- Arène : le tapis, 3 couloirs (gauche, centre, droite), une **rivière de ruban** au milieu traversée par 3 ponts.
  Chaque camp : 1 Totem (au fond) + 2 Tours-Cubes (couloirs gauche et droit).
- Le joueur **pilote son Chef** (joystick + tir, comme Boum Arena) ET **joue des cartes** : 4 en main,
  deck de 8 qui tourne. Une carte se pose sur sa moitié de tapis (glisser la carte sur le terrain).
- Piles : +1 toutes les 2,8 s (max 10), départ à 5. Dernière minute « Aube » : piles ×2.
- Les renforts avancent seuls dans leur couloir, attaquent ce qui est à portée, puis les tours et le Totem.
- Victoire : détruire le Totem adverse. Sinon à 3:00, le camp qui a détruit le plus de tours gagne ;
  égalité de tours → plus de dégâts infligés au Totem ; sinon égalité.
- Chef K.O. → réapparaît au Totem après 5 s.

## Contenu
- **3 Chefs** : Capitaine Pompon (lapin en peluche, lance-pompons à moyenne portée),
  Brikko (golem de briques, coup de poing large), Ressort (diable à ressort, bombe en cloche).
- **8 cartes** : Pions ×3 (3), Nounours (5, tank), Toupie (3, rapide), Avion de papier (4, volant à distance),
  Robot à clé (4, distance), Catapulte élastique (5, ne vise que les bâtiments), Bille (3, sort en ligne),
  Pétard (4, sort de zone). Les unités au sol de mêlée ne touchent pas les volants.

## Direction artistique (craft-game-floors)
1. **Style** : jouets en plastique brillant sur un tapis géant, la nuit — toon 3 bandes + reflet spéculaire
   et liseré de lumière, contours bleu nuit.
2. **Palette** : tapis `#3C6FD1`/`#2F5BB8` (motif) · ruban `#FF5FA2` · bois du parquet `#C98B52` ·
   Peluches `#5EC8FF` · Briques `#FF5050` · étoile/accent `#FFD84A` · ombre `#22264F` · contour `#161A3A`.
3. **Ambiance** : clair de lune bleu par la fenêtre + veilleuse orange chaude ; décor géant autour
   (pieds de lit, livres, crayons, cubes à lettres).

## Approches
- **Reprendre le moteur Boum Arena (retenu)** : rendu toon, effets, audio, commandes, BFS déjà testés.
- Repartir de zéro : aucun gain, beaucoup de risques.
- Canvas 2D façon cartes : pas le relief 3D attendu.

## Vérification
Simulation pure testée en TDD (piles, cartes, deck, pose limitée à sa moitié, couloirs, ciblage, volants,
sorts, tours, Totem, chrono, Aube, Chef K.O., bot qui joue). Test navigateur de bout en bout + captures
notées sur la grille de craft-game-floors, zéro erreur console.
