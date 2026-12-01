---
name: animation-interface
description: Use when il faut animer une interface d'app, de site ou de menu de jeu — transitions d'écran, apparition de listes, boutons, micro-interactions, chargement, toasts, modales, glisser-déposer, gestes, défilement, compteurs, onboarding animé, Lottie, CSS transitions/animations, Web Animations API, Framer Motion, Jetpack Compose, SwiftUI, Flutter — ou quand une interface paraît figée, brusque, lente, saccadée, ou au contraire surchargée d'animations.
---

# Animation d'interface — fluide, utile, rapide

## Principe
Une animation d'interface sert à **expliquer** (d'où vient, où va un élément), **confirmer** (l'action a marché) ou **guider** (où regarder). Elle doit être **courte**, **interruptible** et **à 60 i/s**. Si elle ne sert aucun des trois, la supprimer.

## Durées et courbes
| Cas | Durée | Courbe |
|---|---|---|
| Retour de toucher (pressé, survol) | 80‑120 ms | ease‑out |
| Petit élément (bouton, case, icône) | 150‑200 ms | ease‑out |
| Apparition (entrée) | 200‑300 ms | décélération `cubic-bezier(0, 0, 0.2, 1)` |
| Disparition (sortie) | 150‑200 ms (plus court que l'entrée) | accélération `cubic-bezier(0.4, 0, 1, 1)` |
| Déplacement à l'écran | 250‑350 ms | standard `cubic-bezier(0.2, 0, 0, 1)` |
| Transition d'écran plein | 300‑450 ms | standard / emphasized |
| Grand écran / bureau | −20 à −30 % | — |
| Interaction au doigt (glisser, tirer) | suit le doigt 1:1, puis ressort | ressort (amortissement ~0,8) |
Jamais linéaire sauf rotation continue (chargement) et défilement de progression.

## Recettes
- **Liste qui apparaît** : décalage échelonné 20‑40 ms par élément, max ~8 éléments animés (les suivants apparaissent avec le dernier), translation 8‑16 px + fondu.
- **Transition parent → détail** : élément partagé (shared element / View Transitions API / `matchedGeometryEffect`) qui grandit vers l'écran de détail.
- **Modale / feuille** : fond qui s'assombrit (fondu 200 ms) + feuille qui monte du bas ; fermeture par glissement vers le bas avec vitesse de lancer.
- **Toast / snackbar** : monte de 16 px + fondu, reste 4‑6 s (plus si action « Annuler »), part en fondu.
- **Bouton** : pressé échelle 0,96 ; chargement = le libellé devient spinner sans changer la largeur ; succès = coche dessinée (stroke‑dashoffset).
- **Erreur de champ** : secousse horizontale (3 oscillations, 6 px, 300 ms) + couleur + message.
- **Chargement** : squelette avec reflet qui passe (1,2‑1,5 s) plutôt que spinner seul ; indicateur seulement si > 300 ms (éviter le clignotement).
- **Compteur / chiffre** : défilement vers la nouvelle valeur 400‑800 ms ease‑out.
- **Tirer pour rafraîchir, balayer pour supprimer** : suit le doigt, seuil visuel, ressort, annulation possible.
- **Onglets** : indicateur qui glisse entre les onglets ; contenu en fondu croisé ou glissement selon la direction.

## Technique
- N'animer que **`transform` et `opacity`** (composités GPU) ; jamais `width/height/top/left/margin` (re‑layout).
- Web : CSS transitions pour l'état simple ; Web Animations API / Motion (ex‑Framer Motion) pour le complexe ; View Transitions API pour les changements d'écran ; `will-change` seulement pendant l'animation.
- Android : Compose `animate*AsState`, `AnimatedVisibility`, `updateTransition`, `spring()` ; transitions Material motion (container transform, shared axis, fade through).
- iOS : SwiftUI `withAnimation(.spring(response: 0.35, dampingFraction: 0.85))`, `matchedGeometryEffect`.
- Flutter : `AnimatedContainer`, `Hero`, `AnimationController` + `CurvedAnimation`.
- Animations illustrées : Lottie/Rive (légères, vectorielles).
- **Interruptible** : une nouvelle action reprend depuis l'état courant (ressorts), pas de file d'attente d'animations.
- **Accessibilité** : respecter `prefers-reduced-motion` / « Réduire les animations » : remplacer déplacements et zooms par des fondus courts, couper parallaxe et défilements automatiques.

```css
/* Base réutilisable */
:root { --ease-out: cubic-bezier(0,0,.2,1); --ease-std: cubic-bezier(.2,0,0,1); --t-court: 150ms; --t-moyen: 250ms; }
.carte { transition: transform var(--t-moyen) var(--ease-std), opacity var(--t-moyen) var(--ease-out); }
.carte:active { transform: scale(.97); }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
}
```

## Vérifier
Enregistrer une vidéo/série de captures ; DevTools « Performance » ou « Rendering → Paint flashing » : aucune image > 16 ms, pas de re‑layout pendant l'animation ; tester avec « Réduire les animations » activé ; tester en interrompant chaque animation.

## Erreurs fréquentes
- Animations trop longues (> 500 ms) qui ralentissent l'usage quotidien.
- Tout animer en même temps → aucune hiérarchie.
- Spinner qui clignote 100 ms sur une réponse rapide.
- Animer `height: auto` par la mise en page → saccades ; utiliser `transform`/FLIP.
- Oublier `prefers-reduced-motion`.
