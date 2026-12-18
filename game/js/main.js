// main.js — boot, mouse/keyboard input, screen routing, and the staged
// screenshot states (?shot=cover|title|win|loss) used for the entry photos.

import { newGame, startRun, playCard, endTurn, pickDraft } from './engine.js';
import { renderTable, renderTitle, renderDraft, renderEnd, renderHelp } from './render.js';
import { initEffects, spawnBurst, spawnRain } from './effects.js';
import { ensureAudio, toggleMute, isMuted, sfx } from './audio.js';
import { makeCard } from './data-cards.js';
import { BOSSES } from './data-foes.js';

const root = document.getElementById('table-root');
const state = newGame();
window.__undercurrent = state; // for play-testing in the console

export function render() {
  if (state.helpOpen) { renderHelp(root); bindScreenButtons(); return; }
  if (state.phase === 'title') renderTitle(root);
  else if (state.phase === 'draft') renderDraft(state, root);
  else if (state.phase === 'win' || state.phase === 'loss') renderEnd(state, root);
  else renderTable(state, root);
  bindScreenButtons();
}

function bindScreenButtons() {
  const on = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
  on('start-btn', () => { ensureAudio(); sfx.click(); startRun(state); render(); });
  on('restart-btn', () => { ensureAudio(); sfx.click(); startRun(state); render(); });
  on('end-turn', () => { ensureAudio(); endTurn(state, render); });
  on('help-btn', () => { state.helpOpen = true; render(); });
  on('close-help', () => { state.helpOpen = false; render(); });
  on('mute-btn', (e) => { ensureAudio(); e.target.textContent = toggleMute() ? '🔇 (M)' : '🔊 (M)'; });
  root.querySelectorAll('#hand .card').forEach((el) => {
    el.addEventListener('click', () => {
      ensureAudio();
      const card = state.hand.find((c) => c.uid === el.dataset.uid);
      if (card) playCard(state, card, el, render);
    });
  });
  root.querySelectorAll('.draft-choice').forEach((el) => {
    el.addEventListener('click', () => { ensureAudio(); pickDraft(state, state.draft[Number(el.dataset.draft)], render); });
  });
}

window.addEventListener('keydown', (e) => {
  ensureAudio();
  const key = e.key.toLowerCase();
  if (key === 'm') { toggleMute(); render(); return; }
  if (key === 'h' || (key === 'escape' && state.helpOpen)) { state.helpOpen = !state.helpOpen; render(); return; }
  if (state.helpOpen) return;
  if (state.phase === 'title' || state.phase === 'win' || state.phase === 'loss') {
    if (key === 'enter' || key === ' ') { e.preventDefault(); startRun(state); render(); }
    return;
  }
  if (state.phase === 'draft') {
    const idx = Number(key) - 1;
    if (state.draft[idx]) pickDraft(state, state.draft[idx], render);
    return;
  }
  if (state.phase === 'play') {
    if (key === ' ' || key === 'enter') { e.preventDefault(); endTurn(state, render); return; }
    const idx = Number(key) - 1;
    const card = state.hand[idx];
    if (card) {
      const el = root.querySelectorAll('#hand .card')[idx];
      playCard(state, card, el, render);
    }
  }
});

window.addEventListener('pointerdown', ensureAudio, { once: true });

// ---- staged states for screenshots: real game states, arranged rich ----
function stageCover() {
  startRun(state);
  state.round = 6;
  const boss = BOSSES[0];
  state.foe = { ...boss, boss: true, round: 6, hp: 47, maxHp: 85, atk: 8 };
  state.hp = 29; state.shield = 7; state.thorns = 3; state.burn = 4;
  state.ink = 5; state.maxInk = 6; state.turn = 4; state.score = 1240;
  state.hand = [
    makeCard('ember', 9, 1), makeCard('tide', 7, 3), makeCard('thorn', 8, 0),
    makeCard('star', 12, 5), makeCard('ember', 6, 4),
  ];
  state.hand.forEach((c) => { c.justDrawn = false; });
  state.intent = { card: { ...makeCard('tide', 11, 2), floodback: true }, source: 'floodback' };
  state.drift = [
    { card: makeCard('star', 10, 7), timer: 1 },
    { card: makeCard('thorn', 5, 2), timer: 2 },
    { card: makeCard('ember', 13, 9), timer: 2 },
  ];
  state.foeHandCount = 5;
  render();
  const banner = document.getElementById('banner');
  banner.className = 'show banner-combo';
  banner.innerHTML = '<div class="banner-main">SURGE! ⚓ ANCHORED</div>' +
    '<div class="banner-sub">Two Ember cards sink forever — no floodback!</div>';
  setTimeout(() => {
    spawnBurst(innerWidth / 2, 190, 'ember', 70, 1.7);
    spawnBurst(innerWidth / 2 - 260, 420, 'tide', 36, 1.2);
    spawnBurst(innerWidth / 2 + 280, 420, 'star', 36, 1.2);
  }, 60);
}

function stageEnd(won) {
  startRun(state);
  state.round = won ? 9 : 6;
  state.foe = { ...BOSSES[2], boss: true, round: state.round, hp: won ? 0 : 43, maxHp: 150, atk: 9 };
  state.phase = won ? 'win' : 'loss';
  state.hp = won ? 18 : 0;
  state.score = won ? 2840 : 1315;
  state.kills = won ? 9 : 5;
  state.combosFired = won ? 14 : 8;
  state.cardsPlayed = won ? 47 : 31;
  render();
  const banner = document.getElementById('banner');
  banner.className = '';
  banner.innerHTML = '';
  setTimeout(() => {
    spawnRain(won ? 'star' : 'tide', 110);
    spawnBurst(innerWidth / 2, 240, won ? 'ember' : 'tide', 70, 1.6);
  }, 60);
}

initEffects(document.getElementById('fx-canvas'));
const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'cover') stageCover();
else if (shot === 'win') stageEnd(true);
else if (shot === 'loss') stageEnd(false);
else render();
