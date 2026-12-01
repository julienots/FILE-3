---
name: jeu-complet
description: Use when concevoir, construire, améliorer ou finir un jeu vidéo (mobile, web, PC, console, 2D/3D, solo/multi) et qu'il doit avoir tous les aspects d'un vrai jeu commercial — boucle de jeu, game feel, level design, progression, économie, UI/HUD, audio, direction artistique, sauvegarde, performance, accessibilité, localisation, monétisation, analytics, QA, publication store, live ops. Aussi quand un jeu « fait amateur », « manque de quelque chose », est plat, injouable, ennuyeux ou pas prêt à publier.
---

# Jeu complet — tous les aspects d'un vrai jeu

## Principe
Un vrai jeu = **une boucle de jeu qui fait plaisir en 30 s** + **une raison de revenir** + **zéro friction** (chargement, contrôles, bugs, menus). Chaque domaine ci‑dessous a un « minimum publiable » (MP) et un « niveau pro » (PRO). Ne jamais livrer sous le MP d'un domaine applicable.

## Méthode (dans l'ordre)
1. **Cadrer** : fiche concept 1 page (pitch 1 phrase, public, plateforme, session type, 3 piliers, références de *mécaniques* — jamais copier un jeu existant : nom, persos, art, niveaux). → `references/conception.md`
2. **Prototyper la boucle cœur** en gris (cubes) jusqu'à ce qu'elle soit amusante *sans* graphismes. Tester à la main.
3. **Game feel** avant contenu : contrôles, caméra, juice. → `references/ressenti-et-niveaux.md`
4. **Méta-boucle** : progression, économie, difficulté, récompenses. → `references/conception.md`
5. **Contenu** : niveaux, ennemis, énigmes, narration. → `references/ressenti-et-niveaux.md`
6. **Présentation** : DA, UI/HUD, audio, FTUE/tutoriel. → `references/presentation.md`
7. **Technique** : architecture, perf, sauvegarde, plateforme, réseau. → `references/technique.md`
8. **Lancement** : accessibilité, localisation, monétisation, analytics, QA, store, live ops, légal. → `references/lancement.md`
9. **Auditer** avec le skill `audit-app-jeu` et écrire/mettre à jour `RAPPORT-QUALITE.md`.

Charger seulement la référence de l'étape en cours (économie de contexte).

## Carte des domaines (checklist courte)
| # | Domaine | Minimum publiable |
|---|---|---|
| 1 | Concept & piliers | Pitch 1 phrase, 3 piliers, public cible écrit |
| 2 | Boucle cœur | Action→feedback→récompense < 30 s, amusante en gris |
| 3 | Méta-boucle | Progression visible, objectif court/moyen/long terme |
| 4 | Contrôles | Réponse < 100 ms, cibles tactiles ≥ 48 px, remappage (PC), manette si console |
| 5 | Caméra | Jamais bloquée dans un mur, jamais de perte du joueur |
| 6 | Game feel | Feedback visuel + sonore + (haptique) sur chaque action |
| 7 | Level design | Courbe d'apprentissage : introduire → tester → combiner → maîtriser |
| 8 | Difficulté | Pas d'impasse, récupération après échec < 10 s, options d'aide |
| 9 | Économie | Sources/puits équilibrés, tableur de simulation |
| 10 | FTUE | Jouer dans les 10 s, apprendre en faisant, pas de mur de texte |
| 11 | UI/HUD | Lisible à 1 bras, états vides/chargement/erreur, pause partout |
| 12 | DA | Palette 4‑6 couleurs, silhouette lisible, style cohérent |
| 13 | Audio | Musique + SFX + volumes séparés + coupure arrière-plan |
| 14 | Narration | Le joueur comprend pourquoi il joue (même 3 lignes) |
| 15 | Sauvegarde | Auto, versionnée, résiste à corruption et kill brutal |
| 16 | Performance | 60 i/s cible (30 plancher) sur appareil bas de gamme, pas de chauffe |
| 17 | Stabilité | 0 crash, gestion pause/appel/rotation/retour Android |
| 18 | Accessibilité | Sous‑titres, daltonisme, taille texte, mouvement réduit |
| 19 | Localisation | Textes externalisés, FR + EN minimum si public large |
| 20 | Monétisation | Éthique, claire, aucun pay‑to‑win caché, conforme stores |
| 21 | Analytics | Événements funnel + rétention J1/J7, consentement RGPD |
| 22 | QA | Plan de test, scripts auto, test sur vrais appareils |
| 23 | Publication | Icônes, captures, fiche store, classification âge, confidentialité |
| 24 | Live ops | Plan de mises à jour, retours joueurs, correctifs rapides |

## Erreurs fréquentes
- Faire les graphismes avant que la boucle soit amusante.
- Tutoriel en texte au lieu de niveau‑tutoriel.
- Aucune « fin de session » satisfaisante (le joueur quitte frustré).
- Difficulté réglée par le développeur (trop dur) : faire tester par des débutants.
- Oublier les interruptions mobiles (appel, arrière-plan, rotation).
- Déclarer « fini » sans test sur vrai appareil : marquer « à vérifier ».
- Copier un jeu existant : s'inspirer de *mécaniques/genres* uniquement.

## Pour ce dépôt
Le jeu `jeu/` (Hors Boucle, three.js + cannon-es, PWA + APK) a déjà un `RAPPORT-QUALITE.md` en 10 lignes : le compléter avec les 24 domaines ci‑dessus.
