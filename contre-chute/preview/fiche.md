# Contre-Chute — fiche concept

**Pitch** : une goutte d'Essence tombée au fond d'un puits remonte 600 mètres de parois, à coups de bonds visés au doigt. Une seule erreur peut te renvoyer des dizaines de mètres plus bas.

**Genre** : plateforme vertical de précision en 2.5D (décor en 3D, jeu sur un seul plan), extrêmement dur.
**Plateforme** : Android (APK) et navigateur (PWA), en portrait, à jouer d'une seule main.

## Boucles
- **30 s** : glisser le doigt pour viser et doser le bond, lâcher, s'accrocher à une paroi (1,2 s maximum), rebondir. Chaque atterrissage se joue au pixel près.
- **5 min** : traverser un « anneau » du puits (8 anneaux, chacun avec sa mécanique) sans tomber plus bas que la dernière braise allumée.
- **1 semaine** : atteindre la mèche tout en haut, puis le mode **Sans Braise** (zéro point de retour), la **Chute du jour** (un tronçon tiré au sort, le même pour tout le monde) et la course contre son propre fantôme.

## Ce qui le rend dur, et juste
- **Aucun hasard** : physique fixe à 120 pas par seconde, même geste = même saut.
- **Les chutes coûtent cher** : retomber fait perdre de la hauteur au lieu de faire mourir. Les braises (points de retour) se méritent : il faut en porter une jusqu'à un foyer sans tomber.
- **8 anneaux, 8 règles** : parois qui s'effritent, vent latéral, gel (on glisse), courants qui inversent les bonds, plateformes à rythme, montée de l'Oubli (une brume qui te pourchasse), rebonds sur les eaux sombres, et un final qui combine tout.
- **Relevé final** : chutes, mètres perdus, temps, pire chute, avec un compteur de morts assumé.
- **Juste malgré tout** : un appui donne toujours une réponse en moins de 100 ms, une trajectoire en pointillés montre les 0,25 premières secondes du bond (et rien de plus), et on repart en moins de 2 s.

## Direction artistique
| Rôle | Couleur |
|---|---|
| Puits profond (fond) | `#0E2A2F` |
| Mousse / plateformes sûres | `#4F8A5B` |
| Goutte, braises (couleur du joueur) | `#E8823A` |
| Os, textes, interface | `#EFE4CC` |
| Danger (pics, Oubli, gel cassant) | `#C23B2A` |

Formes rondes, contours épais en deux tons, ombres à trois paliers. Lumière chaude qui ne vient que de la goutte et des braises, le reste se perd dans la brume. Trois plans de profondeur en parallaxe : paroi du fond, plan de jeu, racines et chaînes au premier plan.
Symbole : la goutte avec deux yeux, dont la flamme intérieure faiblit quand on tombe. Motif récurrent : des cercles concentriques gravés dans la pierre, comme des rides sur l'eau.
Polices : Baloo 2 (titres), Nunito (texte), déjà dans le dépôt.

## Lore
Quand la Veilleuse a laissé tomber sa dernière goutte, celle-ci a raté le monde et a plongé au fond du Puits des Restes. Là dorment toutes les gouttes qui ont abandonné, devenues des pierres froides. La tienne brûle encore, faiblement. Chaque braise rallumée sur la paroi réchauffe une goutte endormie, qui te regarde passer. En haut, la mèche attend : si tu arrives, un monde de plus peut naître.

## Risques sur mobile
- **Précision tactile** : viser en glissant le doigt (lance-pierre), zone morte de 12 px, réglage de sensibilité, mode gaucher.
- **Chauffe** : three.js limité à 60 i/s, résolution d'affichage plafonnée à 1,5, ombres simplifiées, pas de post-traitement lourd.
- **Poids** : moins de 2 Mo hors moteur (three.js est déjà dans le dépôt), sons générés par le code.
- **Frustration** : options d'aide qui ne cachent rien (marques sur la trajectoire, braises en plus), signalées sur l'écran de fin.
- Aucun réseau ni aucune permission.

## Comparatif
| Référence | Ce qu'on étudie | Ce qu'on garde | Ce qu'on évite |
|---|---|---|---|
| Jump King (Nexile, 2019) | Saut chargé, chutes qui font perdre du terrain | Perdre de la hauteur comme punition, un seul axe de contrôle | Les chutes de 5 minutes sans repère, aucun point de retour |
| Celeste (Maddy Makes Games, 2018) | Écrans courts, réapparition instantanée, aides qui ne jugent pas | Une règle par chapitre, réapparition en moins de 2 s, mode d'aide assumé | Les combinaisons à 8 boutons, impossibles au doigt |
| Getting Over It (Bennett Foddy, 2017) | Contrôle unique physique, ascension verticale | Une seule interaction profonde, un relevé final des chutes | La physique ambiguë : chez nous, le même geste donne toujours le même saut |
