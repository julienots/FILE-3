# Conception : concept, boucles, progression, économie, difficulté

## 1. Fiche concept (1 page)
- **Pitch** : « Tu es X qui fait Y pour obtenir Z, mais W. »
- **Public** : âge, joueur occasionnel/intermédiaire/hardcore, durée de session (mobile 2‑10 min, PC 30‑120 min).
- **Plateformes & contrôles** : tactile, clavier‑souris, manette ; orientation.
- **3 piliers** : 3 sensations à préserver (ex. « vertige », « malice », « découverte »). Toute fonctionnalité doit servir ≥ 1 pilier, sinon la couper.
- **Fantasme joueur** : ce qu'il se sent devenir.
- **Unique selling points** : 1 à 3 choses qu'aucun jeu proche ne fait pareil.
- **Portée** : MVP (verticale jouable) / lancement / post‑lancement. Couper tôt.
- **Risques** : technique, design, contenu, marché — et le test qui lève chacun.

## 2. GDD vivant (document court, mis à jour)
Sections : piliers · boucles · mécaniques (règles exactes, chiffres) · contrôles · caméra · progression · économie · contenu (liste niveaux/ennemis/objets) · narration · UI (flux d'écrans) · audio · tech · monétisation · analytics · planning.
Chaque mécanique : **verbe**, **règle**, **paramètres chiffrés**, **feedback**, **interactions** avec autres mécaniques, **comment on l'enseigne**.

## 3. Boucles
- **Micro (secondes)** : verbe principal (sauter, tirer, poser, combiner). Doit être agréable seul.
- **Cœur (30 s‑2 min)** : défi → action → résultat → récompense.
- **Session (5‑30 min)** : niveau/run/manche avec début, tension, fin claire, résumé de récompense.
- **Méta (jours/semaines)** : déblocages, collection, maîtrise, classement, histoire.
- Vérifier : chaque boucle nourrit la suivante, et la méta donne une **raison de relancer** (« encore une partie »).

## 4. Motivation (pourquoi on joue)
Couvrir au moins 2 : maîtrise/compétence, autonomie/choix, découverte/curiosité, collection/complétion, social/compétition, expression/créativité, histoire/émotion. Cadre utile : MDA (Mécaniques → Dynamiques → Esthétiques ressenties) et SDT (compétence, autonomie, lien).

## 5. Progression
- **Joueur** (compétence) vs **personnage** (stats) vs **contenu** (niveaux débloqués) vs **méta** (cosmétiques, collection). Les deux premiers doivent avancer ensemble.
- Objectifs visibles à 3 échelles : prochain (minutes), moyen (session), long (semaines).
- Courbe XP : souvent `xp(n) = base * n^1.5` à `n^2` ; simuler dans un tableur le temps pour chaque niveau.
- Déblocages espacés : nouvelle chose toutes les 1‑3 sessions au début, plus rare ensuite, mais jamais de désert > 1 h.
- Récompenses variables (loot) avec **filet de sécurité** (pity) ; afficher les probabilités si achat.

## 6. Économie
- Lister **monnaies** (douce = gagnée, dure = rare/payante), **sources** (gains) et **puits** (dépenses, usure, améliorations).
- Tableur : gains/min par activité, coûts, temps pour atteindre chaque objectif, inflation à J1/J7/J30.
- Règles : pas plus de 2‑3 monnaies ; prix lisibles ; rien d'essentiel bloqué derrière le paiement ; prévoir des puits pour éviter l'inflation.
- Équilibrage : tables de données externes (JSON/CSV), jamais de chiffres codés en dur dispersés.

## 7. Difficulté
- Courbe en dents de scie : montée, pic (boss/épreuve), respiration, nouvelle montée.
- Enseignement : **introduire** sans danger → **tester** seul → **combiner** → **twist** → **maîtriser**.
- Échec : redémarrage < 10 s, checkpoints fréquents, perte proportionnée, cause d'échec compréhensible.
- Aides : modes de difficulté, assistance (visée, ralenti), passer une énigme après X échecs, indices graduels.
- Ajustement dynamique discret possible, mais jamais visible comme « triche ».
- Anti‑impasse : toujours un moyen de se débloquer (respawn, reset niveau, point sûr).

## 8. Rejouabilité
Génération procédurale contrôlée, objectifs secondaires (étoiles, chrono, sans dégât), défis quotidiens, builds variés, fins multiples, mode infini, classements, contenu caché.

## 9. Multijoueur (si applicable)
Matchmaking par niveau, latence compensée, autorité serveur pour l'anti‑triche, gestion déconnexion/reconnexion, signalement/blocage/modération, communication limitée pour mineurs, équilibrage par statistiques réelles.
