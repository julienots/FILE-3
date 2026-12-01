# Contre-Chute

Jeu mobile de plateforme vertical en 2.5D, très difficile, par Super Essence Studio.
Le dernier allumeur de Vardane remonte 600 mètres de gouffre effondré pour rallumer le phare. On vise au doigt, comme un lance-pierre, et chaque chute coûte de la hauteur.

## Jouer
- **Navigateur** : servir le dossier en local, par exemple `python3 -m http.server 8765` depuis `contre-chute/`, puis ouvrir `http://localhost:8765`. Les modules JavaScript ne marchent pas en ouvrant `index.html` directement.
- **Android** : `bash android/construire.sh` produit `android/build/ContreChute-1.0.0.apk`. Outils nécessaires : `aapt`, `apksigner`, `dalvik-exchange`, `zipalign`, `android-sdk-platform-23` et un JDK. Sans clé fournie (`CLE`, `MDP_CLE`), le script crée une clé de test.

## Commandes
- Viser : poser le doigt n'importe où, tirer vers l'arrière, lâcher. La puissance et l'angle exacts s'affichent pour pouvoir rejouer un saut à l'identique.
- Petit pas : toucher bref à gauche ou à droite du personnage.
- S'agripper : toucher une paroi de pierre ou de bois en vol (1,2 s maximum, 2 accroches maximum avant de reprendre pied, impossible si on tombe trop vite).

## Règles des 8 strates
| Strate | Règle |
|---|---|
| I · La Fosse | Apprendre |
| II · Les Étais | Le bois pourri cède 0,55 s après qu'on s'y pose, des pics sous certaines plateformes |
| III · Le Tirage | Rafales de vent latérales, pics sur les parois |
| IV · La Glacière | On glisse sur la glace, les parois gelées ne retiennent pas |
| V · Les Pompes | Jets d'eau intermittents, indispensables pour franchir certains vides |
| VI · Les Engrenages | Plateformes mobiles et plateformes qui apparaissent en rythme |
| VII · La Suie | Un gaz monte à 0,42 m/s et te renvoie à la dernière lanterne |
| VIII · Le Phare | Tout à la fois, plateformes de 0,7 à 1,2 m |

**Modes :**
- **Normal** : chaque palier de strate arrête les chutes, et on a 3 retours à la lanterne par strate.
- **Sans lanterne** : seul le centre des paliers reste, aucun retour.
- **Tronçon du jour** : le même tronçon pour tout le monde, au chrono.

## Structure
- `js/physique.js` : moteur déterministe à 120 pas par seconde, sans dépendance, qui tourne aussi sous Node.
- `js/generateur.js` + `outils/generer-niveau.mjs` : génération du gouffre, chaque plateforme vérifiée par de vrais bonds simulés. Le résultat est écrit dans `js/niveau-data.js` (`node outils/generer-niveau.mjs`, environ 4 min).
- `js/rendu.js`, `js/textures.js` : scène three.js, textures dessinées par le code, particules.
- `js/main.js` : états du jeu, interface, sauvegarde, fantômes, Tronçon du jour.
- `js/audio.js` : sons et musique synthétisés. `js/entree.js` : visée tactile. `js/textes.js` : français et anglais.
- `tests/` : `node tests/logique.mjs`, puis avec un serveur local sur le port 8765, `node tests/navigateur.cjs <dossier>` et `node tests/strates.cjs <dossier>`.
- `preview/` : fiche concept et maquette validées avant le développement.

Après un ajout ou un renommage de fichier, mettre à jour la liste de `sw.js` et changer son nom de cache.

## Licences
three.js (MIT, `vendor/LICENSE-three.txt`), Cinzel et Barlow Condensed (SIL OFL 1.1, `fonts/`). Logo Super Essence Studio : propriété du studio.
