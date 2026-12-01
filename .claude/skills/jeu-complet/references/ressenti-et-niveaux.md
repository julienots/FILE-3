# Ressenti (game feel), contrôles, caméra, level design, contenu

## 1. Contrôles
- Latence entrée→écran < 100 ms ; lire l'entrée chaque frame, appliquer à la physique en pas fixe.
- **Tactile** : cibles ≥ 48 px (idéal 56‑72), joystick flottant qui suit le doigt, zones droite/gauche, pas de geste caché, multitouch (bouger + viser + sauter), retour haptique léger.
- **Clavier/souris** : ZQSD *et* WASD (détecter la disposition ou remappage), sensibilité réglable, inversion Y.
- **Manette** : Gamepad API, zones mortes (~0,15), icônes de boutons adaptées.
- **Aides plateforme** : coyote time (~0,1 s), buffer de saut (~0,1 s), saut variable (relâcher = plus court), accélération/décélération réglées, aim assist léger.
- Toujours afficher les contrôles au début et dans la pause.

## 2. Caméra
- 3D : collision avec le décor (raycast + rapprochement), lissage (lerp/ressort), anticipation dans la direction du mouvement, pas de rotation brusque, FOV adapté (60‑75 mobile).
- 2D : dead‑zone, look‑ahead, limites du niveau, cadrage des points d'intérêt.
- Jamais : caméra derrière un mur, joueur hors champ, mouvements qui donnent la nausée (option « mouvement réduit »).

## 3. Juice (sensation)
Sur **chaque** action importante, au moins 3 de : son, particules, tremblement d'écran (léger, désactivable), flash/étirement (squash & stretch), hit‑stop (30‑80 ms), vibration, animation de l'UI, nombre qui saute, ralenti bref, lumière.
Règles : proportionnel à l'importance ; jamais masquer l'information ; tout désactivable pour l'accessibilité.

## 4. Animation
Anticipation → action → suivi ; easing (jamais linéaire pour l'UI) ; transitions entre états (idle/marche/course/saut/chute/atterrissage) ; animation d'atterrissage selon la hauteur ; regard/tête vers la cible.

## 5. Level design
- **Objectif lisible** à l'entrée (repère visuel : lumière, couleur, verticalité).
- **Guidage sans texte** : lignes de force, couleurs signal (une couleur = « interactif »), miettes de pain (pièces), cadrage caméra.
- **Rythme** : tension/repos alternés ; zones sûres avant les épreuves ; checkpoints avant les difficultés.
- **Une idée par niveau**, puis combinaisons. Introduire chaque mécanique dans un espace sans danger.
- **Récompenser l'exploration** : secrets, raccourcis, collectibles, points de vue.
- **Pas d'impasse** : aucun état où le joueur est bloqué sans solution ; zones de chute → respawn proche.
- **Lisibilité** : ce qui tue est rouge/piquant, ce qui aide est doux/lumineux, ce qui est grimpable a un code visuel constant.
- Processus : croquis papier → blockout gris → test → itération → habillage → éclairage → test final.
- Métriques à fixer tôt : hauteur/longueur de saut, vitesse, taille du personnage → toutes les dimensions du niveau en découlent.

## 6. Ennemis / IA
Rôles distincts (mêlée, distance, tank, soutien) ; télégraphier chaque attaque (anim + son, 0,3‑1 s) ; états lisibles (patrouille, alerte, attaque, fuite) ; IA perceptions (vue, son) ; équité (pas d'attaque hors écran sans signal) ; navmesh/pathfinding ; limiter le nombre d'attaquants simultanés.

## 7. Énigmes
Règles cohérentes et enseignées ; solution vérifiable par un script ; indices graduels ; un « aha » par énigme ; reset facile ; pas de chasse au pixel.

## 8. Contenu & durée
Estimer : nb niveaux × durée moyenne ; viser une première fin en 1‑5 h (mobile/indé) ; contenu optionnel 2× ; tableau de suivi de production (niveau, état, testé, bugs).
