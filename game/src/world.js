// The game's rules and state, with no drawing and no browser in it:
// Wren, the three scenes, the hotspots and the puzzle chain, the dialogue
// queue and the typewriter, the walk-to-then-act flow. Methods are attached
// to the game object itself and the object is returned directly — never a
// spread copy, or the methods would mutate a stale snapshot while the
// renderer reads the live one.
import { DIALOGUE, ITEMS, SEED, TYPE_SPEED, WALK_SPEED } from './config.js';
import { createRandom } from './random.js';

const thunderRandom = createRandom(SEED + 7);

const INTRO =
  'Emberlight Lighthouse, the last night before the lamp is automated. ' +
  'The storm has killed the great light — and the Meridian is due before dawn.';

const WIN_LINE =
  'Light! The beam cuts through the storm — the Meridian turns for the ' +
  'harbour. Emberlight keeps its watch, one last night.';

export function createGame() {
  const game = {
    scene: 'cottage',
    started: false,
    muted: false,
    elapsed: 0,
    /** Shot mode: the clock and thunder are frozen at a fixed elapsed. */
    frozen: false,
    thunderIn: 12,
    thunderFlash: 0,
    wren: { x: 300, y: 470, targetX: 300, facing: 1, walking: false },
    inventory: [],
    selected: null,
    dialogue: null,
    queue: [],
    metPip: false,
    readLog: false,
    hasKey: false,
    hasOil: false,
    hasFlint: false,
    hasSpyglass: false,
    doorUnlocked: false,
    lampFilled: false,
    lampLit: false,
    lensWound: false,
    won: false,
    finishSeconds: null,
    focus: -1,
    hover: null,
    showEnding: false,
    fanfarePlayed: false,
    pendingHotspot: null,
    pendingScene: null,
    pendingSceneIn: 0,
    winIn: 0,
    lastAction: null,
    /** Set by main.js: called with the use() result so it can play a sound. */
    onAction: null,
  };

  // ---- dialogue ---------------------------------------------------------

  function say(speaker, text) {
    game.queue.push({ speaker, text });
    if (!game.dialogue) nextLine();
  }

  function nextLine() {
    if (game.queue.length === 0) {
      game.dialogue = null;
      return;
    }
    const line = game.queue.shift();
    game.dialogue = { speaker: line.speaker, text: line.text, shown: 0 };
  }

  function advanceDialogue() {
    if (!game.dialogue) return;
    if (game.dialogue.shown < game.dialogue.text.length) {
      game.dialogue.shown = game.dialogue.text.length;
    } else {
      nextLine();
    }
  }

  function dialogueDone() {
    return game.dialogue === null && game.queue.length === 0;
  }

  function dialogueTyping() {
    return game.dialogue !== null && game.dialogue.shown < game.dialogue.text.length;
  }

  // ---- inventory --------------------------------------------------------

  function has(id) {
    return game.inventory.includes(id);
  }

  function give(id) {
    if (!has(id) && game.inventory.length < 6) game.inventory.push(id);
  }

  function take(id) {
    const at = game.inventory.indexOf(id);
    if (at !== -1) game.inventory.splice(at, 1);
    if (game.selected === id) game.selected = null;
  }

  function itemName(id) {
    return ITEMS[id] ? ITEMS[id].name : id;
  }

  // ---- scenes and movement ----------------------------------------------

  function goTo(scene) {
    game.scene = scene;
    game.focus = -1;
    game.hover = null;
    game.selected = null;
    game.pendingHotspot = null;
    game.pendingScene = null;
    game.wren.walking = false;
    if (scene === 'cottage') {
      game.wren.x = 1060;
      game.wren.y = 470;
    } else if (scene === 'gallery') {
      game.wren.x = 180;
      game.wren.y = 470;
    } else {
      game.wren.x = 200;
      game.wren.y = 505;
    }
    game.wren.targetX = game.wren.x;
  }

  function win() {
    game.won = true;
    game.finishSeconds = game.elapsed;
    say('Narrator', WIN_LINE);
    // The ending panel waits 900 ms so the lit lens can be seen first.
    game.winIn = 0.9;
  }

  // ---- hotspots -----------------------------------------------------------

  function cottageHotspots() {
    return [
      {
        id: 'pip', label: 'Pip the cat',
        rect: { x: 560, y: 470, w: 150, h: 110 }, spot: { x: 640, y: 500 },
        use() {
          if (!game.metPip) {
            game.metPip = true;
            say('Pip', "Mrrp. The lamp's gone dark, Wren. The Meridian won't see the rocks.");
            say('Wren', "Then we'd better relight it. Oil, a spark, and a winding — that's what the log says.");
            say('Pip', 'The oil can is on the shelf. The flint is in the desk. And mind the key, on its hook.');
          } else if (game.lampLit) {
            say('Pip', 'Mrrp! Look at it go, Wren. The whole sea can see us now.');
          } else if (game.lampFilled || game.hasOil) {
            say('Pip', 'Go on, Wren. Strike the flint and wind the lens. The Meridian is counting on us.');
          } else if (game.hasKey) {
            say('Pip', 'Up the stairs, then. The lamp is thirsty — pour the oil in slow.');
          } else {
            say('Pip', 'The brass key, on its hook by the door. The gallery stairs are locked without it.');
          }
          return 'talk';
        },
      },
      {
        id: 'key', label: 'Brass key',
        rect: { x: 1150, y: 180, w: 60, h: 90 }, spot: { x: 1120, y: 300 },
        use() {
          if (!game.hasKey) {
            game.hasKey = true;
            give('key');
            say('Wren', 'Brass key — heavy, warm from the fire. This opens the gallery door.');
            return 'take';
          }
          say('Wren', 'The hook is empty now. The key is safe in my pocket.');
          return 'look';
        },
      },
      {
        id: 'oil', label: 'Oil can',
        rect: { x: 120, y: 130, w: 90, h: 80 }, spot: { x: 220, y: 300 },
        use() {
          if (!game.hasOil) {
            game.hasOil = true;
            give('oil');
            say('Wren', 'Oil can, still half full. The lamp drinks a lot on a night like this.');
            return 'take';
          }
          say('Wren', 'The shelf holds dust and an old wick-trimmer now.');
          return 'look';
        },
      },
      {
        id: 'desk', label: 'Desk drawer',
        rect: { x: 300, y: 380, w: 150, h: 90 }, spot: { x: 380, y: 460 },
        use() {
          if (!game.hasFlint) {
            game.hasFlint = true;
            give('flint');
            say('Wren', 'Flint striker, right where the old keeper left it. One good spark is all the wick needs.');
            return 'take';
          }
          say('Wren', 'The drawer is empty but for a pencil stub and a spare wick.');
          return 'look';
        },
      },
      {
        id: 'logbook', label: "Keeper's logbook",
        rect: { x: 320, y: 330, w: 110, h: 55 }, spot: { x: 380, y: 460 },
        use() {
          game.readLog = true;
          say('Logbook', '“Lamp needs oil, a spark, and a winding. Oil in the can, flint in the desk, crank beside the lens. — E.”');
          return 'read';
        },
      },
      {
        id: 'fireplace', label: 'Fireplace',
        rect: { x: 880, y: 300, w: 170, h: 200 }, spot: { x: 900, y: 500 },
        use() {
          if (game.lampLit) {
            say('Wren', "The fire burns low now — the lamp has taken the night's watch.");
          } else {
            say('Wren', 'The fire mutters to itself. Warmth, at least, is not in short supply.');
          }
          return 'look';
        },
      },
      {
        id: 'window', label: 'Storm window',
        rect: { x: 690, y: 120, w: 170, h: 190 }, spot: { x: 760, y: 330 },
        use() {
          say('Wren', 'Rain hammers the glass. Out there, somewhere, the Meridian is coming in.');
          return 'look';
        },
      },
      {
        id: 'stairs', label: 'Stair door to the lamp room',
        rect: { x: 1150, y: 300, w: 110, h: 220 }, spot: { x: 1120, y: 470 },
        use() {
          if (!game.doorUnlocked) {
            if (has('key')) {
              game.doorUnlocked = true;
              take('key');
              say('Wren', 'The key turns. Salt air and lamp oil — the gallery waits above.');
              game.pendingScene = 'gallery';
              game.pendingSceneIn = 0.65;
              return 'door';
            }
            say('Wren', 'Locked. The gallery door wants the brass key.');
            return 'error';
          }
          goTo('gallery');
          return 'door';
        },
      },
      {
        id: 'frontdoor', label: 'Front door — out to the cliff',
        rect: { x: 60, y: 280, w: 90, h: 240 }, spot: { x: 150, y: 500 },
        use() {
          goTo('cliff');
          return 'door';
        },
      },
    ];
  }

  function galleryHotspots() {
    return [
      {
        id: 'lens', label: 'The great lens',
        rect: { x: 520, y: 130, w: 240, h: 300 }, spot: { x: 640, y: 470 },
        use() {
          if (game.lampLit) say('Wren', 'The lens turns in its cradle, throwing the beam out over the sea.');
          else if (game.lampFilled) say('Wren', 'The wick is oiled and waiting. It needs a spark from the flint.');
          else say('Wren', 'The lens is dark, the reservoir dry as bone. It needs oil first.');
          return 'look';
        },
      },
      {
        id: 'reservoir', label: 'Oil reservoir',
        rect: { x: 380, y: 380, w: 130, h: 110 }, spot: { x: 450, y: 490 },
        use() {
          if (game.lampFilled) {
            say('Wren', 'The reservoir is full, oil trembling with every gust.');
            return 'look';
          }
          if (has('oil')) {
            game.lampFilled = true;
            take('oil');
            say('Wren', 'Oil glugs into the reservoir. The wick drinks it up.');
            return 'pour';
          }
          say('Wren', 'The reservoir is dry as bone. The oil can is down in the cottage.');
          return 'error';
        },
      },
      {
        id: 'flintuse', label: 'Strike the flint',
        rect: { x: 640, y: 420, w: 120, h: 90 }, spot: { x: 640, y: 500 },
        use() {
          if (game.lampLit) {
            say('Wren', 'Already burning bright. No need for another spark.');
            return 'look';
          }
          if (!game.lampFilled) {
            say('Wren', 'A spark, but the wick is dry. Oil first.');
            return 'error';
          }
          if (has('flint')) {
            game.lampLit = true;
            take('flint');
            say('Wren', 'The striker snaps — a spark catches! The wick blooms into flame.');
            return 'ignite';
          }
          say('Wren', 'I need the flint striker from the desk drawer to light this wick.');
          return 'error';
        },
      },
      {
        id: 'crank', label: 'Winding crank',
        rect: { x: 900, y: 360, w: 120, h: 130 }, spot: { x: 900, y: 490 },
        use() {
          if (game.lensWound) {
            say('Wren', 'The lens is turning steady, sweeping the beam across the water.');
            return 'look';
          }
          if (!game.lampLit) {
            say('Wren', 'The lens turns, but there is no light to throw yet.');
            return 'error';
          }
          game.lensWound = true;
          say('Wren', 'The crank winds the lens around. The beam sweeps out over the sea!');
          win();
          return 'crank';
        },
      },
      {
        id: 'railing', label: 'Gallery railing',
        rect: { x: 100, y: 180, w: 200, h: 260 }, spot: { x: 240, y: 470 },
        use() {
          if (game.lampLit) say('Wren', 'From up here the beam reaches the Meridian. She is turning for the harbour!');
          else say('Wren', 'Rain and black water below. Somewhere out there, the Meridian is coming in blind.');
          return 'look';
        },
      },
      {
        id: 'down', label: 'Stairs down to the cottage',
        rect: { x: 1060, y: 330, w: 110, h: 200 }, spot: { x: 1080, y: 490 },
        use() {
          goTo('cottage');
          return 'door';
        },
      },
    ];
  }

  function cliffHotspots() {
    return [
      {
        id: 'spyglass', label: 'Spyglass on its post',
        rect: { x: 180, y: 300, w: 80, h: 130 }, spot: { x: 240, y: 490 },
        use() {
          if (!game.hasSpyglass) {
            game.hasSpyglass = true;
            give('spyglass');
            say('Wren', 'The old spyglass — brass, salt-spotted, and still true.');
            return 'take';
          }
          say('Wren', 'The post stands empty. The spyglass is in my hand.');
          return 'look';
        },
      },
      {
        id: 'meridian', label: 'The Meridian',
        rect: { x: 700, y: 300, w: 260, h: 130 }, spot: { x: 700, y: 490 },
        use() {
          if (has('spyglass')) say('Wren', 'Through the glass: the Meridian, lanterns lit, threading the rocks. She needs our light.');
          else say('Wren', 'The Meridian — due before dawn, and the light is out. A spyglass would bring her closer.');
          return 'look';
        },
      },
      {
        id: 'rocks', label: 'The black rocks',
        rect: { x: 980, y: 380, w: 220, h: 140 }, spot: { x: 1000, y: 490 },
        use() {
          say('Wren', 'Black rocks, white water. No ship wants to meet them in the dark.');
          return 'look';
        },
      },
      {
        id: 'lighthouse', label: 'Emberlight, from outside',
        rect: { x: 420, y: 60, w: 140, h: 330 }, spot: { x: 500, y: 490 },
        use() {
          if (game.lampLit) say('Wren', 'There she is — our light, sweeping the sea. Emberlight is awake.');
          else say('Wren', 'Emberlight stands dark against the storm. My lamp, my job, my fault — and mine to fix.');
          return 'look';
        },
      },
      {
        id: 'inside', label: 'Back inside the cottage',
        rect: { x: 60, y: 300, w: 110, h: 220 }, spot: { x: 150, y: 490 },
        use() {
          goTo('cottage');
          return 'door';
        },
      },
    ];
  }

  function hotspots() {
    if (game.scene === 'gallery') return galleryHotspots();
    if (game.scene === 'cliff') return cliffHotspots();
    return cottageHotspots();
  }

  function hotspotAt(x, y) {
    const list = hotspots();
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const r = list[i].rect;
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return list[i];
    }
    return null;
  }

  // ---- walking and acting -------------------------------------------------

  function arrive() {
    const hotspot = game.pendingHotspot;
    game.pendingHotspot = null;
    if (!hotspot) return null;
    const result = hotspot.use();
    game.lastAction = result;
    if (game.onAction) game.onAction(result);
    return result;
  }

  function activate(hotspot) {
    if (!hotspot) return false;
    // Clicking a hotspot while a line is still typing does nothing —
    // finish the line first.
    if (dialogueTyping()) return false;
    game.pendingHotspot = hotspot;
    game.wren.targetX = hotspot.spot.x;
    game.wren.walking = Math.abs(game.wren.x - hotspot.spot.x) > 4;
    game.wren.facing = hotspot.spot.x >= game.wren.x ? 1 : -1;
    if (!game.wren.walking) arrive();
    return true;
  }

  function objectivesDone() {
    return [game.hasKey, game.lampFilled, game.lampLit, game.lensWound];
  }

  // ---- the fixed step -------------------------------------------------------

  function update(dt) {
    if (!game.frozen) {
      game.elapsed += dt;
      game.thunderIn -= dt;
      if (game.thunderIn <= 0) {
        game.thunderFlash = 0.18;
        game.thunderIn = 9 + thunderRandom() * 9;
      }
    }
    if (game.thunderFlash > 0) game.thunderFlash = Math.max(0, game.thunderFlash - dt);

    // Typewriter.
    if (game.dialogue && game.dialogue.shown < game.dialogue.text.length) {
      game.dialogue.shown = Math.min(
        game.dialogue.text.length,
        game.dialogue.shown + TYPE_SPEED * dt,
      );
    }

    // Delayed scene change (the stair door's 650 ms beat).
    if (game.pendingScene) {
      game.pendingSceneIn -= dt;
      if (game.pendingSceneIn <= 0) {
        const next = game.pendingScene;
        game.pendingScene = null;
        goTo(next);
      }
    }

    // The ending panel waits 900 ms after the win.
    if (game.winIn > 0) {
      game.winIn -= dt;
      if (game.winIn <= 0) {
        game.winIn = 0;
        game.showEnding = true;
      }
    }

    // Wren walks to the hotspot's spot, then its action runs on arrival.
    if (game.wren.walking) {
      const dx = game.wren.targetX - game.wren.x;
      const step = WALK_SPEED * dt;
      if (Math.abs(dx) <= step) {
        game.wren.x = game.wren.targetX;
        game.wren.walking = false;
        arrive();
      } else {
        game.wren.x += Math.sign(dx) * step;
        game.wren.facing = Math.sign(dx);
      }
    }
  }

  // Attach the methods to the game object and return it directly.
  game.say = say;
  game.nextLine = nextLine;
  game.advanceDialogue = advanceDialogue;
  game.dialogueDone = dialogueDone;
  game.dialogueTyping = dialogueTyping;
  game.give = give;
  game.has = has;
  game.take = take;
  game.objectivesDone = objectivesDone;
  game.goTo = goTo;
  game.win = win;
  game.hotspots = hotspots;
  game.hotspotAt = hotspotAt;
  game.activate = activate;
  game.arrive = arrive;
  game.itemName = itemName;
  game.update = update;
  game.introLine = INTRO;
  return game;
}

// Keep the dialogue box geometry importable without a game instance.
export const DIALOGUE_BOX = DIALOGUE;
