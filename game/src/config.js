// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Rounds in one game, seconds on the clock each round, and sparks (lives) per game. */
export const ROUNDS_PER_GAME = 10;
export const ROUND_SECONDS = 40;
export const SPARKS = 3;

/** Points: a solved word, each second left on the clock, each step of the streak, a hint's cost. */
export const POINTS = { solve: 100, perSecondLeft: 5, perStreak: 20, hintCost: 25 };

/** Seconds the "correct!" banner shows before the next round's tiles arrive. */
export const ADVANCE_DELAY = 1.4;

export const PALETTE = {
  backdrop: '#171226',
  panel: '#241b3d',
  panelEdge: '#4b3a78',
  clue: '#2e2350',
  tile: '#3b2d63',
  tileEdge: '#6b57a8',
  tilePicked: '#f2c94c',
  tileHint: '#7fe0a8',
  slot: '#1d1533',
  slotEdge: '#6b57a8',
  text: '#f4f0ff',
  muted: '#b3a8d6',
  gold: '#f2c94c',
  green: '#7fe0a8',
  red: '#ff7a7a',
  button: '#f2c94c',
  buttonText: '#241b3d',
  spark: '#ff6b81',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'compound-craft.best';
