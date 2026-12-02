# Hors Champ — fiche concept

**Pitch** : un jeu d'horreur en 3D à la 3ᵉ personne. Tu découvres que la caméra qui te suit depuis le début, c'est-à-dire la vue même du jeu, est une vraie caméra de télévision, et que toute ta ville est un plateau.

## Boucle de jeu
- **30 s** : tu explores Clairval et parles aux voisins. Chaque action est filmée, et l'**Audimat** (en haut à gauche) monte quand tu « joues bien ton rôle » et chute quand tu sors du script.
- **5 min** : un épisode = une journée. Tu suis le script (aller au café, saluer la voisine…) ou tu le casses : tu fixes la caméra, tu vas hors décor, tu trouves des indices (projecteurs, micros dans les arbres, figurants qui récitent mal leur texte).
- **Mécanique clé, « Couper »** : quand tu débranches un câble de l'Œil (la caméra-drone), le jeu bascule en **1ʳᵉ personne**, sans musique ni interface. C'est là que les figurants arrêtent de faire semblant et viennent vers toi. Tu ne les arrêtes qu'en leur faisant face, et la caméra redémarre au bout de 40 s.
- **Session longue** : 5 épisodes (Le Quartier, Le Café, L'École, Les Coulisses, La Régie), 30 bandes de tournage cachées, 3 fins (Rester à l'antenne / Fin de diffusion / Hors Champ).

## Public et plateforme
Plus de 13 ans, amateurs d'horreur psychologique sans sang. APK Android et navigateur (PWA), **en paysage**, avec un joystick à gauche et la vue à droite.

## Ce qui le rend différent
La caméra de 3ᵉ personne est **un personnage du jeu** : on la voit dans les reflets, son ombre passe au sol, on entend son moteur et elle zoome quand quelque chose d'important arrive. Le passage de la 3ᵉ à la 1ʳᵉ personne n'est pas une option, c'est la peur elle-même.

## Direction artistique
Sitcom des années 70, trop parfaite : lumière chaude, gazon trop vert, sourires figés.
| Rôle | Hex |
|---|---|
| Soleil de plateau (crème) | `#F2D9A0` |
| Sauge pastel (façades) | `#7FB8A4` |
| Coulisses (noir prune) | `#2B2233` |
| Voyant REC | `#E8402F` |
| Blanc cassé (texte) | `#F6F1E7` |
- Formes rondes, contours épais, ombres en 3 paliers (charte du studio).
- **Motif récurrent** : le cadre de visée (les quatre coins), présent partout dans l'interface.
- **Symbole** : l'Œil, un drone rond avec un seul voyant rouge.

## Lore (5 lignes)
Noé Marchal, 29 ans, vit à Clairval, une ville où il fait toujours beau.
Les voisins le saluent tous les matins avec le même sourire et la même phrase.
Depuis sa naissance, sa vie est diffusée 24 h/24 dans « Clairval, la vie de Noé ».
La vue qui le suit n'est pas ses yeux : c'est l'Œil, un drone qui ne cligne jamais.
Le jour où Noé se retourne et le regarde, les figurants arrêtent de faire semblant.

## Risques techniques sur mobile
- **Poids** : tout est généré par le code (textures, sons, musique), sans fichier lourd. Objectif d'APK : moins de 6 Mo.
- **Chauffe** : la ville est découpée en zones avec un brouillard, il n'y a qu'une ombre dynamique et la qualité s'ajuste automatiquement (code repris de Hors Boucle).
- **Caméra de 3ᵉ personne** : elle ne doit jamais traverser un mur. Un rayon part du joueur et elle se rapproche s'il touche quelque chose.
- **Permissions** : aucune.

## Comparatif
| Référence | Ce qu'on étudie | Ce qu'on garde | Ce qu'on évite |
|---|---|---|---|
| Little Nightmares | La 3ᵉ personne en horreur, les adultes dérangeants | Les silhouettes lisibles, les PNJ lents et inquiétants | Le monde trop sombre, illisible sur un téléphone |
| The Stanley Parable | Le joueur qui désobéit au script, l'humour méta | L'Audimat qui réagit quand tu casses le script | Le narrateur bavard (chez nous, la régie parle peu) |
| Silent Hill 2 | Les PNJ « faux » et la tension sans combat | Les répliques répétées, les regards trop longs | Le gore et les monstres, ici tout reste humain |

*Technique reprise de Hors Boucle : three.js, cannon-es, PWA et APK, son généré en direct.*
