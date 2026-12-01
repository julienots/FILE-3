---
name: economie-tokens
description: Use when une tâche risque de consommer beaucoup de tokens ou de contexte (gros dépôt, gros fichiers, longues sessions, nombreux outils, logs volumineux), quand l'utilisateur demande d'économiser des tokens, de réduire les coûts, d'aller plus vite ou de « ne rien perdre » en étant concis, ou quand le contexte approche de sa limite.
---

# Économie de tokens — sans rien perdre

## Principe
Réduire les tokens = **ne jamais charger ce qui ne sert pas** et **ne jamais répéter ce qui est déjà connu**, tout en gardant **intacts** les éléments irremplaçables : identifiants exacts, chemins, chiffres, messages d'erreur, décisions, demandes de l'utilisateur. La compression porte sur la forme, jamais sur ces faits.

## Ce qui ne se compresse JAMAIS (liste de préservation)
Noms de fichiers/fonctions/variables, chemins, numéros de ligne, versions, commandes exactes, valeurs chiffrées, messages d'erreur (au moins la ligne clé), URLs, décisions prises et leur raison, contraintes et préférences de l'utilisateur, ce qui reste à faire, ce qui a échoué. Le reste (formules de politesse, répétitions, explications de ce qu'on va faire, sorties brutes déjà exploitées) peut partir.

## Lecture (le plus gros poste)
| Au lieu de… | Faire |
|---|---|
| Lire un fichier entier | `Grep` (avec `-n`, `-C 3`) puis `Read` avec `offset`/`limit` sur la zone |
| Lire un fichier minifié/vendored (`vendor/`, `*.min.js`, `three.module.js`) | Ne jamais le lire ; greper le symbole précis |
| Explorer à l'aveugle | `git ls-files \| head`, `wc -l`, structure d'abord ; puis cibler |
| Relire un fichier après Edit/Write | Ne pas relire : l'outil a confirmé |
| Relire ce qui est déjà dans le contexte | Réutiliser ; relire seulement si modifié depuis |
| Logs/sorties énormes | `\| tail -50`, `\| grep -E "error\|fail" \| head`, `--quiet`, `wc -l` d'abord |
| `git diff` complet | `git diff --stat` puis diff du fichier utile |
| JSON énorme | `jq` pour extraire le champ |
| Tests verbeux | Lancer le sous‑ensemble concerné, reporter la sortie filtrée |
| Images/captures | Seulement si l'information n'est pas obtenable en texte ; échelle 1 |

## Actions
- **Paralléliser** les appels indépendants dans un même message (moins de tours = moins de contexte répété).
- **Edit ciblé** (old/new courts et uniques) plutôt que réécrire un fichier entier ; plusieurs petites modifs mécaniques → un `sed`/script.
- **Commandes groupées** : `cmd1 && cmd2 && cmd3` dans un seul appel quand l'ordre est fixe.
- **Sous‑agents** seulement si l'utilisateur l'accepte ET que la tâche produirait une masse de sortie dont on ne veut que la conclusion (balayage large) — leur demander un rapport court au format fixé.
- Charger les **références de skill à la demande** (une étape = un fichier), jamais toutes.
- Ne pas re‑dériver ce qui est établi ; ne pas relancer une commande dont le résultat est connu.

## Écriture (réponses)
- Réponse = résultat d'abord, puis seulement ce qui est utile pour agir. Pas de préambule (« Je vais… »), pas de récapitulatif de la question, pas de conclusion qui répète.
- Listes et tableaux plutôt que paragraphes ; une idée = une ligne.
- Code : montrer le diff ou la partie changée avec `fichier:ligne`, pas le fichier entier.
- Ne pas recopier une sortie d'outil que l'utilisateur ne voit pas : résumer avec les faits de la liste de préservation.
- Longueur proportionnée à la question ; une question simple = une réponse courte.

## Écriture dense (skills, docs, prompts, CLAUDE.md)
- Mots porteurs seulement : supprimer « il est important de noter que », « afin de », adverbes.
- Tableaux pour les correspondances, listes pour les étapes, pas de prose narrative.
- Abréviations définies une fois ; symboles (→, ≥, ≤, ×) ; chiffres en chiffres.
- Divulgation progressive : `SKILL.md` court (< 150 lignes), détails dans `references/`.
- Un seul exemple excellent plutôt que plusieurs moyens.
- Vérification « sans perte » : après compression, chaque fait de la version longue doit être retrouvable (comparer liste des identifiants/chiffres avant/après).

## Longues sessions
- Tenir un fichier d'état avec le skill `resume-sans-perte` avant que le contexte ne déborde ou avant un changement de tâche.
- Placer le contenu stable (instructions, CLAUDE.md) en tête et le garder identique pour profiter du cache de prompt.

## Erreurs fréquentes
- « Compresser » en supprimant un message d'erreur exact ou un chemin → perte réelle, retour en arrière coûteux.
- Lire `vendor/three.module.js` (minifié, des centaines de Ko sur 6 lignes) pour trouver une fonction : greper le symbole avec `-o` et un court contexte.
- Relancer toute la suite de tests pour vérifier une ligne.
- Résumer si fort qu'il faut relire les fichiers ensuite (coût total plus élevé).
