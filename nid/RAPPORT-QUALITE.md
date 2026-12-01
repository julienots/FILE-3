# Nid 1.1.0 — rapport qualité

**1.1.0 (écran d'accueil)** : 6 parcours automatiques (3 tailles × avec/sans accès à l'utilisation) : bienvenue, dossiers, appui long, changement de dossier enregistré, masquer, recherche avec et sans accents, réglages, retour. 0 erreur console, aucun débordement, toutes les cibles ≥ 44 px. Moteur de fichiers : 27/27. Pas testé sur un vrai téléphone : choix de Nid comme écran d'accueil, fond d'écran, bouton Accueil, installation d'une appli pendant que l'accueil est ouvert.

| Grille | État | Ce qui a été fait / ce qui reste |
|---|---|---|
| 1. Stabilité | Partiel | Aucun plantage dans les tests navigateur et moteur. Rotation bloquée en portrait + `configChanges` ; WebView restaurée ; travaux lourds sur un fil dédié, arrêtés à la fermeture. **À tester sur téléphone.** |
| 2. Graphismes | Validé (navigateur) | 24 écrans × 3 tailles (360×640, 390×844, 412×915) : aucun débordement détecté automatiquement, captures relues. Encoche/barre de gestes gérées par `env(safe-area-inset-*)`, non vérifiées sur appareil. |
| 3. Mécaniques | Validé | Boucle claire : score → Tout ranger → résultat → Annuler. Cas tordus testés : décocher tout, garder au moins un doublon, fichier en cours de téléchargement, conflit de nom, dossier Android, fichier de réglages corrompu. |
| 4. Contrôles | Validé | Toutes les cibles ≥ 48 px (vérif. automatique ≥ 40 px réels hors puces), retour système géré (feuille → écran → accueil → quitter). Utilisable d'une main. |
| 5. Performance | Non mesuré | Parcours itératif, rafraîchissements limités à 8/s, doublons comparés par taille puis empreinte partielle avant MD5. À mesurer sur un téléphone d'entrée de gamme avec beaucoup de fichiers. |
| 6. Données | Validé | Écritures atomiques, numéro de version, fichier corrompu → valeurs par défaut (testé). Journal écrit même si un rangement est interrompu. |
| 7. Son | Validé | « Toc » à chaque appui, fanfare discrète en fin de rangement, interrupteur Sons. |
| 8. Finitions | Validé | Écran de chargement, états vides partout, messages d'erreur en clair, aucun bouton mort. |
| 9. Identité | Partiel | Intro du studio codée selon la charte, **logo officiel absent du projet** (intro sautée tant qu'il n'est pas déposé). Identité propre : forêt/mousse/papier/terre/encre, pie + nid, brindille tressée. |
| 10. Publication | Partiel | Icône, fiche, politique de confidentialité, captures prêtes. Déclarations Play Console à faire pour MANAGE_EXTERNAL_STORAGE et QUERY_ALL_PACKAGES. |

Pas testé ici (pas de téléphone) : le vrai stockage Android, la galerie après rangement, la tâche de nuit, la désinstallation.

## Gestes à essayer sur le téléphone
1. Installer l'APK, ouvrir, toucher « Commencer », autoriser l'accès aux fichiers, revenir.
2. Attendre l'inspection, regarder le score, ouvrir chaque outil.
3. Tout ranger, puis Annuler depuis le résultat : vérifier que les fichiers sont revenus dans Download.
4. Doublons : lancer la recherche, retirer des copies, puis les remettre depuis la corbeille.
5. Applis dormantes : autoriser l'accès à l'utilisation, retirer une appli, revenir.
6. Réglages : activer le rangement de nuit, brancher le téléphone, vérifier le lendemain l'historique.
7. Écran d'accueil : dans Nid, « Écran d'accueil rangé » > « Faire de Nid mon écran d'accueil » > choisir « Nid Accueil ». Appuyer sur Accueil, ouvrir un dossier, appui long sur une appli > changer de dossier, chercher une appli, installer puis désinstaller une appli.
8. Pendant un rangement : recevoir un appel, verrouiller l'écran, appuyer sur retour, tourner le téléphone.
