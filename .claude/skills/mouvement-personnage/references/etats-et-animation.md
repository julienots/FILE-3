# États de locomotion, animation, caméra

## 1. Machine à états
```
Repos ⇄ Marche ⇄ Course ⇄ Sprint
  ↓ (saut / plus de sol)        ↑ (atterrissage)
Saut(montée) → Apex → Chute → Atterrissage(léger | lourd | roulade)
Accroupi ⇄ Glissade (depuis Course)   Dash (durée fixe, cooldown)
Escalade / Rebord (accroche) / Nage / Vol / Véhicule : états séparés avec leurs propres règles
```
Règles : chaque état a `entrer()`, `maj(dt)`, `sortir()`, et la liste des transitions autorisées. Une seule source de vérité (pas de booléens contradictoires `auSol && enSaut`). Garder `tempsDansEtat` pour minuter (coyote, dash, atterrissage).

## 2. Paramètres par état (exemples)
| État | Vitesse | Contrôle | Particularité |
|---|---|---|---|
| Accroupi | ×0,5 | 100 % | capsule réduite ; ne se relever que si place au‑dessus (raycast) |
| Glissade | élan initial ×1,2 puis frottement | 30 % | durée 0,6‑1 s, plus longue en pente |
| Dash | 15‑25 m/s pendant 0,12‑0,2 s | 0 % | gravité coupée, invulnérabilité optionnelle, cooldown 0,5‑1 s |
| Double saut | v0 ×0,8 | 100 % | réinitialise vy, effet visuel distinct |
| Saut mural | impulsion opposée au mur + haut | réduit 0,2 s | évite de remonter le même mur |
| Nage | 2‑3 m/s | 100 % 3D | flottabilité, traînée forte |
| Atterrissage lourd | ×0,3 pendant 0,2 s | — | si vy < -12 m/s : secousse, son lourd |

## 3. Animation
- **Blend tree 1D** sur la vitesse réelle horizontale : repos (0) → marche (≈ vMarche) → course (≈ vCourse). Ajuster la vitesse de lecture = vitesseRéelle / vitesseDeL'anim pour supprimer le patinage.
- **Blend 2D** (avant/côté) pour le strafe en 3e personne visée.
- Transitions 0,1‑0,2 s ; anticipation au saut (accroupissement 2‑4 images si arcade, ou saut instantané + anim compressée pour la réactivité).
- **Inclinaison** du corps dans les virages (∝ vitesse angulaire × vitesse) et vers l'avant à l'accélération.
- **IK des pieds** sur terrain irrégulier ; **regard** vers la direction/cible.
- Rotation du perso vers la direction de déplacement : `slerp` avec vitesse angulaire max (540‑720°/s), demi‑tour avec anim dédiée si réaliste.
- 1re personne : **head bob** léger (amplitude 2‑4 cm, fréquence liée aux pas, désactivable), balancement de l'arme, recul à l'atterrissage (caméra descend 3‑8 cm puis revient en ressort).
- Événements d'animation → sons de pas (alterner gauche/droite, variantes selon surface, pitch ±8 %), poussière.

## 4. Caméra liée au mouvement
- 3e personne : ressort (`1 - exp(-k*dt)`, k ≈ 8‑12) sur la position, plus rapide en rotation ; anticipation vers l'avant (look‑ahead ∝ vitesse) ; collision par sphere‑cast ; recadrage auto derrière le perso après 1‑2 s sans entrée.
- FOV +5‑10° au sprint (transition 0,3 s), revient au repos ; léger tremblement à l'atterrissage lourd.
- 2D : dead‑zone horizontale, look‑ahead dans le sens de la course, vertical verrouillé sur la dernière plateforme touchée (pas de suivi des sauts).
- Option « mouvement réduit » : supprime head bob, FOV dynamique, secousses.

## 5. Véhicules (aperçu)
Voiture arcade : vitesse longitudinale + adhérence latérale (réduire la vitesse latérale de 85‑95 % par seconde), direction réduite à haute vitesse, dérapage = baisse d'adhérence latérale, caméra en retard. Physique réaliste : `RaycastVehicle` (cannon‑es) avec suspensions, glissement des pneus.
