import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unlockedAt, reward, upgradeCost, MAX_LEVEL, validDeck, botProfile, migrate, UNLOCKS } from '../js/progression.js';

test('au départ : Pompon et les 8 cartes de base', () => {
  const u = unlockedAt(0);
  assert.deepEqual(u.chiefs, ['pompon']);
  assert.equal(u.cards.length, 8);
  assert.ok(!u.cards.includes('dino'));
});
test('la route des trophées débloque Chefs et cartes dans l\'ordre', () => {
  assert.ok(unlockedAt(60).chiefs.includes('brikko'));
  assert.ok(unlockedAt(150).chiefs.includes('ressort'));
  assert.ok(unlockedAt(30).cards.includes('voiture'));
  assert.ok(unlockedAt(200).cards.includes('dino'));
  const t = UNLOCKS.map((x) => x.at);
  assert.deepEqual(t, t.slice().sort((a, b) => a - b));
});
test('récompenses : victoire > égalité > défaite, bonus par tour détruite', () => {
  const v = reward('win', 2), e = reward('draw', 0), d = reward('lose', 1);
  assert.ok(v.gold > e.gold && e.gold > d.gold);
  assert.equal(reward('win', 2).gold - reward('win', 0).gold, 20);
  assert.ok(v.trophies > 0 && d.trophies < 0);
});
test('amélioration : coût croissant, niveau 5 maximum', () => {
  assert.equal(MAX_LEVEL, 5);
  assert.ok(upgradeCost(2) > upgradeCost(1));
  assert.equal(upgradeCost(MAX_LEVEL), Infinity);
});
test('un deck valide : 8 cartes différentes, toutes débloquées', () => {
  const base = unlockedAt(0).cards;
  assert.equal(validDeck(base, base), true);
  assert.equal(validDeck(base.slice(0, 7), base), false);
  assert.equal(validDeck([...base.slice(0, 7), base[0]], base), false);
  assert.equal(validDeck([...base.slice(0, 7), 'dino'], base), false);
});
test('le bot monte en niveau et en habileté avec les trophées', () => {
  const a = botProfile(0), b = botProfile(400);
  assert.ok(b.level > a.level && b.skill > a.skill);
  assert.ok(b.level <= MAX_LEVEL && b.skill <= 1);
});
test('une ancienne sauvegarde est complétée sans rien perdre', () => {
  const s = migrate({ trophies: 75, chief: 'pompon', music: false });
  assert.equal(s.trophies, 75); assert.equal(s.music, false);
  assert.equal(typeof s.gold, 'number'); assert.equal(s.deck.length, 8);
  assert.ok(s.levels && typeof s.levels === 'object');
});
