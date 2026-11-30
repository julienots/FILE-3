---
name: multijoueur-reseau
description: Use when il faut ajouter ou corriger du multijoueur ou du temps réel en réseau — coop, compétitif, temps réel ou tour par tour, serveur autoritaire, peer-to-peer, WebSocket, WebRTC, UDP, netcode, prédiction client, réconciliation, interpolation, rollback, lag compensation, matchmaking, lobbies, salons, synchronisation d'état, anti-triche, reconnexion, apps collaboratives temps réel — ou quand ça lag, téléporte, se désynchronise, triche ou se déconnecte.
---

# Multijoueur et réseau — fluide malgré la latence, sûr malgré les tricheurs

## Principe
Le réseau a **toujours** de la latence (30‑200 ms), de la gigue et des pertes. Le joueur doit **sentir ses actions instantanément** (prédiction) et **voir les autres de façon fluide** (interpolation), pendant que **le serveur décide de la vérité** (autorité) pour empêcher la triche.

## Choisir le modèle
| Jeu | Modèle | Transport |
|---|---|---|
| Tour par tour, cartes, plateau | Serveur autoritaire, messages d'actions | WebSocket / HTTP |
| Action temps réel (tir, course) | Serveur autoritaire + prédiction client + interpolation + lag compensation | UDP (WebRTC DataChannel non fiable / WebTransport sur web) |
| Combat 1v1 précis | Rollback (GGPO) avec simulation déterministe, entrées seulement | UDP / P2P |
| Stratégie (RTS) beaucoup d'unités | Lockstep déterministe (on échange les entrées) | UDP / WebSocket |
| App collaborative (docs, tableaux) | CRDT (Yjs, Automerge) ou transformation opérationnelle | WebSocket |
| Coop entre amis, petit budget | Hôte = serveur (attention à la triche et au départ de l'hôte) | WebRTC |
Services prêts : Colyseus, Nakama, Photon, Unity Netcode/Relay, Supabase/Firebase Realtime (pas pour l'action rapide).

## Netcode action — la recette standard
1. **Boucle serveur à tick fixe** (20‑60 Hz). Le serveur simule, valide, puis diffuse des **instantanés** (snapshots) ou deltas.
2. **Client : prédiction** — applique ses entrées tout de suite localement, les numérote et les garde en mémoire.
3. **Réconciliation** — à la réception de l'état serveur (avec le n° de la dernière entrée traitée), repartir de cet état et **rejouer** les entrées non confirmées ; corriger en douceur (lissage sur 100‑200 ms) si l'écart est petit, téléport si grand.
4. **Interpolation des autres** — afficher les autres joueurs **dans le passé** (≈ 100 ms, 2‑3 snapshots de tampon) en interpolant entre deux états ; extrapoler brièvement si un paquet manque.
5. **Lag compensation** — pour les tirs, le serveur « rembobine » les positions des cibles au temps vu par le tireur (limité à ~200 ms).
6. **Bande passante** — envoyer seulement ce qui change (delta), quantifier (positions en cm sur int16, angles sur 8‑16 bits), zone d'intérêt (ne pas envoyer les joueurs lointains), priorités.

## Sécurité et anti‑triche
Le client envoie des **entrées** ou des **intentions**, jamais des résultats (« j'ai 999 pièces ») ; le serveur valide tout (vitesse max, cadence de tir, portée, ligne de vue, cooldowns) ; limiter le débit des messages ; ne jamais faire confiance à l'horloge client ; données sensibles (positions cachées) non envoyées au client ; signalement + revue ; chiffrement TLS/DTLS.

## Expérience joueur
- **Matchmaking** par niveau (Elo/Glicko/TrueSkill) et par région (ping), délai d'attente qui élargit progressivement les critères.
- **Lobbies** : invitation par lien/code, prêt/pas prêt, choix d'équipe, hôte transférable.
- **Déconnexion** : reconnexion automatique (même partie, état restauré), IA qui remplace temporairement, pause en coop, pénalité d'abandon en classé.
- **Indicateurs** : ping affiché, icône de connexion faible, message clair en cas de perte.
- **Social & modération** : blocage, signalement, chat filtré, messages rapides (pings) pour les mineurs, options de confidentialité.

## Tests réseau
Simuler latence/gigue/perte (Chrome DevTools throttling, `tc netem` sous Linux, Clumsy sous Windows) : 50 ms, 150 ms, 300 ms, 5 % de perte ; bots qui jouent en charge (100+ clients) ; tests de désynchronisation (hash d'état comparé périodiquement en lockstep/rollback).

## Erreurs fréquentes
- Client autoritaire → triche immédiate.
- Pas d'interpolation → les autres « téléportent ».
- Correction brutale à chaque paquet → tremblements ; réconcilier puis lisser.
- `Math.random()` / flottants non déterministes en lockstep/rollback → désync ; RNG à graine partagée, arithmétique déterministe.
- Envoyer tout l'état à 60 Hz à tout le monde → bande passante explosée.
