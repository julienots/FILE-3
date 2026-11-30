---
name: ia-ennemis-pnj
description: Use when il faut créer ou améliorer l'intelligence d'ennemis, de PNJ, de compagnons, de foules ou d'un adversaire de jeu — patrouille, poursuite, fuite, attaque, perception (vue, ouïe), recherche du joueur, pathfinding, navmesh, A*, steering, évitement, groupes et tactiques d'escouade, boss, IA de jeu de stratégie ou de cartes, directeur de rythme — ou quand l'IA est bête, injuste, prévisible, bloquée dans les murs, trop forte ou trop faible.
---

# IA d'ennemis et de PNJ — crédible, lisible, juste

## Principe
Le but n'est pas une IA *intelligente* mais une IA **qui paraît intelligente et reste juste** : elle télégraphie ses intentions, réagit de façon lisible à ce que fait le joueur, fait des erreurs exploitables et ne triche jamais de façon visible.

## Choisir l'architecture
| Besoin | Architecture | Notes |
|---|---|---|
| 3‑8 comportements simples | Machine à états finis (FSM) | Simple, débogable ; explose au‑delà de ~10 états |
| Comportements riches, réutilisables | Arbre de comportement (BT) | Séquences, sélecteurs, décorateurs ; standard industrie |
| Choix nuancés selon le contexte | Utility AI (scores) | Chaque action a un score (santé, distance, munitions) ; on prend le meilleur |
| Planification multi‑étapes | GOAP / HTN | Plans « prendre arme → couvrir → attaquer » ; plus coûteux |
| Jeux à tour, plateau, cartes | Minimax/alpha‑beta, MCTS | Limiter profondeur/temps ; ajouter erreurs pour les niveaux faciles |
| Foules, nuées | Steering (boids) + flow fields | Séparation, alignement, cohésion |

## Briques indispensables
1. **Perception** : cône de vue (angle 90‑120°, distance), raycast de ligne de vue, ouïe (rayon par bruit : pas < course < tir), mémoire de la dernière position connue (10‑30 s), temps de réaction (0,2‑0,6 s selon difficulté).
2. **États d'alerte** lisibles : Calme → Suspicieux (« ? », se tourne, enquête) → Alerte (« ! », poursuit) → Recherche (fouille la dernière position) → retour au Calme. Chaque transition a un son/animation.
3. **Déplacement** : navmesh + A* (heuristique distance euclidienne), lissage du chemin (string pulling), steering pour l'évitement local, recalcul limité (toutes les 0,3‑1 s, pas chaque frame), détection de blocage (pas bougé depuis 2 s → nouveau chemin ou téléport hors champ).
4. **Combat** : télégraphier chaque attaque (0,3‑1 s d'anticipation + son), cooldowns, **jeton d'attaque** (max 1‑2 ennemis attaquent en même temps, les autres tournent autour), positions de couverture évaluées, flanquement.
5. **Équité** : pas d'attaque hors écran sans signal, précision qui augmente avec le temps d'exposition (premier tir rate souvent), dégâts réduits si le joueur est presque mort (pitié discrète).
6. **Personnalité** : variations de vitesse, d'agressivité, de réplique ; « barks » (répliques courtes) qui annoncent les intentions (« Il est là ! », « Je recharge ! ») — le joueur comprend l'IA.

## Boss
Phases (à 66 % / 33 % de vie) avec nouveau motif ; motifs appris puis combinés ; fenêtres de vulnérabilité claires ; arène qui change ; jamais d'attaque inévitable ; checkpoint juste avant.

## Directeur de rythme (pacing)
Mesurer l'intensité vécue par le joueur (dégâts reçus, ennemis proches, temps en combat) ; alterner montée → pic → relâche ; faire apparaître ennemis/ressources hors champ selon cette courbe ; jamais d'apparition devant les yeux du joueur.

## Exemple : utility AI (JS, sans dépendance)
```js
// Chaque action reçoit un score 0..1 ; on choisit le plus haut, avec un petit bonus d'inertie
// pour éviter que l'ennemi change d'avis à chaque frame (« flip-flop »).
const courbe = (x, k = 2) => Math.pow(Math.min(1, Math.max(0, x)), k);
const actions = {
  attaquer: (e) => courbe(1 - e.distJoueur / e.porteeAttaque, 1) * e.voitJoueur * (e.cooldown <= 0),
  approcher: (e) => e.voitJoueur * courbe(e.distJoueur / 20, 1) * 0.8,
  fuir:      (e) => courbe(1 - e.vie / e.vieMax, 3) * e.voitJoueur,
  chercher:  (e) => (!e.voitJoueur && e.memoireJoueur > 0) * 0.6,
  patrouiller: () => 0.1,
};
function choisir(e) {
  let meilleure = null, max = -1;
  for (const [nom, score] of Object.entries(actions)) {
    const s = score(e) + (nom === e.actionCourante ? 0.1 : 0);
    if (s > max) { max = s; meilleure = nom; }
  }
  return meilleure;
}
```

## Déboguer
Afficher en jeu (mode debug) : cône de vue, chemin, état courant, scores utility, cible. Sans visualisation, on ne règle pas une IA.

## Erreurs fréquentes
- Ennemis qui attaquent tous à la fois → jeton d'attaque.
- Réaction instantanée et visée parfaite → paraît tricheur ; ajouter délai et imprécision.
- Recalcul du chemin chaque frame pour 50 ennemis → saccades ; étaler sur plusieurs frames.
- IA qui change d'action en boucle → hystérésis/inertie.
- Aucune indication de l'état d'alerte → le joueur trouve l'IA injuste.
