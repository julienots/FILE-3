# Hors Boucle

Jeu mobile en 3D, à la première personne, en mode paysage. Un jeu Super Essence Studio.

> Chaque matin, Ilan se réveille dans la même maison, le même mardi, à 7 h 42.
> Un jour, sa chatte Miette traverse un mur. Le monde est une simulation.
> Ilan va la pirater, couche après couche, pour en sortir.

## Lancer le jeu

Le jeu est une page web autonome (aucune installation, aucun serveur particulier, fonctionne hors ligne une fois installé).

```bash
cd jeu
python3 -m http.server 8000
# puis ouvrir http://localhost:8000 (ordinateur) ou http://<ip-de-l-ordinateur>:8000 (téléphone sur le même Wi-Fi)
```

Les modules JavaScript ne se chargent pas en ouvrant `index.html` directement depuis le disque : il faut passer par un petit serveur web comme ci-dessus.

## Commandes

| Action | Téléphone | Ordinateur |
|---|---|---|
| Marcher | Glisser sur la moitié gauche (joystick qui apparaît sous le doigt) | ZQSD (AZERTY) ou WASD (QWERTY), flèches |
| Courir | Pousser le joystick au bord (il devient corail) | Maj |
| Regarder | Glisser sur la moitié droite | Souris (cliquer pour capturer le pointeur) |
| Sauter | Bouton rond (flèche) | Espace |
| Utiliser le pouvoir | Grand bouton turquoise | Clic gauche, E ou F |
| Choisir un pouvoir | Bouton à quatre carrés | Q, Tab ou clic droit ; touches 1 à 0, -, = |
| Pause | Bouton pause en haut à droite | Échap ou P |

## Contenu

- **4 couches** : la Maison, le Quartier (crépuscule, maisons copiées-collées), les Coulisses (piscines vides, ventilateurs, pont fragile), le Noyau (plateformes au-dessus du vide).
- **12 pouvoirs**, tous basés sur la physique ou le « code » du monde : Télékinésie, Vue Filaire, Passe-Muraille, Gel, Masse, Copier-Coller, Gravité, Ralenti, Rembobinage, Saut Lag, Double, Effacer. Chacun s'améliore jusqu'au niveau 3 avec des fragments de code.
- **24 fragments de code** cachés, dont certains demandent de revenir avec un pouvoir obtenu plus tard.
- **La boucle** : toutes les 8 minutes, le Correcteur réinitialise la couche (objets, portes, copies). Ilan garde ses pouvoirs et ses fragments.
- **Les Correcteurs** : des programmes qui patrouillent. S'ils attrapent Ilan, il revient au dernier point sûr. On peut les geler, les ralentir ou les étourdir.
- **Deux fins** (« Sortir » et « Rester »), plus une variante si tous les fragments sont trouvés.
- **Caméra vivante** : balancement de la tête à chaque pas, inclinaison en pas chassé, respiration à l'arrêt, ressort à l'atterrissage, champ de vision qui s'élargit en courant et en chute, secousses, effets de bug à l'écran. Réglable (forts, doux, aucun) pour le confort.
- **Musique oppressante générée en temps réel** (`js/musique.js`) : nappe grave dissonante qui ondule comme une bande usée, réverbération de couloir immense, et des événements propres à chaque couche (berceuse de boîte à musique désaccordée et craquements dans la Maison, cloche lointaine et vent dans le Quartier, gouttes et claquements métalliques dans les Coulisses, gazouillis numériques dans le Noyau). La tension monte quand un Correcteur te poursuit ou que la boucle va se refermer : battement de cœur qui accélère et cordes stridentes. Aucun fichier audio.
- **Décor détaillé** (`js/deco.js`) : maisons de banlieue à toit en pente avec porche, fenêtres éclairées (parfois une silhouette immobile), volets, cheminée, clôtures, boîtes aux lettres, arbres, voitures, bornes ; intérieurs meublés (lit, bureau, bibliothèques, canapé, télé qui grésille, tapis, plantes, plinthes, cadres de porte, le même portrait sans visage dans tout le couloir, horloges bloquées sur 07:42) ; piscine avec échelle, lignes, casiers et panneaux.

## Structure

```
jeu/
├── index.html            Page unique, tous les écrans
├── css/style.css         Interface (palette liminale, boutons en relief)
├── js/
│   ├── main.js           Boucle de jeu, états, rendu, sauvegarde, qualité automatique
│   ├── world.js          Monde 3D + physique : pièces, objets, portes, plaques, cibles, ponts, rembobinage
│   ├── levels.js         Les 4 couches, leurs énigmes et dialogues
│   ├── powers.js         Les 12 pouvoirs
│   ├── player.js         Déplacements du joueur
│   ├── camera.js         Effets de caméra
│   ├── actors.js         Miette, Correcteurs, Double
│   ├── fx.js             Passe d'image (aberration, bugs, grain, vignette, ralenti)
│   ├── textures.js       Textures dessinées par le code
│   ├── audio.js          Sons générés
│   ├── input.js          Tactile, clavier, souris
│   ├── ui.js             HUD, menus, dialogues
│   ├── save.js           Sauvegarde versionnée avec copie de secours
│   ├── splash.js         Intro Super Essence Studio
│   └── config.js         Palette, constantes, LOGO_DISPONIBLE
├── vendor/               Three.js 0.160.0 et cannon-es 0.20.0 (licences MIT incluses)
├── fonts/                Baloo 2 et Nunito (licence OFL)
├── icons/                Icônes de l'application
├── manifest.webmanifest  Installation comme application (paysage, plein écran)
├── sw.js                 Fonctionnement hors ligne
└── confidentialite.html  Politique de confidentialité
```

## Logo Super Essence Studio

L'intro du studio est prête, mais **les fichiers du logo officiel ne sont pas dans le projet**. Le logo n'est jamais redessiné ni chargé depuis internet. Pour l'activer :

1. Copier `super-essence-mot.png` et `super-essence-point.png` (pack `super-essence-skills.zip`) dans `jeu/assets/`.
2. Passer `LOGO_DISPONIBLE` à `true` dans `jeu/js/config.js`.
3. Ajouter les deux fichiers à la liste `FICHIERS` de `jeu/sw.js` et changer le nom du cache (`hors-boucle-v1.0.1`).

## Paramètres de test

Ils ne servent qu'au développement : `?sansintro` saute l'intro, `?auto` passe l'écran « Toucher pour jouer », `?couche=2` commence une nouvelle partie dans une autre couche, `?tout=1` débloque les 12 pouvoirs.

## Application Android (APK)

Le dossier `android/` contient une application Android minimale qui affiche le jeu en plein écran, en paysage, hors ligne (fichiers servis depuis l'APK). Le bouton retour ferme les menus et met le jeu en pause ; il ne quitte l'application que depuis le menu principal.

```bash
# outils (Ubuntu/Debian) : apt-get install aapt apksigner dalvik-exchange zipalign android-sdk-platform-23 default-jdk
./android/construire.sh        # produit android/build/HorsBoucle-<version>.apk
```

La clé de signature est créée automatiquement dans `android/cle/` (non versionnée). Gardez-la : une mise à jour de l'APK doit être signée avec la même clé, sinon il faut désinstaller l'ancienne version (et la sauvegarde est perdue). Pour Google Play, utilisez votre propre clé d'importation et la signature d'application Play.

## Publier sur Google Play

Le jeu est une application web installable (PWA). Pour Google Play, l'emballer dans une Trusted Web Activity (outil Bubblewrap) ou avec Capacitor, après l'avoir hébergé en HTTPS. Avant de publier, vérifier les exigences actuelles de Google Play dans sa documentation (niveau d'API cible, formulaire sur la sécurité des données, classification du contenu). Éléments déjà prêts : icônes 192 et 512 px (dont une version « maskable »), politique de confidentialité, aucune permission, aucune donnée collectée.

Description courte proposée : « Pirate la simulation. 12 pouvoirs, 4 couches, une seule sortie. »
