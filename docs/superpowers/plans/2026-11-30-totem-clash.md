# Totem Clash Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un jeu mobile 1v1 « Chef piloté + cartes de renforts » dans une chambre de jouets, jouable dans le navigateur.

**Architecture:** Simulation pure (`totem/js/clash.js`) testée sous Node, rendu Three.js toon « plastique » et interface DOM dans `totem/js/main.js`. Modules génériques repris de `boum/` (toon, fx, audio, input).

**Tech Stack:** JavaScript ES modules, Three.js r160 (vendored), node:test (Node 22), Playwright (Chromium préinstallé).

**Spec:** `docs/superpowers/specs/2026-11-30-totem-clash-design.md`

## Global Constraints
- Grille 15 × 27, rivière ligne 13, ponts colonnes 2, 7, 12 ; symétrie centrale exacte.
- Piles : départ 5, +1 / 2,8 s, max 10, ×2 pendant les 60 dernières secondes ; match 180 s.
- Pose d'une unité : sur sa moitié uniquement (équipe 0 : z > 0.5 ; équipe 1 : z < -0.5), case marchable.
- Mêlée (portée < 1) ne touche pas les volants. Catapulte : bâtiments seulement.
- Chef K.O. → réapparition 5 s devant son Totem.
- Textes en français, police Lilita One, palette de la spec.

## Review Focus
- Carte jouée sans assez de piles → refusée, main et piles inchangées (test tâche 2).
- Pose sur la moitié adverse, sur la rivière ou un obstacle → refusée (test tâche 2).
- Unité dont la cible meurt pendant son attaque → retarget sans erreur (test tâche 3).
- Totem détruit pendant l'Aube / au même instant que le chrono → une seule fin, bon vainqueur (test tâche 5).
- Bot avec piles pleines et aucune menace → joue quand même (pas de blocage à 10) (test tâche 6).

---

### Task 1: Carte du tapis
**Files:** Create `totem/js/layout.js`, `totem/test/clash.test.js`, `totem/package.json`; copy `boum/js/{toon,fx,audio,input}.js`, `boum/vendor/*`, `boum/fonts/*`.
**Produces:** `ROWS`, `W=15`, `H=27`, `toWorld(c,r)`, `toTile(x,z)`, `createLevel()` → `{ grid, at, blocksGround(c,r), buildings: [{team, kind:'totem'|'cube', x, z, size}] }`.
- [ ] Tests : dimensions, symétrie centrale, 3 bâtiments par camp, ponts traversables, rivière bloquante.
- [ ] Voir échouer, implémenter, voir passer, commit.

### Task 2: Piles, deck, pose de cartes
**Files:** Create `totem/js/data.js` (`CHIEFS`, `CARDS`), `totem/js/clash.js` (`createClash(opts)`).
**Produces:** `m.players[t] = { energy, hand:[id×4], queue:[id×4] }`, `m.playCard(team, handIndex, x, z) → bool`, `m.update(dt)`, `m.units`, `m.drain()`.
- [ ] Tests : piles montent à 1/2,8 s et plafonnent à 10 ; carte trop chère refusée sans effet ; pose interdite chez l'adversaire / rivière ; carte jouée remplacée par la tête de file et remise en fin ; Pions = 3 unités.

### Task 3: Unités et tours
**Produces:** unités `{ team, card, x, z, hp, maxHp, flying, target }`, bâtiments `{ hp, maxHp, dead }`.
- [ ] Tests : une unité avance vers le camp adverse par un pont ; attaque l'ennemi à portée ; mêlée ignore les volants ; catapulte ignore les unités ; tour tire sur l'ennemi proche ; retarget quand la cible meurt.

### Task 4: Chefs et sorts
**Produces:** `m.chiefs[t]`, `m.fire(chief, dx, dz)`, chef K.O. → `respawnT = 5`.
- [ ] Tests : tir du chef blesse une unité ennemie ; K.O. et réapparition devant le Totem ; Pétard blesse en zone (bâtiments moins) ; Bille roule et touche les unités au sol sur sa ligne.

### Task 5: Fin de match
- [ ] Tests : Totem détruit → fin immédiate, vainqueur ; chrono à 0 → plus de tours détruites gagne, puis dégâts au Totem, sinon égalité ; Aube double les piles ; une seule fin.

### Task 6: Bot
- [ ] Tests : 3 parties bot contre bot finissent sans NaN ni unité dans un obstacle ; le bot joue des cartes ; équilibre des deux camps sur 100 parties (40–60 %).

### Task 7: Rendu jouets
**Files:** Create `totem/js/toys.js` (chefs, unités, bâtiments), `totem/js/room.js` (tapis, chambre, lumières) ; modifier `toon.js` (`plastic(color)` : toon + liseré + reflet).
- [ ] Capture de chaque modèle, contrôle de la grille visuelle.

### Task 8: Interface et câblage
**Files:** Create `totem/index.html`, `totem/css/style.css`, `totem/js/main.js`.
- [ ] Menu avec le lore, choix du Chef, HUD (main de cartes glissables, barre de piles, chrono, tours), écran de fin, pause, réglages.

### Task 9: Vérification et publication
**Files:** Create `totem/test/navigateur.cjs`, `totem/README.md`.
- [ ] Test navigateur de bout en bout (poser une carte, piloter le Chef, partie complète, zéro erreur), captures notées, publication.
