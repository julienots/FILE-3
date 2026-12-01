# Contre-Chute — fiche concept (v2)

**Pitch** : le dernier allumeur d'une cité minière effondrée doit remonter 600 mètres de gouffre en ruine pour rallumer le phare du sommet. Une seule erreur peut le renvoyer des dizaines de mètres plus bas.

**Genre** : plateforme vertical de précision en **2.5D**, extrêmement dur. Décor en vraie 3D, vu par une caméra en perspective légèrement plongeante qui suit l'ascension. Le jeu se déroule sur un seul plan, mais on voit la profondeur : épaisseur des poutres, parois qui fuient, puits qui s'ouvre au-dessus.
**Plateforme** : Android (APK) et navigateur (PWA), en portrait, à jouer d'une seule main.
**Ton** : sombre, sec, adulte. Pas de mascotte ni de couleurs bonbon.

**Au lancement** : intro Super Essence Studio (logo officiel), puis écran de chargement propre au jeu. Le studio n'apparaît nulle part ailleurs.

## Boucles
- **30 s** : glisser le doigt pour viser et doser le bond (lance-pierre), lâcher, s'agripper à une paroi (1,2 s maximum), rebondir. Chaque appui se joue au centimètre.
- **5 min** : franchir une strate du gouffre (8 strates, chacune avec sa règle) sans retomber sous la dernière lanterne allumée.
- **1 semaine** : atteindre le phare, puis le mode **Sans Lanterne** (aucun point de retour), le **Tronçon du jour** (le même pour tout le monde) et la course contre son propre fantôme.

## Ce qui le rend dur, et juste
- **Aucun hasard** : physique fixe à 120 pas par seconde, même geste = même saut.
- **Les chutes coûtent cher** : on ne meurt pas, on perd de la hauteur. Les lanternes relais (points de retour) s'allument seulement si on y porte la flamme sans tomber.
- **8 strates, 8 règles** :
  1. La Fosse : apprendre.
  2. Les Étais : le bois pourri cède.
  3. Le Tirage : courants d'air latéraux.
  4. La Glacière : on glisse.
  5. Les Pompes : jets d'eau qui renvoient les bonds.
  6. Les Engrenages : plateformes en rythme.
  7. La Suie : un gaz noir monte et te pourchasse.
  8. Le Phare : tout à la fois.
- **Relevé final** : chutes, mètres perdus, temps, pire chute.
- **Juste malgré tout** : réponse en moins de 100 ms, trajectoire en pointillés limitée aux 0,25 premières secondes du bond, on repart en moins de 2 s.

## Direction artistique
| Rôle | Couleur |
|---|---|
| Nuit du gouffre, brume | `#0B1416` |
| Pierre, métal froid | `#3A4646` |
| Flamme de la lanterne (seule lumière chaude) | `#E07A2F` |
| Textes, os, poussière éclairée | `#D8CFC0` |
| Danger (rouille, suie, pics) | `#9E2B1F` |

- **Lumière** : la lanterne de l'allumeur éclaire autour de lui, le reste se perd dans le noir et la brume.
- **Matières** : poutres d'étayage, chaînes, rails, échafaudages, pierre taillée.
- **Profondeur** : trois plans visibles (paroi du fond, plan de jeu, chaînes et poutres au premier plan qui passent devant la caméra).
- **Personnage** : silhouette élancée encapuchonnée, sans visage, lanterne à la ceinture. Il se lit par sa forme et sa lumière, pas par des yeux.
- **Motif** : le losange de verre des lanternes relais.
- **Polices** : Cinzel (titres, gravés), Barlow Condensed (interface). Libres de droits, embarquées dans le jeu.

## Lore
Vardane était une ville creusée dans les flancs d'un gouffre, reliée au ciel par un phare qui guidait les mineurs. Une nuit, la terre a tremblé et la ville s'est effondrée sur elle-même. La flamme du phare s'est éteinte, et la suie a commencé à monter du fond. Tout en bas, un allumeur a survécu, avec la dernière lanterne encore chaude. Si le phare se rallume, ceux qui sont encore coincés dans les galeries sauront par où remonter.

## Risques sur mobile
- **Précision tactile** : visée en lance-pierre, zone morte de 12 px, sensibilité réglable, mode gaucher.
- **Chauffe** : three.js limité à 60 i/s, résolution plafonnée à 1,5, une seule lumière qui projette des ombres (la lanterne), brume en dégradé au lieu de volumes.
- **Poids** : moins de 2 Mo hors moteur, géométrie générée par le code, sons synthétisés.
- **Frustration** : aides qui ne cachent rien (marques sur la trajectoire, lanternes en plus), signalées sur l'écran de fin.
- Aucun réseau ni aucune permission.

## Comparatif
| Référence | Ce qu'on étudie | Ce qu'on garde | Ce qu'on évite |
|---|---|---|---|
| Jump King (Nexile, 2019) | Saut chargé, chutes qui font perdre du terrain | Perdre de la hauteur comme punition, un seul axe de contrôle | Les chutes de 5 minutes sans repère |
| Celeste (Maddy Makes Games, 2018) | Écrans courts, réapparition instantanée, aides qui ne jugent pas | Une règle par chapitre, mode d'aide assumé | Les combinaisons de boutons impossibles au doigt |
| Inside (Playdead, 2016) | 2.5D sombre : profondeur, lumière, silhouettes | Caméra en perspective sur un seul plan, ambiance sans texte | La lenteur : chez nous, le rythme reste nerveux |
