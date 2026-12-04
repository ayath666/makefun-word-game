// The game's rules and state, with no drawing and no browser in it: the deck of rounds,
// the rack of word tiles, the two answer slots, the clock, sparks, streaks and score.
// step() advances one fixed step and returns what happened as bit flags, so the caller can
// react without the world knowing about screens or sound. Nothing here allocates after
// createWorld returns, except the small per-round tile arrays.
import { ADVANCE_DELAY, POINTS, ROUNDS_PER_GAME, ROUND_SECONDS, SPARKS } from './config.js';
import { WORDS } from './words.js';
import { shuffled } from './random.js';

export const EVENT_SOLVED = 1;
export const EVENT_WRONG = 2;
export const EVENT_TIMEOUT = 4;
export const EVENT_OVER = 8;

function makeRound(random, entry, deck) {
  // The two correct halves, plus six decoy halves drawn from other words' halves.
  const pool = [];
  for (const other of deck) {
    if (other === entry) continue;
    pool.push(other.first, other.second);
  }
  const decoys = shuffled(random, pool).filter((half) => half !== entry.first && half !== entry.second);
  const tiles = shuffled(random, [
    { text: entry.first, kind: 'first' },
    { text: entry.second, kind: 'second' },
    ...decoys.slice(0, 6).map((text) => ({ text, kind: 'decoy' })),
  ]).map((tile) => ({ text: tile.text, kind: tile.kind, inSlot: -1, hinted: false }));
  return { clue: entry.clue, answer: entry.first + entry.second, first: entry.first, second: entry.second, tiles };
}

export function createWorld(random) {
  const state = {
    deck: [],
    roundIndex: 0,
    round: null,
    slots: [null, null],
    score: 0,
    streak: 0,
    sparks: SPARKS,
    timeLeft: ROUND_SECONDS,
    feedback: '',
    feedbackKind: '',
    found: [],
    hintUsed: false,
    advanceTimer: 0,
    over: false,
    solvedCount: 0,
  };

  function setupRound() {
    const entry = state.deck[state.roundIndex];
    state.round = makeRound(random, entry, WORDS);
    state.slots = [null, null];
    state.timeLeft = ROUND_SECONDS;
    state.hintUsed = false;
    state.advanceTimer = 0;
    state.feedback = '';
    state.feedbackKind = '';
  }

  function reset() {
    state.deck = shuffled(random, WORDS).slice(0, ROUNDS_PER_GAME);
    state.roundIndex = 0;
    state.score = 0;
    state.streak = 0;
    state.sparks = SPARKS;
    state.feedback = '';
    state.feedbackKind = '';
    state.found = [];
    state.over = false;
    state.solvedCount = 0;
    setupRound();
  }

  /** The index of the tile holding `text` and `kind`, or -1 when it is not on the rack. */
  function findTile(text, kind) {
    for (let i = 0; i < state.round.tiles.length; i += 1) {
      const tile = state.round.tiles[i];
      if (tile.text === text && tile.kind === kind) return i;
    }
    return -1;
  }

  /** Click (or press 1-8 for) a tile: it fills the first empty slot, or leaves its slot. */
  function chooseTile(index) {
    if (state.over || state.advanceTimer > 0 || !state.round) return;
    const tile = state.round.tiles[index];
    if (!tile) return;
    if (tile.inSlot >= 0) {
      state.slots[tile.inSlot] = null;
      tile.inSlot = -1;
      return;
    }
    const slot = state.slots[0] === null ? 0 : state.slots[1] === null ? 1 : -1;
    if (slot === -1) return;
    tile.inSlot = slot;
    state.slots[slot] = index;
  }

  function clearSlots() {
    for (const tile of state.round.tiles) tile.inSlot = -1;
    state.slots = [null, null];
  }

  /** Reveal one correct half still on the rack, for a points cost, once per round. */
  function useHint() {
    if (state.over || state.advanceTimer > 0 || state.hintUsed || !state.round) return false;
    for (const tile of state.round.tiles) {
      if (tile.kind !== 'decoy' && tile.inSlot === -1) {
        tile.hinted = true;
        state.hintUsed = true;
        state.score = Math.max(0, state.score - POINTS.hintCost);
        state.feedback = `Hint: ${tile.text} belongs in this word (-${POINTS.hintCost} pts).`;
        state.feedbackKind = 'hint';
        return true;
      }
    }
    return false;
  }

  function loseSpark(reason) {
    state.sparks -= 1;
    state.streak = 0;
    if (state.sparks <= 0) {
      state.over = true;
      return EVENT_OVER;
    }
    return reason;
  }

  function nextRound() {
    state.roundIndex += 1;
    if (state.roundIndex >= state.deck.length) {
      state.over = true;
      return EVENT_OVER;
    }
    setupRound();
    return 0;
  }

  /** Check the two filled slots against the round's answer. */
  function submit() {
    if (state.over || state.advanceTimer > 0 || !state.round) return 0;
    if (state.slots[0] === null || state.slots[1] === null) {
      state.feedback = 'Fill both halves first — pick two tiles.';
      state.feedbackKind = 'info';
      return 0;
    }
    const first = state.round.tiles[state.slots[0]];
    const second = state.round.tiles[state.slots[1]];
    if (first.kind === 'first' && second.kind === 'second') {
      const gained = POINTS.solve + Math.ceil(state.timeLeft) * POINTS.perSecondLeft + state.streak * POINTS.perStreak;
      state.score += gained;
      state.streak += 1;
      state.solvedCount += 1;
      state.found.push(state.round.answer);
      state.feedback = `YES! ${state.round.answer} — +${gained} pts (streak x${state.streak}).`;
      state.feedbackKind = 'good';
      state.advanceTimer = ADVANCE_DELAY;
      return EVENT_SOLVED;
    }
    clearSlots();
    state.feedback = `"${first.text}${second.text}" is not the word — the clue wants something else.`;
    state.feedbackKind = 'bad';
    return loseSpark(EVENT_WRONG);
  }

  /**
   * One fixed step. The clock runs while a round is open; a solved round waits out its
   * banner, then the next round's tiles arrive.
   */
  function step(dt) {
    if (state.over) return 0;
    if (state.advanceTimer > 0) {
      state.advanceTimer -= dt;
      if (state.advanceTimer <= 0) return nextRound();
      return 0;
    }
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.feedback = `Out of time! The word was ${state.round.answer}.`;
      state.feedbackKind = 'bad';
      const lost = loseSpark(EVENT_TIMEOUT);
      if (state.over) return lost;
      return nextRound() | lost;
    }
    return 0;
  }

  reset();
  return { state, reset, step, chooseTile, clearSlots, useHint, submit, findTile };
}
