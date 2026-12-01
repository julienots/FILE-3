---
name: resume-sans-perte
description: Use when le contexte d'une session devient long ou approche de sa limite, avant une compaction (/compact), avant de passer la main à une autre session ou un sous-agent, avant une pause, ou quand l'utilisateur demande de résumer, sauvegarder l'état, reprendre plus tard ou « continuer où on en était » sans rien perdre.
---

# Résumé sans perte — fichier d'état de session

## Principe
Un résumé est **sans perte** si une session neuve, avec seulement ce fichier, peut continuer le travail **sans relire l'historique ni refaire de recherche**. On garde tous les faits irremplaçables, on supprime le récit.

## Format (remplir chaque section ; « — » si vide)
Écrire dans `ETAT-SESSION.md` à la racine du projet (ou le chemin demandé) :

```markdown
# État de session — <tâche> (<date>)

## Demande de l'utilisateur
<citations exactes des demandes et contraintes, langue d'origine>

## Objectif & critère de fin
<ce qui est « fini », vérifiable>

## Décisions (et pourquoi)
- <décision> — <raison> — <alternative écartée>

## Fait
- <action> → <résultat vérifié> (`fichier:ligne`, commit `abc123`)

## En cours
<étape exacte, état du fichier/branche, prochaine commande>

## À faire (ordre)
1. …

## Faits techniques à ne pas re-chercher
- Chemins / fonctions / commandes / versions / valeurs : …
- Erreurs rencontrées (ligne exacte) et cause : …

## Pièges & échecs
- <ce qui a été tenté et n'a pas marché, pourquoi>

## Non vérifié
- <ce qui est supposé mais pas prouvé>
```

## Procédure
1. Parcourir la conversation et extraire dans chaque section les éléments de la **liste de préservation** (voir `economie-tokens`) : identifiants, chemins, chiffres, erreurs, décisions, demandes.
2. Supprimer : récit, raisonnements abandonnés (garder seulement leur conclusion dans « Pièges »), sorties brutes déjà exploitées, politesse.
3. **Test sans perte** : relire le fichier comme une session neuve et répondre « puis‑je faire la prochaine étape sans rien chercher ? ». Si non, ajouter le fait manquant.
4. Si le projet est un dépôt git : committer le fichier seulement si l'utilisateur le veut (sinon le mettre dans le scratchpad ou l'ignorer via `.gitignore`).
5. Reprise : lire `ETAT-SESSION.md` en premier, vérifier rapidement l'état réel (`git status`, `git log -3`) puis continuer à « En cours ».

## Passage de main à un sous-agent
Donner un brief = sections « Objectif », « Faits techniques », « Pièges », + la tâche précise + le **format exact du rapport attendu** (ex. « 5 lignes max : trouvé / fichier:ligne / reste »).

## Erreurs fréquentes
- Résumer « on a corrigé le bug audio » sans fichier, cause ni commit → il faudra tout re‑chercher.
- Paraphraser la demande de l'utilisateur et perdre une contrainte : citer exactement.
- Oublier ce qui a échoué → la session suivante refait les mêmes essais.
- Marquer comme fait ce qui n'a pas été vérifié.
