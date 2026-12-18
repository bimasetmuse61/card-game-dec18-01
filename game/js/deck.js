// deck.js — building, shuffling, drawing and drafting the player's deck
// from the 480-card pool; discard reshuffles back in when the deck runs dry.

import { SUIT_IDS, makeCard } from './data-cards.js';
import { shuffle } from './data-foes.js';

// A fair opening deck: every suit, a spread of values, pairs to combo with.
export function buildStartingDeck(rng = Math.random) {
  const deck = [];
  const values = [3, 4, 5, 6, 7, 8];
  for (const suit of SUIT_IDS) {
    for (const value of values) {
      deck.push(makeCard(suit, value, Math.floor(rng() * 10)));
    }
  }
  // Two court cards to tempt you: huge now, huge floodback later.
  deck.push(makeCard('ember', 12, 2));
  deck.push(makeCard('star', 11, 5));
  return shuffle(deck, rng);
}

export function drawCards(state, count) {
  const drawn = [];
  for (let i = 0; i < count; i++) {
    if (state.hand.length >= 7) break;
    if (state.deck.length === 0) {
      if (state.discard.length === 0) break;
      state.deck = shuffle(state.discard);
      state.discard = [];
      state.log.push('Discard reshuffled into the deck.');
    }
    const card = state.deck.pop();
    card.justDrawn = true;
    state.hand.push(card);
    drawn.push(card);
  }
  return drawn;
}

// Three draft choices after a win: one safe, one wild, one court card.
export function draftChoices(rng = Math.random) {
  const suit = () => SUIT_IDS[Math.floor(rng() * SUIT_IDS.length)];
  return [
    makeCard(suit(), 5 + Math.floor(rng() * 4), Math.floor(rng() * 10)),
    makeCard(suit(), 8 + Math.floor(rng() * 4), Math.floor(rng() * 10)),
    makeCard(suit(), 11 + Math.floor(rng() * 3), Math.floor(rng() * 10)),
  ];
}
