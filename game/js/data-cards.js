// data-cards.js — the four suits, their counter-cycle, and the procedural
// pool of 480 named cards (4 suits x 12 values x 10 epithets).

export const SUITS = {
  ember: {
    id: 'ember', name: 'Ember', color: '#ff7a3c', deep: '#7a2408', glow: '#ffb37a',
    beats: 'thorn', counteredBy: 'tide',
    verb: 'Burn', effect: 'Foe burns: +2 damage at turn end',
    shape: 'M50 4 C62 26 84 38 84 62 A34 34 0 1 1 16 62 C16 42 34 30 42 14 C46 26 52 30 56 34 C54 22 52 12 50 4 Z',
    nouns: ['Cinder', 'Pyre', 'Brand', 'Coal', 'Flare', 'Ash', 'Kiln', 'Spark', 'Torch', 'Ember'],
  },
  tide: {
    id: 'tide', name: 'Tide', color: '#38c8e8', deep: '#0a3d5c', glow: '#a5ecff',
    beats: 'ember', counteredBy: 'star',
    verb: 'Ward', effect: 'Gain shield equal to half its value',
    shape: 'M50 4 C62 26 84 46 84 66 A34 30 0 1 1 16 66 C16 46 38 26 50 4 Z',
    nouns: ['Wave', 'Current', 'Riptide', 'Lagoon', 'Surge', 'Brine', 'Whirl', 'Delta', 'Mist', 'Tide'],
  },
  thorn: {
    id: 'thorn', name: 'Thorn', color: '#7ee06a', deep: '#1d4d14', glow: '#c8ffb4',
    beats: 'star', counteredBy: 'ember',
    verb: 'Bristle', effect: 'Thorns: reflect 3 when the foe strikes',
    shape: 'M50 2 L62 38 L96 30 L68 56 L88 92 L50 70 L12 92 L32 56 L4 30 L38 38 Z',
    nouns: ['Briar', 'Vine', 'Root', 'Barb', 'Thicket', 'Seed', 'Fern', 'Hedge', 'Spine', 'Thorn'],
  },
  star: {
    id: 'star', name: 'Star', color: '#c99aff', deep: '#3d1a6e', glow: '#ecd9ff',
    beats: 'tide', counteredBy: 'thorn',
    verb: 'Glimmer', effect: 'Draw a card; big stars also grant ink',
    shape: 'M50 0 L60 40 L100 50 L60 60 L50 100 L40 60 L0 50 L40 40 Z',
    nouns: ['Comet', 'Nova', 'Orbit', 'Zenith', 'Aurora', 'Eclipse', 'Meteor', 'Halo', 'Quasar', 'Star'],
  },
};

export const SUIT_IDS = Object.keys(SUITS);

// Ten epithets per suit: with 12 values (2..13) that is 120 cards a suit.
const EPITHETS = {
  ember: ['Smouldering', 'Roaring', 'White-Hot', 'Hungry', 'Patient', 'Reckless', 'Ancient', 'Dancing', 'Furious', 'Last'],
  tide: ['Silent', 'Pulling', 'Moonlit', 'Bottomless', 'Patient', 'Turning', 'Glass', 'Hungry', 'Distant', 'First'],
  thorn: ['Patient', 'Twisting', 'Iron', 'Sleeping', 'Hungry', 'Ancient', 'Velvet', 'Crooked', 'Quiet', 'Last'],
  star: ['Falling', 'Distant', 'Burning', 'Patient', 'Hidden', 'First', 'Last', 'Wandering', 'Silent', 'Bright'],
};

const RANK_WORDS = { 11: 'Jack', 12: 'Queen', 13: 'King' };

export function cardCost(value) {
  return Math.max(1, Math.ceil(value / 3));
}

export function makeCard(suitId, value, epithetIndex) {
  const suit = SUITS[suitId];
  const noun = suit.nouns[(value + epithetIndex) % suit.nouns.length];
  const epithet = EPITHETS[suitId][epithetIndex % EPITHETS[suitId].length];
  return {
    uid: `${suitId}-${value}-${epithetIndex}-${Math.floor(Math.random() * 1e9)}`,
    suit: suitId,
    value,
    cost: cardCost(value),
    rank: RANK_WORDS[value] || String(value),
    name: `${epithet} ${noun}`,
    floodback: false,
  };
}

// The full honest pool: every suit/value/epithet combination, 480 cards.
export function buildCardPool() {
  const pool = [];
  for (const suitId of SUIT_IDS) {
    for (let value = 2; value <= 13; value++) {
      for (let e = 0; e < 10; e++) pool.push(makeCard(suitId, value, e));
    }
  }
  return pool;
}

export const CARD_POOL_SIZE = 480;

export function counterSuitFor(suitId) {
  return SUITS[suitId].counteredBy;
}

export function suitBeats(a, b) {
  return SUITS[a].beats === b;
}
