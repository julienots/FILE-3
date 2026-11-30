---
name: combat-equilibrage
description: Use when il faut concevoir ou régler un système de combat ou l'équilibrage d'un jeu — attaques, combos, esquive, parade, hitbox/hurtbox, frames (anticipation, active, récupération), dégâts, armure, critiques, armes, classes, compétences, statistiques, courbes de niveau, DPS, temps pour tuer (TTK), économie de jeu, cartes, unités de stratégie — ou quand un combat est mou, confus, injuste, quand une arme/stratégie domine tout, ou que le jeu est trop dur ou trop facile.
---

# Combat et équilibrage — impact, lisibilité, choix réels

## Principe
Un bon combat = **décisions lisibles sous pression** : chaque attaque se voit venir, chaque action a un coût et une fenêtre, et **plusieurs stratégies sont viables**. L'équilibrage se fait **par les chiffres et la simulation**, puis se valide en jeu.

## Anatomie d'une attaque (en images à 60 i/s)
| Phase | Durée typique | Rôle |
|---|---|---|
| Anticipation (startup) | 4‑20 i (ennemi : 18‑60 i) | Lisibilité ; plus c'est fort, plus c'est long |
| Active | 2‑6 i | Hitbox présente |
| Récupération | 8‑30 i | Punition si raté ; fenêtre de contre |
| Annulation (cancel) | fenêtres définies | Combos, esquive après coup |
Règles : **buffer d'entrée** (6‑10 i), priorités claires, hitbox légèrement généreuse pour le joueur, plus stricte pour l'ennemi, i‑frames d'esquive (8‑15 i).

## Feedback d'impact (voir `effets-visuels`)
Hit‑stop 3‑6 i, flash de la cible, recul (knockback) proportionnel, secousse, son en couches, chiffre de dégât, réaction d'animation (stagger). Sans ça, même un combat bien chiffré paraît mou.

## Formules de base
```
dégâts = base × (1 + bonus%) × multiplicateurCritique × faiblesse(type) × (100 / (100 + armure))
TTK    = vieCible / DPS            DPS = dégâtsMoyens × cadence × précision
dégâtsMoyens = dégâts × (1 + chanceCrit × (multCrit − 1))
```
- Armure en **réduction décroissante** (100/(100+armure)) plutôt que soustraction (évite 0 dégât et les seuils cassés).
- Valeurs « rondes » lisibles pour le joueur ; précision interne en flottants.
- Variance de dégâts faible (±5‑10 %) pour que le joueur prédise.

## Méthode d'équilibrage
1. **Définir l'intention** : TTK cible par situation (ennemi de base 2‑4 coups, élite 8‑15, boss 1‑3 min), rôle de chaque arme/classe (forces ET faiblesses).
2. **Tableur maître** : toutes les stats en un seul endroit (données JSON/CSV lues par le jeu). Colonnes calculées : DPS, TTK, DPS par coût, efficacité par ressource.
3. **Courbe de puissance** : puissance du joueur vs puissance des ennemis par niveau/zone ; écart visé (le joueur légèrement en avance s'il explore).
4. **Simulation** : script qui fait combattre chaque option contre chaque ennemi des milliers de fois (Monte‑Carlo) → matrice des taux de victoire / TTK. Une option > 55‑60 % partout = dominante.
5. **Contre‑jeux** : chaque stratégie forte a une réponse (pierre‑feuille‑ciseaux souple).
6. **Valider en jeu** : playtests, télémétrie (armes utilisées, taux de mort par rencontre, temps de rencontre).
7. **Ajuster par petites touches** (5‑15 %), une variable à la fois, noter la raison.

## Économie et progression
Sources/puits équilibrés (voir `jeu-complet` → conception), coût d'amélioration croissant, gain de puissance par amélioration perceptible (≥ 10‑20 %), éviter le « plus grand nombre gagne » : ajouter des choix de build (synergies, compromis).

## Exemple : simulation Monte‑Carlo (JS)
```js
// Compare deux armes contre une cible : TTK moyen et variance, sur 10 000 combats.
function simuler(arme, cible, n = 10000) {
  let total = 0, pire = 0;
  for (let i = 0; i < n; i++) {
    let vie = cible.vie, t = 0;
    while (vie > 0) {
      t += 1 / arme.cadence;
      if (Math.random() > arme.precision) continue;
      const crit = Math.random() < arme.chanceCrit ? arme.multCrit : 1;
      vie -= arme.degats * crit * (100 / (100 + cible.armure));
    }
    total += t; pire = Math.max(pire, t);
  }
  return { ttkMoyen: +(total / n).toFixed(2), ttkPire: +pire.toFixed(2) };
}
```

## Erreurs fréquentes
- Ennemis « sacs à PV » : plus de vie au lieu de comportements nouveaux.
- Dégâts aléatoires très variables → le joueur ne comprend pas ses échecs.
- Équilibrer à l'instinct sans tableur ni simulation.
- Changer 5 valeurs en même temps → on ne sait plus ce qui a marché.
- Une option dominante non détectée parce qu'on ne mesure pas l'usage réel.
