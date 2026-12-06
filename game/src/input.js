// Keyboard and pointer input for a point-and-click game. Clicks are
// converted from the canvas box into the 1280x720 field; the game logic
// itself lives in world.js and the sounds and scene changes in main.js,
// reached through the hooks below.
import { FIELD, INVENTORY } from './config.js';

const DIGITS = new Set(['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6']);

export function createInput(canvas, game, hooks) {
  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  function inventorySlotAt(point) {
    if (point.y < INVENTORY.y || point.y > INVENTORY.y + INVENTORY.slot) return -1;
    for (let i = 0; i < INVENTORY.slots; i += 1) {
      const x = INVENTORY.x + i * (INVENTORY.slot + INVENTORY.gap);
      if (point.x >= x && point.x <= x + INVENTORY.slot) return i;
    }
    return -1;
  }

  function call(name, ...args) {
    if (hooks[name]) hooks[name](...args);
  }

  function onClick(event) {
    call('onGesture');
    const point = toField(event);
    if (!game.started) {
      call('onStart');
      return;
    }
    if (game.showEnding) {
      call('onDismissEnding');
      return;
    }
    if (!game.dialogueDone()) {
      call('onAdvanceDialogue');
      return;
    }
    const slot = inventorySlotAt(point);
    if (slot >= 0) {
      call('onSelectInventory', slot);
      return;
    }
    const hotspot = game.hotspotAt(point.x, point.y);
    if (hotspot) call('onActivate', hotspot);
  }

  function onMove(event) {
    const point = toField(event);
    const hotspot = game.started && !game.showEnding ? game.hotspotAt(point.x, point.y) : null;
    game.hover = hotspot;
    const overSlot = game.started && inventorySlotAt(point) >= 0;
    canvas.style.cursor = hotspot || overSlot || !game.started ? 'pointer' : 'default';
    call('onHover', hotspot);
  }

  canvas.addEventListener('click', onClick);
  canvas.addEventListener('mousemove', onMove);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.code === 'Tab') {
      event.preventDefault();
      if (!game.started) return;
      const list = game.hotspots();
      if (list.length === 0) return;
      const step = event.shiftKey ? -1 : 1;
      game.focus = (game.focus + step + list.length) % list.length;
      game.hover = list[game.focus];
      return;
    }
    if (event.code === 'Enter' || event.code === 'Space') {
      event.preventDefault();
      call('onGesture');
      if (!game.started) {
        call('onStart');
        return;
      }
      if (game.showEnding) {
        call('onDismissEnding');
        return;
      }
      if (!game.dialogueDone()) {
        call('onAdvanceDialogue');
        return;
      }
      if (game.focus >= 0) {
        const list = game.hotspots();
        if (list[game.focus]) call('onActivate', list[game.focus]);
      }
      return;
    }
    if (DIGITS.has(event.code)) {
      call('onGesture');
      call('onSelectInventory', Number(event.code.slice(-1)) - 1);
      return;
    }
    if (event.code === 'Escape') {
      if (!game.dialogueDone()) call('onAdvanceDialogue');
      else call('onGoBack');
      return;
    }
    if (event.code === 'KeyM') {
      call('onToggleMute');
      return;
    }
    if (event.code === 'KeyR') {
      if (game.won || game.showEnding) call('onRestart');
    }
  });

  return {};
}
