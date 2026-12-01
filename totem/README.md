# Totem Clash

> Chaque nuit, quand la veilleuse s'allume dans la chambre de Noé, les jouets se réveillent.
> Au milieu du grand tapis, deux clans dressent leur **Totem** : les **Peluches** contre les **Briques**.
> Le clan dont le Totem tient jusqu'à l'aube dort sur le lit.

Un duel mobile 1 contre 1 qui mélange **action** (tu pilotes ton Chef) et **stratégie de cartes**
(tu appelles des renforts sur 3 couloirs). Un jeu Super Essence Studio, 100 % original.

## Lancer

```bash
python3 -m http.server 8766          # depuis la racine du dépôt
# puis http://localhost:8766/totem/  (téléphone sur le même Wi-Fi : http://<ip>:8766/totem/)
```

## Règles

- **Piles** : +1 toutes les 2,8 s (max 10). Pendant la dernière minute, **l'Aube**, elles montent deux fois plus vite.
- **Cartes** : 4 en main, la suivante est affichée. Glisse une carte sur **ta moitié** du tapis
  (ou touche-la puis touche le tapis). Les sorts se posent partout.
- **Ton Chef** : joystick pour bouger, bouton orange pour tirer (appui court = visée auto). K.O. → retour en 5 s.
- **Gagner** : faire tomber le Totem adverse. Sinon, à 3:00, le plus de tours détruites gagne, puis les dégâts au Totem.

## Les Chefs et leur Super

Le Super se charge en touchant l'ennemi (bouton étoile, glisser pour viser, appui court = visée auto).

| Chef | Clan | Style | Super | Débloqué |
|---|---|---|---|---|
| Capitaine Pompon | Peluches | lapin en peluche, tir moyen | Barrage de pompons (salve de 6) | dès le départ |
| Brikko | Briques | golem de briques, coup large | Coup de bélier (charge qui repousse) | 60 trophées |
| Ressort | Coffre à jouets | diable à ressort, bombes | Boîte surprise (méga-bombe, abîme les tours) | 150 trophées |

## Les cartes (12, deck de 8)

Base : Pions ×3 (3) · Nounours (5, tank) · Toupie (3, rapide) · Avion de papier (4, volant) · Robot à clé (4, tire sur les volants) ·
Catapulte (5, vise les tours) · Bille (3, roule sur une ligne) · Pétard (4, zone).
À débloquer : Petite voiture (2, fonce sur les tours, 30 trophées) · Boîte à musique (3, ralentit, 90) ·
Ballon d'eau (4, volant, vise les tours, 120) · Dino en plastique (6, gros tank, 200).
La mêlée ne touche pas les volants.

## Progression

- **Trophées** : +30 victoire, +5 égalité, −15 défaite. La route des trophées débloque Chefs et cartes.
- **Or** : 60 / 30 / 15 + 10 par tour détruite. Il sert à **améliorer les cartes** (niveaux 1 à 5, +8 % de vie et de dégâts par niveau).
- **Coffre à jouets** : s'ouvre en fin de partie avec les récompenses et les nouveautés débloquées.
- **Bot** : son niveau de cartes et son habileté montent avec tes trophées.
- **Tutoriel** : trois bulles d'aide au tout premier duel.

## Commandes ordinateur

ZQSD / WASD / flèches pour le Chef (sur écran large, ton camp est à gauche), clic pour tirer vers la souris,
touches 1 à 4 puis clic pour poser une carte, glisser-déposer aussi possible.

## Organisation

- `js/clash.js` — toutes les règles (piles, cartes, unités, tours, Chefs, sorts, fin, bots), sans rendu → testé.
- `js/layout.js`, `js/data.js` — le tapis et les statistiques.
- `js/toys.js`, `js/room.js`, `js/toon.js` — jouets en plastique verni, chambre de nuit, rendu toon.
- `js/main.js` — menus, interface, rendu du duel, liaison simulation ↔ effets/sons.

## Tests

```bash
cd totem && npm test                   # 54 tests : simulation, progression, miroir parfait des deux camps (Node 22)
python3 -m http.server 8766 &          # depuis la racine, puis :
node totem/test/navigateur.cjs         # bout en bout dans Chromium : cartes, Chef, pause, partie complète
```

## Musique

Cinq morceaux originaux, composés et synthétisés par programme (aucun échantillon externe) :
**La Veilleuse** (menu : boîte à musique, célesta, pizzicato), **Bataille sur le tapis** (duel : marimba, cuivres,
glockenspiel, basse bondissante, batterie, en trois parties avec pause et montée), **L'Aube** (dernière minute, plus rapide),
et deux jingles (victoire, défaite). Sources dans `musique/` (numpy + scipy), fichiers OGG dans `audio/`.

```bash
npm run musique          # recompose et réencode tout (≈ 25 s ; nécessite numpy, scipy, ffmpeg)
npm run test:musique     # durée exacte des boucles, pas de saturation, raccords sans clic
```

## Application Android (APK)

Le jeu se joue à l'horizontale (paysage verrouillé dans l'application).

```bash
# outils (Debian/Ubuntu) : apt-get install aapt apksigner dalvik-exchange zipalign android-sdk-platform-23 default-jdk
bash android-totem/construire.sh      # → android-totem/build/TotemClash-1.2.0.apk
```

L'APK est signé avec une clé de test générée au premier build (`android-totem/cle/`, non versionnée) :
il s'installe en « sources inconnues », pas sur le Play Store. L'icône est rendue depuis le modèle 3D
(`totem/outils/icone.html`).
