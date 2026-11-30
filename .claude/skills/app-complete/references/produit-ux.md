# Produit, UX, UI, design system

## 1. Produit
- **Problème** : qui souffre de quoi, aujourd'hui comment il fait.
- **Persona(s)** : 1‑3, contexte d'usage (en mobilité ? une main ? pressé ?).
- **Job to be done** : « Quand [situation], je veux [motivation], pour [résultat]. »
- **Proposition de valeur** en 1 phrase ; **métrique nord** (ex. tâches terminées/semaine).
- **MVP** : la plus petite version qui résout la tâche principale ; liste « plus tard » explicite.
- **Concurrence** : 3 alternatives, ce qu'elles font mal.
- **Modèle économique** : gratuit, freemium, abonnement, achat unique, B2B.

## 2. Parcours (user flows)
- Dessiner : premier lancement → onboarding → tâche principale → retour quotidien → paramètres → déconnexion/suppression.
- Tâche principale accessible depuis l'accueil en 1 geste.
- Onboarding : ≤ 3 écrans, passable, valeur montrée avant inscription (mode invité si possible), permissions demandées dans le contexte.
- Réengagement : notification utile, widget, raccourcis, e‑mail (opt‑in).

## 3. Navigation
- Mobile : barre d'onglets (3‑5) ou tiroir ; hiérarchie ≤ 3 niveaux ; bouton/geste retour cohérent ; préserver l'état (scroll, saisie) au retour.
- Web : URL par écran (partageable, rafraîchissable), historique navigateur, 404 utile.
- Liens profonds (App Links / Universal Links) vers chaque contenu.
- Recherche si > ~20 éléments ; filtres et tri.

## 4. Les états de chaque écran (obligatoires)
| État | Contenu attendu |
|---|---|
| Premier usage / vide | Illustration + explication + bouton d'action |
| Chargement | Squelette ou indicateur ; > 1 s → progression ; annulable si long |
| Partiel | Contenu disponible affiché, reste en chargement |
| Erreur | Message humain (quoi + quoi faire), bouton Réessayer, pas de code brut |
| Hors‑ligne | Bandeau, données en cache, actions mises en file |
| Succès | Confirmation (toast/snackbar), annulation possible (« Annuler ») |
| Permission refusée | Explication + lien vers réglages |
| Trop de données | Pagination/virtualisation |

## 5. Formulaires
Libellés visibles (pas que placeholder), type de clavier (`inputmode`, `type=email/tel`), `autocomplete`, validation à la sortie du champ, erreurs à côté du champ, bouton désactivé seulement avec raison visible, sauvegarde de brouillon, confirmation avant abandon, pas de double soumission.

## 6. UI & design system
- **Tokens** : couleurs (primaire, surface, texte, succès/alerte/erreur, sémantiques), espacement (échelle 4/8 px), rayons, ombres, typographie (échelle 12‑32), durées d'animation.
- **Thèmes** clair/sombre (suivre le système), contraste vérifié dans les deux.
- **Composants** : bouton (primaire/secondaire/texte/danger, états : normal, survol, pressé, focus, désactivé, chargement), champ, liste, carte, dialogue, toast, onglets, barre d'app, sélecteurs, indicateurs.
- Suivre les conventions plateforme : Material 3 (Android), Human Interface Guidelines (iOS).
- Micro‑interactions : retour au toucher, transitions 150‑300 ms, respect de `prefers-reduced-motion`.
- Icônes cohérentes (une famille), illustrations au même style.
- Microcopy : verbes d'action sur les boutons, ton cohérent, pas de jargon.

## 7. Responsive & adaptatif
Points de rupture (téléphone < 600, tablette 600‑1024, bureau > 1024) ; mise en page 2 panneaux sur grand écran ; paysage ; écrans pliables ; zones sûres ; taille de police système respectée (jusqu'à 200 %).

## 8. Recherche utilisateur
Entretiens (5 suffisent pour 80 % des problèmes), test d'utilisabilité sur tâches, analytics du funnel, retours in‑app ; itérer.
