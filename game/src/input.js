// Keyboard and pointer input. One-shot presses (start, check, hint, pause) are queued as
// bit flags and taken once by the loop, so a press between two frames is never lost and
// never counted twice. Tile keys 1-8 and clicks are delivered as tile actions the same way.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_CHECK = 4;
export const ACTION_HINT = 8;
export const ACTION_CLEAR = 16;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const HINT = new Set(['KeyH']);
const CLEAR = new Set(['Backspace', 'Delete']);
const TILE_KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8',
  'Numpad1', 'Numpad2', 'Numpad3', 'Numpad4', 'Numpad5', 'Numpad6', 'Numpad7', 'Numpad8'];

export function createInput(canvas, toField) {
  let actions = 0;
  let tileAction = -1;
  let click = null;

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (HINT.has(event.code)) {
      if (!event.repeat) actions |= ACTION_HINT;
    } else if (CLEAR.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CLEAR;
    } else if (TILE_KEYS.includes(event.code)) {
      if (!event.repeat) tileAction = TILE_KEYS.indexOf(event.code) % 8;
    } else return;
    event.preventDefault();
  });
  // A key released while the tab is hidden never sends keyup: nothing held here needs it.
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    click = toField(event.clientX - rect.left, event.clientY - rect.top);
  });

  return {
    /** One-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The tile index (0-7) a 1-8 key pressed since the last call, or -1. */
    takeTile() {
      const taken = tileAction;
      tileAction = -1;
      return taken;
    },
    /** The field point of a click since the last call, or null. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}
