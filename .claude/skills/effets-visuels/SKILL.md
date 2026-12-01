---
name: effets-visuels
description: Use when il faut créer ou améliorer des effets visuels — particules, explosions, impacts, étincelles, fumée, feu, poussière de pas, traînées, éclairs, magie, pouvoirs, eau, brouillard, lumière, ombres, bloom, flou de mouvement, distorsion, dissolution, contour, shaders (GLSL, Shader Graph), post-traitement, tremblement d'écran, hit-stop, flash, « juice » — dans un jeu, une app, un site ou une vidéo, ou quand un rendu paraît plat, terne, sans impact, ou que les effets font ramer.
---

# Effets visuels — impact lisible et léger

## Principe
Un bon effet **raconte un événement** (quoi, où, quelle force) en < 0,5 s, **sans cacher le jeu** et **dans le budget de performance**. Il se construit en couches synchronisées avec le son, et son intensité est proportionnelle à l'importance de l'événement.

## Anatomie d'un effet (couches, dans l'ordre temporel)
1. **Anticipation** (0‑300 ms avant) : lueur, aspiration, charge — prévient le joueur.
2. **Flash/impact** (1‑3 images) : forme vive, blanche ou couleur claire, grande puis rétrécit.
3. **Corps** (100‑400 ms) : particules principales (étincelles, débris, éclats) avec vitesse initiale forte puis freinage.
4. **Secondaire** (300 ms‑2 s) : fumée, poussière, braises, onde de choc qui s'étale et s'estompe.
5. **Résidu** (optionnel) : marque au sol, décalque, lumière qui faiblit.
+ **Caméra/écran** : secousse (trauma), hit‑stop (30‑80 ms), aberration/flash plein écran pour les très gros événements.
+ **Son** synchronisé à la même image que le flash.

## Règles de design
- **Forme** : contraste de taille (quelques gros + beaucoup de petits), de vitesse (rapides puis lents), de valeur (cœur clair, bords sombres).
- **Couleur** : 2‑3 teintes par effet, cohérentes avec la palette ; chaleur = jaune→orange→rouge→gris ; magie = couleur du pouvoir + blanc au cœur. Lisible sur fond clair *et* sombre (contour ou cœur blanc).
- **Mouvement** : easing out (départ rapide, fin lente), gravité ou flottaison selon la matière, rotation aléatoire, taille qui décroît, alpha qui décroît sur la fin (pas au début).
- **Variation** : aléatoire contrôlé (±20‑30 % taille/vitesse/durée, 2‑4 sprites) pour éviter la répétition.
- **Hiérarchie** : effets du joueur et des dangers > décor. Les menaces se lisent avant tout.
- **Accessibilité** : pas plus de 3 flashs/s ; secousses et flashs désactivables ; option « mouvement réduit ».

## Catalogue de recettes → `references/recettes.md`
Poussière de pas, atterrissage, impact, explosion, étincelles, fumée, feu, traînée de vitesse, dash, magie/pouvoir, téléportation/dissolution, ramassage d'objet, soin, dégât reçu, glitch, eau/éclaboussure, pluie/neige, lumière volumétrique, contour de sélection.

## Technique (three.js et général) → `references/technique-rendu.md`
Particules GPU instanciées, pooling, sprites additifs, shaders (dissolution, fresnel, distorsion), post‑effets (bloom, vignette, aberration), secousse d'écran par « trauma », hit‑stop, budgets de performance.

## Budgets (mobile)
| Élément | Budget indicatif |
|---|---|
| Particules vivantes simultanées | 500‑2000 (instancées), < 200 si objets séparés |
| Draw calls des effets | ≤ 5‑10 (un par système instancié) |
| Overdraw (couches transparentes empilées) | ≤ 3‑4 plein écran |
| Post‑effets | 1 passe combinée, résolution réduite pour le bloom |
| Lumières dynamiques | 1‑2 ; sinon sprite lumineux additif |

## Erreurs fréquentes
- Effet trop long ou trop gros qui cache l'action.
- Tout en additif → l'écran devient blanc ; mélanger additif (lumière) et alpha (fumée).
- Créer/détruire des objets à chaque effet → saccades ; pool.
- Alpha qui baisse linéairement dès le début → effet mou ; garder opaque puis disparaître vite.
- Secousse aléatoire à chaque frame sans décroissance → nausée ; utiliser le trauma² avec bruit lissé.
- Effet sans son → semble « faux ».
