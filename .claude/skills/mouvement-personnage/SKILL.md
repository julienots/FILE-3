---
name: mouvement-personnage
description: Use when il faut créer, régler ou corriger le déplacement d'un personnage, joueur, créature ou véhicule — avancer, marcher, courir, sprinter, sauter, double saut, accroupir, glisser, dash, escalader, nager, voler, pentes, escaliers, plateformes mobiles, joystick tactile, contrôleur 1re/3e personne ou 2D — ou quand le mouvement est raide, glissant, flottant, lourd, saccadé, imprécis, quand le perso traverse les murs, reste coincé, rebondit ou tremble.
---

# Mouvement de personnage — ressenti pro

## Principe
Un bon mouvement = **réponse immédiate + inertie lisible + aides invisibles**. Le joueur doit sentir qu'il contrôle un corps qui a du poids, sans jamais se battre contre la physique. On règle par **chiffres** (vitesses, accélérations, temps), pas au hasard.

## Méthode
1. **Choisir le type de contrôleur** (tableau ci‑dessous).
2. **Fixer les métriques** : taille du perso, vitesses, hauteur/longueur de saut → elles dimensionnent tout le niveau.
3. **Implémenter la machine à états** de locomotion → `references/etats-et-animation.md`.
4. **Coder le déplacement au sol** avec accélération/décélération séparées (exemple ci‑dessous).
5. **Saut** défini par hauteur et temps (pas par force brute) → formules ci‑dessous.
6. **Aides** : coyote time, buffer, saut variable, aimantation au sol, marches.
7. **Animation & caméra** couplées à la vitesse → `references/etats-et-animation.md`.
8. **Juice** du mouvement (poussière, son de pas, léger FOV au sprint) → skill `effets-visuels`.
9. **Tester** : courbe vitesse/temps, cas limites (pentes, murs, plafonds, plateformes mobiles, coins) → `references/cas-limites.md`.

## Choisir le contrôleur
| Type | Quand | Avantages / pièges |
|---|---|---|
| Cinématique (on calcule la position, collisions par raycast/sweep) | Plateformer précis, FPS nerveux | Contrôle total ; il faut gérer soi‑même pentes/marches |
| Physique (corps rigide, on pilote la vitesse) | Monde physique riche (poussée d'objets) | Interactions gratuites ; risques de glisse, rebonds, tremblements → rotation fixe, friction 0 au contact + friction gérée en code |
| Root motion (l'anim pilote le déplacement) | Jeux réalistes 3e personne | Pieds parfaits ; moins réactif |
| 2D tuile/AABB | Plateformer 2D | Simple et précis ; résoudre X puis Y séparément |

## Valeurs de départ (humain ~1,8 m, en m/s)
| Paramètre | Réaliste | Arcade/nerveux |
|---|---|---|
| Marche | 1,4‑2 | 3‑4 |
| Course | 3,5‑5 | 6‑8 |
| Sprint | 6‑7 | 9‑12 |
| Temps pour atteindre la vitesse max | 0,25‑0,4 s | 0,05‑0,15 s |
| Temps d'arrêt | 0,15‑0,3 s | 0,05‑0,1 s |
| Contrôle en l'air | 30‑50 % | 70‑100 % |
| Hauteur de saut | 0,5‑1 m | 1,5‑3 m |
| Temps de montée du saut | 0,35‑0,45 s | 0,25‑0,35 s |
| Gravité en descente | ×1,5‑2 | ×2‑3 (saut moins flottant) |
| Coyote time / buffer de saut | 0,1 s / 0,1 s | 0,12 s / 0,15 s |
| Pente max marchable | 45° | 50° |
| Hauteur de marche franchie | 0,3 m | 0,4 m |

## Formules de saut (régler la sensation, pas la force)
```
g  = 2 * hauteur / tMontee²          // gravité de montée
v0 = 2 * hauteur / tMontee           // vitesse initiale du saut
gDescente = g * multiplicateurChute  // 1.5–3 : chute plus rapide = moins flottant
sautCoupé : si bouton relâché pendant la montée → vy *= 0.5 (saut variable)
```

## Exemple (three.js / cannon‑es, corps physique à rotation fixe)
```js
// À appeler en pas fixe (dt = 1/60). entree.x/z ∈ [-1,1] (joystick), relatif à la caméra.
const ACCEL_SOL = 60, DECEL_SOL = 80, ACCEL_AIR = 20;
function deplacer(corps, entree, yaw, auSol, sprint, dt) {
  // 1) direction voulue dans le repère monde (caméra)
  const s = Math.sin(yaw), c = Math.cos(yaw);
  let dx = entree.x * c + entree.z * s, dz = entree.z * c - entree.x * s;
  const len = Math.hypot(dx, dz);
  const mag = Math.min(1, len);                           // joystick analogique : vitesse ∝ inclinaison
  if (len > 0) { dx /= len; dz /= len; }                  // direction unitaire (pas plus vite en diagonale)
  const vMax = (sprint ? COURSE : MARCHE) * mag;
  // 2) vitesse cible et accélération séparée : démarrer ≠ freiner ≠ tourner
  const cibleX = dx * vMax, cibleZ = dz * vMax;
  const v = corps.velocity;
  const freine = mag < 0.1 || (v.x * cibleX + v.z * cibleZ) < 0;   // demi-tour = freinage fort
  const a = !auSol ? ACCEL_AIR : (freine ? DECEL_SOL : ACCEL_SOL);
  v.x = versCible(v.x, cibleX, a * dt);
  v.z = versCible(v.z, cibleZ, a * dt);
}
const versCible = (x, cible, pas) => x < cible ? Math.min(x + pas, cible) : Math.max(x - pas, cible);
```
Pourquoi : `versCible` donne une accélération constante prévisible (le joueur « apprend » son perso) au lieu d'un lerp dont la sensation dépend du framerate.

## Aides invisibles (toujours)
- **Coyote time** : saut autorisé quelques ms après avoir quitté le bord.
- **Buffer de saut** : appui juste avant l'atterrissage mémorisé.
- **Saut variable** : relâcher coupe la montée.
- **Aimantation au sol** : en descente de pente/marche, raycast court vers le bas et recoller (pas de micro‑sauts).
- **Correction de coin** : si la tête touche un bord de plafond de quelques cm, décaler latéralement.
- **Vitesse relative** sur plateforme mobile : ajouter la vitesse de la plateforme.
- **Joystick** : zone morte 0,1‑0,2, courbe de réponse (puissance 1,5‑2) pour la précision, sprint en poussant au bord.

## Erreurs fréquentes
- Déplacement dans `requestAnimationFrame` avec dt variable → vitesse dépend des fps. Utiliser un pas fixe.
- Friction physique du perso > 0 → colle aux murs ; mettre friction 0 sur le perso et freiner en code.
- Rotation libre du corps → il tombe ; `fixedRotation: true`.
- Lerp de vitesse `v = lerp(v, cible, 0.1)` → dépend du framerate ; utiliser `1 - exp(-k*dt)` ou accélération constante.
- Gravité unique → saut flottant ; gravité plus forte en descente.
- Animation non liée à la vitesse réelle → patinage des pieds.
