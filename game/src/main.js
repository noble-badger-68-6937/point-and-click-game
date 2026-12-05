// Emberlight — The Keeper's Last Night. Main loop and wiring: a fixed
// 60 Hz simulation step, the canvas scaled to the window, and the input
// hooks that drive the world. No network requests: every asset is code.

import { FIELD, STEP, TYPE_SPEED } from './config.js';
import { createGame } from './world.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = FIELD.width;
canvas.height = FIELD.height;
const ctx = canvas.getContext('2d');

// Errors are collected where a headless check can read them.
window.__gameErrors = [];
window.addEventListener('error', (event) => {
  window.__gameErrors.push(String(event.message || event.error || 'error'));
  document.title = 'GAME ERROR: ' + window.__gameErrors.join(' | ');
});
window.addEventListener('unhandledrejection', (event) => {
  window.__gameErrors.push('rejection: ' + String(event.reason));
  document.title = 'GAME ERROR: ' + window.__gameErrors.join(' | ');
});

const game = createGame();
window.__game = game;
const audio = createAudio();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  applyShot(game, shot);
  // Staged shots run at a fixed moment so renders are stable.
  game.elapsed = 42;
} else if (!params.get('selftest')) {
  // The opening line, shown once the night begins.
  game.say('Narrator', 'Emberlight Lighthouse, the last night before the lamp is automated. The storm has killed the great light — and the Meridian is due before dawn.');
}

function updateStatus() {
  if (!status) return;
  const d = game.dialogue;
  status.textContent = d
    ? `${d.speaker}: ${d.text}`
    : `${game.scene} — ${game.inventory.length} item${game.inventory.length === 1 ? '' : 's'} in pocket`;
}

const input = createInput(canvas, game, {
  onGesture() {
    audio.unlock();
    audio.startRain();
  },
  onStart() {
    game.started = true;
    audio.unlock();
    audio.startRain();
    audio.pickup();
    updateStatus();
  },
  onDismissEnding() {
    game.showEnding = false;
    updateStatus();
  },
  onAdvanceDialogue() {
    audio.click();
    game.advanceDialogue();
    updateStatus();
  },
  onSelectInventory(item) {
    audio.click();
    game.selected = game.selected === item ? null : item;
    updateStatus();
  },
  onActivate(hotspot) {
    audio.unlock();
    audio.startRain();
    game.activate(hotspot, audio);
    updateStatus();
  },
  onGoBack() {
    game.goTo('cottage');
    updateStatus();
  },
  onToggleMute() {
    game.muted = !game.muted;
    audio.setMuted(game.muted);
  },
  onRestart() {
    const fresh = createGame();
    Object.keys(game).forEach((k) => delete game[k]);
    Object.assign(game, fresh);
    game.started = true;
    updateStatus();
  },
  onHover() {
    // A whisper of sound on hover would get old fast; keep it silent.
  },
});

// ---- the loop -------------------------------------------------------------
let last = performance.now();
let acc = 0;
let t = 0;

/** One fixed simulation step (1/60 s). */
function update() {
  t += STEP;
  // Typewriter.
  if (game.dialogue && game.typing) {
    game.dialogue.shown = Math.min(
      game.dialogue.text.length,
      game.dialogue.shown + TYPE_SPEED * STEP,
    );
    if (game.dialogue.shown >= game.dialogue.text.length) game.typing = false;
  }
  // Elapsed time (not advanced in staged shots, so they stay stable).
  if (!shot) game.elapsed += STEP;
  // Thunder: a flash and a rumble every so often.
  if (!shot) {
    game.thunderIn -= STEP;
    if (game.thunderIn <= 0) {
      game.thunderFlash = 1;
      game.thunderIn = 9 + Math.random() * 9;
      if (game.started) audio.thunder();
    }
  }
  if (game.thunderFlash > 0) game.thunderFlash = Math.max(0, game.thunderFlash - STEP * 2.5);
  // Wren walks toward her target, then the pending action runs.
  const w = game.wren;
  if (w.targetX !== null) {
    const dx = w.targetX - w.x;
    const step = 260 * STEP;
    if (Math.abs(dx) <= step) {
      w.x = w.targetX;
      w.targetX = null;
      w.walking = false;
      game.arrive();
    } else {
      w.x += Math.sign(dx) * step;
      w.facing = Math.sign(dx);
      w.walking = true;
    }
  }
  // The win fanfare, once.
  if (game.flags.won && !game.fanfarePlayed) {
    game.fanfarePlayed = true;
    audio.fanfare();
  }
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= STEP) {
    acc -= STEP;
    update();
  }
  render(ctx, game, t);
  requestAnimationFrame(frame);
}

updateStatus();
requestAnimationFrame(frame);

// ---- scripted self-test (?selftest=1) -------------------------------------
// Drives the whole puzzle through the game's own input path and reports
// PASS/FAIL in document.title, so a headless run can verify the game is
// winnable end to end. Not part of play; only runs with the query param.
if (params.get('selftest')) {
  const log = [];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // Drive the simulation directly, step by step, instead of waiting on
  // requestAnimationFrame: under a headless virtual-time budget the frame
  // clock may not advance in step with the timers.
  async function settle() {
    for (let i = 0; i < 6000; i++) {
      update();
      if (!game.wren.walking && !game.pendingAction) return;
      if (i % 60 === 59) await sleep(0);
    }
    throw new Error('walk never settled');
  }
  async function clearDialogue() {
    for (let i = 0; i < 40 && game.dialogue; i++) {
      game.advanceDialogue();
      update();
      await sleep(0);
    }
  }
  function use(id) {
    const h = game.hotspots().find((x) => x.id === id);
    if (!h) throw new Error('no hotspot ' + id + ' in ' + game.scene);
    game.activate(h, audio);
  }
  async function step(name, fn) {
    try {
      await clearDialogue();
      await fn();
      await settle();
      await clearDialogue();
      log.push('ok ' + name);
    } catch (e) {
      log.push('FAIL ' + name + ': ' + e.message);
    }
  }
  (async () => {
    await sleep(400);
    game.started = true;
    await step('take key', () => use('key'));
    await step('take oil', () => use('oil'));
    await step('take flint', () => use('desk'));
    await step('read logbook', () => use('logbook'));
    await step('talk to Pip', () => use('pip'));
    await step('unlock stairs', () => use('stairs'));
    await sleep(900);
    if (game.scene !== 'gallery') log.push('FAIL scene is ' + game.scene + ', expected gallery');
    else log.push('ok in gallery');
    await step('pour oil', () => use('reservoir'));
    await step('strike flint', () => use('flintuse'));
    await step('wind crank', () => use('crank'));
    await sleep(1400);
    const f = game.flags;
    log.push(f.won && f.lampLit && f.lensWound && f.lampFilled ? 'SELFTEST PASS' : 'SELFTEST FAIL won=' + f.won);
    document.title = log.join(' | ');
    window.__selftest = log;
  })();
}
