---
name: croissance-retention
description: Use when il faut faire grandir une app ou un jeu et garder ses utilisateurs — acquisition, fiche store (ASO), onboarding et activation, rétention J1/J7/J30, boucles d'engagement, notifications, parrainage, viralité, partage, communauté, conversion gratuit → payant, abonnements, prix, A/B tests, entonnoir, analyse de cohortes, lancement — ou quand les gens installent puis abandonnent, ne paient pas, ou que personne ne trouve l'app.
---

# Croissance et rétention — mesurer, comprendre, améliorer (éthiquement)

## Principe
La croissance durable vient de la **rétention** : remplir un seau percé ne sert à rien. Ordre : **valeur → activation → rétention → monétisation → acquisition → recommandation**. Chaque étape se mesure, se comprend (pourquoi les gens partent), puis s'améliore par des expériences. Aucune technique manipulatrice (dark patterns) : elles détruisent la confiance et violent les règles des stores et la loi.

## 1. Définir et mesurer
- **Moment « aha »** : l'action qui prédit qu'un utilisateur reste (ex. « a créé 3 notes le 1er jour », « a fini le niveau 3 »). Le trouver en comparant les cohortes qui restent vs qui partent.
- **Métrique nord** : valeur délivrée (tâches accomplies/semaine, parties terminées), pas les installations.
- **Entonnoir** : découverte → installation → 1er lancement → activation (aha) → retour J1 → J7 → J30 → payant.
- **Cohortes** : courbe de rétention par semaine d'installation ; elle doit **s'aplatir** (sinon pas d'adéquation produit/marché).
- Repères indicatifs (varient beaucoup par genre) : jeu mobile J1 30‑40 %, J7 10‑15 %, J30 3‑6 % ; app utilitaire J30 ~5‑10 %.

## 2. Activation (les 5 premières minutes)
Valeur avant inscription (mode invité), onboarding ≤ 3 étapes centré sur l'action, données d'exemple au lieu d'un écran vide, première réussite rapide, personnalisation légère (objectif choisi), checklist de démarrage, supprimer chaque champ/permission non indispensable. Mesurer l'abandon par étape.

## 3. Rétention
- **Boucle d'habitude** : déclencheur (notification utile, rappel, contenu nouveau) → action simple → récompense (progrès visible, contenu, social) → investissement (données, personnalisation, collection) qui rend le retour plus précieux.
- **Raisons de revenir** : contenu frais (quotidien/hebdo), progression à plusieurs échelles, objectifs, séries (streaks) **avec gel/rattrapage** (pas de punition), événements limités, social (amis, classements, coop).
- **Notifications** : opt‑in au moment où la valeur est claire, personnalisées et actionnables, fréquence plafonnée, heures calmes, réglables par catégorie ; mesurer désinscriptions/désinstallations, pas seulement les clics.
- **Réactivation** : e‑mail/notification avec nouveauté réelle ; écran « ce qui a changé » au retour ; reprise facile là où l'utilisateur s'était arrêté.
- **Comprendre les départs** : sondage court à la désinscription/désinstallation (web), entretiens, enregistrements d'usage (avec consentement).

## 4. Monétisation
Prix testés (ancrage, offre annuelle avec remise visible, essai gratuit clair), paywall placé **après** l'aha, valeur payante évidente, annulation simple, restauration des achats ; jeux : cosmétiques/extensions/confort, pass de saison, pub récompensée volontaire, probabilités affichées ; jamais de pay‑to‑win caché ni de faux compte à rebours.

## 5. Acquisition
- **ASO** : titre + sous‑titre avec le mot‑clé principal, icône testée, **1re capture = promesse + gameplay/écran clé**, vidéo 15‑30 s, notes ≥ 4,3 (demander l'avis après un succès via l'API d'avis in‑app), localisation de la fiche.
- **Organique** : contenu (TikTok/YouTube Shorts de gameplay, devlogs), communautés (Reddit, Discord), presse/streamers pour les jeux, SEO pour le web.
- **Payant** seulement quand la rétention est bonne : suivre CPI vs LTV (valeur vie client) ; LTV > 3× coût d'acquisition.
- **Lancement** : pré‑inscription, bêta, liste d'attente, Product Hunt (apps), Steam Next Fest/wishlists (jeux PC).

## 6. Recommandation (viralité)
Partage natif d'un résultat (image de score, création), parrainage double face (récompense pour les deux), invitations à jouer/collaborer, liens profonds qui ouvrent directement le bon contenu. Coefficient viral K = invitations/utilisateur × taux de conversion.

## 7. Expérimenter
Hypothèse écrite (« si… alors… parce que… »), une variable, taille d'échantillon calculée avant, durée ≥ 1‑2 cycles hebdomadaires, métrique principale + métriques de garde (rétention, désinstallations, avis), décision écrite ; feature flags pour déployer/retirer.

## Erreurs fréquentes
- Acheter des utilisateurs avant d'avoir une rétention stable.
- Mesurer les installations au lieu de l'activation et de la rétention.
- Notifications en rafale → désinstallations.
- Paywall avant que l'utilisateur ait vu la valeur.
- Conclure un A/B test au bout de 2 jours.
