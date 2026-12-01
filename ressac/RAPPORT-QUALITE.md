# Ressac 1.0.0 : rapport qualité

| Ligne | État | Détail |
|---|---|---|
| Stabilité | Testé en navigateur | Parcours automatique complet aux formats 360×640, 390×844 et 412×915, sans erreur console. Pas encore testé sur un vrai téléphone. |
| Graphismes | Validé en captures | Aucun texte coupé sur les 3 formats. Les zones sûres sont respectées. |
| Mécaniques | Testé | Parties IA contre IA : chaque coup joué est légal, et chaque partie se termine (en 60 coups au plus). Le niveau Amiral bat Matelot, qui bat Mousse. |
| Contrôles | OK | Cibles de 48 px ou plus, aucun geste caché, jouable d'une main. |
| Performance | OK | L'IA calcule dans un Web Worker : 1,4 s au plus au niveau Amiral, quelques ms aux autres niveaux. |
| Données | OK | Sauvegarde versionnée et vérifiée au chargement. Lecture et écriture protégées. |
| Son | OK | Interrupteurs pour les effets et pour l'ambiance. Le son se coupe quand l'appli passe en arrière-plan. |
| Identité | OK | Intro avec le logo officiel, puis le chargement propre au jeu, avec sa palette de 5 couleurs et ses icônes dessinées. |
| Publication | Partiel | Icônes et page de confidentialité faites. Restent les captures pour le Store et la clé de signature définitive (l'APK actuel est signé avec une clé de test). |

À tester à la main sur téléphone : lancement à froid, bouton retour (menu, pause, quitter), mise en arrière-plan puis reprise d'une partie contre l'IA, rotation bloquée en portrait, vibrations.
