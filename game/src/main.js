// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between the title screen and the three scenes.
//
// ?shot=start|play|cliff|end (with &seed=N) stages that scene instead of
// running the loop, at a fixed elapsed=42. ?selftest=1 runs the scripted
// playthrough through the game's own input path and writes the result into
// document.title.
import { BEST_KEY, FIELD, STEP } from './config.js';
import { createGame } from './world.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const selftest = params.get('selftest') === '1';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = FIELD.width;
canvas.height = FIELD.height;
const ctx = canvas.getContext('2d');

const game = createGame();
window.__game = game;

// Headless checks read the title: any error or rejection lands there.
window.__gameErrors = [];
function reportError(message) {
  window.__gameErrors.push(message);
  document.title = `GAME ERROR: ${message}`;
}
window.addEventListener('error', (event) => reportError(event.message || 'unknown error'));
window.addEventListener('unhandledrejection', (event) => {
  reportError(event.reason && event.reason.message ? event.reason.message : String(event.reason));
});

const audio = createAudio();
game.onAction = (result) => {
  if (result === 'take' || result === 'read') audio.pickup();
  else if (result === 'error') audio.error();
  else if (result === 'door') audio.door();
  else if (result === 'pour') audio.pour();
  else if (result === 'ignite') {
    audio.spark();
    audio.ignite();
  } else if (result === 'crank') audio.crank();
  else if (result === 'talk') audio.meow();
  else audio.click();
};

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best time then lasts this visit only.
  }
}

// Screen readers (and anyone watching the page's text) hear the dialogue.
let lastAnnounced = '';
function announce() {
  const d = game.dialogue;
  const line = d ? `${d.speaker}: ${d.text}` : '';
  if (line !== lastAnnounced) {
    lastAnnounced = line;
    status.textContent = line;
  }
}

createInput(canvas, game, {
  onGesture() {
    audio.unlock();
  },
  onStart() {
    audio.unlock();
    if (!game.started) {
      game.started = true;
      game.say('Narrator', game.introLine);
    }
  },
  onDismissEnding() {
    game.showEnding = false;
  },
  onAdvanceDialogue() {
    game.advanceDialogue();
  },
  onSelectInventory(slot) {
    const id = game.inventory[slot];
    if (!id) return;
    game.selected = game.selected === id ? null : id;
    audio.click();
  },
  onActivate(hotspot) {
    if (game.activate(hotspot)) audio.click();
  },
  onGoBack() {
    if (game.scene !== 'cottage') game.goTo('cottage');
  },
  onToggleMute() {
    game.muted = !game.muted;
    audio.setMuted(game.muted);
  },
  onRestart() {
    window.location.href = window.location.pathname;
  },
});

function runGame() {
  let accumulator = 0;
  let last = performance.now();
  let prevThunderFlash = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (game.started) {
      while (accumulator >= STEP) {
        game.update(STEP);
        accumulator -= STEP;
      }
      if (game.thunderFlash > 0 && prevThunderFlash === 0) audio.thunder();
      prevThunderFlash = game.thunderFlash;
      if (game.showEnding && !game.fanfarePlayed) {
        game.fanfarePlayed = true;
        audio.fanfare();
        const best = readBest();
        if (game.finishSeconds !== null && (best === 0 || game.finishSeconds < best)) {
          saveBest(Math.round(game.finishSeconds));
        }
      }
      announce();
    } else {
      accumulator = 0;
    }
    render(ctx, game, now / 1000);
  }

  status.textContent = 'Emberlight. Press Enter or click to begin the night.';
  requestAnimationFrame(frame);
}

function runShot(name) {
  applyShot(game, name);
  let painted = 0;
  function paint() {
    render(ctx, game, 42);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

// ---- the scripted playthrough -------------------------------------------------
//
// Drives update() directly — NOT rAF — because under a headless
// virtual-time budget the frame clock may not advance with the timers.
// Steps: take key → oil → flint → read logbook → talk to Pip → unlock
// stairs → check gallery → pour oil → strike flint → wind crank.
function runSelftest() {
  game.started = true;
  const log = [];
  function note(text) {
    log.push(text);
  }
  // Step update() until Wren has arrived and any delayed scene change
  // has fired, or give up after maxSteps.
  function settle(maxSteps = 600) {
    for (let i = 0; i < maxSteps; i += 1) {
      game.update(STEP);
      if (!game.wren.walking && !game.pendingHotspot && !game.pendingScene) return true;
    }
    return false;
  }
  function clearDialogue(maxSteps = 200) {
    for (let i = 0; i < maxSteps; i += 1) {
      if (game.dialogueDone()) return true;
      game.advanceDialogue();
      game.update(STEP);
    }
    return game.dialogueDone();
  }
  function doHotspot(id) {
    if (!clearDialogue()) return false;
    const hotspot = game.hotspots().find((h) => h.id === id);
    if (!hotspot) return false;
    if (!game.activate(hotspot)) return false;
    return settle();
  }
  function check(name, ok) {
    note(`${ok ? 'ok' : 'FAIL'} ${name}`);
    if (!ok) throw new Error(name);
  }
  try {
    check('take key', doHotspot('key') && game.hasKey && game.has('key'));
    check('take oil', doHotspot('oil') && game.hasOil && game.has('oil'));
    check('take flint', doHotspot('desk') && game.hasFlint && game.has('flint'));
    check('read logbook', doHotspot('logbook') && game.readLog);
    check('talk to Pip', doHotspot('pip') && game.metPip && clearDialogue());
    check('unlock stairs', doHotspot('stairs') && game.doorUnlocked && game.scene === 'gallery');
    check('check gallery', doHotspot('lens') && game.scene === 'gallery');
    check('pour oil', doHotspot('reservoir') && game.lampFilled && !game.has('oil'));
    check('strike flint', doHotspot('flintuse') && game.lampLit && !game.has('flint'));
    check('wind crank', doHotspot('crank') && game.lensWound && game.won);
    // The ending panel waits 900 ms after the win.
    for (let i = 0; i < 90; i += 1) game.update(STEP);
    check('ending shows', game.showEnding);
    document.title = `SELFTEST PASS: ${log.join(' | ')}`;
  } catch (err) {
    document.title = `SELFTEST FAIL: ${err.message} | ${log.join(' | ')}`;
  }
}

if (shot) runShot(shot);
else if (selftest) runSelftest();
else runGame();
