// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Flat panels and rounded tiles, canvas text for the HUD, the clue, the rack and
// the word wall. hitTest() answers what a click at a field point means, so input and
// drawing always agree about where things are.
import { FIELD, FONT, PALETTE, ROUND_SECONDS, ROUNDS_PER_GAME, SPARKS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TILE = { width: 200, height: 72, gapX: 20, gapY: 18, x0: 210, y0: 330 };
const SLOT = { width: 260, height: 84, y: 196, gap: 20 };
const BUTTONS = {
  check: { x: 390, y: 556, width: 240, height: 54 },
  hint: { x: 650, y: 556, width: 140, height: 54 },
  clear: { x: 810, y: 556, width: 140, height: 54 },
};
const CLUE = { x: 140, y: 88, width: 1000, height: 76 };

function tileRect(index) {
  const col = index % 4;
  const row = Math.floor(index / 4);
  return {
    x: TILE.x0 + col * (TILE.width + TILE.gapX),
    y: TILE.y0 + row * (TILE.height + TILE.gapY),
    width: TILE.width,
    height: TILE.height,
  };
}

function slotRect(slot) {
  const total = SLOT.width * 2 + SLOT.gap;
  return { x: (FIELD.width - total) / 2 + slot * (SLOT.width + SLOT.gap), y: SLOT.y, width: SLOT.width, height: SLOT.height };
}

function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height;
}

/** What a click at field point (x, y) means on this screen, or null. */
export function hitTest(state, screen, x, y) {
  if (screen === SCREEN_TITLE || screen === SCREEN_OVER) return { type: 'start' };
  if (screen !== SCREEN_PLAY) return null;
  if (state.over) return null;
  for (let i = 0; i < state.round.tiles.length; i += 1) {
    if (inside(tileRect(i), x, y)) return { type: 'tile', index: i };
  }
  if (inside(BUTTONS.check, x, y)) return { type: 'check' };
  if (inside(BUTTONS.hint, x, y)) return { type: 'hint' };
  if (inside(BUTTONS.clear, x, y)) return { type: 'clear' };
  return null;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight) {
    const key = `${weight || ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ? `${weight} ` : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, width, height, radius) {
    context.beginPath();
    context.moveTo(x + radius, y);
    context.arcTo(x + width, y, x + width, y + height, radius);
    context.arcTo(x + width, y + height, x, y + height, radius);
    context.arcTo(x, y + height, x, y, radius);
    context.arcTo(x, y, x + width, y, radius);
    context.closePath();
  }

  function drawHud(state, best) {
    context.textBaseline = 'top';
    text(`Score ${state.score}`, 24, 18, 28, PALETTE.text, 'left', '700');
    text(`Round ${Math.min(state.roundIndex + 1, ROUNDS_PER_GAME)} / ${ROUNDS_PER_GAME}`, FIELD.width / 2, 18, 28, PALETTE.text, 'center', '700');
    text(`Best ${best}`, FIELD.width - 24, 18, 24, PALETTE.muted, 'right');
    // Sparks: filled hearts for lives left, dim ones for lives lost.
    for (let i = 0; i < SPARKS; i += 1) {
      const x = FIELD.width - 200 - i * 34;
      context.fillStyle = i < state.sparks ? PALETTE.spark : PALETTE.panelEdge;
      context.beginPath();
      context.arc(x, 30, 11, 0, Math.PI * 2);
      context.fill();
      text('♥', x, 18, 22, i < state.sparks ? '#ffffff' : PALETTE.muted, 'center');
    }
    text(`Streak x${state.streak}`, FIELD.width - 320, 18, 24, state.streak > 1 ? PALETTE.gold : PALETTE.muted, 'right', '700');
    // Timer bar.
    const barWidth = FIELD.width - 280;
    context.fillStyle = PALETTE.panel;
    context.fillRect(140, 58, barWidth, 12);
    context.fillStyle = state.timeLeft < 10 ? PALETTE.red : PALETTE.gold;
    context.fillRect(140, 58, barWidth * Math.max(0, state.timeLeft / ROUND_SECONDS), 12);
    text(`${Math.ceil(state.timeLeft)}s`, 140 + barWidth + 12, 54, 22, PALETTE.muted, 'left');
  }

  function drawClue(state) {
    context.fillStyle = PALETTE.clue;
    roundRect(CLUE.x, CLUE.y, CLUE.width, CLUE.height, 14);
    context.fill();
    context.textBaseline = 'middle';
    text(state.round.clue, FIELD.width / 2, CLUE.y + CLUE.height / 2, 27, PALETTE.text, 'center', '600');
    context.textBaseline = 'top';
  }

  function drawSlots(state) {
    for (let slot = 0; slot < 2; slot += 1) {
      const rect = slotRect(slot);
      const tileIndex = state.slots[slot];
      context.fillStyle = PALETTE.slot;
      roundRect(rect.x, rect.y, rect.width, rect.height, 12);
      context.fill();
      context.strokeStyle = PALETTE.slotEdge;
      context.lineWidth = 2;
      context.stroke();
      if (tileIndex !== null) {
        const tile = state.round.tiles[tileIndex];
        context.textBaseline = 'middle';
        text(tile.text, rect.x + rect.width / 2, rect.y + rect.height / 2, 34, PALETTE.tilePicked, 'center', '700');
        context.textBaseline = 'top';
      } else {
        context.textBaseline = 'middle';
        text(slot === 0 ? 'FIRST HALF' : 'SECOND HALF', rect.x + rect.width / 2, rect.y + rect.height / 2, 18, PALETTE.muted, 'center');
        context.textBaseline = 'top';
      }
    }
  }

  function drawTiles(state) {
    for (let i = 0; i < state.round.tiles.length; i += 1) {
      const tile = state.round.tiles[i];
      const rect = tileRect(i);
      const picked = tile.inSlot >= 0;
      context.fillStyle = picked ? '#4a3410' : PALETTE.tile;
      roundRect(rect.x, rect.y, rect.width, rect.height, 12);
      context.fill();
      context.strokeStyle = tile.hinted ? PALETTE.tileHint : picked ? PALETTE.tilePicked : PALETTE.tileEdge;
      context.lineWidth = tile.hinted || picked ? 3 : 2;
      context.stroke();
      context.textBaseline = 'middle';
      text(tile.text, rect.x + rect.width / 2, rect.y + rect.height / 2 - 4, 28, picked ? PALETTE.tilePicked : PALETTE.text, 'center', '700');
      context.textBaseline = 'top';
      text(`${i + 1}`, rect.x + 12, rect.y + 8, 15, PALETTE.muted, 'left');
      if (tile.hinted) text('★ hint', rect.x + rect.width - 12, rect.y + 8, 15, PALETTE.tileHint, 'right');
    }
  }

  function drawButtons(state) {
    const defs = [
      { rect: BUTTONS.check, label: '✓  CHECK  (Enter)', enabled: state.slots[0] !== null && state.slots[1] !== null, fill: PALETTE.button, ink: PALETTE.buttonText },
      { rect: BUTTONS.hint, label: `HINT  −${25}  (H)`, enabled: !state.hintUsed, fill: PALETTE.panel, ink: PALETTE.green },
      { rect: BUTTONS.clear, label: 'CLEAR  (Bksp)', enabled: true, fill: PALETTE.panel, ink: PALETTE.text },
    ];
    for (const def of defs) {
      context.globalAlpha = def.enabled ? 1 : 0.35;
      context.fillStyle = def.fill;
      roundRect(def.rect.x, def.rect.y, def.rect.width, def.rect.height, 10);
      context.fill();
      context.textBaseline = 'middle';
      text(def.label, def.rect.x + def.rect.width / 2, def.rect.y + def.rect.height / 2, 20, def.ink, 'center', '700');
      context.textBaseline = 'top';
      context.globalAlpha = 1;
    }
  }

  function drawFeedback(state) {
    if (!state.feedback) return;
    const color = state.feedbackKind === 'good' ? PALETTE.green : state.feedbackKind === 'hint' ? PALETTE.tileHint : state.feedbackKind === 'bad' ? PALETTE.red : PALETTE.muted;
    context.textBaseline = 'middle';
    text(state.feedback, FIELD.width / 2, 648, 22, color, 'center', '600');
    context.textBaseline = 'top';
  }

  function drawWordWall(state) {
    context.textBaseline = 'middle';
    text('WORD WALL', 24, 692, 16, PALETTE.muted, 'left', '700');
    const words = state.found.length === 0 ? '— no words found yet —' : state.found.join('   ·   ');
    text(words, 140, 692, 19, PALETTE.gold, 'left', '600');
    context.textBaseline = 'top';
  }

  function drawPanel(title, lines, prompt, accent) {
    const width = 760;
    const height = 150 + lines.length * 36 + 70;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, width, height, 16);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 74, 46, accent || PALETTE.text, 'center', '800');
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 128 + i * 36, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 23, PALETTE.gold, 'center', '700');
  }

  const TITLE_LINES = [
    'THE TWIST: every answer is TWO words joined into one.',
    'Read the clue, then pick the two halves that make the word.',
    'Click tiles or press 1–8 · Enter checks · H hints (−25 pts) · Backspace clears',
    '40 seconds a round · 10 rounds · 3 sparks · streaks pay extra',
    '',
  ];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = `Best ${best} pts`;
      drawPanel('COMPOUND CRAFT', TITLE_LINES, 'Press Space or click to start', PALETTE.gold);
      return;
    }
    drawHud(state, best);
    drawClue(state);
    drawSlots(state);
    drawTiles(state);
    drawButtons(state);
    drawFeedback(state);
    drawWordWall(state);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The clock is waiting for you.'], 'Press P to resume');
    } else if (screen === SCREEN_OVER) {
      const lines = [
        `Score ${state.score}   ·   Best ${best}   ·   Words found ${state.solvedCount} / ${ROUNDS_PER_GAME}`,
        '',
        ...(state.found.length > 0 ? [`${state.found.join('  ·  ')}`] : ['No words found this time — the rack is patient.']),
        '',
        state.solvedCount === ROUNDS_PER_GAME ? 'A perfect wall! Every clue cracked.' : state.solvedCount >= 7 ? 'A fine wall — nearly every clue cracked.' : 'Good start — the next wall is yours.',
      ];
      drawPanel('Game over', lines, 'Press Space or click to play again', PALETTE.gold);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, view };
}
