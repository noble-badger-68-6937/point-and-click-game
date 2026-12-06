// Drawing only: the game state in, pixels out. The 1280x720 playfield is
// painted onto the canvas backing store; CSS stretches it to the window.
// Draw order: scene, hotspot markers, top bar, inventory, dialogue,
// vignette, then the title overlay or the ending panel on top.
import {
  DAWN_SECONDS, DIALOGUE, FIELD, FONT, INVENTORY, OBJECTIVES, PALETTE,
  RAIN, SEED, UI_FONT,
} from './config.js';
import { createRandom } from './random.js';

const SCENE_TITLES = {
  cottage: "The Keeper's Cottage",
  gallery: 'The Lamp Room',
  cliff: 'The Cliff Path',
};

// Seeded ambient particles: the same seed gives the same frame every time.
const rng = createRandom(SEED);
const RAIN_DROPS = [];
for (let i = 0; i < RAIN.drops; i += 1) {
  RAIN_DROPS.push({
    x: rng() * FIELD.width,
    y: rng() * FIELD.height,
    len: RAIN.length * (0.7 + rng() * 0.6),
    speed: RAIN.speed * (0.8 + rng() * 0.4),
  });
}
const EMBERS = [];
for (let i = 0; i < 36; i += 1) {
  EMBERS.push({
    x: 880 + rng() * 170,
    y: 340 + rng() * 160,
    r: 1 + rng() * 2.2,
    phase: rng() * Math.PI * 2,
    speed: 14 + rng() * 22,
  });
}
const STARS = [];
for (let i = 0; i < 90; i += 1) {
  STARS.push({
    x: rng() * FIELD.width,
    y: rng() * 420,
    r: 0.6 + rng() * 1.6,
    phase: rng() * Math.PI * 2,
  });
}

// ---- small canvas helpers -------------------------------------------------

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function lin(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

function rad(ctx, x, y, r0, r1, stops) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

const fontCache = new Map();
function text(ctx, value, x, y, size, color, align = 'left', font = FONT, baseline = 'alphabetic') {
  const key = `${size}|${font}`;
  if (!fontCache.has(key)) fontCache.set(key, `${size}px ${font}`);
  ctx.font = fontCache.get(key);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(value, x, y);
}

function wrapText(ctx, value, maxWidth, size, font = FONT) {
  const key = `${size}|${font}`;
  if (!fontCache.has(key)) fontCache.set(key, `${size}px ${font}`);
  ctx.font = fontCache.get(key);
  const words = value.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(trial).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

function labelPill(ctx, value, cx, y, size = 15) {
  ctx.font = `${size}px ${UI_FONT}`;
  const w = ctx.measureText(value).width + 20;
  ctx.fillStyle = 'rgba(20, 14, 10, 0.88)';
  rr(ctx, cx - w / 2, y - size - 4, w, size + 12, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, value, cx, y + 3, size, PALETTE.ink, 'center', UI_FONT);
}

// ---- item icons -------------------------------------------------------------

export function drawItemIcon(ctx, id, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineWidth = Math.max(1.5, s / 16);
  if (id === 'key') {
    ctx.strokeStyle = PALETTE.brassLight;
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(-s * 0.22, 0, s * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-s * 0.22, 0, s * 0.1, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.panel;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s * 0.05, 0);
    ctx.lineTo(s * 0.38, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.3, 0);
    ctx.lineTo(s * 0.3, s * 0.16);
    ctx.moveTo(s * 0.38, 0);
    ctx.lineTo(s * 0.38, s * 0.16);
    ctx.stroke();
  } else if (id === 'oil') {
    ctx.fillStyle = '#7d8a7a';
    rr(ctx, -s * 0.3, -s * 0.18, s * 0.55, s * 0.42, s * 0.06);
    ctx.fill();
    ctx.strokeStyle = '#5c6a58';
    ctx.beginPath();
    ctx.moveTo(s * 0.25, -s * 0.08);
    ctx.lineTo(s * 0.42, -s * 0.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-s * 0.28, -s * 0.05, s * 0.14, Math.PI * 0.4, Math.PI * 1.6);
    ctx.stroke();
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(-s * 0.08, -s * 0.3, s * 0.14, s * 0.12);
  } else if (id === 'flint') {
    ctx.fillStyle = '#8d9299';
    ctx.beginPath();
    ctx.moveTo(-s * 0.3, s * 0.14);
    ctx.lineTo(-s * 0.12, -s * 0.26);
    ctx.lineTo(s * 0.18, -s * 0.2);
    ctx.lineTo(s * 0.32, s * 0.1);
    ctx.lineTo(s * 0.05, s * 0.26);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5a5e63';
    ctx.beginPath();
    ctx.moveTo(-s * 0.3, -s * 0.05);
    ctx.lineTo(s * 0.3, -s * 0.28);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.brassLight;
    ctx.beginPath();
    ctx.moveTo(-s * 0.34, s * 0.3);
    ctx.lineTo(s * 0.34, s * 0.05);
    ctx.stroke();
  } else if (id === 'spyglass') {
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.moveTo(-s * 0.4, -s * 0.1);
    ctx.lineTo(s * 0.38, -s * 0.22);
    ctx.lineTo(s * 0.38, s * 0.22);
    ctx.lineTo(-s * 0.4, s * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassLight;
    ctx.beginPath();
    ctx.moveTo(-s * 0.1, -s * 0.15);
    ctx.lineTo(-s * 0.1, s * 0.15);
    ctx.moveTo(s * 0.15, -s * 0.18);
    ctx.lineTo(s * 0.15, s * 0.18);
    ctx.stroke();
    ctx.fillStyle = PALETTE.lensGlass;
    ellipse(ctx, s * 0.4, 0, s * 0.05, s * 0.2);
    ctx.fill();
  }
  ctx.restore();
}

// ---- characters ---------------------------------------------------------------

function drawWren(ctx, game, t) {
  const w = game.wren;
  const bob = w.walking ? Math.abs(Math.sin(t * 9)) * 3 : Math.sin(t * 2) * 0.8;
  const x = w.x;
  const y = w.y - bob;
  const f = w.facing;
  // Lantern glow in the forward hand.
  const lx = x + f * 26;
  const ly = y - 52;
  ctx.fillStyle = rad(ctx, lx, ly, 2, 46, [[0, 'rgba(255, 210, 60, 0.5)'], [1, 'rgba(255, 210, 60, 0)']]);
  ellipse(ctx, lx, ly, 46, 46);
  ctx.fill();
  // Boots.
  ctx.fillStyle = '#3a2a1c';
  ctx.fillRect(x - 13, y - 8, 11, 8);
  ctx.fillRect(x + 2, y - 8, 11, 8);
  // Teal hooded cloak.
  ctx.fillStyle = '#2f6f6a';
  ctx.beginPath();
  ctx.moveTo(x - 15, y - 78);
  ctx.quadraticCurveTo(x - 26, y - 30, x - 23, y - 6);
  ctx.lineTo(x + 23, y - 6);
  ctx.quadraticCurveTo(x + 26, y - 30, x + 15, y - 78);
  ctx.closePath();
  ctx.fill();
  // Cloak hem + clasp.
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 21, y - 12);
  ctx.lineTo(x + 21, y - 12);
  ctx.stroke();
  ctx.fillStyle = PALETTE.brassLight;
  ellipse(ctx, x, y - 62, 4, 4);
  ctx.fill();
  // Hood + face.
  ctx.fillStyle = '#2f6f6a';
  ellipse(ctx, x, y - 88, 17, 19);
  ctx.fill();
  ctx.fillStyle = '#e8b98d';
  ellipse(ctx, x + f * 3, y - 86, 10, 12);
  ctx.fill();
  ctx.fillStyle = '#1c1410';
  ellipse(ctx, x + f * 6 - 3, y - 88, 1.6, 2.4);
  ctx.fill();
  ellipse(ctx, x + f * 6 + 4, y - 88, 1.6, 2.4);
  ctx.fill();
  // The lantern itself.
  ctx.fillStyle = '#3a2a1c';
  ctx.fillRect(lx - 5, ly - 9, 10, 16);
  ctx.fillStyle = PALETTE.fireCore;
  ctx.fillRect(lx - 3, ly - 6, 6, 10);
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(lx - 5, ly - 9, 10, 16);
}

function drawPip(ctx, game, t) {
  // Curled on the rug at (640, 505): orange tabby, asleep.
  const x = 640;
  const y = 505;
  ctx.fillStyle = '#c96f2a';
  ellipse(ctx, x, y - 12, 52, 24);
  ctx.fill();
  // Stripes on the body.
  ctx.strokeStyle = '#8a4a1c';
  ctx.lineWidth = 3;
  for (const dx of [-30, -12, 6, 24]) {
    ctx.beginPath();
    ctx.moveTo(x + dx, y - 32);
    ctx.quadraticCurveTo(x + dx + 6, y - 16, x + dx, y + 2);
    ctx.stroke();
  }
  // Head, ears, closed eye.
  ctx.fillStyle = '#d97b2f';
  ellipse(ctx, x - 52, y - 22, 20, 17);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 68, y - 32);
  ctx.lineTo(x - 64, y - 46);
  ctx.lineTo(x - 56, y - 34);
  ctx.moveTo(x - 46, y - 36);
  ctx.lineTo(x - 42, y - 48);
  ctx.lineTo(x - 36, y - 34);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5a3418';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x - 56, y - 22, 4, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  // Tail curl.
  ctx.strokeStyle = '#c96f2a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(x + 48, y - 2, 14, Math.PI * 0.9, Math.PI * 2.1);
  ctx.stroke();
  // Floating z's.
  const drift = Math.sin(t * 0.8) * 3;
  text(ctx, 'z', x + 30, y - 62 + drift, 18, 'rgba(244, 234, 216, 0.85)', 'left', FONT, 'alphabetic');
  text(ctx, 'z', x + 46, y - 78 - drift, 14, 'rgba(244, 234, 216, 0.6)', 'left', FONT, 'alphabetic');
}

// ---- weather and ambient ------------------------------------------------------

function drawRain(ctx, t, region) {
  ctx.save();
  if (region) {
    ctx.beginPath();
    ctx.rect(region.x, region.y, region.w, region.h);
    ctx.clip();
  }
  ctx.strokeStyle = 'rgba(157, 184, 214, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const drop of RAIN_DROPS) {
    const fall = (drop.y + t * drop.speed) % FIELD.height;
    const x = (drop.x + t * RAIN.drift + fall * 0.22) % FIELD.width;
    ctx.moveTo(x, fall);
    ctx.lineTo(x - 5, fall + drop.len);
  }
  ctx.stroke();
  ctx.restore();
}

function drawStars(ctx, t) {
  for (const star of STARS) {
    const a = 0.25 + 0.6 * Math.abs(Math.sin(t * 1.2 + star.phase));
    ctx.fillStyle = `rgba(220, 232, 255, ${a.toFixed(3)})`;
    ellipse(ctx, star.x, star.y, star.r, star.r);
    ctx.fill();
  }
}

function drawSea(ctx, x, y, w, baseY, t) {
  ctx.fillStyle = PALETTE.sea;
  ctx.fillRect(x, y, w, baseY - y + 200);
  ctx.strokeStyle = PALETTE.seaLight;
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row += 1) {
    const wy = y + 18 + row * 26;
    ctx.beginPath();
    for (let sx = x; sx <= x + w; sx += 16) {
      const yy = wy + Math.sin(sx * 0.03 + t * 1.6 + row * 2) * 4;
      if (sx === x) ctx.moveTo(sx, yy);
      else ctx.lineTo(sx, yy);
    }
    ctx.stroke();
  }
}

// ---- scenes ---------------------------------------------------------------------

function drawCottage(ctx, game, t) {
  // Wall + plank floor.
  ctx.fillStyle = lin(ctx, 0, 0, 0, 560, [[0, PALETTE.wall], [1, PALETTE.wallDark]]);
  ctx.fillRect(0, 0, FIELD.width, 560);
  ctx.fillStyle = PALETTE.floor;
  ctx.fillRect(0, 560, FIELD.width, 160);
  ctx.fillStyle = PALETTE.floorDark;
  for (let py = 580; py < 720; py += 28) ctx.fillRect(0, py, FIELD.width, 2);
  // Red rug with a gold ring.
  ctx.fillStyle = '#7a2e2e';
  ellipse(ctx, 640, 560, 210, 42);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  ellipse(ctx, 640, 560, 150, 28);
  ctx.stroke();
  // Shelf, top-left, with the oil can until taken.
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(100, 200, 140, 12);
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(100, 120, 140, 12);
  if (!game.hasOil) {
    ctx.fillStyle = '#7d8a7a';
    rr(ctx, 140, 150, 46, 50, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(152, 138, 12, 12);
  }
  // Storm window, centre-right, with rain and lightning.
  ctx.fillStyle = '#101c30';
  ctx.fillRect(690, 120, 170, 190);
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = 8;
  ctx.strokeRect(690, 120, 170, 190);
  ctx.beginPath();
  ctx.moveTo(775, 120);
  ctx.lineTo(775, 310);
  ctx.moveTo(690, 215);
  ctx.lineTo(860, 215);
  ctx.stroke();
  drawRain(ctx, t, { x: 694, y: 124, w: 162, h: 182 });
  if (game.thunderFlash > 0) {
    ctx.fillStyle = `rgba(220, 232, 255, ${(game.thunderFlash * 1.5).toFixed(3)})`;
    ctx.fillRect(694, 124, 162, 182);
  }
  // Desk, centre-left, with the logbook and the drawer (flint glints).
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(300, 380, 150, 90);
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(300, 380, 150, 10);
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(320, 330, 110, 55);
  ctx.strokeStyle = '#8a6d2f';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(375, 330);
  ctx.lineTo(375, 385);
  ctx.stroke();
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(315, 420, 120, 34);
  ctx.fillStyle = PALETTE.brassLight;
  ellipse(ctx, 375, 437, 5, 5);
  ctx.fill();
  if (!game.hasFlint) {
    const glint = 0.5 + 0.5 * Math.sin(t * 3);
    ctx.fillStyle = `rgba(242, 201, 76, ${glint.toFixed(3)})`;
    ellipse(ctx, 345, 428, 4, 4);
    ctx.fill();
  }
  // Fireplace, right, with flickering layered flames + embers + kettle.
  ctx.fillStyle = '#6e6a66';
  ctx.fillRect(880, 300, 170, 200);
  ctx.fillStyle = '#241a12';
  rr(ctx, 905, 360, 120, 140, 8);
  ctx.fill();
  const flick = Math.sin(t * 7) * 6 + Math.sin(t * 13) * 3;
  ctx.fillStyle = PALETTE.fire;
  ctx.beginPath();
  ctx.moveTo(935, 495);
  ctx.quadraticCurveTo(920, 440 + flick, 955, 400 + flick * 0.5);
  ctx.quadraticCurveTo(985, 430, 990, 470);
  ctx.quadraticCurveTo(995, 495, 965, 495);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.fireCore;
  ctx.beginPath();
  ctx.moveTo(945, 495);
  ctx.quadraticCurveTo(940, 460, 962, 435);
  ctx.quadraticCurveTo(978, 460, 975, 495);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = rad(ctx, 965, 450, 4, 120, [[0, 'rgba(255, 154, 60, 0.28)'], [1, 'rgba(255, 154, 60, 0)']]);
  ellipse(ctx, 965, 450, 120, 120);
  ctx.fill();
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(870, 290, 190, 14);
  ctx.fillStyle = '#3c3c40';
  ellipse(ctx, 1010, 282, 16, 10);
  ctx.fill();
  for (const ember of EMBERS) {
    const rise = (t * ember.speed + ember.phase * 40) % 130;
    ctx.fillStyle = `rgba(255, ${150 + Math.floor(60 * Math.sin(t + ember.phase))}, 60, ${(1 - rise / 130).toFixed(3)})`;
    ellipse(ctx, ember.x + Math.sin(t * 2 + ember.phase) * 6, ember.y - rise, ember.r, ember.r);
    ctx.fill();
  }
  // Stair door, far right, with the key hook beside it.
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(1150, 300, 110, 220);
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(1162, 312, 86, 208);
  ctx.fillStyle = PALETTE.brassLight;
  ellipse(ctx, 1238, 420, 5, 5);
  ctx.fill();
  if (!game.hasKey) {
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(1150, 200);
    ctx.lineTo(1150, 224);
    ctx.stroke();
    drawItemIcon(ctx, 'key', 1150, 238, 44);
  }
  // Front door, far left.
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(60, 280, 90, 240);
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(70, 290, 70, 230);
  ctx.fillStyle = PALETTE.brassLight;
  ellipse(ctx, 128, 410, 5, 5);
  ctx.fill();
  // Labels sit above their objects, never under the dialogue box.
  text(ctx, 'OUT', 105, 272, 15, PALETTE.muted, 'center', UI_FONT);
  drawPip(ctx, game, t);
  drawWren(ctx, game, t);
}

function drawGallery(ctx, game, t) {
  // Night-sky gradient + stars.
  ctx.fillStyle = lin(ctx, 0, 0, 0, 540, [[0, PALETTE.skyTop], [0.6, PALETTE.skyMid], [1, PALETTE.skyLow]]);
  ctx.fillRect(0, 0, FIELD.width, 540);
  drawStars(ctx, t);
  // Iron-plate floor.
  ctx.fillStyle = '#3a3f47';
  ctx.fillRect(0, 540, FIELD.width, 180);
  ctx.fillStyle = '#2c3038';
  for (let px = 0; px < FIELD.width; px += 80) ctx.fillRect(px, 540, 2, 180);
  ctx.fillRect(0, 620, FIELD.width, 2);
  drawRain(ctx, t);
  // Railing window, left, with sea + waves.
  ctx.fillStyle = '#101c30';
  ctx.fillRect(100, 180, 200, 260);
  drawSea(ctx, 104, 300, 192, 436, t);
  ctx.strokeStyle = '#8a6d2f';
  ctx.lineWidth = 6;
  ctx.strokeRect(100, 180, 200, 260);
  ctx.beginPath();
  ctx.moveTo(200, 180);
  ctx.lineTo(200, 440);
  ctx.moveTo(100, 310);
  ctx.lineTo(300, 310);
  ctx.stroke();
  // The great Fresnel lens, centre.
  const lx = 640;
  const ly = 300;
  if (game.lampLit) {
    ctx.fillStyle = rad(ctx, lx, ly, 10, 260, [[0, 'rgba(255, 233, 168, 0.5)'], [1, 'rgba(255, 233, 168, 0)']]);
    ellipse(ctx, lx, ly, 260, 260);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.lensFrame;
  ellipse(ctx, lx, ly, 130, 150);
  ctx.fill();
  for (let r = 118; r > 20; r -= 22) {
    ctx.fillStyle = r % 44 === 30 ? PALETTE.lensGlass : '#9fc6e8';
    ellipse(ctx, lx, ly, r, r * 1.12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.lensFrame;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.fillStyle = game.lampLit ? PALETTE.fireCore : '#20242c';
  ellipse(ctx, lx, ly, 34, 40);
  ctx.fill();
  if (game.lampLit) {
    ctx.fillStyle = rad(ctx, lx, ly, 2, 60, [[0, 'rgba(255, 210, 60, 0.9)'], [1, 'rgba(255, 210, 60, 0)']]);
    ellipse(ctx, lx, ly, 60, 60);
    ctx.fill();
  }
  // Pedestal.
  ctx.fillStyle = '#4a3a22';
  ctx.fillRect(lx - 70, 430, 140, 90);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(lx - 80, 420, 160, 12);
  // The beam, sweeping when lit.
  if (game.lampLit) {
    const angle = Math.sin(t * 0.45) * 0.55;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(angle);
    ctx.fillStyle = 'rgba(255, 233, 168, 0.22)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(640, -70);
    ctx.lineTo(640, 70);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Oil reservoir, left, with its label above.
  ctx.fillStyle = '#5c6a58';
  rr(ctx, 380, 380, 130, 110, 10);
  ctx.fill();
  ctx.fillStyle = '#3c463a';
  ctx.fillRect(430, 360, 30, 24);
  if (game.lampFilled) {
    ctx.fillStyle = '#c98a1e';
    ctx.fillRect(392, 420, 106, 56);
    ctx.fillStyle = 'rgba(255, 220, 120, 0.5)';
    ctx.fillRect(392, 420, 106, 10);
  } else {
    text(ctx, 'EMPTY', 445, 445, 16, PALETTE.ink, 'center', UI_FONT);
  }
  text(ctx, 'OIL', 445, 508, 15, PALETTE.muted, 'center', UI_FONT);
  // Winding crank, right; the arm rotates once wound.
  ctx.fillStyle = '#4a4a52';
  ellipse(ctx, 960, 425, 42, 42);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 8;
  const crankAngle = game.lensWound ? t * 1.4 : -0.6;
  ctx.beginPath();
  ctx.moveTo(960, 425);
  ctx.lineTo(960 + Math.cos(crankAngle) * 58, 425 + Math.sin(crankAngle) * 58);
  ctx.stroke();
  ctx.fillStyle = PALETTE.brassLight;
  ellipse(ctx, 960 + Math.cos(crankAngle) * 58, 425 + Math.sin(crankAngle) * 58, 9, 9);
  ctx.fill();
  ctx.fillStyle = '#2c2c32';
  ellipse(ctx, 960, 425, 12, 12);
  ctx.fill();
  text(ctx, 'WIND', 960, 352, 15, PALETTE.muted, 'center', UI_FONT);
  // Stairs down, far right.
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(1060, 330, 110, 200);
  ctx.fillStyle = PALETTE.wood;
  for (let s = 0; s < 5; s += 1) ctx.fillRect(1066, 340 + s * 38, 98, 22);
  text(ctx, 'DOWN', 1115, 318, 15, PALETTE.muted, 'center', UI_FONT);
  drawWren(ctx, game, t);
}

function drawCliff(ctx, game, t) {
  // Storm sky + stars + rain.
  ctx.fillStyle = lin(ctx, 0, 0, 0, 480, [[0, PALETTE.skyTop], [0.6, PALETTE.skyMid], [1, PALETTE.skyLow]]);
  ctx.fillRect(0, 0, FIELD.width, 480);
  drawStars(ctx, t);
  drawRain(ctx, t);
  // Sea with waves.
  drawSea(ctx, 0, 380, FIELD.width, 560, t);
  // The Meridian, right, lanterns lit, name on the hull.
  ctx.fillStyle = '#2c2118';
  ctx.beginPath();
  ctx.moveTo(700, 400);
  ctx.lineTo(960, 400);
  ctx.lineTo(930, 440);
  ctx.lineTo(730, 440);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a3423';
  ctx.fillRect(790, 330, 10, 70);
  ctx.fillRect(860, 310, 10, 90);
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.moveTo(800, 330);
  ctx.lineTo(800, 380);
  ctx.lineTo(850, 380);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(870, 310);
  ctx.lineTo(870, 380);
  ctx.lineTo(920, 380);
  ctx.closePath();
  ctx.fill();
  for (const [mx, my] of [[740, 395], [810, 390], [880, 390], [930, 395]]) {
    ctx.fillStyle = rad(ctx, mx, my, 1, 14, [[0, 'rgba(255, 210, 60, 0.9)'], [1, 'rgba(255, 210, 60, 0)']]);
    ellipse(ctx, mx, my, 14, 14);
    ctx.fill();
  }
  text(ctx, 'MERIDIAN', 830, 424, 14, PALETTE.ink, 'center', UI_FONT);
  // Lighthouse tower, centre-left, red bands; lamp room dark until lit.
  const tx = 420;
  ctx.fillStyle = '#d8d2c4';
  ctx.beginPath();
  ctx.moveTo(tx + 18, 390);
  ctx.lineTo(tx + 42, 120);
  ctx.lineTo(tx + 98, 120);
  ctx.lineTo(tx + 122, 390);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a33327';
  ctx.beginPath();
  ctx.moveTo(tx + 30, 250);
  ctx.lineTo(tx + 36, 190);
  ctx.lineTo(tx + 104, 190);
  ctx.lineTo(tx + 110, 250);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(tx + 22, 350);
  ctx.lineTo(tx + 26, 300);
  ctx.lineTo(tx + 114, 300);
  ctx.lineTo(tx + 118, 350);
  ctx.closePath();
  ctx.fill();
  // Lamp room.
  ctx.fillStyle = '#2c2c32';
  ctx.fillRect(tx + 30, 60, 80, 62);
  if (game.lampLit) {
    ctx.fillStyle = PALETTE.fireCore;
    ctx.fillRect(tx + 38, 68, 64, 46);
    ctx.fillStyle = rad(ctx, tx + 70, 90, 4, 130, [[0, 'rgba(255, 233, 168, 0.6)'], [1, 'rgba(255, 233, 168, 0)']]);
    ellipse(ctx, tx + 70, 90, 130, 130);
    ctx.fill();
    const angle = Math.sin(t * 0.45) * 0.55;
    ctx.save();
    ctx.translate(tx + 70, 90);
    ctx.rotate(angle);
    ctx.fillStyle = 'rgba(255, 233, 168, 0.2)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(560, -60);
    ctx.lineTo(560, 60);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else {
    ctx.fillStyle = '#10141c';
    ctx.fillRect(tx + 38, 68, 64, 46);
  }
  ctx.fillStyle = '#a33327';
  ctx.beginPath();
  ctx.moveTo(tx + 24, 62);
  ctx.lineTo(tx + 70, 34);
  ctx.lineTo(tx + 116, 62);
  ctx.closePath();
  ctx.fill();
  // Black rocks, far right.
  ctx.fillStyle = '#14161c';
  ctx.beginPath();
  ctx.moveTo(980, 520);
  ctx.lineTo(1010, 420);
  ctx.lineTo(1060, 470);
  ctx.lineTo(1100, 400);
  ctx.lineTo(1160, 480);
  ctx.lineTo(1200, 430);
  ctx.lineTo(1280, 500);
  ctx.lineTo(1280, 560);
  ctx.lineTo(980, 560);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(220, 232, 255, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(990, 520);
  ctx.quadraticCurveTo(1060, 500, 1130, 522);
  ctx.moveTo(1140, 528);
  ctx.quadraticCurveTo(1210, 508, 1270, 524);
  ctx.stroke();
  // Cliff foreground + path.
  ctx.fillStyle = '#2a2018';
  ctx.fillRect(0, 480, FIELD.width, 80);
  ctx.fillStyle = '#3a2d20';
  ctx.fillRect(0, 480, FIELD.width, 12);
  // Spyglass post, left.
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(214, 380, 12, 90);
  if (!game.hasSpyglass) drawItemIcon(ctx, 'spyglass', 220, 330, 52);
  // Cottage door, far left.
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(60, 300, 110, 220);
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(70, 310, 90, 210);
  ctx.fillStyle = PALETTE.brassLight;
  ellipse(ctx, 148, 420, 5, 5);
  ctx.fill();
  text(ctx, 'IN', 115, 292, 15, PALETTE.muted, 'center', UI_FONT);
  drawWren(ctx, game, t);
}

// ---- HUD --------------------------------------------------------------------------

function drawHotspotMarkers(ctx, game, t) {
  const list = game.hotspots();
  for (let i = 0; i < list.length; i += 1) {
    const h = list[i];
    const cx = h.rect.x + h.rect.w / 2;
    const cy = h.rect.y + 8;
    const pulse = 5 + Math.sin(t * 4 + i) * 1.6;
    ctx.fillStyle = rad(ctx, cx, cy, 1, 14, [[0, 'rgba(255, 210, 60, 0.85)'], [1, 'rgba(255, 210, 60, 0)']]);
    ellipse(ctx, cx, cy, 14, 14);
    ctx.fill();
    ctx.fillStyle = PALETTE.hotspot;
    ellipse(ctx, cx, cy, pulse, pulse);
    ctx.fill();
    ctx.fillStyle = '#1c1410';
    ellipse(ctx, cx, cy, pulse * 0.45, pulse * 0.45);
    ctx.fill();
  }
  const active = game.hover || (game.focus >= 0 ? list[game.focus] : null);
  if (active) {
    const r = active.rect;
    ctx.save();
    ctx.setLineDash([7, 5]);
    ctx.strokeStyle = PALETTE.focus;
    ctx.lineWidth = 2;
    rr(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 8);
    ctx.stroke();
    ctx.restore();
    labelPill(ctx, active.label, r.x + r.w / 2, r.y - 12);
  }
}

function formatClock(seconds) {
  const left = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
}

function drawTopBar(ctx, game) {
  // Objectives panel, top-left.
  const done = game.objectivesDone();
  ctx.fillStyle = 'rgba(28, 20, 16, 0.82)';
  rr(ctx, 12, 8, 288, 116, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, 'TONIGHT', 26, 30, 15, PALETTE.brassLight, 'left', UI_FONT);
  for (let i = 0; i < OBJECTIVES.length; i += 1) {
    const y = 52 + i * 18;
    text(ctx, done[i] ? '✓' : '○', 26, y, 15, done[i] ? PALETTE.good : PALETTE.muted, 'left', UI_FONT);
    text(ctx, OBJECTIVES[i], 48, y, 15, done[i] ? PALETTE.good : PALETTE.ink, 'left', UI_FONT);
  }
  // Scene title, centre.
  text(ctx, SCENE_TITLES[game.scene] || '', FIELD.width / 2, 34, 26, PALETTE.ink, 'center', FONT);
  // Dawn clock, top-right.
  if (game.won) {
    text(ctx, 'DAWN — SHE IS SAFE', FIELD.width - 24, 32, 20, PALETTE.good, 'right', UI_FONT);
  } else {
    text(ctx, `Dawn in ${formatClock(DAWN_SECONDS - game.elapsed)}`, FIELD.width - 24, 32, 20, PALETTE.ink, 'right', UI_FONT);
  }
  text(ctx, game.muted ? 'M — sound off' : 'M — sound on', FIELD.width - 24, 56, 14, PALETTE.muted, 'right', UI_FONT);
}

function drawInventory(ctx, game) {
  text(ctx, 'POCKET', INVENTORY.x, INVENTORY.y - 8, 13, PALETTE.muted, 'left', UI_FONT);
  for (let i = 0; i < INVENTORY.slots; i += 1) {
    const x = INVENTORY.x + i * (INVENTORY.slot + INVENTORY.gap);
    const y = INVENTORY.y;
    const id = game.inventory[i];
    const isSelected = id && game.selected === id;
    ctx.fillStyle = 'rgba(28, 20, 16, 0.85)';
    rr(ctx, x, y, INVENTORY.slot, INVENTORY.slot, 8);
    ctx.fill();
    ctx.strokeStyle = isSelected ? PALETTE.hotspot : PALETTE.panelEdge;
    ctx.lineWidth = isSelected ? 3 : 1;
    ctx.stroke();
    if (id) {
      drawItemIcon(ctx, id, x + INVENTORY.slot / 2, y + 26, 40);
      const name = game.itemName(id);
      text(ctx, name, x + INVENTORY.slot / 2, y + 56, 11, PALETTE.ink, 'center', UI_FONT);
    }
  }
}

function drawDialogue(ctx, game) {
  if (!game.dialogue) return;
  const box = DIALOGUE;
  ctx.fillStyle = 'rgba(28, 20, 16, 0.92)';
  rr(ctx, box.x, box.y, box.w, box.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  const d = game.dialogue;
  text(ctx, d.speaker, box.x + 28, box.y + 30, 19, PALETTE.brassLight, 'left', FONT);
  const lines = wrapText(ctx, d.text, box.w - 56, 22, FONT);
  let remaining = d.shown;
  let lineY = box.y + 62;
  for (const line of lines) {
    if (remaining <= 0) break;
    const part = remaining >= line.length ? line : line.slice(0, remaining);
    text(ctx, part, box.x + 28, lineY, 22, PALETTE.ink, 'left', FONT);
    remaining -= line.length + 1;
    lineY += 28;
  }
  const typing = d.shown < d.text.length;
  if (!typing) {
    const more = game.queue.length > 0;
    text(ctx, more ? '▼ more' : '▼', box.x + box.w - 28, box.y + box.h - 14, 15, PALETTE.muted, 'right', UI_FONT);
  }
}

function drawVignette(ctx) {
  ctx.fillStyle = rad(ctx, FIELD.width / 2, FIELD.height / 2, 300, 760, [[0, 'rgba(0, 0, 0, 0)'], [1, 'rgba(0, 0, 0, 0.42)']]);
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(8, 12, 22, 0.86)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawStars(ctx, 42);
  text(ctx, 'EMBERLIGHT', FIELD.width / 2, 190, 84, PALETTE.brassLight, 'center', FONT);
  text(ctx, "The Keeper's Last Night", FIELD.width / 2, 240, 30, PALETTE.ink, 'center', FONT);
  ctx.font = 'italic 30px Georgia, "Times New Roman", serif';
  text(ctx, 'The storm has killed the great light, and the Meridian is due before dawn.', FIELD.width / 2, 312, 22, PALETTE.muted, 'center', FONT);
  text(ctx, 'Oil, a spark, and a winding — that is all the night asks of you.', FIELD.width / 2, 344, 22, PALETTE.muted, 'center', FONT);
  // Gold BEGIN button.
  ctx.fillStyle = PALETTE.brass;
  rr(ctx, 490, 392, 300, 62, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassLight;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'BEGIN THE NIGHT', FIELD.width / 2, 432, 24, '#1c1410', 'center', UI_FONT);
  text(ctx, 'Click a glowing marker to walk there · Tab cycles hotspots · 1–6 picks a pocket item', FIELD.width / 2, 500, 16, PALETTE.muted, 'center', UI_FONT);
  text(ctx, 'Esc steps back · M mutes · R plays again after the dawn', FIELD.width / 2, 526, 16, PALETTE.muted, 'center', UI_FONT);
  text(ctx, 'An original tale — no borrowed names, art or music.', FIELD.width / 2, 580, 15, PALETTE.muted, 'center', FONT);
}

function drawEnding(ctx, game) {
  ctx.fillStyle = 'rgba(8, 12, 22, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const x = 260;
  const y = 150;
  const w = 760;
  const h = 380;
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'THE LIGHT IS LIT', FIELD.width / 2, y + 72, 44, PALETTE.brassLight, 'center', FONT);
  text(ctx, 'The beam sweeps the storm and finds the Meridian.', FIELD.width / 2, y + 132, 22, PALETTE.ink, 'center', FONT);
  text(ctx, 'She turns for the harbour, safe. Emberlight keeps its watch,', FIELD.width / 2, y + 166, 22, PALETTE.ink, 'center', FONT);
  text(ctx, 'one last night — and Pip purrs all the way home.', FIELD.width / 2, y + 200, 22, PALETTE.ink, 'center', FONT);
  if (game.finishSeconds !== null) {
    text(ctx, `Finished in ${formatClock(game.finishSeconds)}`, FIELD.width / 2, y + 248, 20, PALETTE.muted, 'center', FONT);
  }
  text(ctx, 'Press R to play again', FIELD.width / 2, y + 310, 20, PALETTE.brassLight, 'center', UI_FONT);
}

/** Paint one frame: the scene, markers, HUD, dialogue, vignette, overlays. */
export function render(ctx, game, t) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  if (game.scene === 'gallery') drawGallery(ctx, game, t);
  else if (game.scene === 'cliff') drawCliff(ctx, game, t);
  else drawCottage(ctx, game, t);

  drawHotspotMarkers(ctx, game, t);
  drawTopBar(ctx, game);
  drawInventory(ctx, game);
  drawDialogue(ctx, game);

  // Thunder flash over the whole frame.
  if (game.thunderFlash > 0) {
    ctx.fillStyle = `rgba(230, 238, 255, ${(game.thunderFlash * 1.6).toFixed(3)})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  drawVignette(ctx);

  if (!game.started) drawTitle(ctx, game);
  else if (game.showEnding) drawEnding(ctx, game);
}
