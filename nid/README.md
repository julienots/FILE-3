# Nid — range ton téléphone (Super Essence Studio)

Appli Android qui range le téléphone à ta place. La mascotte est une pie qui ne perd jamais rien.

**APK prêt à installer : [`apk/Nid-1.0.0.apk`](apk/Nid-1.0.0.apk)** (Android 7 à 15, 168 Ko, aucun accès internet).

## Ce que fait Nid
| Outil | Effet |
|---|---|
| **Tout ranger** | Un geste : téléchargements classés par type, captures par mois, fichiers inutiles et dossiers vides retirés. Récapitulatif à cocher avant de lancer. |
| Téléchargements | `Download/` → `Images`, `Vidéos`, `Musique et sons`, `Documents`, `Archives`, `Applis`, `Autres`. |
| Captures d'écran | `Pictures/Screenshots` et `DCIM/Screenshots` → un dossier par mois (`2026-11`). |
| Photos de l'appareil | Option : `DCIM/Camera` par mois. |
| Doublons | Même taille, puis empreinte rapide, puis MD5 complet. Garde l'original présumé (DCIM, le plus ancien, sans « (1) »), refuse de tout retirer. |
| Gros fichiers | Plus de 25/50/100/250 Mo, filtrables, ouvrables. |
| Fichiers inutiles | Téléchargements interrompus, fichiers vides, miniatures en cache, installeurs APK d'applis déjà installées. |
| Dossiers vides | Seulement le plus haut d'une branche ; les dossiers système sont gardés. |
| Applis dormantes | Pas ouvertes depuis 30/60/90 jours, les plus lourdes, les plus anciennes ; désinstallation via Android. |
| Corbeille de Nid | Tout ce qui est retiré y passe (`.Nid/Corbeille`, invisible des galeries) et y reste 7/30/90 jours. |
| Historique | Chaque rangement s'annule : chaque fichier retourne à sa place, sans rien écraser. |
| Rangement de nuit | Une fois par jour pendant la charge, avec notification. |

Sécurité : le dossier `Android/` n'est jamais touché, un fichier modifié il y a moins d'une minute n'est pas déplacé, jamais d'écrasement (`photo (2).jpg`).

## Organisation
- `android/` : moteur Java (`Rangeur`, `Memoire`, `Applis`, `Pont`, `TacheNuit`), manifeste, ressources, `construire.sh`.
- `www/` : interface (HTML/CSS/JS) affichée dans une WebView, intro Super Essence Studio puis chargement propre à Nid.
- `tests/` : `parcours.js` (interface complète sur 3 écrans avec un faux moteur), `moteur/lancer.sh` (27 tests du vrai moteur sur un faux stockage), `icone.js`.
- `publication/` : icône 512, fiche Play.

## Construire
```
apt-get install aapt apksigner dalvik-exchange zipalign default-jdk
# Plateforme Android 14 : jar android-all de Robolectric (Maven Central) dans /opt/sdk34/all.jar
nid/android/construire.sh
```
La clé de signature est créée dans `nid/android/cle/` (non versionnée). **Garde-la** : une mise à jour signée avec une autre clé oblige à désinstaller l'appli.

## Logo du studio
Déposer `super-essence-mot.png` et `super-essence-point.png` dans `www/assets/` puis reconstruire : l'intro animée se joue alors. Sans ces fichiers, elle est sautée proprement.
