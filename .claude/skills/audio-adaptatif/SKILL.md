---
name: audio-adaptatif
description: Use when il faut créer, mixer ou corriger le son d'un jeu ou d'une app — musique adaptative ou interactive, couches/stems, transitions selon l'action, effets sonores, sons procéduraux, pas, ambiance, son 3D spatialisé, Web Audio API, FMOD, Wwise, mixage, ducking, volumes — ou quand le son grésille, craque, sature, se coupe, est en retard, répétitif, trop fort, absent sur mobile, ou continue en arrière-plan.
---

# Audio adaptatif — le son qui réagit au jeu

## Principe
Le son porte **50 % de la sensation**. Un bon audio de jeu **réagit à l'état du jeu** (calme, danger, victoire), **varie** pour ne jamais lasser, et est **mixé** pour que l'information importante passe toujours, sans saturation.

## Architecture (Web Audio ou moteur)
```
Sources → bus SFX ─┐
        → bus UI ──┤→ bus Maître → Compresseur/Limiteur → sortie
        → bus Voix ┤
Musique → bus Musique (ducking par Voix/SFX importants)
```
Un `GainNode` par bus, volumes utilisateur appliqués aux bus, **limiteur** (`DynamicsCompressorNode` : seuil −6 dB, ratio 20, attaque 3 ms, release 250 ms) avant la sortie pour éviter la saturation.

## Musique adaptative — 3 techniques
| Technique | Principe | Usage |
|---|---|---|
| Couches verticales (stems) | Pistes synchronisées (base, percussions, tension, mélodie) dont on monte/baisse le volume selon l'intensité | Exploration ↔ danger progressif |
| Ré‑orchestration horizontale | Segments enchaînés sur la mesure (calcul de la prochaine mesure : `t0 + ceil((now−t0)/dureeMesure)*dureeMesure`) | Changement de zone, combat, boss |
| Stingers | Courtes phrases jouées sur le temps fort par‑dessus | Victoire, découverte, mort |
Règles : transitions calées sur la mesure ou fondus 1‑4 s ; boucles sans couture (couper au passage à zéro, queue de réverbération reprise au début) ; intensité lissée (pas de bascule toutes les 2 s : hystérésis).

## Effets sonores
- Chaque action, UI, impact, pas ; ambiance de fond (2‑3 couches : lit continu + éléments aléatoires espacés).
- **Variations** : 3‑5 fichiers par son + pitch ±5‑10 % + volume ±2 dB ; ne jamais rejouer le même fichier deux fois de suite.
- **Limite de voix** : max 2‑4 instances du même son en même temps (sinon bouillie et saturation) ; priorités (joueur > ennemi > décor).
- Couches d'un gros son : attaque (transitoire claquante) + corps + queue/grave ; synchronisé à l'image du flash visuel.
- Sons procéduraux (oscillateurs, bruit filtré, enveloppes ADSR) pour UI, lasers, vent, moteurs : très légers, infiniment variables.

## Son 3D
`PannerNode` (HRTF sur casque, `equalpower` sinon), `distanceModel: 'inverse'`, `refDistance` 1‑2 m, `rolloffFactor` 1, mise à jour de la position de l'auditeur = caméra ; occlusion simple : filtre passe‑bas si un mur coupe la ligne de vue.

## Mobile et web (anti‑grésillement, anti‑bugs)
- Créer/reprendre l'`AudioContext` au **premier geste** (`ctx.resume()`), sinon silence.
- **Grésillements/craquements** : trop de voix, saturation (ajouter limiteur, baisser gains), changements de gain brusques (toujours `setTargetAtTime`/`linearRampToValueAtTime`, jamais `.value =` en cours de lecture), création de nœuds dans la boucle de jeu, sample rate différent (créer le contexte avec `latencyHint: 'playback'` si la latence importe peu, ou laisser le taux natif), `ScriptProcessorNode` (remplacer par `AudioWorklet`).
- Décoder les sons **une fois** au chargement (`decodeAudioData`), réutiliser les `AudioBuffer`.
- Arrière‑plan : `visibilitychange` → `ctx.suspend()` ; retour → `resume()`.
- Formats : OGG/Opus + AAC/MP3 de secours (Safari) ; musique en streaming (`<audio>` + `MediaElementSource`) si gros fichiers.

## Mixage — check-list
Niveaux de référence (musique −18 à −14 LUFS en jeu, plus bas que les SFX), ducking de la musique (−6 à −10 dB) sur voix/événements, égalisation pour séparer (musique moins de médiums quand voix), test sur haut‑parleur de téléphone **et** casque, volumes séparés + coupure dans les options, sous‑titres pour sons importants.

## Erreurs fréquentes
- Même son répété à l'identique → « mitraillette » ; variations + limite de voix.
- Musique qui coupe net au changement d'état → fondus/sur la mesure.
- Gain modifié directement → clics.
- Aucun limiteur → saturation quand beaucoup de sons coïncident.
- Son qui continue quand l'app est en arrière-plan.
