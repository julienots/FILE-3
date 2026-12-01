# Sécurité & vie privée

## 1. Authentification
- Parcours complets : inscription, vérification e‑mail, connexion, déconnexion (tous appareils), mot de passe oublié, changement d'e‑mail/mot de passe, **suppression de compte** (dans l'app + lien web, exigée par les stores).
- Options : passkeys/WebAuthn, OAuth (Google, Apple — Apple obligatoire sur iOS si autre connexion sociale), lien magique, 2FA (TOTP).
- Mots de passe : hachage Argon2id/bcrypt, ≥ 8 caractères, vérification contre fuites (HIBP), limitation des tentatives.
- Sessions : jetons courts, refresh rotatif, révocation, stockage sécurisé (Keystore/Keychain ; cookies `HttpOnly; Secure; SameSite` sur le web — pas de jeton en localStorage si évitable).

## 2. Sécurité applicative (OWASP Top 10 / ASVS, mobile MASVS)
- Contrôle d'accès vérifié côté serveur pour chaque ressource (pas d'IDOR).
- Validation et encodage de toutes les entrées ; requêtes paramétrées (pas d'injection SQL) ; échappement HTML (XSS) ; CSP stricte.
- CSRF (SameSite + jeton) ; CORS restreint.
- HTTPS partout, HSTS ; épinglage de certificat si très sensible.
- Secrets : jamais dans le code/client/git ; coffre (variables d'env serveur, secret manager) ; rotation.
- Dépendances : scan (npm audit, Dependabot), mises à jour.
- Téléversements : type/taille vérifiés, antivirus si public, stockage hors racine web.
- Journaux sans données sensibles (mots de passe, jetons, santé).
- Mobile : obfuscation (R8/ProGuard), pas de logs en release, `android:allowBackup` réfléchi, `exported` explicite, WebView sans `JavascriptInterface` exposée à du contenu externe.
- Limitation de débit et anti‑abus (captcha léger) sur endpoints publics.

## 3. Vie privée (RGPD / ePrivacy / CCPA)
- Minimisation : ne collecter que le nécessaire ; durée de conservation définie.
- Base légale pour chaque traitement ; consentement **avant** traceurs non essentiels, refus aussi simple qu'accepter.
- Droits : accès/export, rectification, suppression, opposition — accessibles dans l'app.
- Politique de confidentialité claire (quoi, pourquoi, qui, combien de temps, droits, contact) ; registre des traitements ; sous‑traitants listés (hébergeur, analytics) et transferts hors UE encadrés.
- Stores : Google Play « Sécurité des données », Apple « Privacy Nutrition Labels » + manifeste de confidentialité, App Tracking Transparency pour le suivi.
- Mineurs : COPPA / consentement parental, pas de pub ciblée.
- Données sensibles (santé, localisation précise, biométrie) : chiffrement, consentement explicite.

## 4. Permissions
Demander au moment de l'usage, avec écran d'explication avant la boîte système ; fonctionner en mode dégradé si refus ; ne jamais redemander en boucle ; permission la plus faible (localisation approximative, sélecteur de photos plutôt qu'accès total).

## 5. Revue
Avant publication : checklist ci‑dessus, `security-review` sur le diff, test d'intrusion basique (IDOR, XSS, injection) sur staging.
