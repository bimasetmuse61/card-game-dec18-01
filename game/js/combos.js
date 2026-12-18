// combos.js — the anchor rules. A lone card floods back to the foe in two
// turns; cards played as part of a combo are ANCHORED: destroyed for good.
// Combos are the whole game: spend big and arm the foe, or combine and sink it.

export const COMBO_DEFS = [
  { id: 'surge', name: 'SURGE', text: '2 of a suit: +5 damage, both anchored' },
  { id: 'tempest', name: 'TEMPEST', text: '3 of a suit: +11 damage, heal 4, all anchored' },
  { id: 'cascade', name: 'CASCADE', text: '3 in a run (5-6-7): +7 damage, +2 ink, all anchored' },
  { id: 'echo', name: 'ECHO', text: 'Pair of equal values: +value damage, both anchored' },
];

// Look at everything played this turn; return combos not yet fired.
export function detectCombos(playedThisTurn, alreadyFired) {
  const found = [];
  const bySuit = {};
  const byValue = {};
  for (const card of playedThisTurn) {
    (bySuit[card.suit] ||= []).push(card);
    (byValue[card.value] ||= []).push(card);
  }
  for (const suit of Object.keys(bySuit)) {
    const group = bySuit[suit];
    if (group.length >= 3 && !alreadyFired.has(`tempest:${suit}`)) {
      found.push({ id: 'tempest', key: `tempest:${suit}`, name: 'TEMPEST', cards: group.slice(0, 3), damage: 11, heal: 4, ink: 0 });
    } else if (group.length === 2 && !alreadyFired.has(`surge:${suit}`)) {
      found.push({ id: 'surge', key: `surge:${suit}`, name: 'SURGE', cards: [...group], damage: 5, heal: 0, ink: 0 });
    }
  }
  const values = [...new Set(playedThisTurn.map((c) => c.value))].sort((a, b) => a - b);
  for (let i = 0; i + 2 < values.length; i++) {
    if (values[i + 1] === values[i] + 1 && values[i + 2] === values[i] + 2) {
      const key = `cascade:${values[i]}`;
      if (!alreadyFired.has(key)) {
        const cards = [values[i], values[i + 1], values[i + 2]]
          .map((v) => playedThisTurn.find((c) => c.value === v));
        found.push({ id: 'cascade', key, name: 'CASCADE', cards, damage: 7, heal: 0, ink: 2 });
      }
    }
  }
  for (const value of Object.keys(byValue)) {
    const group = byValue[value];
    const suits = new Set(group.map((c) => c.suit));
    if (group.length >= 2 && suits.size >= 2 && !alreadyFired.has(`echo:${value}`)) {
      found.push({ id: 'echo', key: `echo:${value}`, name: 'ECHO', cards: group.slice(0, 2), damage: Number(value), heal: 0, ink: 0 });
    }
  }
  return found;
}

// Which played cards a combo anchors (so they never flood back).
export function anchoredUids(combos) {
  const uids = new Set();
  for (const combo of combos) for (const card of combo.cards) uids.add(card.uid);
  return uids;
}
