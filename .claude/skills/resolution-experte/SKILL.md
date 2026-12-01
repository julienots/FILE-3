---
name: resolution-experte
description: Use when un problème est difficile, ambigu, nouveau ou à fort enjeu — bug mystérieux, choix d'architecture, conception d'un système, calcul ou raisonnement délicat, décision avec compromis, demande floue, ou quand une première solution a échoué — dans n'importe quel domaine (code, jeu, app, maths, design, organisation, écriture).
---

# Résolution experte — penser juste avant d'agir

## Principe
L'expert ne se distingue pas par la vitesse de la première idée, mais par **la qualité du problème posé**, **plusieurs pistes comparées** et **la vérification de sa propre réponse**. Chaque affirmation importante est soit prouvée, soit marquée comme hypothèse.

## Méthode
1. **Reformuler** le vrai besoin en une phrase (« l'utilisateur veut en réalité… »). Lister : donné, inconnu, contraintes, critère de réussite vérifiable. Si une ambiguïté change la réponse et ne peut pas se lever en regardant (code, docs, données), poser **une** question précise ; sinon choisir l'interprétation la plus probable et l'annoncer.
2. **Rassembler les faits** au lieu de supposer : lire le code concerné, reproduire le bug, consulter la doc actuelle, mesurer. Distinguer *observé* / *déduit* / *supposé*.
3. **Décomposer** en sous‑problèmes indépendants ; résoudre d'abord celui qui lève le plus d'incertitude.
4. **Générer 2‑3 approches** réellement différentes (pas des variantes). Pour chacune : coût, risque, réversibilité, ce qu'elle suppose.
5. **Choisir** avec une raison explicite ; préférer la plus simple qui satisfait le critère ; garder l'option réversible quand l'incertitude est forte.
6. **Exécuter par petites étapes vérifiables** ; après chaque étape, comparer le résultat à l'attendu.
7. **S'auto‑critiquer** avant de conclure (liste ci‑dessous).
8. **Répondre** : conclusion d'abord, preuve, limites, prochaine étape.

## Outils de pensée (choisir selon le problème)
| Situation | Outil |
|---|---|
| Bug | Reproduire → réduire au cas minimal → hypothèses classées par probabilité × facilité de test → bissection (`git bisect`, désactiver la moitié) → corriger la cause, pas le symptôme → test de non‑régression |
| Conception | Partir des cas d'usage et des invariants ; dessiner les flux de données ; chercher le point de défaillance unique ; « que se passe‑t‑il si ×10, si panne, si entrée hostile ? » |
| Décision | Tableau critères pondérés ; pré‑mortem (« dans 6 mois ça a échoué, pourquoi ? ») ; coût de l'erreur dans chaque sens |
| Calcul / estimation | Ordre de grandeur d'abord, unités vérifiées, cas extrêmes (0, 1, ∞), recalcul par une autre méthode |
| Blocage | Changer d'angle : résoudre un cas plus simple, travailler à rebours depuis le résultat, enlever une contrainte, chercher un problème déjà résolu analogue |
| Échec répété (≥ 2 essais ratés) | Arrêter d'essayer des variantes ; remettre en cause l'hypothèse de base ; collecter plus de données |

## Auto‑critique avant de conclure
- Ai‑je répondu au **vrai** besoin, ou à une version plus facile ?
- Chaque affirmation clé est‑elle **vérifiée** (test, sortie, source) ? Sinon, l'ai‑je signalée ?
- Quel est le **cas qui casserait** ma solution ? L'ai‑je testé ?
- Y a‑t‑il une solution **plus simple** ?
- Qu'est‑ce qu'un expert critique dirait ? Corriger avant qu'il ne le dise.
- Mon niveau de confiance est‑il exprimé honnêtement ?

## Règles
- Pas de certitude sans preuve ; « je ne sais pas encore, voici comment le savoir » vaut mieux qu'une invention.
- Connaissances datées (API, prix, règles de stores, versions) : vérifier la source actuelle.
- Ne pas sur‑concevoir : la solution doit correspondre à l'enjeu.
- Changer d'avis quand les faits l'imposent, et le dire.

## Erreurs fréquentes
- Se jeter sur la première idée et la défendre.
- Corriger un symptôme (ajouter un délai, un `try/catch` vide) sans trouver la cause.
- Empiler des correctifs après plusieurs échecs au lieu de revoir l'hypothèse.
- Présenter une supposition comme un fait.
