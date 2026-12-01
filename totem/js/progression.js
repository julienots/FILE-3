// Progression de Totem Clash : route des trophées, or, niveaux de cartes, deck, difficulté du bot.
import { BASE_DECK, CARD_IDS, CHIEF_IDS } from './data.js';

export const MAX_LEVEL = 5;
export const LEVEL_BONUS = 0.08; // +8 % de vie et de dégâts par niveau
export const UNLOCKS = [
  { at: 30, kind: 'card', id: 'voiture' },
  { at: 60, kind: 'chief', id: 'brikko' },
  { at: 90, kind: 'card', id: 'musique' },
  { at: 120, kind: 'card', id: 'ballon' },
  { at: 150, kind: 'chief', id: 'ressort' },
  { at: 200, kind: 'card', id: 'dino' },
];

export function unlockedAt(trophies) {
  const chiefs = ['pompon'], cards = BASE_DECK.slice();
  for (const u of UNLOCKS) if (trophies >= u.at) (u.kind === 'chief' ? chiefs : cards).push(u.id);
  return { chiefs, cards };
}
export function nextUnlock(trophies) { return UNLOCKS.find((u) => u.at > trophies) || null; }

export function reward(result, towersDestroyed = 0) {
  const base = { win: { gold: 60, trophies: 30 }, draw: { gold: 30, trophies: 5 }, lose: { gold: 15, trophies: -15 } }[result];
  return { gold: base.gold + 10 * towersDestroyed, trophies: base.trophies };
}

export function upgradeCost(level) { return level >= MAX_LEVEL ? Infinity : 40 * level * level + 40; }

export function validDeck(deck, unlockedCards) {
  return Array.isArray(deck) && deck.length === 8 && new Set(deck).size === 8 && deck.every((c) => unlockedCards.includes(c) && CARD_IDS.includes(c));
}

// Le bot suit le joueur : niveau de cartes et habileté montent avec les trophées.
export function botProfile(trophies) {
  return { level: Math.min(MAX_LEVEL, 1 + Math.floor(trophies / 120)), skill: Math.min(1, 0.25 + trophies / 400) };
}

export function migrate(save = {}) {
  const s = { trophies: 0, gold: 0, chief: 'pompon', music: true, sfx: true, deck: BASE_DECK.slice(), levels: {}, tuto: false, best: 0, ...save };
  const u = unlockedAt(s.trophies);
  if (!validDeck(s.deck, u.cards)) s.deck = BASE_DECK.slice();
  if (!u.chiefs.includes(s.chief) || !CHIEF_IDS.includes(s.chief)) s.chief = 'pompon';
  if (typeof s.levels !== 'object' || !s.levels) s.levels = {};
  return s;
}
