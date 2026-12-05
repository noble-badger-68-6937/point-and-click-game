// Emberlight — the painter. Every scene is drawn fresh on a 2D canvas:
// layered gradients, soft shapes, animated rain, fire and a sweeping beam.
// Nothing is loaded from a file: all art is code.

import { FIELD, PALETTE as P, FONT, UI_FONT, INVENTORY, DIALOGUE, OBJECTIVES, ITEMS, RAIN } from './config.js';
import { createRandom, range } from './random.js';

// Deterministic ambient particles, seeded once.
const rng = createRandom(20261206);
const RAIN_DROPS = Array.from({ length: RAIN.count }, () => ({
  x: rng() * FIELD.width,
  y: rng() * FIELD.height,
  s: range(rng, 0.7, 1.3),
}));
const EMBERS = Array.from({ length: 26 }, () => ({
  x: range(rng, 890, 1040),
  y: range(rng, 330, 470),
  r: range(rng, 1, 3),
  p: range(rng, 0, Math.PI * 2),
}));
const STARS = Array.from({ length: 60 }, () => ({
  x: rng() * FIELD.width,
  y: range(rng, 0, 300),
  r: range(rng, 0.6, 1.8),
  p: range(rng, 0, Math.PI * 2),
}));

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
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

function rad(ctx, x, y, r0, r1, stops) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

function text(ctx, s, x, y, font, color, align = 'left', baseline = 'alphabetic') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(s, x, y);
}

function wrapText(ctx, s, maxWidth) {
  const words = s.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

// ---- item icons (inventory + world) ---------------------------------------
export function drawItemIcon(ctx, id, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineWidth = Math.max(1.5, s * 0.06);
  if (id === 'key') {
    ctx.strokeStyle = P.brassLight;
    ctx.fillStyle = P.brass;
    ctx.beginPath();
    ctx.arc(-s * 0.28, 0, s * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s * 0.1, 0);
    ctx.lineTo(s * 0.42, 0);
    ctx.moveTo(s * 0.28, 0);
    ctx.lineTo(s * 0.28, s * 0.18);
    ctx.moveTo(s * 0.42, 0);
    ctx.lineTo(s * 0.42, s * 0.14);
    ctx.stroke();
  } else if (id === 'oil') {
    ctx.fillStyle = '#7a5a28';
    ctx.strokeStyle = P.brassLight;
    ctx.beginPath();
    ctx.moveTo(-s * 0.3, -s * 0.1);
    ctx.lineTo(s * 0.25, -s * 0.1);
    ctx.lineTo(s * 0.32, s * 0.3);
    ctx.lineTo(-s * 0.32, s * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.25, -s * 0.05);
    ctx.lineTo(s * 0.48, -s * 0.34);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-s * 0.05, -s * 0.22, s * 0.14, Math.PI, 0);
    ctx.stroke();
  } else if (id === 'flint') {
    ctx.fillStyle = '#8d9299';
    ctx.strokeStyle = '#d7dbe0';
    ctx.beginPath();
    ctx.moveTo(-s * 0.35, s * 0.2);
    ctx.lineTo(-s * 0.1, -s * 0.3);
    ctx.lineTo(s * 0.3, -s * 0.15);
    ctx.lineTo(s * 0.35, s * 0.25);
    ctx.lineTo(0, s * 0.32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = P.brassLight;
    ctx.beginPath();
    ctx.moveTo(-s * 0.05, -s * 0.05);
    ctx.lineTo(s * 0.3, s * 0.3);
    ctx.stroke();
  } else if (id === 'spyglass') {
    ctx.fillStyle = P.brass;
    ctx.strokeStyle = P.brassLight;
    ctx.beginPath();
    ctx.moveTo(-s * 0.4, -s * 0.12);
    ctx.lineTo(s * 0.4, -s * 0.22);
    ctx.lineTo(s * 0.4, s * 0.22);
    ctx.lineTo(-s * 0.4, s * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1b2b47';
    ctx.beginPath();
    ctx.arc(s * 0.42, 0, s * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = P.brassLight;
    ctx.beginPath();
    ctx.moveTo(-s * 0.1, -s * 0.17);
    ctx.lineTo(-s * 0.1, s * 0.17);
    ctx.moveTo(s * 0.15, -s * 0.19);
    ctx.lineTo(s * 0.15, s * 0.19);
    ctx.stroke();
  }
  ctx.restore();
}

// ---- characters -----------------------------------------------------------
function drawWren(ctx, game, t) {
  const w = game.wren;
  const bob = w.walking ? Math.abs(Math.sin(t * 9)) * 3 : Math.sin(t * 1.4) * 1.2;
  const x = w.x;
  const y = w.y - bob;
  ctx.save();
  ctx.translate(x, y);
  // Lantern glow behind her.
  ctx.fillStyle = rad(ctx, 26 * w.facing, -58, 2, 90, [[0, 'rgba(255, 190, 90, 0.28)'], [1, 'rgba(255, 190, 90, 0)']]);
  ellipse(ctx, 26 * w.facing, -58, 90, 90);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = '#2e5f6b';
  ctx.strokeStyle = '#1d4149';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-16, -78);
  ctx.quadraticCurveTo(0, -92, 16, -78);
  ctx.lineTo(26, 0);
  ctx.quadraticCurveTo(0, 8, -26, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Cloak fold.
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.moveTo(-6, -70);
  ctx.lineTo(-10, -4);
  ctx.moveTo(6, -70);
  ctx.lineTo(10, -4);
  ctx.stroke();
  // Hood and face.
  ctx.fillStyle = '#27505a';
  ctx.beginPath();
  ctx.arc(0, -84, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(2 * w.facing, -82, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d4149';
  ctx.beginPath();
  ctx.arc(2 * w.facing, -88, 12, Math.PI * 0.9, Math.PI * 2.1);
  ctx.fill();
  // Eyes.
  ctx.fillStyle = '#1a1210';
  ellipse(ctx, -1, -82, 1.6, 2.2);
  ellipse(ctx, 6, -82, 1.6, 2.2);
  // Boots.
  ctx.fillStyle = '#241a12';
  rr(ctx, -16, -4, 12, 8, 3);
  ctx.fill();
  rr(ctx, 4, -4, 12, 8, 3);
  ctx.fill();
  // Lantern in the forward hand.
  ctx.strokeStyle = '#3a2a18';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(14 * w.facing, -52);
  ctx.lineTo(26 * w.facing, -58);
  ctx.stroke();
  ctx.fillStyle = '#2a2118';
  rr(ctx, 20 * w.facing - 6, -66, 12, 16, 3);
  ctx.fill();
  ctx.fillStyle = P.fireCore;
  ellipse(ctx, 20 * w.facing, -58, 4, 5.5);
  ctx.fill();
  ctx.restore();
}

function drawPip(ctx, t, asleep = true) {
  const x = 640;
  const y = 505;
  ctx.save();
  ctx.translate(x, y);
  // Tail curl.
  ctx.strokeStyle = '#c97a2e';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(38, 6, 22, -0.6, 1.8);
  ctx.stroke();
  // Curled body.
  ctx.fillStyle = '#d98a3d';
  ellipse(ctx, 0, 0, 62, 30);
  ctx.fill();
  // Stripes.
  ctx.strokeStyle = '#a8641f';
  ctx.lineWidth = 4;
  for (const dx of [-38, -14, 10, 32]) {
    ctx.beginPath();
    ctx.moveTo(dx, -26);
    ctx.quadraticCurveTo(dx + 4, -8, dx - 2, 8);
    ctx.stroke();
  }
  // Head, resting on paws.
  ellipse(ctx, -52, -6, 26, 20);
  ctx.fill();
  // Ears.
  ctx.fillStyle = '#d98a3d';
  ctx.beginPath();
  ctx.moveTo(-72, -18);
  ctx.lineTo(-66, -36);
  ctx.lineTo(-56, -20);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-44, -22);
  ctx.lineTo(-38, -38);
  ctx.lineTo(-30, -20);
  ctx.closePath();
  ctx.fill();
  // Closed eye + nose.
  ctx.strokeStyle = '#5a3410';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-62, -6);
  ctx.quadraticCurveTo(-58, -3, -54, -6);
  ctx.stroke();
  ctx.fillStyle = '#8a4a5a';
  ellipse(ctx, -74, 0, 3.5, 2.5);
  ctx.fill();
  // A soft "Z" when asleep.
  if (asleep) {
    const bobZ = Math.sin(t * 1.2) * 3;
    text(ctx, 'z', -20, -34 + bobZ, `bold 20px ${UI_FONT}`, 'rgba(244,234,216,0.75)');
    text(ctx, 'z', -6, -48 + bobZ, `bold 15px ${UI_FONT}`, 'rgba(244,234,216,0.55)');
  }
  ctx.restore();
}

// ---- weather & atmosphere -------------------------------------------------
function drawRain(ctx, t, alpha = 0.5) {
  ctx.save();
  ctx.strokeStyle = `rgba(157, 184, 214, ${alpha})`;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (const d of RAIN_DROPS) {
    const fall = (d.y + t * RAIN.speed * d.s) % (FIELD.height + 40);
    const x = (d.x + t * RAIN.drift * d.s) % (FIELD.width + 40) - 20;
    ctx.moveTo(x, fall - RAIN.length * d.s);
    ctx.lineTo(x - 5, fall);
  }
  ctx.stroke();
  ctx.restore();
}

function drawVignette(ctx) {
  ctx.fillStyle = rad(ctx, 640, 360, 320, 720, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.42)']]);
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

function drawStars(ctx, t) {
  for (const s of STARS) {
    const a = 0.35 + 0.4 * Math.abs(Math.sin(t * 0.7 + s.p));
    ctx.fillStyle = `rgba(220, 232, 255, ${a})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---- scenes ---------------------------------------------------------------
function drawCottage(ctx, game, t) {
  const f = game.flags;
  // Walls and floor.
  ctx.fillStyle = lin(ctx, 0, 0, 0, 560, [[0, P.wall], [1, P.wallDark]]);
  ctx.fillRect(0, 0, FIELD.width, 560);
  ctx.fillStyle = lin(ctx, 0, 560, 0, 720, [[0, P.floor], [1, P.floorDark]]);
  ctx.fillRect(0, 560, FIELD.width, 160);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let y = 585; y < 720; y += 26) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD.width, y);
    ctx.stroke();
  }
  // Rug.
  ctx.fillStyle = '#7a2e2e';
  ellipse(ctx, 640, 560, 260, 42);
  ctx.fill();
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 3;
  ellipse(ctx, 640, 560, 230, 32);
  ctx.stroke();
  // Shelf with the oil can (top-left).
  ctx.fillStyle = P.woodDark;
  ctx.fillRect(100, 210, 140, 12);
  ctx.fillStyle = P.wood;
  ctx.fillRect(100, 200, 140, 10);
  if (!f.hasOil) drawItemIcon(ctx, 'oil', 165, 165, 46);
  text(ctx, 'oil', 165, 240, `italic 13px ${FONT}`, P.muted, 'center');
  // Storm window (centre-right).
  ctx.fillStyle = '#101c30';
  rr(ctx, 690, 120, 170, 190, 8);
  ctx.fill();
  ctx.fillStyle = lin(ctx, 690, 120, 860, 310, [[0, '#274a72'], [1, '#0d1526']]);
  rr(ctx, 698, 128, 154, 174, 6);
  ctx.fill();
  // Rain on the glass + a distant lightning flicker.
  ctx.save();
  rr(ctx, 698, 128, 154, 174, 6);
  ctx.clip();
  drawRain(ctx, t, 0.35);
  if (game.thunderFlash > 0) {
    ctx.fillStyle = `rgba(220, 232, 255, ${game.thunderFlash * 0.5})`;
    ctx.fillRect(698, 128, 154, 174);
  }
  ctx.restore();
  ctx.strokeStyle = P.woodDark;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(775, 128);
  ctx.lineTo(775, 302);
  ctx.moveTo(698, 215);
  ctx.lineTo(852, 215);
  ctx.stroke();
  // Desk with logbook and drawer (centre-left).
  ctx.fillStyle = P.wood;
  ctx.fillRect(290, 380, 180, 16);
  ctx.fillStyle = P.woodDark;
  ctx.fillRect(300, 396, 14, 90);
  ctx.fillRect(446, 396, 14, 90);
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(330, 400, 100, 60);
  ctx.strokeStyle = P.brass;
  ctx.lineWidth = 2;
  ctx.strokeRect(330, 400, 100, 60);
  ctx.beginPath();
  ctx.arc(380, 430, 6, 0, Math.PI * 2);
  ctx.stroke();
  // Logbook on the desk.
  ctx.fillStyle = '#8a2f2f';
  rr(ctx, 320, 330, 110, 52, 4);
  ctx.fill();
  ctx.fillStyle = '#f4ead8';
  rr(ctx, 326, 336, 98, 40, 3);
  ctx.fill();
  ctx.strokeStyle = '#5a4a3a';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(334, 346 + i * 10);
    ctx.lineTo(416, 346 + i * 10);
    ctx.stroke();
  }
  if (!f.hasFlint) {
    // Flint glints in the open drawer.
    ctx.fillStyle = '#cfd6de';
    ctx.beginPath();
    ctx.moveTo(352, 452);
    ctx.lineTo(368, 436);
    ctx.lineTo(384, 448);
    ctx.lineTo(372, 460);
    ctx.closePath();
    ctx.fill();
  }
  // Fireplace (right).
  ctx.fillStyle = '#3a3a3a';
  ctx.fillRect(880, 300, 170, 220);
  ctx.fillStyle = '#241a12';
  rr(ctx, 905, 380, 120, 140, 10);
  ctx.fill();
  // Fire: layered flickering flames.
  const fl = 0.75 + 0.25 * Math.sin(t * 7) * Math.sin(t * 3.1);
  ctx.fillStyle = rad(ctx, 965, 480, 4, 70 * fl, [[0, 'rgba(255, 210, 60, 0.9)'], [0.5, 'rgba(255, 122, 40, 0.55)'], [1, 'rgba(255, 122, 40, 0)']]);
  ellipse(ctx, 965, 480, 70 * fl, 60 * fl);
  ctx.fill();
  ctx.fillStyle = P.fire;
  ctx.beginPath();
  ctx.moveTo(940, 510);
  ctx.quadraticCurveTo(930, 460, 952, 430);
  ctx.quadraticCurveTo(962, 455, 968, 428);
  ctx.quadraticCurveTo(985, 465, 990, 510);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = P.fireCore;
  ctx.beginPath();
  ctx.moveTo(950, 510);
  ctx.quadraticCurveTo(948, 478, 962, 458);
  ctx.quadraticCurveTo(972, 480, 978, 510);
  ctx.closePath();
  ctx.fill();
  // Embers rising.
  for (const e of EMBERS) {
    const yy = e.y - ((t * 24 + e.p * 40) % 130);
    const a = Math.max(0, 1 - (e.y - yy) / 130);
    ctx.fillStyle = `rgba(255, 180, 80, ${a * 0.8})`;
    ctx.beginPath();
    ctx.arc(e.x + Math.sin(t + e.p) * 6, yy, e.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Mantel + kettle.
  ctx.fillStyle = P.woodDark;
  ctx.fillRect(870, 288, 190, 14);
  ctx.fillStyle = '#2a2a2a';
  ctx.beginPath();
  ctx.arc(1010, 272, 14, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(996, 272, 28, 8);
  // Stair door (far right) with the key hook beside it.
  ctx.fillStyle = P.wood;
  rr(ctx, 1150, 300, 110, 220, 6);
  ctx.fill();
  ctx.strokeStyle = P.woodDark;
  ctx.lineWidth = 3;
  ctx.strokeRect(1150, 300, 110, 220);
  ctx.fillStyle = P.brass;
  ctx.beginPath();
  ctx.arc(1240, 420, 7, 0, Math.PI * 2);
  ctx.fill();
  // Key hook + key.
  ctx.strokeStyle = P.brass;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(1178, 210);
  ctx.lineTo(1178, 228);
  ctx.stroke();
  if (!f.hasKey) drawItemIcon(ctx, 'key', 1180, 252, 40);
  // Front door (far left).
  ctx.fillStyle = '#4e3420';
  rr(ctx, 60, 280, 90, 240, 6);
  ctx.fill();
  ctx.strokeStyle = '#2e1f12';
  ctx.lineWidth = 3;
  ctx.strokeRect(60, 280, 90, 240);
  ctx.fillStyle = P.brass;
  ctx.beginPath();
  ctx.arc(138, 400, 6, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'OUT', 105, 272, `bold 13px ${UI_FONT}`, P.muted, 'center');
  // Pip the cat on the rug.
  drawPip(ctx, t, !f.lampLit);
  // Wren.
  drawWren(ctx, game, t);
}

function drawGallery(ctx, game, t) {
  const f = game.flags;
  // Night sky through the gallery windows.
  ctx.fillStyle = lin(ctx, 0, 0, 0, 720, [[0, P.skyTop], [0.6, P.skyMid], [1, '#0a1220']]);
  ctx.fillRect(0, 0, FIELD.width, 720);
  drawStars(ctx, t);
  // Gallery floor: iron plates.
  ctx.fillStyle = '#1c2733';
  ctx.fillRect(0, 540, FIELD.width, 180);
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= FIELD.width; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 540);
    ctx.lineTo(x, 720);
    ctx.stroke();
  }
  // Railing + sea view (left).
  ctx.fillStyle = lin(ctx, 100, 180, 300, 440, [[0, P.seaLight], [1, P.sea]]);
  rr(ctx, 100, 180, 200, 260, 8);
  ctx.fill();
  ctx.save();
  rr(ctx, 100, 180, 200, 260, 8);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (let i = 0; i < 4; i++) {
    const wy = 300 + i * 36 + Math.sin(t * 0.8 + i) * 4;
    ctx.beginPath();
    ctx.moveTo(100, wy);
    ctx.quadraticCurveTo(200, wy - 8, 300, wy);
    ctx.lineTo(300, wy + 6);
    ctx.quadraticCurveTo(200, wy - 2, 100, wy + 6);
    ctx.closePath();
    ctx.fill();
  }
  drawRain(ctx, t, 0.3);
  ctx.restore();
  ctx.strokeStyle = '#8a6d2f';
  ctx.lineWidth = 5;
  ctx.strokeRect(100, 180, 200, 260);
  ctx.beginPath();
  ctx.moveTo(100, 310);
  ctx.lineTo(300, 310);
  ctx.stroke();
  // The great lens (centre).
  const lx = 640;
  const ly = 300;
  if (f.lampLit) {
    // The sweeping beam.
    const ang = -0.5 + 0.35 * Math.sin(t * 0.45);
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(ang);
    ctx.fillStyle = lin(ctx, 0, 0, 900, 0, [[0, 'rgba(255, 233, 168, 0.55)'], [1, 'rgba(255, 233, 168, 0)']]);
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(900, -150);
    ctx.lineTo(900, 150);
    ctx.lineTo(0, 26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = rad(ctx, lx, ly, 10, 260, [[0, 'rgba(255, 233, 168, 0.5)'], [1, 'rgba(255, 233, 168, 0)']]);
    ellipse(ctx, lx, ly, 260, 260);
    ctx.fill();
  }
  // Lens pedestal.
  ctx.fillStyle = '#3a2f1d';
  ctx.fillRect(lx - 70, 430, 140, 110);
  ctx.fillStyle = '#54401f';
  ctx.fillRect(lx - 90, 520, 180, 20);
  // Fresnel rings.
  const glow = f.lampLit ? 1 : 0.25;
  for (let r = 105; r >= 25; r -= 20) {
    ctx.fillStyle = `rgba(191, 227, 255, ${0.16 * glow + 0.08})`;
    ctx.beginPath();
    ctx.arc(lx, ly, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(138, 109, 47, ${0.9})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(lx, ly, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Flame / core.
  if (f.lampLit) {
    const fl = 0.8 + 0.2 * Math.sin(t * 6);
    ctx.fillStyle = rad(ctx, lx, ly, 2, 60 * fl, [[0, 'rgba(255, 250, 210, 0.95)'], [0.5, 'rgba(255, 190, 80, 0.7)'], [1, 'rgba(255, 190, 80, 0)']]);
    ellipse(ctx, lx, ly, 60 * fl, 60 * fl);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(20, 28, 44, 0.9)';
    ctx.beginPath();
    ctx.arc(lx, ly, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a6d2f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(lx, ly, 22, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Oil reservoir (left of the lens).
  ctx.fillStyle = '#5a4322';
  rr(ctx, 380, 380, 130, 110, 8);
  ctx.fill();
  ctx.strokeStyle = P.brass;
  ctx.lineWidth = 3;
  ctx.strokeRect(380, 380, 130, 110);
  if (f.lampFilled) {
    ctx.fillStyle = '#3a2a10';
    rr(ctx, 392, 392, 106, 40, 5);
    ctx.fill();
    ctx.fillStyle = 'rgba(217, 164, 65, 0.8)';
    ctx.fillRect(392, 420, 106, 12);
  } else {
    text(ctx, 'EMPTY', 445, 440, `bold 15px ${UI_FONT}`, '#c98a5a', 'center');
  }
  text(ctx, 'OIL', 445, 508, `bold 13px ${UI_FONT}`, P.muted, 'center');
  // Winding crank (right of the lens).
  ctx.fillStyle = '#4a3a22';
  ctx.beginPath();
  ctx.arc(960, 420, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = P.brass;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(960, 420, 42, 0, Math.PI * 2);
  ctx.stroke();
  const crankAng = f.lensWound ? t * 1.2 : 0.6;
  ctx.beginPath();
  ctx.moveTo(960, 420);
  ctx.lineTo(960 + Math.cos(crankAng) * 58, 420 + Math.sin(crankAng) * 58);
  ctx.stroke();
  ctx.fillStyle = P.brass;
  ctx.beginPath();
  ctx.arc(960 + Math.cos(crankAng) * 58, 420 + Math.sin(crankAng) * 58, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a2118';
  ctx.fillRect(952, 460, 16, 80);
  text(ctx, 'WIND', 960, 352, `bold 13px ${UI_FONT}`, P.muted, 'center');
  // Stairs down (far right).
  ctx.fillStyle = '#2c2417';
  rr(ctx, 1060, 330, 110, 210, 6);
  ctx.fill();
  ctx.strokeStyle = P.brass;
  ctx.lineWidth = 2;
  ctx.strokeRect(1060, 330, 110, 210);
  text(ctx, 'DOWN', 1115, 318, `bold 13px ${UI_FONT}`, P.muted, 'center');
  // Wren.
  drawWren(ctx, game, t);
}

function drawCliff(ctx, game, t) {
  const f = game.flags;
  // Storm sky.
  ctx.fillStyle = lin(ctx, 0, 0, 0, 420, [[0, P.skyTop], [0.7, P.skyMid], [1, P.skyLow]]);
  ctx.fillRect(0, 0, FIELD.width, 420);
  drawStars(ctx, t);
  if (game.thunderFlash > 0) {
    ctx.fillStyle = `rgba(220, 232, 255, ${game.thunderFlash * 0.35})`;
    ctx.fillRect(0, 0, FIELD.width, 420);
  }
  // The lighthouse tower (centre-left).
  ctx.fillStyle = lin(ctx, 420, 60, 560, 390, [[0, '#e8e0d0'], [1, '#b8ab90']]);
  ctx.beginPath();
  ctx.moveTo(440, 390);
  ctx.lineTo(462, 110);
  ctx.lineTo(538, 110);
  ctx.lineTo(560, 390);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a2f2f';
  ctx.fillRect(448, 210, 104, 26);
  ctx.fillRect(440, 310, 120, 26);
  // Lamp room on top.
  ctx.fillStyle = '#2a2118';
  ctx.fillRect(452, 62, 96, 52);
  if (f.lampLit) {
    ctx.fillStyle = rad(ctx, 500, 88, 2, 120, [[0, 'rgba(255, 240, 190, 0.9)'], [1, 'rgba(255, 240, 190, 0)']]);
    ellipse(ctx, 500, 88, 120, 120);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.fillRect(462, 70, 76, 36);
    // Beam sweeping the sea.
    const ang = -0.25 + 0.2 * Math.sin(t * 0.4);
    ctx.save();
    ctx.translate(500, 88);
    ctx.rotate(ang);
    ctx.fillStyle = lin(ctx, 0, 0, 780, 0, [[0, 'rgba(255, 233, 168, 0.4)'], [1, 'rgba(255, 233, 168, 0)']]);
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(780, -90);
    ctx.lineTo(780, 90);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else {
    ctx.fillStyle = '#101c30';
    ctx.fillRect(462, 70, 76, 36);
  }
  ctx.fillStyle = '#1d4149';
  ctx.beginPath();
  ctx.moveTo(448, 62);
  ctx.lineTo(500, 34);
  ctx.lineTo(552, 62);
  ctx.closePath();
  ctx.fill();
  // Sea (horizon raised so the cliff path reads above the dialogue box).
  ctx.fillStyle = lin(ctx, 0, 380, 0, 520, [[0, P.sea], [1, '#0a1826']]);
  ctx.fillRect(0, 380, FIELD.width, 140);
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const wy = 398 + i * 24 + Math.sin(t * 0.9 + i * 1.7) * 4;
    ctx.beginPath();
    for (let x = 0; x <= FIELD.width; x += 40) {
      const yy = wy + Math.sin(x * 0.02 + t + i) * 4;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // The Meridian (right).
  const mx = 830;
  const my = 404 + Math.sin(t * 0.9) * 3;
  ctx.fillStyle = '#241a12';
  ctx.beginPath();
  ctx.moveTo(mx - 130, my);
  ctx.lineTo(mx + 130, my);
  ctx.lineTo(mx + 100, my + 26);
  ctx.lineTo(mx - 100, my + 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(mx - 70, my - 46, 120, 46);
  ctx.strokeStyle = '#241a12';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(mx - 20, my - 46);
  ctx.lineTo(mx - 20, my - 120);
  ctx.moveTo(mx + 40, my - 46);
  ctx.lineTo(mx + 40, my - 96);
  ctx.stroke();
  // Lanterns on the Meridian.
  for (const [lx2, ly2] of [[mx - 20, my - 118], [mx + 40, my - 94], [mx - 60, my - 40], [mx + 60, my - 40]]) {
    ctx.fillStyle = rad(ctx, lx2, ly2, 1, 16, [[0, 'rgba(255, 210, 110, 0.95)'], [1, 'rgba(255, 210, 110, 0)']]);
    ellipse(ctx, lx2, ly2, 16, 16);
    ctx.fill();
    ctx.fillStyle = '#ffd23c';
    ctx.beginPath();
    ctx.arc(lx2, ly2, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, 'MERIDIAN', mx, my + 48, `bold 14px ${UI_FONT}`, 'rgba(244,234,216,0.8)', 'center');
  // Black rocks (far right).
  ctx.fillStyle = '#0d0f14';
  ctx.beginPath();
  ctx.moveTo(1000, 520);
  ctx.lineTo(1060, 410);
  ctx.lineTo(1120, 470);
  ctx.lineTo(1180, 420);
  ctx.lineTo(1280, 490);
  ctx.lineTo(1280, 520);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(1060, 410);
  ctx.lineTo(1000, 520);
  ctx.moveTo(1180, 420);
  ctx.lineTo(1280, 490);
  ctx.stroke();
  // Cliff foreground.
  ctx.fillStyle = lin(ctx, 0, 470, 0, 720, [[0, '#2c2417'], [1, '#171208']]);
  ctx.beginPath();
  ctx.moveTo(0, 500);
  ctx.quadraticCurveTo(320, 468, 640, 498);
  ctx.quadraticCurveTo(960, 528, 1280, 492);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
  // Spyglass post (left).
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(212, 380, 12, 120);
  ctx.fillStyle = '#54401f';
  ctx.fillRect(196, 372, 44, 12);
  if (!game.flags.hasSpyglass) {
    ctx.save();
    ctx.translate(218, 360);
    ctx.rotate(-0.5);
    drawItemIcon(ctx, 'spyglass', 0, 0, 44);
    ctx.restore();
  }
  // Cottage door (far left edge).
  ctx.fillStyle = '#4e3420';
  rr(ctx, 60, 300, 110, 220, 6);
  ctx.fill();
  ctx.strokeStyle = '#2e1f12';
  ctx.lineWidth = 3;
  ctx.strokeRect(60, 300, 110, 220);
  text(ctx, 'IN', 115, 292, `bold 13px ${UI_FONT}`, P.muted, 'center');
  drawRain(ctx, t, 0.55);
  // Wren.
  drawWren(ctx, game, t);
}

// ---- HUD ------------------------------------------------------------------
function drawHotspotMarkers(ctx, game, t) {
  const hs = game.hotspots();
  for (let i = 0; i < hs.length; i++) {
    const h = hs[i];
    const cx = h.rect.x + h.rect.w / 2;
    const cy = h.rect.y + Math.min(26, h.rect.h / 2);
    const focused = game.focus === i;
    const hovered = game.hover === h;
    // Pulsing gold marker so the hotspots read as usable at a glance.
    const pulse = 1 + 0.18 * Math.sin(t * 3 + i * 1.3);
    ctx.fillStyle = focused || hovered ? 'rgba(255, 210, 60, 0.95)' : 'rgba(255, 210, 60, 0.75)';
    ctx.beginPath();
    ctx.arc(cx, cy, 5.5 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1210';
    ctx.beginPath();
    ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
    ctx.fill();
    if (hovered || focused) {
      ctx.strokeStyle = P.hotspot;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 5]);
      rr(ctx, h.rect.x - 4, h.rect.y - 4, h.rect.w + 8, h.rect.h + 8, 10);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = P.hotspotFill;
      rr(ctx, h.rect.x - 4, h.rect.y - 4, h.rect.w + 8, h.rect.h + 8, 10);
      ctx.fill();
      // Label pill.
      ctx.font = `600 15px ${UI_FONT}`;
      const w = ctx.measureText(h.label).width + 24;
      const lx = Math.max(8, Math.min(FIELD.width - w - 8, cx - w / 2));
      const ly = Math.max(8, h.rect.y - 38);
      ctx.fillStyle = 'rgba(20, 14, 10, 0.92)';
      rr(ctx, lx, ly, w, 28, 14);
      ctx.fill();
      ctx.strokeStyle = P.hotspot;
      ctx.lineWidth = 1.5;
      rr(ctx, lx, ly, w, 28, 14);
      ctx.stroke();
      text(ctx, h.label, lx + w / 2, ly + 19, `600 15px ${UI_FONT}`, P.ink, 'center');
    }
  }
}

function drawTopBar(ctx, game) {
  // Scene name + title.
  text(ctx, 'EMBERLIGHT', 640, 34, `bold 22px ${FONT}`, P.ink, 'center');
  text(ctx, 'The Keeper’s Last Night', 640, 56, `italic 14px ${FONT}`, P.muted, 'center');
  // Objectives, top-left.
  const done = game.objectivesDone();
  ctx.fillStyle = 'rgba(20, 14, 10, 0.78)';
  rr(ctx, 16, 14, 250, 30 + OBJECTIVES.length * 24, 10);
  ctx.fill();
  ctx.strokeStyle = P.panelEdge;
  ctx.lineWidth = 1.5;
  rr(ctx, 16, 14, 250, 30 + OBJECTIVES.length * 24, 10);
  ctx.stroke();
  text(ctx, 'TONIGHT', 30, 36, `bold 12px ${UI_FONT}`, P.brassLight);
  for (let i = 0; i < OBJECTIVES.length; i++) {
    const y = 58 + i * 24;
    ctx.strokeStyle = done[i] ? P.good : P.muted;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(30, y - 4, 7, 0, Math.PI * 2);
    ctx.stroke();
    if (done[i]) {
      ctx.strokeStyle = P.good;
      ctx.beginPath();
      ctx.moveTo(26, y - 4);
      ctx.lineTo(29, y - 1);
      ctx.lineTo(35, y - 8);
      ctx.stroke();
    }
    text(ctx, OBJECTIVES[i].label, 44, y, `13px ${UI_FONT}`, done[i] ? P.good : P.ink);
  }
  // Clock + mute, top-right.
  const mins = Math.floor(game.elapsed / 60);
  const secs = Math.floor(game.elapsed % 60);
  const clock = `Dawn in ${String(2 - mins).padStart(1, '0')}:${String(59 - secs).padStart(2, '0')}`;
  text(ctx, game.flags.won ? 'DAWN — SHE IS SAFE' : clock, 1264, 36, `bold 14px ${UI_FONT}`, game.flags.won ? P.good : P.ink, 'right');
  text(ctx, game.muted ? 'M — sound off' : 'M — sound on', 1264, 58, `12px ${UI_FONT}`, P.muted, 'right');
}

function drawInventory(ctx, game) {
  const inv = INVENTORY;
  ctx.fillStyle = 'rgba(20, 14, 10, 0.85)';
  rr(ctx, inv.x - 8, inv.y - 8, inv.slots * (inv.slot + inv.gap) + 8, inv.height + 16, 12);
  ctx.fill();
  ctx.strokeStyle = P.panelEdge;
  ctx.lineWidth = 1.5;
  rr(ctx, inv.x - 8, inv.y - 8, inv.slots * (inv.slot + inv.gap) + 8, inv.height + 16, 12);
  ctx.stroke();
  text(ctx, 'POCKET', inv.x + 2, inv.y - 16, `bold 11px ${UI_FONT}`, P.muted);
  for (let i = 0; i < inv.slots; i++) {
    const x = inv.x + i * (inv.slot + inv.gap);
    const y = inv.y;
    const item = game.inventory[i];
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    rr(ctx, x, y, inv.slot, inv.slot, 8);
    ctx.fill();
    ctx.strokeStyle = game.selected === item ? P.hotspot : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = game.selected === item ? 2.5 : 1.5;
    rr(ctx, x, y, inv.slot, inv.slot, 8);
    ctx.stroke();
    if (item) {
      drawItemIcon(ctx, item, x + inv.slot / 2, y + inv.slot / 2 - 4, 40);
      text(ctx, ITEMS[item].name, x + inv.slot / 2, y + inv.slot - 6, `11px ${UI_FONT}`, P.ink, 'center');
    }
  }
  // Selected item blurb.
  if (game.selected) {
    text(ctx, ITEMS[game.selected].blurb, inv.x + inv.slots * (inv.slot + inv.gap) + 24, inv.y + 38, `italic 15px ${FONT}`, P.ink);
  } else if (game.inventory.length === 0) {
    text(ctx, 'Click things in the scene to pick them up. Tab moves between them.', inv.x + inv.slots * (inv.slot + inv.gap) + 24, inv.y + 38, `italic 15px ${FONT}`, P.muted);
  }
}

function drawDialogue(ctx, game) {
  const d = game.dialogue;
  if (!d) return;
  const box = DIALOGUE;
  ctx.fillStyle = 'rgba(28, 20, 16, 0.94)';
  rr(ctx, box.x, box.y, box.width, box.height, 12);
  ctx.fill();
  ctx.strokeStyle = P.panelEdge;
  ctx.lineWidth = 2;
  rr(ctx, box.x, box.y, box.width, box.height, 12);
  ctx.stroke();
  const speakerColor = d.speaker === 'Pip' ? '#e8a34c' : d.speaker === 'Wren' ? '#7fd4ff' : P.brassLight;
  text(ctx, d.speaker.toUpperCase(), box.x + 22, box.y + 28, `bold 14px ${UI_FONT}`, speakerColor);
  ctx.font = `18px ${FONT}`;
  const shown = d.text.slice(0, d.shown);
  const lines = wrapText(ctx, shown, box.width - 44);
  lines.forEach((line, i) => {
    text(ctx, line, box.x + 22, box.y + 56 + i * 24, `18px ${FONT}`, P.ink);
  });
  if (!game.typing) {
    const bob = Math.sin(Date.now() / 300) * 2;
    text(ctx, '▼  click / Enter', box.x + box.width - 18, box.y + box.height - 14, `12px ${UI_FONT}`, P.muted, 'right');
  }
}

function drawTitle(ctx, game, t) {
  ctx.fillStyle = 'rgba(8, 12, 22, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = rad(ctx, 640, 300, 10, 420, [[0, 'rgba(255, 190, 90, 0.10)'], [1, 'rgba(255, 190, 90, 0)']]);
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'EMBERLIGHT', 640, 260, `bold 84px ${FONT}`, P.ink, 'center');
  text(ctx, 'The Keeper’s Last Night', 640, 312, `italic 30px ${FONT}`, P.brassLight, 'center');
  text(ctx, 'A point-and-click story in one stormy night. The lamp is out, the Meridian is coming in,', 640, 372, `19px ${FONT}`, P.ink, 'center');
  text(ctx, 'and only you can light the way home.', 640, 400, `19px ${FONT}`, P.ink, 'center');
  const pulse = 0.65 + 0.35 * Math.sin(t * 2.4);
  ctx.fillStyle = `rgba(255, 210, 60, ${pulse})`;
  rr(ctx, 520, 440, 240, 56, 12);
  ctx.fill();
  text(ctx, 'BEGIN THE NIGHT', 640, 476, `bold 20px ${UI_FONT}`, '#1a1210', 'center');
  text(ctx, 'Mouse: click what glows  ·  Tab: move between things  ·  Enter: use  ·  1–6: pocket  ·  M: sound', 640, 540, `15px ${UI_FONT}`, P.muted, 'center');
  text(ctx, 'An original tale — no borrowed names, art or music.', 640, 570, `italic 14px ${FONT}`, P.muted, 'center');
}

function drawEnding(ctx, game) {
  ctx.fillStyle = 'rgba(8, 12, 22, 0.66)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = 'rgba(28, 20, 16, 0.96)';
  rr(ctx, 290, 180, 700, 340, 16);
  ctx.fill();
  ctx.strokeStyle = P.brass;
  ctx.lineWidth = 2.5;
  rr(ctx, 290, 180, 700, 340, 16);
  ctx.stroke();
  text(ctx, 'THE LIGHT IS LIT', 640, 250, `bold 40px ${FONT}`, P.brassLight, 'center');
  text(ctx, 'The beam sweeps the storm and finds the Meridian.', 640, 300, `20px ${FONT}`, P.ink, 'center');
  text(ctx, 'She turns for the harbour, safe. Emberlight keeps its watch,', 640, 332, `20px ${FONT}`, P.ink, 'center');
  text(ctx, 'one last night — and Pip purrs all the way home.', 640, 364, `20px ${FONT}`, P.ink, 'center');
  const mins = Math.floor(game.elapsed / 60);
  const secs = Math.floor(game.elapsed % 60);
  text(ctx, `Finished in ${mins}:${String(secs).padStart(2, '0')}`, 640, 420, `17px ${UI_FONT}`, P.muted, 'center');
  text(ctx, 'Press R to play again', 640, 470, `bold 16px ${UI_FONT}`, P.ink, 'center');
}

// ---- main entry -----------------------------------------------------------
export function render(ctx, game, t) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  if (game.scene === 'cottage') drawCottage(ctx, game, t);
  else if (game.scene === 'gallery') drawGallery(ctx, game, t);
  else drawCliff(ctx, game, t);
  drawHotspotMarkers(ctx, game, t);
  drawTopBar(ctx, game);
  drawInventory(ctx, game);
  drawDialogue(ctx, game);
  drawVignette(ctx);
  if (!game.started) drawTitle(ctx, game, t);
  if (game.showEnding) drawEnding(ctx, game);
}
