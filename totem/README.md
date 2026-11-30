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

## Les Chefs

| Chef | Clan | Style |
|---|---|---|
| Capitaine Pompon | Peluches | lapin en peluche, lance-pompons à moyenne portée |
| Brikko | Briques | golem de briques, coup large de près |
| Ressort | Coffre à jouets | diable à ressort, bombes par-dessus les obstacles |

## Les cartes

Pions ×3 (3) · Nounours (5, tank) · Toupie (3, rapide) · Avion de papier (4, volant) · Robot à clé (4, tire aussi sur les volants) ·
Catapulte (5, ne vise que les tours) · Bille (3, roule sur une ligne) · Pétard (4, dégâts de zone).
La mêlée ne touche pas les volants.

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
cd totem && npm test                   # 30 tests de la simulation (Node 22)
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
bash android-totem/construire.sh      # → android-totem/build/TotemClash-1.1.0.apk
```

L'APK est signé avec une clé de test générée au premier build (`android-totem/cle/`, non versionnée) :
il s'installe en « sources inconnues », pas sur le Play Store. L'icône est rendue depuis le modèle 3D
(`totem/outils/icone.html`).
