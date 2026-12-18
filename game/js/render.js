// render.js — draws the whole table as DOM: foe portrait and intent at the
// top, the drift queue (your cards coming back), your big legible hand at
// the bottom, and the title / draft / win / loss screens over it.

import { SUITS, counterSuitFor } from './data-cards.js';
import { TRAITS } from './data-foes.js';
import { COMBO_DEFS } from './combos.js';
import { intentDamage, intentHint } from './ai.js';

export function suitSvg(suitId, size = 44) {
  const suit = SUITS[suitId];
  return `<svg class="suit-icon" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
    <path d="${suit.shape}" fill="${suit.color}" stroke="${suit.glow}" stroke-width="3"/></svg>`;
}

// One card face: huge value, suit shape+colour, ink cost, name, effect.
// Legible at thumbnail size is the point: value and shape carry the read.
export function cardHtml(card, opts = {}) {
  const suit = SUITS[card.suit];
  const classes = ['card', `suit-${card.suit}`];
  if (opts.unplayable) classes.push('unplayable');
  if (opts.small) classes.push('card-small');
  if (card.floodback) classes.push('floodback-card');
  if (card.justDrawn) classes.push('just-drawn');
  const key = opts.keyHint ? `<div class="card-key">${opts.keyHint}</div>` : '';
  return `<div class="${classes.join(' ')}" ${opts.uid ? `data-uid="${card.uid}"` : ''}
      style="--suit:${suit.color};--suit-deep:${suit.deep};--suit-glow:${suit.glow}"
      role="button" aria-label="${card.name}, ${suit.name} ${card.value}, costs ${card.cost} ink">
    <div class="card-cost" title="Ink cost">${card.cost}</div>
    ${card.floodback ? '<div class="floodback-tag">YOUR CARD, RETURNED</div>' : ''}
    <div class="card-value">${card.value}</div>
    <div class="card-suit">${suitSvg(card.suit, opts.small ? 30 : 44)}</div>
    <div class="card-name">${card.name}</div>
    <div class="card-suitname">${suit.name} · ${card.rank}</div>
    <div class="card-effect">${suit.verb}: ${suit.effect}</div>
    ${key}
  </div>`;
}

function foePortraitHtml(foe) {
  // Procedural foe: layered SVG shapes tinted by the foe's hue.
  const h = foe.hue;
  return `<svg viewBox="0 0 200 200" class="foe-svg" aria-hidden="true">
    <defs>
      <radialGradient id="foeGrad" cx="50%" cy="38%">
        <stop offset="0%" stop-color="hsl(${h} 85% 62%)"/>
        <stop offset="65%" stop-color="hsl(${h} 70% 34%)"/>
        <stop offset="100%" stop-color="hsl(${h} 80% 16%)"/>
      </radialGradient>
    </defs>
    <path d="M100 8 L128 52 L176 38 L152 84 L188 118 L140 128 L146 178 L100 150 L54 178 L60 128 L12 118 L48 84 L24 38 L72 52 Z"
      fill="url(#foeGrad)" stroke="hsl(${h} 90% 72%)" stroke-width="3"/>
    <circle cx="72" cy="92" r="13" fill="#0b1020"/><circle cx="128" cy="92" r="13" fill="#0b1020"/>
    <circle cx="72" cy="92" r="6" fill="hsl(${h} 100% 78%)"/><circle cx="128" cy="92" r="6" fill="hsl(${h} 100% 78%)"/>
    <path d="M62 138 Q100 118 138 138 L128 152 L112 140 L100 154 L88 140 L72 152 Z" fill="#0b1020" opacity="0.85"/>
    ${foe.boss ? `<path d="M58 34 L74 6 L92 30 L100 2 L108 30 L126 6 L142 34 L128 46 L72 46 Z" fill="#ffd75e" stroke="#a87b12" stroke-width="2"/>` : ''}
  </svg>`;
}

function hpBar(hp, maxHp, className) {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar ${className}"><div class="hpbar-fill" style="width:${pct}%"></div>
    <span class="hpbar-text">${Math.max(0, hp)} / ${maxHp}</span></div>`;
}

function driftHtml(state) {
  if (!state.drift.length) {
    return `<div class="drift-empty">🌊 Drift empty — nothing coming back… yet</div>`;
  }
  const chips = state.drift.map((d) => {
    const suit = SUITS[d.card.suit];
    const when = d.timer <= 0 ? 'RETURNS NOW' : d.timer === 1 ? 'next turn' : `in ${d.timer} turns`;
    return `<div class="drift-chip ${d.timer <= 1 ? 'drift-soon' : ''}" style="--suit:${suit.color}">
      ${suitSvg(d.card.suit, 20)}<b>${d.card.value}</b><span>${d.card.name}</span><em>${when}</em></div>`;
  }).join('');
  return `<div class="drift-label">🌀 DRIFT — floods back as intents (+2):</div>${chips}`;
}

export function renderTable(state, root) {
  const foe = state.foe;
  const intent = state.intent;
  const counter = intent ? SUITS[counterSuitFor(intent.card.suit)] : null;
  const foeBacks = Array.from({ length: state.foeHandCount }, (_, i) =>
    `<div class="card-back" style="transform:rotate(${(i - 2) * 7}deg) translateY(${Math.abs(i - 2) * 4}px)">🌀</div>`).join('');
  const hand = state.hand.map((card, i) =>
    cardHtml(card, { uid: true, keyHint: i + 1, unplayable: card.cost > state.ink || state.busy })).join('');
  const inkPips = Array.from({ length: state.maxInk }, (_, i) =>
    `<span class="ink-pip ${i < state.ink ? 'ink-full' : ''}">◆</span>`).join('');

  root.innerHTML = `
  <div id="topbar">
    <div class="brand">🌀 UNDERCURRENT</div>
    <div class="top-stat">ROUND <b>${state.round}/9</b>${foe && foe.boss ? ' <span class="boss-tag">BOSS</span>' : ''}</div>
    <div class="top-stat">TURN <b>${state.turn}</b></div>
    <div class="top-stat">SCORE <b>${state.score}</b></div>
    <div class="top-stat">DECK <b>${state.deck.length}</b></div>
    <button id="help-btn" class="small-btn">? How to play (H)</button>
    <button id="mute-btn" class="small-btn">🔊 (M)</button>
  </div>

  <div id="foe-row">
    <div id="foe-hand"><div class="row-label">FOE HAND</div><div class="foe-backs">${foeBacks}</div></div>
    <div id="foe-center">
      <div id="foe-portrait" class="${foe && foe.boss ? 'is-boss' : ''}">${foe ? foePortraitHtml(foe) : ''}</div>
      <div id="foe-name">${foe ? foe.name : ''}</div>
      ${foe ? hpBar(foe.hp, foe.maxHp, 'foe-hp') : ''}
      <div id="foe-trait">${foe ? `<b>${TRAITS[foe.trait].name}</b> — ${TRAITS[foe.trait].text}` : ''}
        ${state.burn > 0 ? `<span class="burn-tag">🔥 BURN ${state.burn}</span>` : ''}</div>
    </div>
    <div id="intent-box">
      <div class="row-label intent-label">⚠ FOE INTENT — strikes end of turn</div>
      ${intent ? `<div class="intent-wrap ${state.counteredThisTurn ? 'intent-countered' : ''}">
          ${cardHtml(intent.card, { small: true })}
          <div class="intent-dmg">${state.counteredThisTurn ? 'COUNTERED → ' : ''}${intentDamage(state)} DAMAGE</div>
          <div class="intent-hint" style="--suit:${counter.color}">${suitSvg(counter.id, 18)} ${intentHint(state)}</div>
        </div>` : ''}
    </div>
  </div>

  <div id="drift-row">${driftHtml(state)}</div>

  <div id="player-row">
    <div id="player-stats">
      <div class="player-label">YOU ${state.shield > 0 ? `<span class="shield-tag">🛡 ${state.shield}</span>` : ''}
        ${state.thorns > 0 ? `<span class="thorn-tag">🌿 ${state.thorns}</span>` : ''}</div>
      ${hpBar(state.hp, state.maxHp, 'player-hp')}
      <div id="ink-row"><span class="ink-label">INK</span>${inkPips}<b>${state.ink}/${state.maxInk}</b></div>
      <div id="combo-legend">${COMBO_DEFS.map((c) => `<div><b>${c.name}</b> ${c.text}</div>`).join('')}</div>
    </div>
    <div id="hand">${hand || '<div class="hand-empty">No cards — end the turn to draw</div>'}</div>
    <div id="turn-controls">
      <button id="end-turn" ${state.busy ? 'disabled' : ''}>END TURN ⏎<span>foe intent strikes</span></button>
      <div class="controls-hint">Click a card or press 1–7.<br>Combo cards ⚓ anchor &amp; sink.<br>Lone cards flood back +2.</div>
    </div>
  </div>`;
  for (const card of state.hand) card.justDrawn = false;
}

export function renderTitle(root) {
  const suitRow = Object.values(SUITS).map((s) =>
    `<div class="title-suit" style="--suit:${s.color}">${suitSvg(s.id, 54)}<b>${s.name}</b><span>beats ${SUITS[s.beats].name}</span></div>`).join('');
  root.innerHTML = `
  <div class="screen title-screen">
    <div class="title-kicker">EVERY CARD YOU PLAY COMES BACK</div>
    <h1 class="game-title">UNDER<span>CURRENT</span></h1>
    <p class="title-hook">Every card you play floods back into the enemy's hand
      <b>two turns later, +2 stronger</b> — unless you <b>⚓ anchor</b> it with a combo.
      Spend your biggest card now, and you arm the foe. Combine, and it sinks forever.</p>
    <div class="title-suits">${suitRow}</div>
    <div class="title-counts">480 cards · 36 foes · 9 bosses · 9 rounds · combos: SURGE / TEMPEST / CASCADE / ECHO</div>
    <button id="start-btn" class="big-btn">▶ DIVE IN (Enter)</button>
    <div class="title-controls">Mouse: click cards · Keys 1–7 play · Space/Enter ends turn · H help · M mute</div>
  </div>`;
}

export function renderDraft(state, root) {
  root.innerHTML = `
  <div class="screen draft-screen">
    <h2 class="screen-title">🏆 ${state.foe.name} SUNK!</h2>
    <p class="screen-sub">Round ${state.round} cleared · +9 HP · Score ${state.score} · Choose a card for your deck:</p>
    <div class="draft-cards">${state.draft.map((card, i) =>
      `<div class="draft-choice" data-draft="${i}">${cardHtml(card, { keyHint: i + 1 })}</div>`).join('')}</div>
    <p class="screen-sub">Big cards hit hard — and flood back harder. Combos anchor them.</p>
  </div>`;
}

export function renderEnd(state, root) {
  const won = state.phase === 'win';
  root.innerHTML = `
  <div class="screen end-screen ${won ? 'win-screen' : 'loss-screen'}">
    <div class="end-emoji">${won ? '👑🌊✨' : '🌀💀🌊'}</div>
    <h2 class="screen-title">${won ? 'YOU RULE THE UNDERCURRENT!' : 'THE CURRENT TAKES YOU'}</h2>
    <p class="screen-sub">${won
      ? 'All 9 rounds cleared — every boss sunk, every floodback answered.'
      : `Sunk in round ${state.round} by ${state.foe ? state.foe.name : 'the deep'}. Your own cards came back for you.`}</p>
    <div class="end-stats">
      <div><b>${state.score}</b><span>FINAL SCORE</span></div>
      <div><b>${state.kills}</b><span>FOES SUNK</span></div>
      <div><b>${state.combosFired}</b><span>COMBOS ANCHORED</span></div>
      <div><b>${state.cardsPlayed}</b><span>CARDS PLAYED</span></div>
      <div><b>${Math.max(0, state.hp)}</b><span>HP LEFT</span></div>
    </div>
    <button id="restart-btn" class="big-btn">${won ? '▶ DIVE AGAIN (Enter)' : '▶ TRY AGAIN (Enter)'}</button>
  </div>`;
}

export function renderHelp(root) {
  root.innerHTML = `
  <div class="screen help-screen">
    <h2 class="screen-title">HOW TO PLAY</h2>
    <div class="help-grid">
      <div><h3>🌀 The Undercurrent</h3><p>Every card you play drifts for <b>2 turns</b>, then floods back as the foe's
        intent, <b>+2 value</b>, marked YOUR CARD, RETURNED. The drift queue shows exactly what is coming.</p></div>
      <div><h3>⚓ Anchor with combos</h3><p>${COMBO_DEFS.map((c) => `<b>${c.name}</b> — ${c.text}.`).join('<br>')}
        Anchored cards sink forever and never flood back.</p></div>
      <div><h3>⚠ Read the intent</h3><p>The foe's next strike is face-up all turn. Play the suit that beats it
        (Ember→Thorn→Star→Tide→Ember) to <b>halve</b> the damage.</p></div>
      <div><h3>◆ Ink &amp; suits</h3><p>Cards cost ink (top-left gem). Ember burns, Tide shields,
        Thorn reflects, Star draws. Survive 9 rounds; bosses close rounds 3, 6 and 9.</p></div>
    </div>
    <button id="close-help" class="big-btn">BACK (H / Esc)</button>
  </div>`;
}
