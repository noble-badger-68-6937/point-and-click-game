// Emberlight — the world: scenes, hotspots, inventory, dialogue and the
// puzzle chain. All game text lives here, so the story can be read in one
// place. A hotspot is { id, label, rect, spot, use } where `spot` is where
// Wren walks to stand before the action runs, and `use` is a function of
// the game that may speak, take or use items, change scenes or set flags.

import { ITEMS } from './config.js';

export const SCENES = ['cottage', 'gallery', 'cliff'];

export const SCENE_NAMES = {
  cottage: "The Keeper's Cottage",
  gallery: 'The Lamp Room',
  cliff: 'The Cliff Path',
};

export function createGame() {
  const game = {
    scene: 'cottage',
    flags: {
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
    },
    inventory: [],
    selected: null,
    // Wren's position (logical px). She walks toward `walkTarget` when set.
    wren: { x: 300, y: 470, targetX: null, facing: 1, walking: false },
    // Dialogue: { speaker, text, shown } plus a queue of following lines.
    dialogue: null,
    dialogueQueue: [],
    typing: false,
    // Ending panel once won.
    showEnding: false,
    elapsed: 0,
    // Ambient timers.
    thunderIn: 6,
    thunderFlash: 0,
    started: false,
    muted: false,
    // Keyboard focus: index into the current scene's hotspots, or 'inv:n'.
    focus: 0,
    hover: null,
    // Which objective is currently highlighted.
    objectiveFlash: null,
  };

  // ---- dialogue -----------------------------------------------------------
  function say(speaker, text) {
    game.dialogueQueue.push({ speaker, text });
    if (!game.dialogue) nextLine();
  }

  function nextLine() {
    const line = game.dialogueQueue.shift();
    if (!line) {
      game.dialogue = null;
      game.typing = false;
      return;
    }
    game.dialogue = { speaker: line.speaker, text: line.text, shown: 0 };
    game.typing = true;
  }

  function advanceDialogue() {
    if (!game.dialogue) return false;
    if (game.typing) {
      // Finish the line at once.
      game.dialogue.shown = game.dialogue.text.length;
      game.typing = false;
      return true;
    }
    nextLine();
    return true;
  }

  function dialogueDone() {
    return !game.dialogue && game.dialogueQueue.length === 0;
  }

  // ---- inventory ----------------------------------------------------------
  function give(itemId) {
    if (!game.inventory.includes(itemId)) game.inventory.push(itemId);
  }

  function has(itemId) {
    return game.inventory.includes(itemId);
  }

  function take(itemId) {
    game.inventory = game.inventory.filter((i) => i !== itemId);
    if (game.selected === itemId) game.selected = null;
  }

  // ---- objectives ---------------------------------------------------------
  function objectivesDone() {
    const f = game.flags;
    return [
      f.hasKey,
      f.lampFilled,
      f.lampLit,
      f.lensWound,
    ];
  }

  // ---- scene changes ------------------------------------------------------
  function goTo(scene) {
    game.scene = scene;
    game.focus = 0;
    game.hover = null;
    game.selected = null;
    // Wren enters from the appropriate side, standing on that scene's ground.
    if (scene === 'cottage') { game.wren.x = 1060; game.wren.y = 470; }
    if (scene === 'gallery') { game.wren.x = 180; game.wren.y = 470; }
    if (scene === 'cliff') { game.wren.x = 200; game.wren.y = 505; }
    game.wren.targetX = null;
    game.wren.walking = false;
  }

  function win() {
    if (game.flags.won) return;
    game.flags.won = true;
    game.showEnding = true;
    say(
      'Narrator',
      'Light! The beam cuts through the storm — the Meridian turns for the harbour. Emberlight keeps its watch, one last night.',
    );
  }

  // ---- hotspot actions ----------------------------------------------------
  // Each action receives (game, helpers). Helpers are the small functions
  // above, exposed so the table below stays readable.
  const H = { say, give, has, take, goTo, win, objectivesDone };

  function pipDialogue() {
    if (game.flags.lampLit) {
      H.say('Pip', 'Mrrp! Look at it go, Wren. The whole sea can see us now.');
      return;
    }
    if (!game.flags.metPip) {
      game.flags.metPip = true;
      H.say('Pip', "Mrrp. The lamp's gone dark, Wren. The Meridian won't see the rocks.");
      H.say('Wren', "Then we'd better relight it. Oil, a spark, and a winding — that's what the log says.");
      H.say('Pip', 'The oil can is on the shelf. The flint is in the desk. And mind the key, on its hook.');
      return;
    }
    if (!game.flags.hasKey) {
      H.say('Pip', 'The brass key, on its hook by the door. The gallery stairs are locked without it.');
      return;
    }
    if (!game.flags.lampFilled) {
      H.say('Pip', 'Up the stairs, then. The lamp is thirsty — pour the oil in slow.');
      return;
    }
    H.say('Pip', 'Go on, Wren. Strike the flint and wind the lens. The Meridian is counting on us.');
  }

  const HOTSPOTS = {
    cottage: [
      {
        id: 'pip', label: 'Pip the cat', rect: { x: 560, y: 470, w: 150, h: 110 },
        spot: { x: 640, y: 500 },
        use() { pipDialogue(); return 'talk'; },
      },
      {
        id: 'key', label: 'Brass key', rect: { x: 1150, y: 180, w: 60, h: 90 },
        spot: { x: 1120, y: 300 },
        use() {
          if (game.flags.hasKey) {
            H.say('Wren', 'The hook is empty now. The key is safe in my pocket.');
            return 'look';
          }
          game.flags.hasKey = true;
          H.give('key');
          H.say('Wren', 'Brass key — heavy, warm from the fire. This opens the gallery door.');
          return 'take';
        },
      },
      {
        id: 'oil', label: 'Oil can', rect: { x: 120, y: 130, w: 90, h: 80 },
        spot: { x: 220, y: 300 },
        use() {
          if (game.flags.hasOil) {
            H.say('Wren', 'The shelf holds dust and an old wick-trimmer now.');
            return 'look';
          }
          game.flags.hasOil = true;
          H.give('oil');
          H.say('Wren', 'Oil can, still half full. The lamp drinks a lot on a night like this.');
          return 'take';
        },
      },
      {
        id: 'desk', label: 'Desk drawer', rect: { x: 300, y: 380, w: 150, h: 90 },
        spot: { x: 380, y: 460 },
        use() {
          if (game.flags.hasFlint) {
            H.say('Wren', 'The drawer is empty but for a pencil stub and a spare wick.');
            return 'look';
          }
          game.flags.hasFlint = true;
          H.give('flint');
          H.say('Wren', 'Flint striker, right where the old keeper left it. One good spark is all the wick needs.');
          return 'take';
        },
      },
      {
        id: 'logbook', label: "Keeper's logbook", rect: { x: 320, y: 330, w: 110, h: 55 },
        spot: { x: 380, y: 460 },
        use() {
          game.flags.readLog = true;
          H.say('Logbook', "“Lamp needs oil, a spark, and a winding. Oil in the can, flint in the desk, crank beside the lens. — E.”");
          return 'read';
        },
      },
      {
        id: 'fireplace', label: 'Fireplace', rect: { x: 880, y: 300, w: 170, h: 200 },
        spot: { x: 900, y: 500 },
        use() {
          H.say('Wren', 'The fire mutters to itself. Warmth, at least, is not in short supply.');
          return 'look';
        },
      },
      {
        id: 'window', label: 'Storm window', rect: { x: 690, y: 120, w: 170, h: 190 },
        spot: { x: 760, y: 330 },
        use() {
          H.say('Wren', 'Rain hammers the glass. Out there, somewhere, the Meridian is coming in.');
          return 'look';
        },
      },
      {
        id: 'stairs', label: 'Stair door to the lamp room', rect: { x: 1150, y: 300, w: 110, h: 220 },
        spot: { x: 1120, y: 470 },
        use() {
          if (!game.flags.doorUnlocked) {
            if (game.selected === 'key' || game.flags.hasKey) {
              game.flags.doorUnlocked = true;
              H.take('key');
              H.say('Wren', 'The key turns. Salt air and lamp oil — the gallery waits above.');
              setTimeout(() => H.goTo('gallery'), 650);
              return 'door';
            }
            H.say('Wren', 'Locked. The gallery door wants the brass key.');
            return 'error';
          }
          H.goTo('gallery');
          return 'door';
        },
      },
      {
        id: 'frontdoor', label: 'Front door — out to the cliff', rect: { x: 60, y: 280, w: 90, h: 240 },
        spot: { x: 150, y: 500 },
        use() {
          H.goTo('cliff');
          return 'door';
        },
      },
    ],
    gallery: [
      {
        id: 'lens', label: 'The great lens', rect: { x: 520, y: 130, w: 240, h: 300 },
        spot: { x: 640, y: 470 },
        use() {
          if (game.flags.lampLit) {
            H.say('Wren', 'The lens turns in its cradle, throwing the beam out over the sea.');
            return 'look';
          }
          if (!game.flags.lampFilled) {
            H.say('Wren', 'The lens is dark, the reservoir dry as bone. It needs oil first.');
            return 'look';
          }
          H.say('Wren', 'The wick is oiled and waiting. It needs a spark from the flint.');
          return 'look';
        },
      },
      {
        id: 'reservoir', label: 'Oil reservoir', rect: { x: 380, y: 380, w: 130, h: 110 },
        spot: { x: 450, y: 490 },
        use() {
          if (game.flags.lampFilled) {
            H.say('Wren', 'The reservoir is full, oil trembling with every gust.');
            return 'look';
          }
          if (game.selected === 'oil' || game.flags.hasOil) {
            game.flags.lampFilled = true;
            H.take('oil');
            H.say('Wren', 'Oil glugs into the reservoir. The wick drinks it up.');
            return 'pour';
          }
          H.say('Wren', 'The reservoir is dry as bone. The oil can is down in the cottage.');
          return 'error';
        },
      },
      {
        id: 'flintuse', label: 'Strike the flint', rect: { x: 640, y: 420, w: 120, h: 90 },
        spot: { x: 640, y: 500 },
        use() {
          if (game.flags.lampLit) {
            H.say('Wren', 'Already burning bright. No need for another spark.');
            return 'look';
          }
          if (!game.flags.lampFilled) {
            H.say('Wren', 'A spark, but the wick is dry. Oil first.');
            return 'error';
          }
          if (game.selected === 'flint' || game.flags.hasFlint) {
            game.flags.lampLit = true;
            H.take('flint');
            H.say('Wren', 'The striker snaps — a spark catches! The wick blooms into flame.');
            return 'ignite';
          }
          H.say('Wren', 'I need the flint striker from the desk drawer to light this wick.');
          return 'error';
        },
      },
      {
        id: 'crank', label: 'Winding crank', rect: { x: 900, y: 360, w: 120, h: 130 },
        spot: { x: 900, y: 490 },
        use() {
          if (game.flags.lensWound) {
            H.say('Wren', 'The lens is turning steady, sweeping the beam across the water.');
            return 'look';
          }
          if (!game.flags.lampLit) {
            H.say('Wren', 'The lens turns, but there is no light to throw yet.');
            return 'error';
          }
          game.flags.lensWound = true;
          H.say('Wren', 'The crank winds the lens around. The beam sweeps out over the sea!');
          setTimeout(() => H.win(), 900);
          return 'crank';
        },
      },
      {
        id: 'railing', label: 'Gallery railing', rect: { x: 100, y: 180, w: 200, h: 260 },
        spot: { x: 240, y: 470 },
        use() {
          if (game.flags.lampLit) {
            H.say('Wren', 'From up here the beam reaches the Meridian. She is turning for the harbour!');
          } else {
            H.say('Wren', 'Rain and black water below. Somewhere out there, the Meridian is coming in blind.');
          }
          return 'look';
        },
      },
      {
        id: 'down', label: 'Stairs down to the cottage', rect: { x: 1060, y: 330, w: 110, h: 200 },
        spot: { x: 1080, y: 490 },
        use() {
          H.goTo('cottage');
          return 'door';
        },
      },
    ],
    cliff: [
      {
        id: 'spyglass', label: 'Spyglass on its post', rect: { x: 180, y: 300, w: 80, h: 130 },
        spot: { x: 240, y: 490 },
        use() {
          if (game.flags.hasSpyglass) {
            H.say('Wren', 'The post stands empty. The spyglass is in my hand.');
            return 'look';
          }
          game.flags.hasSpyglass = true;
          H.give('spyglass');
          H.say('Wren', 'The old spyglass — brass, salt-spotted, and still true.');
          return 'take';
        },
      },
      {
        id: 'meridian', label: 'The Meridian', rect: { x: 700, y: 300, w: 260, h: 130 },
        spot: { x: 700, y: 490 },
        use() {
          if (game.selected === 'spyglass' || game.flags.hasSpyglass) {
            H.say('Wren', 'Through the glass: the Meridian, lanterns lit, threading the rocks. She needs our light.');
          } else {
            H.say('Wren', 'The Meridian — due before dawn, and the light is out. A spyglass would bring her closer.');
          }
          return 'look';
        },
      },
      {
        id: 'rocks', label: 'The black rocks', rect: { x: 980, y: 380, w: 220, h: 140 },
        spot: { x: 1000, y: 490 },
        use() {
          H.say('Wren', 'Black rocks, white water. No ship wants to meet them in the dark.');
          return 'look';
        },
      },
      {
        id: 'lighthouse', label: 'Emberlight, from outside', rect: { x: 420, y: 60, w: 140, h: 330 },
        spot: { x: 500, y: 490 },
        use() {
          if (game.flags.lampLit) {
            H.say('Wren', 'There she is — our light, sweeping the sea. Emberlight is awake.');
          } else {
            H.say('Wren', 'Emberlight stands dark against the storm. My lamp, my job, my fault — and mine to fix.');
          }
          return 'look';
        },
      },
      {
        id: 'inside', label: 'Back inside the cottage', rect: { x: 60, y: 300, w: 110, h: 220 },
        spot: { x: 150, y: 490 },
        use() {
          H.goTo('cottage');
          return 'door';
        },
      },
    ],
  };

  function hotspots() {
    return HOTSPOTS[game.scene];
  }

  function hotspotAt(x, y) {
    return hotspots().find((h) => x >= h.rect.x && x <= h.rect.x + h.rect.w && y >= h.rect.y && y <= h.rect.y + h.rect.h) || null;
  }

  /** Activate a hotspot: Wren walks to its spot first, then the action runs. */
  function activate(hotspot, audio) {
    if (!hotspot) return;
    if (game.dialogue && game.typing) return;
    game.wren.targetX = hotspot.spot.x;
    game.wren.facing = hotspot.spot.x >= game.wren.x ? 1 : -1;
    game.wren.walking = true;
    game.pendingAction = { hotspot, audio };
  }

  /** Called by the main loop when Wren arrives at her target. */
  function arrive() {
    const pending = game.pendingAction;
    game.pendingAction = null;
    if (!pending) return;
    const result = pending.hotspot.use();
    const audio = pending.audio;
    if (!audio) return;
    if (result === 'take' || result === 'read') audio.pickup();
    else if (result === 'error') audio.error();
    else if (result === 'door') audio.door();
    else if (result === 'pour') audio.pour();
    else if (result === 'ignite') { audio.spark(); audio.ignite(); }
    else if (result === 'crank') audio.crank();
    else if (result === 'talk') audio.meow();
    else audio.click();
  }

  function itemName(id) {
    return ITEMS[id] ? ITEMS[id].name : id;
  }

  // The methods above close over this same object: assign them onto it and
  // return it directly, so state the methods change is the state the
  // renderer and input read (a spread copy would strand primitives like
  // `dialogue`, `scene` and `started` on a stale snapshot).
  game.say = say;
  game.nextLine = nextLine;
  game.advanceDialogue = advanceDialogue;
  game.dialogueDone = dialogueDone;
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
  return game;
}
