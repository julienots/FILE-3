# Nilo et les Sept Gouttes

Jeu de plateforme **2.5D en 3D** pour téléphone (paysage) et ordinateur. Un jeu Super Essence Studio.

> Les mondes de Nilo sont nés d'une goutte d'Essence tombée de la Veilleuse.
> Le Roi Rouille, une vieille machine qui a peur de grandir, a volé les Sept Gouttes qui font pousser toute chose.
> Nilo, petit aviateur du verger, part les rendre une à une.

## Lancer le jeu

Page web autonome (hors ligne une fois installée) :

```bash
cd nilo
python3 -m http.server 8000
# ordinateur : http://localhost:8000   téléphone (même Wi-Fi) : http://<ip-de-l-ordinateur>:8000
```

Les modules JavaScript ne se chargent pas en ouvrant `index.html` directement depuis le disque.

**Android** : `bash android/construire.sh` produit `android/build/Nilo-1.0.0.apk` (outils : `apt-get install aapt apksigner dalvik-exchange zipalign android-sdk-platform-23 default-jdk`).

## Commandes

| Action | Téléphone | Clavier | Manette |
|---|---|---|---|
| Marcher | Flèches à gauche (on peut glisser le pouce) | Flèches, Q/D ou A/D | Croix, stick |
| Courir | Garder une flèche appuyée | Maj ou J (tenir) | X (tenir) |
| Sauter (tenir = plus haut, ≈ 3,3 cases en marchant, 4,4 en courant) | Gros bouton vert | Espace, K | A |
| Pouvoir | Bouton orange | Maj, J, E | X, gâchette |
| Plongeon | Bas en l'air | Bas en l'air | Bas en l'air |
| S'accroupir, glisser, entrer dans une racine | Bas | Bas | Bas |
| Réserve | Case en haut | R, Tab | Y |
| Pause | Bouton pause | Échap, P | Start |

## Contenu

- **7 mondes, 35 niveaux** : Prairie Pépinière, Dunes Caramel, Lagon Bulle (2 niveaux sous l'eau, on nage), Forêt Champignon (champis-ressorts), Pics Givrés (sol glissant), Ciel des Ruches (bourrasques de vent, plates-formes nuages), Usine du Roi Rouille (canons, lave). Chaque monde : 4 niveaux et une forteresse avec boss.
- **Carte du monde en 3D** : une île-diorama par monde, chemin de pierres, Nilo qui marche de niveau en niveau, Maison-Champi (cadeau pour la réserve), forteresse, sélection des mondes.
- **Mécaniques du genre** : course avec élan, saut variable, temps de grâce et tampon de saut, saut mural, plongeon, glissade accroupie, blocs-gouttes et briques à cogner par-dessous, blocs cachés, racines vers des salles bonus, drapeau de mi-parcours, mât-fleur de fin (plus haut = plus de graines, sommet = vie), chrono, 100 graines = 1 vie, 3 gouttes cachées par niveau (105 au total), records de temps.
- **Rendu « cinéma »** (`js/postfx.js`, `js/shaders.js`) : rendu HDR avec halo lumineux autour des lumières vives, étalonnage des couleurs (ombres froides, lumières chaudes, contraste doux), vignette et anticrénelage ; lumière de contour sur les personnages accordée au ciel ; eau à vagues avec reflets mouvants ; lave en fusion animée ; ombres de contact douces sous chaque créature. Désactivé en qualité basse.
- **Personnages vivants** : Nilo a des yeux qui clignent et regardent l'ennemi le plus proche, des expressions (surprise, douleur, joie, effort), des sourcils, des mèches, une veste détaillée (fermeture éclair, poches, ourlet), des gants, des bottes à semelles et une écharpe en 8 morceaux qui flotte selon sa vitesse ; au repos il respire, regarde autour de lui et ajuste ses lunettes. Les ennemis ont aussi des yeux vivants, des pattes articulées qui marchent en trépied, des antennes, mandibules, élytres, museau qui frémit, ailes nervurées ; le Rouillot vise et lance avec son bras ; le boss a une visière lumineuse, une cheminée qui fume et s'illumine quand il est touché.
- **Heure du jour et ambiance** : chaque niveau a son moment (jour, coucher de soleil, nuit étoilée avec lune, aurore boréale aux Pics Givrés et lanterne qui suit Nilo). Herbe et feuillages qui ondulent au vent, particules propres à chaque monde (pollen, sable, spores lumineuses, neige, braises…), végétation de premier plan pour la profondeur.
- **Événements de monde** : au tiers de chaque niveau, un événement se déclenche : pluie de graines, tempête de sable, bulles géantes sur lesquelles rebondir, nuit des lucioles, blizzard, pont arc-en-ciel, pluie de météores, invasion de Rouillots en trois vagues (récompense : une vie).
- **3 pouvoirs spectaculaires** : Œuf-Dragon (un bébé dragon vole avec Nilo, tire seul et souffle un cône de flammes), Cœur-Tonnerre (la foudre tombe sur jusqu'à 5 ennemis à l'écran), Graine du Vide (un trou noir aspire ennemis et graines puis implose).
- **Pouvoir légendaire : Aile-Comète.** Ailes de lumière aux couleurs de l'aurore qui battent, halo doré, traînée lumineuse qui suit Nilo, triple saut à coups d'ailes. Bouton Pouvoir avec une direction : Nilo se concentre (l'énergie converge en anneaux), puis fonce en comète dans 8 directions en pulvérisant briques, murs fissurés, ronces et ennemis, et explose en **supernova** (anneaux, rayons, éclats, lumière qui éclaire le décor, secousse) qui balaie les ennemis autour de lui et blesse les boss. Caché dans un bloc de chaque salle bonus, ou offert parfois par la Maison-Champi.
- **15 pouvoirs en tout** (les 3 ci-dessus, l'Aile-Comète et les 12 suivants) : Baie Vigueur (grand), Piment Braise (boules de feu, brûle les ronces), Givrelle (gèle les ennemis en plates-formes, ponts de glace sur l'eau), Plume-Pissenlit (plane, double saut), Coque-Marron (roulade blindée qui brise les murs fissurés), Gland-Ressort (super saut chargé, onde de choc), Baie Éclair (ruée foudroyante, même en l'air, qui traverse les ennemis), Hélice-Érable (propulsion en l'air puis descente en douceur), Feuille-Boomerang (feuille qui revient et ramasse les graines), Bulle-Savon (enferme les ennemis, bulles sur lesquelles rebondir), Noisette-Aimant (attire les graines, grande attraction), Pollen Étoile (invincible). Chaque monde a son pouvoir principal. Réserve à la manière des jeux deluxe.
- **Ennemis** : grignons, coccinelles (carapace à frapper), hérissons (pas d'écrasement), bourdons et poissons, rouillots qui lancent des boulons, plantes-crocs dans les racines, canons à boulets, barres de braises, écraseurs. **7 boss** : un Rouillard par monde, puis le Roi Rouille (sauts avec ondes de choc, lancers, charges selon le monde).
- **Bande originale de 14 morceaux composés note par note** (`js/musique.js`) : Le Thème de Nilo (titre), Le Chemin du Verger (carte), un thème par monde (Prairie Pépinière, Dunes Caramel en mode oriental, Lagon Bulle en calypso, Sous les Vagues en valse, Forêt Champignon en funk, Pics Givrés aux grelots, Ciel des Ruches, Usine du Roi Rouille), Les Forteresses, Duel contre le Rouillard, Pollen Étoile et Le Verger Refleuri (fin). Chaque morceau : mélodie, contre-chant, accords, basse, arpèges et batterie arrangés en 4 passages, sur des instruments synthétisés (cuivres, flûte, cloches, célesta, marimba, steel drum, oud, orgue, cordes, nappes, darbouka, congas, grelots…) avec réverbération et écho. Les morceaux sont « enregistrés » une fois par le jeu puis joués en boucle parfaite : aucun craquement, et le début d'un morceau est prêt en une à deux secondes pendant que la suite se calcule. Aucun fichier audio.
- Sauvegarde versionnée avec copie de secours, options (volumes, graphismes, taille des boutons, vibrations), qualité graphique automatique, hors ligne.

Les niveaux sont assemblés à partir de séquences dessinées à la main (`js/levels.js`), avec une graine fixe : un même niveau est toujours identique.

## Structure

```
nilo/
├── index.html        Tous les écrans
├── css/style.css     Interface
├── js/
│   ├── main.js       États, boucle, progression, réserve, résultats, qualité auto
│   ├── levels.js     Mondes, séquences de niveaux, générateur
│   ├── niveau.js     Niveau 3D : grille, collisions, blocs, décor en profondeur, caméra, particules
│   ├── joueur.js     Nilo : physique et pouvoirs
│   ├── comete.js     Pouvoir légendaire Aile-Comète : ailes, traînée, supernova
│   ├── pouvoirs2.js  Œuf-Dragon, Cœur-Tonnerre, Graine du Vide
│   ├── evenements.js Événements des mondes
│   ├── postfx.js     Post-traitement : HDR, halo, étalonnage, vignette, anticrénelage
│   ├── shaders.js    Lumière de contour, eau, lave, ombres de contact
│   ├── rendu.js      Fusion du décor, vent, particules, heure du jour, ambiance, premier plan
│   ├── entites.js    Ennemis, objets, plates-formes, pièges, boss
│   ├── carte.js      Carte du monde 3D
│   ├── models.js     Tous les modèles 3D (géométrie, aucun fichier)
│   ├── gfx.js        Rendu, textures procédurales, lumière, reflets
│   ├── audio.js      Lecture des musiques (file de rendu, boucles) et effets sonores
│   ├── musique.js    Les 14 partitions et le synthétiseur
│   ├── input.js      Clavier, manette, tactile
│   ├── save.js       Sauvegarde
│   ├── splash.js     Intro Super Essence Studio
│   └── config.js     Palette, physique, pouvoirs, LOGO_DISPONIBLE
├── vendor/           Three.js 0.160.0 et BufferGeometryUtils (licence MIT)
├── fonts/            Baloo 2 et Nunito (licence OFL)
├── icons/            Icônes
├── android/          Application Android (WebView hors ligne)
├── preview/          Fiche concept et maquettes validées
├── sw.js, manifest.webmanifest, confidentialite.html
```

## Logo Super Essence Studio

L'intro du studio est prête mais **les fichiers du logo officiel ne sont pas dans le projet** (jamais redessinés ni chargés depuis internet). Pour l'activer : copier `super-essence-mot.png` et `super-essence-point.png` dans `nilo/assets/`, puis passer `LOGO_DISPONIBLE` à `true` dans `js/config.js`.
