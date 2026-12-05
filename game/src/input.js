// Emberlight — input: mouse (hover, click, hotspot labels) and keyboard
// (Tab to move between things, Enter to use, 1–6 for the pocket, M for
// sound, R to play again, Esc to step back). Coordinates are converted from
// the canvas's on-screen box into the fixed 1280x720 logical field.

import { FIELD, INVENTORY } from './config.js';

export function createInput(canvas, game, hooks) {
  let hoverCheck = null;

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  function inventorySlotAt(x, y) {
    const inv = INVENTORY;
    if (y < inv.y || y > inv.y + inv.height) return -1;
    for (let i = 0; i < inv.slots; i++) {
      const sx = inv.x + i * (inv.slot + inv.gap);
      if (x >= sx && x <= sx + inv.slot) return i;
    }
    return -1;
  }

  function onMove(event) {
    const { x, y } = toLogical(event);
    const h = game.hotspotAt(x, y);
    if (h !== game.hover) {
      game.hover = h;
      if (h && hooks.onHover) hooks.onHover(h);
    }
    canvas.style.cursor = h ? 'pointer' : inventorySlotAt(x, y) >= 0 && game.inventory[inventorySlotAt(x, y)] ? 'pointer' : 'default';
  }

  function onClick(event) {
    hooks.onGesture();
    const { x, y } = toLogical(event);
    if (!game.started) {
      hooks.onStart();
      return;
    }
    if (game.showEnding) {
      hooks.onDismissEnding();
      return;
    }
    if (game.dialogue) {
      hooks.onAdvanceDialogue();
      return;
    }
    const slot = inventorySlotAt(x, y);
    if (slot >= 0) {
      const item = game.inventory[slot];
      if (item) hooks.onSelectInventory(item);
      return;
    }
    const h = game.hotspotAt(x, y);
    if (h) hooks.onActivate(h);
  }

  function focusedHotspot() {
    const hs = game.hotspots();
    return hs[game.focus % hs.length] || null;
  }

  function onKey(event) {
    if (event.key === 'Tab') {
      event.preventDefault();
      const hs = game.hotspots();
      if (!hs.length) return;
      game.focus = (game.focus + (event.shiftKey ? hs.length - 1 : 1)) % hs.length;
      game.hover = hs[game.focus];
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      hooks.onGesture();
      if (!game.started) {
        hooks.onStart();
        return;
      }
      if (game.showEnding) {
        hooks.onDismissEnding();
        return;
      }
      if (game.dialogue) {
        hooks.onAdvanceDialogue();
        return;
      }
      const h = focusedHotspot();
      if (h) hooks.onActivate(h);
      return;
    }
    if (event.key === 'Escape') {
      if (game.dialogue) {
        hooks.onAdvanceDialogue();
        return;
      }
      if (game.scene !== 'cottage') hooks.onGoBack();
      return;
    }
    if (event.key >= '1' && event.key <= '6') {
      const item = game.inventory[Number(event.key) - 1];
      if (item) hooks.onSelectInventory(item);
      return;
    }
    if (event.key === 'm' || event.key === 'M') {
      hooks.onToggleMute();
      return;
    }
    if ((event.key === 'r' || event.key === 'R') && game.flags.won) {
      hooks.onRestart();
    }
  }

  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('click', onClick);
  window.addEventListener('keydown', onKey);
  window.addEventListener('blur', () => {
    game.hover = null;
  });

  return {
    destroy() {
      canvas.removeEventListener('mousemove', onMove);
      canvas.removeEventListener('click', onClick);
      window.removeEventListener('keydown', onKey);
    },
  };
}
