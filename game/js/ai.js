// ai.js — the foe's readable brain. Its intent is always face-up: you see
// the exact card it will strike with, its suit, and what counters it.
// Floodback cards you fed it come back as intents first, marked and stronger.

import { SUITS, SUIT_IDS, makeCard } from './data-cards.js';

// Choose next turn's intent. Returned drift cards take priority: the foe
// plays YOUR card back at you, +2 value, suit unchanged so you can counter it.
export function chooseIntent(state) {
  const returned = state.drift.find((d) => d.timer <= 0);
  if (returned) {
    state.drift = state.drift.filter((d) => d !== returned);
    const card = { ...returned.card, value: returned.card.value + 2, floodback: true };
    return { card, source: 'floodback' };
  }
  const foe = state.foe;
  let suit;
  if (foe.trait === 'mirror' && state.lastPlayedSuit) {
    suit = state.lastPlayedSuit;
  } else {
    // Foes favour the suit that counters what you played most this fight.
    const counts = state.suitCounts || {};
    const favourite = SUIT_IDS.slice().sort((a, b) => (counts[b] || 0) - (counts[a] || 0))[0];
    suit = Math.random() < 0.45 && counts[favourite] ? SUITS[favourite].counteredBy
      : SUIT_IDS[Math.floor(Math.random() * SUIT_IDS.length)];
  }
  const spread = Math.floor(Math.random() * 4);
  const value = Math.max(3, Math.min(13, 3 + foe.atk + spread + Math.floor(state.round / 4)));
  return { card: makeCard(suit, value, Math.floor(Math.random() * 10)), source: 'foe' };
}

export function intentDamage(state) {
  if (!state.intent) return 0;
  let dmg = state.intent.card.value;
  if (state.foe.trait === 'swift') dmg += 3;
  if (state.counteredThisTurn) dmg = Math.ceil(dmg / 2);
  return dmg;
}

export function intentHint(state) {
  if (!state.intent) return '';
  const suit = SUITS[state.intent.card.suit];
  const counter = SUITS[suit.counteredBy];
  return `Counter with ${counter.name} to halve it`;
}
