---
name: ia-dans-app
description: Use when il faut ajouter de l'intelligence artificielle (un LLM comme Claude) dans une app, un site ou un jeu — assistant, chatbot, résumé, extraction, classement, recherche intelligente, génération de texte/quêtes/dialogues de PNJ, agent qui utilise des outils, RAG sur des documents, correction, traduction, modération — ou quand une fonction IA existante est lente, chère, imprécise, invente des choses, ou peu sûre.
---

# IA dans une app — utile, fiable, maîtrisée

## Principe
Une fonction IA réussie **résout une tâche précise mieux qu'un écran classique**, montre ce qu'elle fait, **se trompe sans dégâts** (vérification, annulation), et a un **coût et une latence maîtrisés**. Commencer par l'appel unique le plus simple ; n'aller vers un agent que si la tâche l'exige.

## Pour le code exact de l'API Claude
Charger le skill **`claude-api`** avant d'écrire le code : il contient les identifiants de modèles actuels, les paramètres à jour et les exemples par langage. Ne jamais écrire les appels de mémoire : l'API change souvent. Repères au 2026‑11 (à revérifier dans `claude-api`) : modèle par défaut `claude-opus-5-5`, réflexion adaptative (`thinking: {type: "adaptive"}`), niveau d'effort dans `output_config.effort`, streaming pour les réponses longues, sorties structurées via `output_config.format`, pas de pré‑remplissage de la réponse, vérifier `stop_reason` (dont `"refusal"`) avant de lire le contenu.

## Choisir le niveau
| Besoin | Niveau | Exemple |
|---|---|---|
| Transformer une entrée en sortie | 1 appel | résumer, classer, extraire en JSON, traduire, reformuler |
| Étapes fixes connues | Workflow (le code enchaîne les appels) | extraire → vérifier → rédiger |
| Chercher dans des documents | RAG : recherche (mots‑clés + vecteurs) → passages pertinents dans le prompt → réponse **avec citations** | aide sur la doc produit |
| Tâche ouverte qui choisit ses outils | Agent (boucle d'outils) | assistant qui consulte l'agenda et crée des événements |

## Conception produit
- **Placement** : l'IA est là où l'utilisateur en a besoin (bouton « Résumer » sur le document), pas seulement dans un chat générique.
- **Streaming** : afficher le texte au fur et à mesure (temps perçu ÷ 3) ; indicateur « réfléchit… » si la réflexion est cachée.
- **Contrôle** : l'utilisateur voit, modifie, accepte ou rejette ; actions à effet réel (envoyer, payer, supprimer) **toujours confirmées** par l'humain.
- **Transparence** : signaler le contenu généré, citer les sources, dire quand l'IA ne sait pas.
- **Retour** : pouce haut/bas + motif → jeu d'évaluation.
- **États** : erreur réseau, quota dépassé, refus du modèle, réponse vide → messages clairs et solution de repli.

## Qualité des réponses
- **Prompt système** stable : rôle, public, ton, format attendu, ce qu'il faut faire quand l'info manque. Positif et précis (décrire la sortie voulue) plutôt qu'une liste d'interdits.
- **Sorties structurées** (schéma JSON) dès que le code lit la réponse ; valider côté code.
- **Ancrage** : fournir les données nécessaires dans le contexte (documents, état de l'app) plutôt que compter sur la mémoire du modèle ; demander des citations.
- **Évaluation** : 30‑100 cas réels avec la sortie attendue ou une grille ; lancer à chaque changement de prompt/modèle (le skill `claude-api` a `build-eval`).

## Coût et latence
- **Cache de prompt** : mettre le contenu stable (système, outils, documents) au début, la partie variable à la fin.
- **Effort** adapté à la tâche (bas pour classer/discuter, haut pour raisonner/coder) ; mesurer avant de choisir.
- Petit modèle (Haiku/Sonnet actuels) pour le volume simple **si les mesures le confirment** ; traitement par lots (Batches, −50 %) pour le non urgent.
- Limiter le contexte : n'envoyer que les passages utiles ; résumer l'historique long.
- Suivre `usage` (tokens entrée/sortie/cache) par fonctionnalité ; budget et quotas par utilisateur.

## Sécurité
- **Clé API uniquement côté serveur** (jamais dans l'app mobile/le navigateur) ; l'app appelle votre backend, qui appelle l'API.
- **Injection de prompt** : traiter le contenu externe (pages web, e‑mails, documents utilisateurs) comme des données ; outils à privilèges minimaux ; confirmation humaine pour les actions sensibles ; filtrer les sorties avant de les exécuter/afficher en HTML.
- Données personnelles : minimiser, informer (politique de confidentialité), respecter la conservation ; ne pas envoyer de secrets.
- Limitation de débit et anti‑abus par utilisateur.

## Dans un jeu
Dialogues de PNJ dynamiques (personnalité + mémoire courte + état du monde en contexte, sortie JSON {réplique, émotion, action}), génération de quêtes validée par des règles du jeu, maître du jeu narratif ; prévoir toujours un repli scripté (hors ligne, latence, coût), et filtrer le contenu pour la classification d'âge.

## Erreurs fréquentes
- Clé API dans le client → volée en quelques heures.
- Prompt réécrit au hasard sans jeu d'évaluation.
- Agent là où un seul appel suffisait (lent, cher, moins fiable).
- Faire agir l'IA (e‑mail, paiement) sans confirmation.
- Ignorer `stop_reason` (réponse tronquée ou refusée affichée comme normale).
