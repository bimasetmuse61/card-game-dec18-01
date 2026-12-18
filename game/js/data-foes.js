// data-foes.js — 27 regular foes (9 kinds x 3 epithets) and 9 bosses,
// each with a readable trait the player can plan around.

export const TRAITS = {
  shell: { name: 'Shell', text: 'Armour: takes 2 less from every card (min 1)' },
  leech: { name: 'Leech', text: 'Heals for half the damage its intent deals' },
  swift: { name: 'Swift', text: 'Its intent strikes for +3' },
  hex: { name: 'Hex', text: 'You start each turn with 1 less ink' },
  greedy: { name: 'Greedy', text: 'Your floodback cards return 1 turn sooner' },
  mirror: { name: 'Mirror', text: 'Copies the suit of your last card played' },
  thorned: { name: 'Thorned', text: 'Reflects 2 whenever you play a card' },
  drowned: { name: 'Drowned', text: 'Tide cards deal double to it; Ember half' },
  regal: { name: 'Regal', text: 'Immune to burn; intent cannot be countered below half' },
};

const FOE_KINDS = [
  { kind: 'Drift Crab', trait: 'shell', hue: 18, glyph: 'crab' },
  { kind: 'Lantern Eel', trait: 'swift', hue: 190, glyph: 'eel' },
  { kind: 'Mud Leech', trait: 'leech', hue: 120, glyph: 'leech' },
  { kind: 'Hex Hag', trait: 'hex', hue: 275, glyph: 'hag' },
  { kind: 'Tide Thief', trait: 'greedy', hue: 205, glyph: 'thief' },
  { kind: 'Glass Mimic', trait: 'mirror', hue: 320, glyph: 'mimic' },
  { kind: 'Briar Boar', trait: 'thorned', hue: 95, glyph: 'boar' },
  { kind: 'Drowned Knight', trait: 'drowned', hue: 225, glyph: 'knight' },
  { kind: 'Reef Baron', trait: 'regal', hue: 45, glyph: 'baron' },
];

const FOE_EPITHETS = ['of the Shallows', 'of the Long Ebb', 'of the Black Water'];

export const BOSSES = [
  { name: 'MOTHER OF CURRENTS', trait: 'greedy', hue: 200, glyph: 'mother', title: 'She returns everything you throw away' },
  { name: 'THE ANCHORED KING', trait: 'shell', hue: 40, glyph: 'king', title: 'He has not moved in a hundred tides' },
  { name: 'SAINT OF THE FLOOD', trait: 'regal', hue: 270, glyph: 'saint', title: 'Every card you play is a prayer she answers' },
  { name: 'THE GLASS LEVIATHAN', trait: 'mirror', hue: 315, glyph: 'leviathan', title: 'It wears your last decision as its face' },
  { name: 'OLD MAN UNDERCURRENT', trait: 'hex', hue: 160, glyph: 'oldman', title: 'He pulls swimmers down by their own strokes' },
  { name: 'THE THORN ADMIRAL', trait: 'thorned', hue: 100, glyph: 'admiral', title: 'Her fleet is a hedge; her hedge is a fleet' },
  { name: 'THE LEECH MOON', trait: 'leech', hue: 350, glyph: 'moon', title: 'It rises full and leaves you empty' },
  { name: 'CAPTAIN NEVER-DRY', trait: 'drowned', hue: 230, glyph: 'captain', title: 'Drowned nine times; the tenth is yours' },
  { name: 'THE LAST LIGHTHOUSE', trait: 'swift', hue: 55, glyph: 'lighthouse', title: 'Its beam finds you before you find the shore' },
];

export function buildFoePool() {
  const foes = [];
  for (const base of FOE_KINDS) {
    for (const epithet of FOE_EPITHETS) {
      foes.push({ name: `${base.kind} ${epithet}`, trait: base.trait, hue: base.hue, glyph: base.glyph, boss: false });
    }
  }
  return foes;
}

export const FOE_POOL_SIZE = 36; // 27 regular foes + 9 bosses

// A 9-round campaign: bosses close rounds 3, 6 and 9.
export function buildCampaign(rng) {
  const regulars = shuffle(buildFoePool(), rng);
  const bosses = shuffle([...BOSSES], rng);
  const rounds = [];
  let r = 0;
  let b = 0;
  for (let round = 1; round <= 9; round++) {
    if (round % 3 === 0) {
      const boss = bosses[b++];
      rounds.push({ ...boss, boss: true, round });
    } else {
      rounds.push({ ...regulars[r++], round });
    }
  }
  return rounds;
}

export function foeStats(round, isBoss) {
  return {
    maxHp: Math.round((26 + round * 10) * (isBoss ? 1.38 : 1)),
    atk: 1 + Math.floor(round / 2) + (isBoss ? 2 : 0),
  };
}

export function shuffle(list, rng = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
