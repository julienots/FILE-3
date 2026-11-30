# Pépin et les Sept Gouttes — fiche concept

> Décision après la maquette : rendu 3D réaliste validé, héros remplacé par **Nilo**, petit aviateur (choix B dans `personnages.html`). Le jeu s'appelle **Nilo et les Sept Gouttes**.

**Pitch** : un jeu de plateforme 2.5D « deluxe » où Pépin, une petite graine à chapeau-feuille, traverse 7 mondes en 3D pour ramener les Gouttes d'Essence volées par le Roi Rouille.

## Boucle de jeu
- **30 s** : courir, sauter sur les Grignons, casser des blocs-noix, attraper un fruit-pouvoir, toucher le mât-fleur de fin.
- **5 min** : finir un niveau (4 à 6 min), trouver ses 3 Gouttes cachées, revenir sur la carte 3D et ouvrir le chemin suivant.
- **1 semaine** : 7 mondes × 5 niveaux + 1 forteresse et 1 boss par monde, niveaux secrets, chrono par niveau, 100 % à décrocher.

## Mécaniques (celles du genre)
Course avec élan, saut variable (appui court/long), saut mural, saut de rodéo (écrasement), glissade, blocs à frapper par-dessous, tuyaux-racines qui mènent à des salles bonus, points de contrôle, vies, 100 graines = 1 vie.

**Pouvoirs** (on perd le pouvoir en étant touché, puis on rapetisse) :
| Fruit | Pouvoir |
|---|---|
| Baie Vigueur | Pépin grandit (encaisse un coup, casse les blocs) |
| Piment Braise | lance des boules de feu qui rebondissent |
| Givrelle | boules de glace : les ennemis gèlent et servent de plateforme |
| Plume-Pissenlit | plane, et remonte avec un double saut |
| Coque-Marron | se roule en boule blindée, fonce et brise les murs |
| Gland-Ressort | super saut chargé, ondes de choc au sol |
| Pollen Étoile | invincible 10 s, musique accélérée |

## Mondes (carte 3D en diorama, chemins à points, caméra qui tourne)
1. Prairie Pépinière · 2. Dunes Caramel · 3. Lagon Bulle · 4. Forêt Champignon géante · 5. Pics Givrés · 6. Ciel des Ruches · 7. Usine du Roi Rouille

## Public et plateforme
6-99 ans, téléphone en **paysage** (boutons tactiles) + ordinateur (clavier, manette). Page web Three.js hors ligne, puis APK Android comme Hors Boucle.

## Ce qui le rend différent
Les pouvoirs se **combinent avec le décor** (glace sur l'eau = pont, feu sur les ronces = passage), chaque monde a son astuce propre (sable qui s'effondre, marées, vent), et la carte du monde est un vrai diorama 3D qu'on explore.

## Direction artistique
- Couleurs : vert pousse `#5DBB63` · ciel `#8ED6F2` · orange abricot `#F2913D` · crème `#FFF3D6` · encre aubergine `#3A2E45`
- Formes rondes, contours épais deux tons, ombres à trois paliers, brume au loin.
- Mascotte : Pépin (graine ronde, chapeau-feuille). Motif récurrent : la goutte.

## Lore
Les mondes de Pépin sont nés d'une goutte d'Essence tombée de la Veilleuse.
Sept petites Gouttes y entretiennent la pousse de toute chose.
Le Roi Rouille, une vieille machine qui a peur de grandir, les a volées pour figer le monde.
Sans elles, les plantes se changent en ferraille.
Pépin, la plus petite graine du verger, part les rendre une à une.

## Risques mobile
Poids (Three.js déjà présent ≈ 600 ko, pas d'images lourdes : tout est en géométrie) ; chauffe (ombres et particules limitées, 30 fps en repli) ; boutons tactiles précis pour un jeu de plateforme ; pas de réseau ni de permission.

## Comparatif
| Référence | Ce qu'on étudie | Ce qu'on garde | Ce qu'on évite |
|---|---|---|---|
| New Super Mario Bros. U Deluxe | rythme des niveaux 2.5D, physique du saut, pouvoirs | saut variable, blocs, mât de fin, 3 objets cachés par niveau | personnages, noms, objets et musiques de Nintendo |
| Super Mario 3D World | carte du monde 3D à explorer | carte diorama, chemins, bonus cachés sur la carte | caméra 3D pendant les niveaux (on reste en 2.5D) |
| Rayman Legends | lisibilité, décor en couches, niveaux musicaux | décor très profond en parallaxe 3D | difficulté trop dure en fin de jeu |
