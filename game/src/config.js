// Emberlight — The Keeper's Last Night.
// Every tuning number, colour and piece of text-adjacent data in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** Fixed simulation step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Inventory strip geometry (logical pixels). */
export const INVENTORY = {
  x: 24, y: 648, slot: 64, gap: 10, slots: 6, height: 64,
};

/** Dialogue box geometry (logical pixels). */
export const DIALOGUE = { x: 24, y: 520, width: 1232, height: 112 };

/** Where the game keeps its best (fastest) finish, this browser only. */
export const BEST_KEY = 'emberlight.best-seconds';

export const PALETTE = {
  // Night storm blues.
  skyTop: '#0d1526',
  skyMid: '#1b2b47',
  skyLow: '#2c4266',
  sea: '#12233a',
  seaLight: '#1e3a5c',
  rain: '#9db8d6',
  // Cottage warmth.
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
  // Lamp room.
  lensGlass: '#bfe3ff',
  lensFrame: '#8a6d2f',
  beam: '#ffe9a8',
  // Text and UI.
  ink: '#f4ead8',
  muted: '#b8a98f',
  panel: '#1c1410',
  panelEdge: '#6b4a2f',
  hotspot: '#ffd23c',
  hotspotFill: 'rgba(255, 210, 60, 0.16)',
  focus: '#7fd4ff',
  danger: '#e5534b',
  good: '#7ddc8a',
};

export const FONT = '"Georgia", "Times New Roman", serif';
export const UI_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Wren's walk speed in logical px per second. */
export const WALK_SPEED = 260;

/** Rain: how many streaks, and how fast they fall. */
export const RAIN = { count: 110, speed: 620, drift: 140, length: 26 };

/** Dialogue typewriter speed: characters per second. */
export const TYPE_SPEED = 55;

/** The four objectives, in order. */
export const OBJECTIVES = [
  { id: 'key', label: 'Take the brass key' },
  { id: 'oil', label: 'Fill the lamp with oil' },
  { id: 'flint', label: 'Strike the flint' },
  { id: 'crank', label: 'Wind the lens' },
];

/** Inventory item definitions: id, display name, short description. */
export const ITEMS = {
  key: { id: 'key', name: 'Brass Key', blurb: 'Heavy, warm from the fire. Opens the gallery door.' },
  oil: { id: 'oil', name: 'Oil Can', blurb: 'Still half full. The lamp drinks a lot on a night like this.' },
  flint: { id: 'flint', name: 'Flint Striker', blurb: 'One good spark is all the wick needs.' },
  spyglass: { id: 'spyglass', name: 'Spyglass', blurb: 'Brass, salt-spotted, and still true.' },
};
