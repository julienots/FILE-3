---
name: generation-procedurale
description: Use when il faut générer automatiquement du contenu — niveaux, donjons, cartes, terrains, grottes, villes, planètes, végétation, objets, butin, armes, noms, quêtes, textures, mélodies — avec bruit de Perlin/simplex, Wave Function Collapse, automates cellulaires, BSP, graines (seed), rogue-like, monde infini, rejouabilité, ou quand le contenu généré est répétitif, injouable, incohérent ou impossible à reproduire.
---

# Génération procédurale — variété contrôlée et toujours jouable

## Principe
La procédure doit produire du contenu **varié, cohérent et garanti jouable**. Le hasard pur donne du bruit ; la bonne génération = **règles de design + hasard + validation**. Tout doit être **reproductible par une graine**.

## Règles d'or
1. **Graine déterministe** : un générateur pseudo‑aléatoire à graine (jamais `Math.random()` dans la génération) → même graine = même monde (partage, débogage, défis quotidiens).
2. **Du gros au détail** : macro (structure, chemin critique) → méso (salles, biomes) → micro (décor, objets).
3. **Valider puis corriger ou régénérer** : connexité (tout accessible), chemin début→fin, difficulté dans la plage, ressources suffisantes. Rejeter les mauvais tirages (max N essais, puis repli sur un contenu fait main).
4. **Mélanger fait main et procédural** : salles/pièces conçues à la main assemblées procéduralement > tout généré.
5. **Contraindre le hasard** : distributions (pas uniforme), quotas (au moins 1 coffre par étage), anti‑répétition (pas 3 fois le même type d'affilée).

## Techniques par besoin
| Besoin | Technique |
|---|---|
| Terrain, relief, biomes | Bruit simplex/Perlin en octaves (fBm) ; biome = f(altitude, humidité, température) ; érosion simple |
| Grottes organiques | Automate cellulaire (45 % plein, 4‑5 itérations, règle 4‑5) puis garder la plus grande région connexe |
| Donjons à salles | BSP (découpe récursive) ou placement de salles + triangulation de Delaunay + arbre couvrant minimal + quelques arêtes en plus (boucles) |
| Niveaux à tuiles cohérents | Wave Function Collapse (règles d'adjacence apprises d'un exemple) |
| Structure de progression | Graphe de missions (clé → porte, chemin critique + branches optionnelles) puis spatialisation |
| Villes, routes | L‑systems, champs de tenseurs, lotissement de parcelles |
| Végétation | Poisson disk sampling (répartition naturelle), densité par bruit |
| Butin / objets | Tables pondérées + affixes (préfixe/suffixe) + rareté + budget de puissance par niveau |
| Noms | Chaînes de Markov sur syllabes, ou listes combinées |
| Monde infini | Découpage en chunks générés à la demande depuis `hash(graine, x, z)`, déchargés hors de portée |

## Exemple : générateur à graine + table pondérée (JS)
```js
// mulberry32 : rapide, 32 bits, suffisant pour du jeu (pas pour la crypto).
function rng(graine) {
  let a = graine >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const graineDe = (texte) => [...texte].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
function tirerPondere(alea, table) {            // table = [{v:'commun', p:70}, {v:'rare', p:25}, {v:'épique', p:5}]
  const total = table.reduce((s, e) => s + e.p, 0);
  let r = alea() * total;
  for (const e of table) if ((r -= e.p) < 0) return e.v;
  return table[table.length - 1].v;
}
// Même graine (« défi du 30/11 ») → même séquence pour tous les joueurs.
const alea = rng(graineDe('2026-11-30'));
```

## Qualité perçue
- **Points de repère** : éléments uniques et mémorables placés exprès (le joueur doit pouvoir dire « la salle avec la statue »).
- **Rythme** : alterner salles de combat, de repos, de trésor, d'énigme ; difficulté qui monte avec la profondeur.
- **Lisibilité** : biomes visuellement distincts, transitions douces.
- Mesurer sur 1000 graines : taux d'échec de validation, durée moyenne, distribution de difficulté ; regarder 20 résultats à l'œil.

## Erreurs fréquentes
- `Math.random()` dans la génération → bug impossible à reproduire.
- 10 000 salles toutes « différentes » mais toutes pareilles (bruit sans structure).
- Aucune validation → niveau sans sortie.
- Générer tout le monde au chargement → écran noir de 20 s ; générer par chunks / en tâche de fond.
