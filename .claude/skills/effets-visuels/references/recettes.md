# Recettes d'effets (paramètres de départ)

Format : couches · durée · paramètres clés · son associé.

| Effet | Couches | Durée | Paramètres clés | Son |
|---|---|---|---|---|
| Poussière de pas | 3‑6 petites bouffées grises, alpha | 0,4 s | vitesse latérale 0,3‑0,8 m/s, montée lente, taille ×1,5 → fondu ; seulement en course | pas selon surface |
| Atterrissage | anneau de poussière + 8‑15 bouffées + secousse légère si lourd | 0,5 s | rayon ∝ vitesse de chute | thud grave |
| Impact (coup) | flash blanc 2 images + 6‑12 étincelles + hit‑stop 50 ms + recul de la cible | 0,3 s | étincelles 6‑12 m/s, gravité, traînée courte | claquement + basse |
| Explosion | anticipation (lueur) → flash → boule de feu (sprites animés) → débris → fumée → onde de choc (anneau qui s'étend) → braises ; secousse forte ; lumière ponctuelle qui décroît | 1,5‑3 s | fumée s'élève et grossit ×3, couleur feu jaune→rouge→gris | boom + queue grave + débris |
| Étincelles | traits étirés dans la direction de la vitesse | 0,2‑0,6 s | additif, couleur jaune‑blanc, gravité, rebond sol optionnel | crépitement |
| Fumée | sprites doux, rotation lente, alpha | 2‑5 s | montée 0,5‑1 m/s, croissance ×2‑4, teinte selon lumière | souffle |
| Feu | sprites additifs qui montent et rétrécissent + braises + lumière vacillante (bruit) | boucle | jaune cœur, orange, rouge bords ; distorsion de chaleur optionnelle | crépitement en boucle |
| Traînée de vitesse | ruban (trail) derrière le perso/arme, ou lignes de vitesse écran | tant que vitesse > seuil | largeur décroissante, alpha décroissant | whoosh |
| Dash | images rémanentes (3‑5 copies semi‑transparentes) + lignes de vitesse + FOV | 0,2 s | copies espacées 30 ms, fondu 0,15 s | whoosh court |
| Pouvoir/magie | charge (particules aspirées vers la main) → lancement (cœur blanc + couleur) → traînée → impact coloré | variable | une couleur signature par pouvoir | montée tonale + impact |
| Téléportation / dissolution | shader de dissolution (bruit + bord lumineux) + particules qui s'envolent | 0,5‑0,8 s | bord 0,05 en émissif | shimmer |
| Ramassage | objet grossit puis file vers l'UI + étincelles + compteur qui saute | 0,4 s | courbe vers le HUD, easing in | « ding » montant (pitch qui monte si série) |
| Soin | particules vertes/dorées qui montent + halo | 0,8 s | doux, alpha | carillon |
| Dégât reçu | vignette rouge, flash du perso en blanc 1‑2 images, secousse, chiffre | 0,3 s | vignette décroît en 0,5 s | grognement/impact |
| Glitch | décalage RGB, bandes horizontales décalées, pixellisation brève, bruit | 0,1‑0,4 s | aléatoire par à‑coups, pas en continu | bruit numérique |
| Éclaboussure | gouttes (gravité), anneau à la surface, mousse | 0,6 s | gouttes 2‑5 m/s vers le haut | splash |
| Pluie / neige | particules liées à la caméra (volume autour du joueur) + éclaboussures au sol | boucle | pluie étirée selon vitesse, neige qui ondule (sinus) | ambiance |
| Lumière volumétrique | cônes/plans additifs à bords doux + poussières en suspension | boucle | très faible opacité 0,05‑0,15 | — |
| Sélection / interactif | contour (fresnel ou contour post‑process) + pulsation lente | boucle | pulsation 1‑1,5 Hz | — |

## Juice d'interface (apps et menus)
Bouton pressé : échelle 0,95 + ombre réduite ; succès : coche dessinée + léger rebond ; erreur : secousse horizontale 3 oscillations ; compteur : chiffres qui défilent + petit saut ; récompense : confettis brefs. Voir `animation-interface`.
