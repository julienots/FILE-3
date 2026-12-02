# Hors Champ

Jeu mobile d'horreur en 3D, à la 3ᵉ personne, en mode paysage. Un jeu Super Essence Studio.

> Noé Marchal vit à Clairval, une ville où il fait toujours beau. Depuis sa naissance, sa vie est diffusée 24 h/24.
> La vue qui le suit n'est pas ses yeux : c'est l'Œil, un drone qui ne cligne jamais.
> Le jour où Noé se retourne et le regarde, les figurants arrêtent de faire semblant.

- `jeu/` : le jeu (page web autonome, three.js, sons générés par le code, fonctionne hors ligne).
- `android/` : construction de l'APK (WebView plein écran, sans Gradle).
- `RAPPORT-QUALITE.md` : audit sur les 24 domaines et la grille qualité mobile.
- Fiche concept et maquette validées : `../preview-hors-champ/`.

## Lancer le jeu

```bash
cd hors-champ/jeu
python3 -m http.server 8000
# ordinateur : http://localhost:8000 · téléphone sur le même Wi-Fi : http://<ip-de-l-ordinateur>:8000
```

## Construire l'APK

```bash
sudo apt-get install aapt apksigner dalvik-exchange zipalign android-sdk-platform-23 default-jdk
hors-champ/android/construire.sh   # → hors-champ/android/build/HorsChamp-1.0.0.apk
```
La clé de test est créée dans `android/cle/` (ignorée par git). Pour le Play Store, signer avec ta propre clé : `CLE=... MDP_CLE=... ./construire.sh`.

## Commandes

| Action | Téléphone | Ordinateur |
|---|---|---|
| Marcher | Glisser sur la gauche (joystick sous le doigt) | ZQSD / WASD, flèches |
| Courir | Pousser le joystick au bord | Maj |
| Tourner la vue | Glisser sur la droite | Souris (cliquer pour capturer) |
| Regarder la caméra | Maintenir le bouton **ŒIL** | R ou clic droit maintenu |
| Agir (parler, fouiller, couper l'Œil…) | Bouton qui apparaît à droite | E, F, Entrée, Espace ou clic |
| Pause | Bouton en haut à droite | Échap ou P |

## Les mécaniques

- **L'Œil est un personnage** : la caméra de 3ᵉ personne est un drone de tournage. On voit son ombre ronde au sol, il flotte, on entend son moteur, il apparaît dans la télé du café (direct), dans le miroir de la loge et sur les écrans de la Régie.
- **Regard caméra** : Noé se retourne et fixe l'objectif. Les figurants se figent et le fixent aussi. Les marques de placement des acteurs apparaissent au sol, ainsi que certaines bandes cachées. Mais l'**Audimat** chute.
- **Audimat** : il monte quand Noé suit le script et baisse quand il regarde la caméra ou passe derrière les décors. Sous 12 %, la régie envoie deux **régisseurs** en noir pour le ramener.
- **Couper l'Œil** : à un boîtier (pince coupante obtenue à l'épisode 2), la caméra tombe et le jeu passe en **1ʳᵉ personne** pendant 40 s, avec une lampe et sans musique. Certaines portes s'ouvrent. Les figurants perdent leur sourire et n'avancent **que quand Noé ne les regarde pas**.
- **« Coupez ! »** : se faire attraper donne une nouvelle prise depuis le dernier point sûr, sans jamais perdre de progression.
- **5 épisodes** : Le Quartier, La Place, L'École, Les Coulisses, La Régie. **30 bandes** de lore et **3 fins** (dont une secrète, avec les 30 bandes).

## Structure

```
jeu/
├── index.html         Tous les écrans (intro du studio, chargement, menu, HUD, dialogues, mire, fins)
├── css/style.css      Interface (palette du jeu, boutons en relief, zones sûres)
└── js/
    ├── main.js        Boucle à pas fixe, états, systèmes (Audimat, coupure, prises, bandes), rendu, qualité auto
    ├── episodes.js    Distribution, 30 bandes, scénario des 5 épisodes (fonctions asynchrones)
    ├── monde.js       Le plateau : ville-décor, café, école, cyclorama, coulisses, régie ; collisions AABB
    ├── oeil.js        La caméra-drone (anti-traversée de murs, gros plan, chute en 1re personne)
    ├── joueur.js      Noé : déplacement à accélération/freinage séparés, pas synchronisés
    ├── acteurs.js     Figurants (jeu, regard, chasse « quand on ne regarde pas »), régisseurs
    ├── modeles.js     Humains et drone construits par le code, ombres en 3 paliers
    ├── textures.js    Textures dessinées par le code
    ├── audio.js       Générique de sitcom qui se dérègle, rires, applaudissements, nappe, cœur
    ├── fx.js          Passe d'image unique (télé à l'antenne, grain et désaturation hors antenne)
    ├── ui.js          Menus, dialogues, bandes, réglages
    ├── input.js       Joystick, regard, clavier, souris
    ├── save.js        Sauvegarde versionnée avec copie de secours
    └── splash.js      Intro Super Essence Studio (logo officiel)
```
