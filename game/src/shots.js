// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world for a fixed number of steps, driven by a simple player (pick the two
// correct halves; the end scene's player picks wrong pairs instead), so the frame is what a
// short game really looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 2;
const PLAY_ROUNDS_SOLVED = 2;
const END_LIMIT_SECONDS = 600;

/** Answer the current round correctly, stepping the world through its banner. */
function solveRound(world) {
  const state = world.state;
  world.chooseTile(world.findTile(state.round.first, 'first'));
  world.chooseTile(world.findTile(state.round.second, 'second'));
  world.submit();
  for (let i = 0; i < 2 / STEP; i += 1) world.step(STEP);
}

/** Answer the current round wrongly, three wrong pairs in a row lose the game. */
function failRound(world) {
  const state = world.state;
  const first = state.round.tiles.findIndex((t) => t.kind === 'decoy');
  const second = state.round.tiles.findIndex((t, i) => t.kind === 'decoy' && i !== first);
  world.chooseTile(first);
  world.chooseTile(second);
  world.submit();
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    for (let round = 0; round < PLAY_ROUNDS_SOLVED; round += 1) solveRound(world);
    // Mid-round three: the first half picked, the rack waiting for the second.
    const state = world.state;
    world.chooseTile(world.findTile(state.round.first, 'first'));
    for (let index = 0; index < 3 / STEP; index += 1) world.step(STEP);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  // End: a good start, then a hurried player answers wrong until the sparks run out.
  for (let round = 0; round < PLAY_ROUNDS_SOLVED; round += 1) solveRound(world);
  for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
    if (world.state.over) break;
    if (world.state.slots[0] === null) failRound(world);
    if (world.step(STEP) & EVENT_OVER) break;
  }
  return { screen: SCREEN_OVER, best: world.state.score };
}
