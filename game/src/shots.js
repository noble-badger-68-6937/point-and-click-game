// The screenshot scenes behind ?shot=start|play|cliff|end. Each one stages
// the real game state (flags, inventory, Wren's spot) and shows its first
// dialogue line in full, so the frame is what a real playthrough looks
// like at that moment. Staged shots run at a fixed elapsed=42 and skip the
// thunder and the dawn clock.
import { createGame } from './world.js';

function showFull(game) {
  if (game.dialogue) game.dialogue.shown = game.dialogue.text.length;
}

/**
 * Stage `game` into the named scene and return it. Any unknown name is
 * the start scene.
 */
export function applyShot(game, name) {
  game.started = true;
  game.frozen = true;
  game.elapsed = 42;
  game.thunderFlash = 0;

  if (name === 'play') {
    game.goTo('gallery');
    game.hasKey = true;
    game.hasOil = true;
    game.hasFlint = true;
    game.doorUnlocked = true;
    game.inventory = ['oil', 'flint'];
    game.wren.x = 300;
    game.wren.targetX = 300;
    game.say('Wren', 'The lens is dark, the reservoir dry as bone. It needs oil first.');
  } else if (name === 'cliff') {
    game.goTo('cliff');
    game.hasKey = true;
    game.hasSpyglass = true;
    game.inventory = ['key', 'spyglass'];
    game.wren.x = 700;
    game.wren.targetX = 700;
    game.wren.y = 505;
    game.say('Wren', 'Through the glass: the Meridian, lanterns lit, threading the rocks. She needs our light.');
  } else if (name === 'end') {
    game.goTo('gallery');
    game.hasKey = true;
    game.hasOil = true;
    game.hasFlint = true;
    game.hasSpyglass = true;
    game.doorUnlocked = true;
    game.lampFilled = true;
    game.lampLit = true;
    game.lensWound = true;
    game.won = true;
    game.inventory = ['spyglass', 'flint'];
    game.wren.x = 300;
    game.wren.targetX = 300;
    game.say('Narrator', 'Light! The beam cuts through the storm — the Meridian turns for the harbour. Emberlight keeps its watch, one last night.');
    // The ending panel stays hidden so the lit lens and the beam are visible.
    game.showEnding = false;
  } else {
    game.goTo('cottage');
    game.hasKey = true;
    game.hasOil = true;
    game.inventory = ['key', 'oil'];
    game.wren.x = 300;
    game.wren.targetX = 300;
    game.wren.y = 470;
    game.say('Narrator', game.introLine);
    game.say('Pip', "Mrrp. The lamp's gone dark, Wren. The Meridian won't see the rocks.");
  }
  showFull(game);
  return game;
}

export { createGame };
