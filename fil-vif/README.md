# Fil Vif — testeur de câbles et de batterie (Android)

- **Maintenant** : puissance qui entre vraiment dans la batterie (W, mA, V), source, température, et la liste de **ce qui ralentit la charge** (port d'ordinateur, chaleur, chargeur qui négocie peu, batterie > 80 %, charge en pause, écran trop lumineux…).
- **Câble** : test de 20 s sur chargeur secteur → verdict (excellent / bon / moyen / faible), détection de **faux contact** (coupures), historique pour comparer ses câbles.
- **Batterie** : santé Android, capacité estimée vs capacité d'origine, cycles, tension, température.

Aucune permission. Les mesures dépendent de ce que chaque téléphone expose (certains ne donnent ni le courant ni les cycles).

Construire l'APK : `./android/construire.sh` (outils listés en tête du script) → `android/build/FilVif-1.0.0.apk`.
Tester dans un navigateur : servir `www/` (ex. `python3 -m http.server`) → mode démo avec valeurs simulées.
Intro studio : déposer les fichiers du logo dans `www/assets/` puis passer `LOGO_DISPONIBLE` à `true` dans `www/js/splash.js`.
