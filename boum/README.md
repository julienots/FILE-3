# Boum Arena

Brawler 3v3 vu de dessus, au style cartoon « chunky » : héros trapus, contours épais, police Lilita One.
Un jeu Super Essence Studio, 100 % original (héros, arène, sons et musique créés pour le jeu).

## Lancer

```bash
cd boum
python3 -m http.server 8765
# ordinateur : http://localhost:8765   téléphone (même Wi-Fi) : http://<ip-de-l-ordinateur>:8765
```

## Commandes

| Action | Téléphone | Ordinateur |
|---|---|---|
| Bouger | Joystick gauche (apparaît sous le doigt) | ZQSD / WASD / flèches |
| Tirer | Glisser depuis le bouton orange puis relâcher ; appui court = visée auto | Clic gauche (vers la souris) |
| Super | Bouton étoile (glisser pour viser, appui court = auto) | Clic droit, E ou Espace |
| Pause | Bouton pause | Bouton pause |

## Contenu

- **Bouldo** (tank, tir dispersé ; super : *Coup de bélier*, charge qui casse les caisses)
- **Flèche** (tireuse d'élite, carreau longue portée ; super : *Carreau perçant*)
- **Mèche** (artificier, bombes en cloche par-dessus les murs ; super : *Méga-bombe* qui détruit les caisses)
- Mode **Bagarre 3v3** sur *Prairie Pétard* : 10 K.O. ou meilleur score au bout de 2 min 30.
  Buissons pour se cacher, caisses cassables, eau, réapparition protégée, vie qui remonte hors combat.
- Bots alliés et adverses (choix de cible, esquive, retraite, chemins symétriques et équitables).
- Trophées (+8 victoire, +2 égalité, −4 défaite), sauvegardés sur l'appareil.

## Organisation

- `js/sim.js` — toute la logique (règles, collisions, tirs, bots), sans rendu → testée.
- `js/layout.js`, `js/data.js` — carte et statistiques des héros.
- `js/main.js` — menus, rendu Three.js, liaison simulation ↔ effets/sons/interface.
- `js/toon.js`, `js/heroes.js`, `js/map.js`, `js/fx.js`, `js/audio.js`, `js/input.js` — rendu cartoon, modèles, décor, effets, audio synthétisé, commandes.

## Tests

```bash
cd boum
npm test                          # 21 tests de la simulation (Node 22)
python3 -m http.server 8765 &     # puis le test de bout en bout dans Chromium :
node test/navigateur.cjs          # ordinateur, doigts simulés, partie complète, zéro erreur console
```
