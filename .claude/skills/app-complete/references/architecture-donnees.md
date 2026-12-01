# Architecture, données, API, hors‑ligne

## 1. Architecture client
- Couches : UI (vues) → état (ViewModel/store) → domaine (règles) → données (repository) → sources (API, base locale, cache).
- Flux de données unidirectionnel ; état immuable ; une seule source de vérité par donnée.
- Injection de dépendances pour tester.
- Choix courants : Android Kotlin + Compose ; iOS Swift + SwiftUI ; multiplateforme Flutter / React Native / Kotlin Multiplatform ; web React/Vue/Svelte + TypeScript ; PWA ; desktop Electron/Tauri.
- Configuration par environnement (dev/staging/prod), jamais de secret dans le client.

## 2. Modèle de données
- Schéma documenté, identifiants stables (UUID), horodatages `created_at/updated_at` (UTC), suppression douce si synchro.
- Migrations versionnées et testées (montée de chaque ancienne version).
- Validation à l'entrée (schéma : zod, JSON Schema, kotlinx.serialization).
- Export des données utilisateur (JSON/CSV) et import.

## 3. Backend & API
- Contrat écrit (OpenAPI/GraphQL schema) ; versionnage (`/v1`).
- Erreurs typées (`code`, `message`, `details`) ; codes HTTP corrects.
- Pagination (curseur), filtres, tri ; limitation de débit ; idempotence des écritures (clé d'idempotence) ; timeouts + retry exponentiel avec jitter côté client.
- Authentification par jetons courts + refresh ; autorisation vérifiée à chaque requête (par ressource).
- Base : Postgres (relations), règles RLS si Supabase/Firebase ; index sur requêtes fréquentes ; sauvegardes automatiques testées (restauration).
- Tâches asynchrones (file) pour e‑mails, notifications, traitements longs ; webhooks signés.
- Observabilité : logs structurés, traces, métriques (latence p95, taux d'erreur), alertes.

## 4. Hors‑ligne & synchronisation
- Lecture : cache local (Room/SQLite/IndexedDB) affiché d'abord, rafraîchi ensuite (stale‑while‑revalidate).
- Écriture : optimiste dans l'UI + file d'attente persistée, rejouée à la reconnexion.
- Conflits : dernier‑écrit‑gagne (simple), fusion par champ, ou CRDT (collaboratif) ; toujours ne jamais perdre silencieusement une saisie.
- Détection réseau + bandeau ; retry au retour.
- PWA : service worker, cache versionné, mise à jour proposée à l'utilisateur.

## 5. Fichiers & médias
Compression/redimensionnement avant envoi, envoi reprenable, progression, stockage objet (S3‑like) avec URL signées, miniatures, nettoyage du cache local.

## 6. Temps réel (si besoin)
WebSocket/SSE, reconnexion avec backoff, présence, ordre des messages, accusés.

## 7. Cycle de vie mobile
Restauration après kill du processus (état sauvegardé), rotation, multi‑fenêtre, tâches en arrière-plan (WorkManager / BGTaskScheduler) respectant la batterie, mode économie.
