// Emberlight — staged screenshot states. `?shot=start|play|cliff|end`
// (plus `?seed=`) puts the game into a fixed, deterministic state so the
// screenshots are real renders of the game's own code at a chosen moment.
// Each staged state shows the required elements: a painted scene with
// Wren, three or more usable hotspots, a dialogue line, and an inventory
// strip holding two objects.

export function applyShot(game, name) {
  const say = game.say;
  if (name === 'start') {
    // The cottage, moments in: key and oil can just collected, Pip's
    // first hint on screen.
    game.started = true;
    game.scene = 'cottage';
    game.flags.hasKey = true;
    game.flags.hasOil = true;
    game.give('key');
    game.give('oil');
    game.wren.x = 300;
    say('Narrator', 'Emberlight Lighthouse, the last night before the lamp is automated. The storm has killed the great light — and the Meridian is due before dawn.');
    say('Pip', "Mrrp. The lamp's gone dark, Wren. The Meridian won't see the rocks.");
  } else if (name === 'play') {
    // The lamp room, oil and flint in hand, the dark lens waiting.
    game.started = true;
    game.scene = 'gallery';
    game.flags.hasKey = true;
    game.flags.hasOil = true;
    game.flags.hasFlint = true;
    game.flags.doorUnlocked = true;
    game.give('oil');
    game.give('flint');
    game.wren.x = 300;
    say('Wren', 'The lens is dark, the reservoir dry as bone. It needs oil first.');
  } else if (name === 'cliff') {
    // Outside on the cliff path, spyglass in hand, the Meridian in sight.
    game.started = true;
    game.scene = 'cliff';
    game.flags.hasKey = true;
    game.flags.hasSpyglass = true;
    game.give('key');
    game.give('spyglass');
    game.wren.x = 700;
    game.wren.y = 505;
    say('Wren', 'Through the glass: the Meridian, lanterns lit, threading the rocks. She needs our light.');
  } else if (name === 'end') {
    // The lamp lit, the lens wound, the beam sweeping the sea.
    game.started = true;
    game.scene = 'gallery';
    game.flags.hasKey = true;
    game.flags.hasOil = true;
    game.flags.hasFlint = true;
    game.flags.hasSpyglass = true;
    game.flags.doorUnlocked = true;
    game.flags.lampFilled = true;
    game.flags.lampLit = true;
    game.flags.lensWound = true;
    game.flags.won = true;
    game.give('spyglass');
    game.give('flint');
    game.wren.x = 300;
    say('Narrator', 'Light! The beam cuts through the storm — the Meridian turns for the harbour. Emberlight keeps its watch, one last night.');
  }
  // Show the first staged line in full at once.
  if (game.dialogue) {
    game.dialogue.shown = game.dialogue.text.length;
    game.typing = false;
  }
}
