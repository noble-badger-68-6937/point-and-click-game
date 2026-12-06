// Every tuning number and colour in one place. Emberlight is a fixed
// 1280x720 point-and-click adventure; the canvas backing store is exactly
// that size and CSS stretches it to the window, so no rule below depends
// on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Seed for the ambient particles (rain, embers, stars) — the same seed
 *  gives the same scene, which is what makes the screenshots repeatable. */
export const SEED = 20261206;

/** How fast Wren walks between hotspots, in pixels per second. */
export const WALK_SPEED = 260;

/** Typewriter speed for dialogue, in characters per second. */
export const TYPE_SPEED = 55;

/** The dawn countdown is flavour only and never fails; it starts here. */
export const DAWN_SECONDS = 180;

export const INVENTORY = { x: 24, y: 648, slot: 64, gap: 10, slots: 6 };

export const DIALOGUE = { x: 24, y: 520, w: 1232, h: 112 };

export const RAIN = { drops: 110, speed: 620, drift: 140, length: 26 };

/** The checklist in the top-left corner, in the order the night asks. */
export const OBJECTIVES = [
  'Take the brass key',
  'Fill the lamp with oil',
  'Strike the flint',
  'Wind the lens',
];

/** The four pocket items: id, display name, and the line shown on take. */
export const ITEMS = {
  key: {
    name: 'Brass Key',
    desc: 'Heavy, warm from the fire. Opens the gallery door.',
  },
  oil: {
    name: 'Oil Can',
    desc: 'Still half full. The lamp drinks a lot on a night like this.',
  },
  flint: {
    name: 'Flint Striker',
    desc: 'One good spark is all the wick needs.',
  },
  spyglass: {
    name: 'Spyglass',
    desc: 'Brass, salt-spotted, and still true.',
  },
};

export const PALETTE = {
  skyTop: '#0d1526',
  skyMid: '#1b2b47',
  skyLow: '#2c4266',
  sea: '#12233a',
  seaLight: '#1e3a5c',
  rain: '#9db8d6',
  wall: '#4a3423',
  wallDark: '#33241a',
  floor: '#5d4128',
  floorDark: '#46301d',
  fire: '#ff9a3c',
  fireCore: '#ffd23c',
  wood: '#6b4a2f',
  woodDark: '#4e3420',
  brass: '#d9a441',
  brassLight: '#f2c94c',
  lensGlass: '#bfe3ff',
  lensFrame: '#8a6d2f',
  beam: '#ffe9a8',
  ink: '#f4ead8',
  muted: '#b8a98f',
  panel: '#1c1410',
  panelEdge: '#6b4a2f',
  hotspot: '#ffd23c',
  focus: '#7fd4ff',
  danger: '#e5534b',
  good: '#7ddc8a',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const UI_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best finish time is kept between visits (this browser only). */
export const BEST_KEY = 'emberlight.best-seconds';
