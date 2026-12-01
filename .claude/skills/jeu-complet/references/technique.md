# Technique : architecture, performance, sauvegarde, plateforme, réseau

## 1. Architecture
- Boucle : `entrée → mise à jour (pas fixe, ex. 1/60) → rendu (interpolé)` ; accumulateur pour la physique ; `dt` plafonné (ex. 0,1 s) au retour d'arrière-plan.
- Séparer : données (config, niveaux, équilibrage en JSON) / logique (systèmes) / rendu / UI / audio / sauvegarde / entrées.
- Machine à états de jeu : boot, menu, chargement, jeu, pause, fin. Chaque transition nettoie (écouteurs, timers, objets).
- Événements (bus) pour découpler gameplay ↔ UI ↔ audio ↔ analytics.
- Pooling des objets fréquents (balles, particules) ; pas d'allocation dans la boucle chaude.
- Config centralisée (un fichier) ; constantes nommées.
- Moteurs : Unity/Godot/Unreal pour gros projets ; web : three.js/Babylon (3D), Phaser/Pixi (2D), physique cannon‑es/Rapier/matter.js.

## 2. Performance (budgets)
| Cible | Mobile bas de gamme | Mobile haut | PC |
|---|---|---|---|
| Images/s | 30 plancher, 60 visé | 60 (120 si possible) | 60+ |
| Draw calls | < 100 | < 300 | < 2000 |
| Triangles visibles | < 100 k | < 500 k | millions |
| Mémoire textures | < 150 Mo | < 500 Mo | — |
| Chargement initial | < 5 s (web < 3 Mo critique) | | |

Techniques : fusion/instancing de géométries, atlas de textures, textures compressées (KTX2/Basis), LOD, culling (frustum, distance), ombres limitées (1 lumière, carte réduite), résolution dynamique selon fps mesurés, mise en veille des corps physiques, `requestAnimationFrame` uniquement, couper le rendu en pause/arrière-plan.
Mesurer : compteur fps, `renderer.info`, profileur (Chrome DevTools, Android GPU Inspector), test 15 min pour la chauffe/batterie.
Niveaux de qualité : Auto/Basse/Moyenne/Haute dans les options.

## 3. Sauvegarde
- Format versionné `{v: N, ...}` + migration des anciennes versions.
- Écriture atomique : écrire copie de secours puis principale ; valider à la lecture (schéma, bornes) ; si corrompue → secours → défaut, jamais de crash.
- Quand : événements importants, pause, `visibilitychange`/`pagehide`, fermeture.
- Plusieurs emplacements si jeu long ; confirmation avant effacement.
- Cloud (optionnel) : résolution de conflits (horodatage + choix joueur).
- Ne jamais stocker de secrets ; anti‑triche côté serveur si classement/achats.

## 4. Robustesse plateforme
- Mobile : pause auto en arrière-plan, appel entrant, rotation (bloquer ou adapter, écran « tournez »), retour Android (= pause/retour menu, jamais quitter brutalement), perte de contexte WebGL (`webglcontextlost` → recharger proprement), mémoire faible.
- Web/PWA : manifeste, service worker (cache versionné, mise à jour propre), mode hors‑ligne, plein écran, détection WebGL absent avec message.
- Android natif/WebView : `targetSdk` exigé par Play, icônes adaptatives, `immersive mode`, keep screen on en jeu.
- Gestion d'erreurs globale : `window.onerror`/`unhandledrejection` → journal + message humain.

## 5. Réseau (si en ligne)
Autorité serveur, validation de toutes les entrées client, prédiction client + réconciliation, interpolation des autres joueurs, tolérance à la perte de paquets, reconnexion, limitation de débit, chiffrement (TLS), versions client/serveur compatibles, mode dégradé hors ligne.

## 6. Outils & pipeline
Contrôle de version (git, LFS pour gros assets), build reproductible (script), CI qui lance tests + build, scripts de test automatisés (Playwright pour le web : charger, jouer, résoudre chaque énigme, simuler tactile), mode debug (fps, collisions, téléport, invincibilité) retiré ou caché en production.
