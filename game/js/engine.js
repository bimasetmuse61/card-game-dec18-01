// engine.js — the turn engine. THE UNDERCURRENT RULE: every card you play
// drifts for two turns, then floods back into the foe's hand as its intent,
// +2 value. Combo cards are anchored and never return. That one rule makes
// every hand a decision: strike hard now, or combine and sink the card.

import { SUITS, suitBeats } from './data-cards.js';
import { buildCampaign, foeStats, TRAITS } from './data-foes.js';
import { buildStartingDeck, drawCards, draftChoices } from './deck.js';
import { detectCombos, anchoredUids } from './combos.js';
import { chooseIntent, intentDamage } from './ai.js';
import { sfx } from './audio.js';
import { spawnBurst, floatText, showBanner, shake, elementCenter } from './effects.js';

export function newGame() {
  return {
    phase: 'title', // title | play | draft | win | loss
    round: 0,
    campaign: buildCampaign(Math.random),
    hp: 42, maxHp: 42, shield: 0, thorns: 0,
    ink: 4, maxInk: 4,
    deck: [], hand: [], discard: [], drift: [],
    playedThisTurn: [], firedCombos: new Set(), anchored: new Set(),
    foe: null, intent: null, counteredThisTurn: false,
    burn: 0, turn: 1, score: 0, kills: 0, combosFired: 0, cardsPlayed: 0,
    suitCounts: {}, lastPlayedSuit: null,
    draft: [], log: [], busy: false, helpOpen: false,
    foeHandCount: 5,
  };
}

export function startRun(state) {
  Object.assign(state, newGame(), { phase: 'play' });
  state.deck = buildStartingDeck();
  startRound(state, 1);
}

export function startRound(state, round) {
  state.round = round;
  const template = state.campaign[round - 1];
  const stats = foeStats(round, template.boss);
  state.foe = { ...template, hp: stats.maxHp, maxHp: stats.maxHp, atk: stats.atk };
  state.burn = 0;
  state.drift = [];
  state.discard.push(...state.hand);
  state.hand = [];
  state.turn = 1;
  state.foeHandCount = 4 + Math.floor(Math.random() * 3);
  drawCards(state, 5);
  beginTurn(state, true);
  showBanner(template.boss ? '⚠ BOSS' : `ROUND ${round} / 9`,
    `${template.name} — ${TRAITS[template.trait].name}: ${TRAITS[template.trait].text}`,
    template.boss ? 'banner-boss' : '');
  sfx.deal();
}

function beginTurn(state, first = false) {
  state.playedThisTurn = [];
  state.firedCombos = new Set();
  state.counteredThisTurn = false;
  state.shield = Math.floor(state.shield / 2);
  state.maxInk = Math.min(8, 4 + Math.ceil(state.round / 2) + (state.turn > 3 ? 1 : 0));
  state.ink = state.maxInk - (state.foe && state.foe.trait === 'hex' ? 1 : 0);
  if (!first) drawCards(state, 2);
  state.intent = chooseIntent(state);
  if (state.intent.source === 'floodback') {
    sfx.floodback();
    showBanner('FLOODBACK!', `Your ${state.intent.card.name} returns against you — counter its suit!`, 'banner-flood');
  }
}

export function canPlay(state, card) {
  return state.phase === 'play' && !state.busy && card.cost <= state.ink;
}

export function playCard(state, card, cardEl, render) {
  if (!canPlay(state, card)) { sfx.denied(); return false; }
  state.hand = state.hand.filter((c) => c.uid !== card.uid);
  state.ink -= card.cost;
  state.playedThisTurn.push(card);
  state.cardsPlayed++;
  state.lastPlayedSuit = card.suit;
  state.suitCounts[card.suit] = (state.suitCounts[card.suit] || 0) + 1;
  sfx.play(card.suit, card.value);

  const foeEl = document.getElementById('foe-portrait');
  const foePos = foeEl ? elementCenter(foeEl) : { x: innerWidth / 2, y: 200 };
  if (cardEl) {
    const p = elementCenter(cardEl);
    spawnBurst(p.x, p.y, card.suit, 14, 0.8);
  }

  // Counter: playing the suit that beats the intent halves its strike.
  if (state.intent && suitBeats(card.suit, state.intent.card.suit) && !state.counteredThisTurn) {
    state.counteredThisTurn = true;
    sfx.counter();
    floatText(foePos.x, foePos.y - 90, 'COUNTERED! Intent halved', 'float-counter');
    state.score += 15;
  }

  let damage = card.value;
  if (state.foe.trait === 'drowned') {
    if (card.suit === 'tide') damage *= 2;
    if (card.suit === 'ember') damage = Math.ceil(damage / 2);
  }
  if (state.foe.trait === 'shell') damage = Math.max(1, damage - 2);
  applySuitEffect(state, card, foePos);
  hurtFoe(state, damage, foePos, card.suit);

  if (state.foe.trait === 'thorned') {
    hurtPlayer(state, 2, true);
    floatText(innerWidth / 2, innerHeight - 240, 'Thorns reflect 2', 'float-hurt');
  }

  // Combos anchor their cards: they sink instead of flooding back.
  const combos = detectCombos(state.playedThisTurn, state.firedCombos);
  for (const combo of combos) {
    state.firedCombos.add(combo.key);
    state.combosFired++;
    for (const uid of anchoredUids([combo])) state.anchored.add(uid);
    if (combo.damage) hurtFoe(state, combo.damage, foePos, card.suit, true);
    if (combo.heal) { state.hp = Math.min(state.maxHp, state.hp + combo.heal); floatText(innerWidth / 2, innerHeight - 260, `+${combo.heal} HP`, 'float-heal'); }
    if (combo.ink) state.ink += combo.ink;
    state.score += 40 + combo.damage * 2;
    sfx.combo();
    setTimeout(() => sfx.anchor(), 180);
    showBanner(`${combo.name}! ⚓ ANCHORED`, `${combo.cards.map((c) => c.name).join(' + ')} sink forever — no floodback`, 'banner-combo');
    spawnBurst(foePos.x, foePos.y, card.suit, 60, 1.6);
    shake(0.8);
  }

  // Unanchored played cards enter the drift: back in the foe's hand soon.
  const driftTurns = state.foe.trait === 'greedy' ? 1 : 2;
  if (!state.anchored.has(card.uid)) {
    state.drift.push({ card, timer: driftTurns });
  } else {
    state.discard.push(card);
  }

  render();
  checkFoeDeath(state, render);
  return true;
}

function applySuitEffect(state, card, foePos) {
  if (card.suit === 'ember') {
    if (state.foe.trait !== 'regal') {
      state.burn += 2;
      floatText(foePos.x + 70, foePos.y - 40, `🔥 Burn ${state.burn}`, 'float-burn');
    }
  } else if (card.suit === 'tide') {
    const ward = Math.ceil(card.value / 2);
    state.shield += ward;
    sfx.shield();
    floatText(innerWidth / 2 - 160, innerHeight - 250, `🛡 +${ward} shield`, 'float-shield');
  } else if (card.suit === 'thorn') {
    state.thorns += 3;
    floatText(innerWidth / 2 + 160, innerHeight - 250, `🌿 Thorns ${state.thorns}`, 'float-thorn');
  } else if (card.suit === 'star') {
    drawCards(state, 1);
    if (card.value >= 9) state.ink += 1;
    floatText(innerWidth / 2, innerHeight - 300, card.value >= 9 ? '✦ Draw +1 ink' : '✦ Draw a card', 'float-star');
  }
}

export function hurtFoe(state, damage, pos, suit, isCombo = false) {
  state.foe.hp -= damage;
  state.score += damage;
  sfx.hit(damage >= 10);
  floatText(pos.x + (Math.random() * 60 - 30), pos.y - 30, `-${damage}`, isCombo ? 'float-combo-dmg' : 'float-dmg');
  spawnBurst(pos.x, pos.y, suit, isCombo ? 34 : 20, 1.1);
  if (damage >= 11) shake(0.7);
  const el = document.getElementById('foe-portrait');
  if (el) { el.classList.remove('foe-hit'); void el.offsetWidth; el.classList.add('foe-hit'); }
}

export function hurtPlayer(state, damage, ignoreShield = false) {
  let remaining = damage;
  if (!ignoreShield && state.shield > 0) {
    const blocked = Math.min(state.shield, remaining);
    state.shield -= blocked;
    remaining -= blocked;
  }
  state.hp -= remaining;
  return remaining;
}

export function endTurn(state, render) {
  if (state.phase !== 'play' || state.busy) return;
  state.busy = true;
  render();

  // Burn ticks before the foe strikes.
  if (state.burn > 0 && state.foe.hp > 0) {
    const foeEl = document.getElementById('foe-portrait');
    const pos = foeEl ? elementCenter(foeEl) : { x: innerWidth / 2, y: 200 };
    hurtFoe(state, state.burn, pos, 'ember');
    state.burn = Math.max(0, state.burn - 1);
    render();
    if (checkFoeDeath(state, render)) { state.busy = false; return; }
  }

  setTimeout(() => {
    // The intent strikes: the exact card you were shown all turn.
    const dmg = intentDamage(state);
    const dealt = hurtPlayer(state, dmg);
    sfx.hurt();
    shake(dealt >= 10 ? 1.2 : 0.6);
    floatText(innerWidth / 2, innerHeight - 270,
      dealt > 0 ? `-${dealt} HP${state.counteredThisTurn ? ' (countered)' : ''}` : 'Fully shielded!',
      dealt > 0 ? 'float-hurt' : 'float-shield');
    if (state.foe.trait === 'leech' && dealt > 0) {
      const healed = Math.ceil(dealt / 2);
      state.foe.hp = Math.min(state.foe.maxHp, state.foe.hp + healed);
      floatText(innerWidth / 2, 190, `Leech heals ${healed}`, 'float-heal');
    }
    if (state.thorns > 0 && dmg > 0) {
      const foeEl = document.getElementById('foe-portrait');
      const pos = foeEl ? elementCenter(foeEl) : { x: innerWidth / 2, y: 200 };
      hurtFoe(state, state.thorns, pos, 'thorn');
      state.thorns = 0;
    }
    // Anchored cards already sank into the discard when their combo fired;
    // unanchored ones are still out in the drift, coming back as intents.
    state.anchored.clear();
    render();

    if (state.hp <= 0) { state.busy = false; loseRun(state, render); return; }
    if (checkFoeDeath(state, render)) { state.busy = false; return; }

    // The undercurrent pulls: drift timers tick toward floodback.
    for (const d of state.drift) d.timer -= 1;
    state.turn++;
    state.busy = false;
    beginTurn(state);
    sfx.deal();
    render();
  }, 650);
}

export function checkFoeDeath(state, render) {
  if (!state.foe || state.foe.hp > 0 || state.phase !== 'play') return false;
  state.kills++;
  state.score += state.foe.boss ? 300 : 120;
  const foeEl = document.getElementById('foe-portrait');
  const pos = foeEl ? elementCenter(foeEl) : { x: innerWidth / 2, y: 200 };
  for (const suit of Object.keys(SUITS)) spawnBurst(pos.x, pos.y, suit, 40, 1.8);
  shake(1.4);
  if (state.round >= 9) {
    state.phase = 'win';
    state.score += state.hp * 10;
    sfx.win();
    render();
    return true;
  }
  state.hp = Math.min(state.maxHp, state.hp + 9);
  state.draft = draftChoices();
  state.phase = 'draft';
  sfx.draft();
  render();
  return true;
}

export function pickDraft(state, card, render) {
  if (state.phase !== 'draft') return;
  state.deck.push(card);
  state.phase = 'play';
  sfx.draft();
  startRound(state, state.round + 1);
  render();
}

export function loseRun(state, render) {
  state.phase = 'loss';
  sfx.lose();
  shake(1.6);
  render();
}
