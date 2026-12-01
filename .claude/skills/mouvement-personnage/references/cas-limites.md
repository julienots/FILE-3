# Cas limites et diagnostics du mouvement

## Symptôme → cause → correction
| Symptôme | Cause probable | Correction |
|---|---|---|
| Glisse comme sur la glace | décélération trop faible / friction gérée par la physique | DECEL_SOL élevé, freinage en code |
| Lourd, lent à répondre | accélération trop faible, anim d'anticipation longue | temps pour vMax < 0,15 s (arcade) |
| Saut flottant | gravité unique faible | gravité ×2 en descente, temps de montée court |
| Traverse les murs à grande vitesse | tunnelling | pas fixe plus petit, CCD, sweep/raycast avant déplacement, vitesse max |
| Colle aux murs en l'air | friction perso‑mur | friction 0 sur le matériau du perso |
| Tremble au repos | ressort de collision / sommeil physique | rotation fixe, seuil de vitesse → 0, `allowSleep:false` pour le joueur seul |
| Petits sauts en descendant une pente/marche | perd le contact | aimantation au sol (raycast 0,3 m) |
| Bloqué par une marche de 10 cm | pas de step‑up | forme en capsule/sphères en bas + test de marche |
| Monte des pentes trop raides | pas de limite d'angle | comparer la normale du sol à `cos(penteMax)`, glisser sinon |
| Rebondit à l'atterrissage | restitution > 0 | restitution 0 sur le perso |
| Vitesse change avec les fps | dt variable / lerp | pas fixe + accumulateur ; `1-exp(-k*dt)` |
| Va plus vite en diagonale | entrée non normalisée | clamp la longueur de l'entrée à 1 |
| Saut non détecté parfois | test au sol au mauvais moment | raycast au sol dans le pas physique, coyote + buffer |
| Glisse en arrière sur plateforme mobile | pas d'héritage de vitesse | ajouter la vitesse (et rotation) de la plateforme |
| Coincé sous un plafond en se relevant | pas de test d'espace | raycast/shape‑cast vers le haut avant de quitter Accroupi |
| Caméra traverse les murs | pas de collision caméra | sphere‑cast perso→caméra, rapprocher |

## Banc de test (à automatiser si possible)
1. Courbe vitesse/temps : départ, arrêt, demi‑tour → enregistrer `|v|` chaque pas, vérifier les temps cibles.
2. Hauteur et distance de saut réelles = métriques prévues (± 5 %).
3. Pentes 10°, 30°, 45°, 50° ; marches 0,1/0,3/0,5 m ; escalier.
4. Mur à 90° et en biais, coins intérieurs/extérieurs, plafond bas.
5. Plateforme mobile horizontale, verticale, rotative.
6. Chute de 2, 10, 30 m (atterrissage lourd, pas de traversée du sol).
7. 30 i/s vs 60 i/s vs 144 i/s : même sensation.
8. Tactile : joystick à 10 %, 50 %, 100 % ; changement de doigt ; deux doigts.
9. Pousser des objets, se faire pousser, être écrasé entre deux objets (anti‑coincement → respawn).
