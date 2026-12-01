---
name: audit-app-jeu
description: Use when il faut analyser, auditer, évaluer, noter ou comparer une app ou un jeu existant sur tous les points (« analyse tout », « qu'est-ce qui manque », « est-ce prêt à publier », « compare à un vrai jeu/app », rapport qualité, RAPPORT-QUALITE.md, revue avant sortie), ou après avoir fini une fonctionnalité importante d'une app ou d'un jeu.
---

# Audit app / jeu — analyse sur tous les points

## Principe
Un audit = **preuve par domaine**, pas impression. Chaque ligne a un état prouvé par un test, une mesure ou une lecture de code citée (`fichier:ligne`). Ce qui n'a pas pu être vérifié est écrit « À vérifier », jamais « OK ».

## Méthode
1. **Inventaire** (sans tout lire) : `git ls-files`, `wc -l`, README, manifeste/package, point d'entrée. Identifier type (jeu/app), plateforme, techno.
2. **Choisir la grille** : jeu → 24 domaines de `jeu-complet` ; app → 25 domaines de `app-complete` ; hybride → les deux, sans doublons. Marquer « N/A » avec raison ce qui ne s'applique pas (ex. pas de multijoueur).
3. **Collecter des preuves par domaine** avec la méthode la moins chère d'abord : grep ciblé → lecture d'extraits → exécution (build, tests, Playwright, Lighthouse) → mesures. Voir `references/grille-preuves.md` pour quoi chercher par domaine.
4. **Noter** chaque domaine 0‑3 :
   - 0 absent · 1 présent mais cassé/incomplet · 2 minimum publiable atteint · 3 niveau pro.
5. **Prioriser** les manques : P0 bloquant publication/crash/perte de données/sécurité · P1 nuit fortement à l'expérience · P2 amélioration · P3 bonus.
6. **Écrire le rapport** au format ci‑dessous (fichier `RAPPORT-QUALITE.md` ou demandé), puis résumer en 5 lignes à l'utilisateur.

## Format du rapport (obligatoire)
```markdown
# Rapport qualité — <Nom> v<version> (<date>)
Type : jeu|app · Plateformes : … · Techno : … · Méthode : <tests faits, environnement, ce qui n'a PAS été testé>

## Score : <somme>/<max> (<pourcentage>) — Verdict : Prêt | Presque prêt (P0=0, P1>0) | Pas prêt (P0>0)

| # | Domaine | Note 0‑3 | Preuve (test / mesure / fichier:ligne) | Manque |
|---|---|---|---|---|

## Actions priorisées
| Priorité | Action | Domaine | Effort (S/M/L) |
|---|---|---|---|

## À vérifier sur vrai appareil / par un humain
1. …
```

## Règles
- Toujours citer la preuve ; sans preuve → note ≤ 1 ou « À vérifier ».
- Comparer au **niveau réel du marché** (jeux/apps publiés du même genre), pas à « pour un prototype c'est bien ».
- Ne pas corriger pendant l'audit sauf demande ; lister.
- Garder le rapport précédent : mettre à jour les lignes, noter l'évolution du score.

## Erreurs fréquentes
- Lire tout le code au lieu de greper par domaine (gaspillage de tokens).
- Mettre « OK » sur ce qui n'a été testé qu'en navigateur sans écran alors que ça dépend d'un vrai appareil.
- Oublier les domaines « invisibles » : légal, confidentialité, accessibilité, sauvegarde corrompue, interruptions.
