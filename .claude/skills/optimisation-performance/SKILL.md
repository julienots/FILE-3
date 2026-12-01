---
name: optimisation-performance
description: Use when un programme, jeu, site, app ou serveur est lent, saccade, rame, chauffe, vide la batterie, consomme trop de mémoire, charge lentement, a un gros bundle/APK, des fps bas, du lag, des temps de réponse élevés, des fuites mémoire, ou quand il faut viser 60 i/s, de bons Core Web Vitals ou une latence cible.
---

# Optimisation de performance — mesurer, puis couper au bon endroit

## Principe
**Ne jamais optimiser sans mesure.** Trouver le goulot (CPU, GPU, mémoire, réseau, disque, base de données), le corriger, re‑mesurer. 90 % du temps est dans 10 % du code : on cherche ce 10 %.

## Méthode
1. **Fixer la cible** et l'appareil de référence (ex. « 60 i/s sur téléphone d'entrée de gamme », « LCP < 2,5 s en 4G », « p95 < 300 ms »).
2. **Mesurer l'état actuel** dans des conditions reproductibles (même scène, même données, mode release, plusieurs mesures, médiane).
3. **Localiser le goulot** avec le bon outil (tableau). Classer : CPU ? GPU ? mémoire/GC ? réseau ? I/O ?
4. **Corriger le plus gros** poste d'abord (tableau des remèdes).
5. **Re‑mesurer** ; garder seulement si le gain est réel et que rien n'a cassé (tests, rendu identique).
6. **Protéger** : budget dans la CI (taille de bundle, Lighthouse, test de perf), compteur fps en debug.

## Outils de mesure
| Domaine | Outils |
|---|---|
| Web | DevTools Performance/Memory/Network, Lighthouse, WebPageTest, `performance.now()`, PerformanceObserver (LCP/INP/CLS) |
| Jeu web 3D | `renderer.info` (calls, triangles, textures), stats.js, Spector.js, chrono par système |
| Android | Android Studio Profiler, Perfetto, AGI (GPU), `adb shell dumpsys gfxinfo`, Baseline Profiles, Macrobenchmark |
| iOS | Instruments (Time Profiler, Allocations, Leaks, Metal) |
| Unity / Godot / Unreal | Profiler intégré, Frame Debugger, stat unit |
| Backend | APM/traces (OpenTelemetry), `EXPLAIN ANALYZE`, logs de requêtes lentes, k6/wrk pour la charge |
| Python / Node | cProfile/py‑spy, `node --prof`/clinic.js, flamegraphs |

## Remèdes par goulot
| Goulot | Signes | Remèdes |
|---|---|---|
| CPU (logique) | frame longue côté JS/script | algorithme (O(n²)→O(n log n), grille spatiale), moins de travail par frame, mise en cache, étaler sur plusieurs frames, Web Worker / thread |
| GC / allocations | pics réguliers, saccades | pools, réutiliser vecteurs/tableaux, éviter closures/objets dans la boucle chaude |
| GPU (sommets) | beaucoup de triangles | LOD, culling, simplification, instancing |
| GPU (pixels) | lent en haute résolution, transparence | résolution dynamique (`setPixelRatio` ≤ 1,5‑2 mobile), moins d'overdraw, shaders simplifiés, post‑effets à résolution réduite, ombres plus petites |
| Draw calls | `calls` élevé | fusion de géométries statiques, instancing, atlas de textures, moins de matériaux |
| Mémoire | crash, rechargements | textures compressées (KTX2), taille adaptée, libérer (`dispose()`), fuites (écouteurs non retirés, caches illimités) |
| Physique | pas physique long | formes simples (sphères/boîtes), sommeil des corps, broadphase adaptée, moins d'itérations, pas fixe raisonnable |
| Chargement web | LCP élevé | code splitting, compression Brotli, images AVIF/WebP + dimensions, préchargement critique, cache/CDN, différer le non essentiel |
| Interaction web | INP élevé | découper les tâches longues (> 50 ms), `requestIdleCallback`, éviter layout thrashing (lire puis écrire), virtualiser les listes |
| Mise en page | CLS | dimensions réservées, polices `font-display` + `size-adjust` |
| Réseau / API | attente | moins d'allers‑retours, pagination, cache HTTP, compression, requêtes parallèles, préchargement |
| Base de données | requêtes lentes | index, éliminer N+1, sélectionner seulement les colonnes, cache, pool de connexions |
| Batterie / chauffe | mobile chaud après 10 min | plafonner à 30/60 i/s, couper le rendu quand rien ne bouge ou en pause, moins de réveils réseau/GPS |
| Taille APK/bundle | gros téléchargement | tree‑shaking, R8, assets compressés, supprimer dépendances lourdes, téléchargement différé du contenu |

## Règles
- Mesurer en mode **release/production** sur l'appareil **cible**, pas sur une machine de développement puissante.
- Un changement à la fois ; noter avant/après en chiffres.
- Ne pas sacrifier la lisibilité du code pour un gain non mesurable.
- Le plus rapide est le travail qu'on ne fait pas : supprimer avant d'accélérer.

## Erreurs fréquentes
- Micro‑optimiser une fonction qui pèse 1 % du temps.
- Mesurer une seule fois (bruit) ou en mode debug.
- Oublier le GPU (on optimise le JS alors que c'est l'overdraw).
- Fuites : écouteurs `addEventListener` / timers / objets three.js non `dispose()` lors des changements de niveau.
