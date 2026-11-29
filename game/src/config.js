// Every tuning number and colour in one place. The yard is a fixed
// 1280x720 logical field; the renderer scales it to the window, so no
// rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 664 };
export const STEP = 1 / 60;
export const GRAVITY = 1400;
export const ITERATIONS = 8;
export const MAX_POINTS = 900;
export const MAX_STICKS = 1400;

export const MATERIALS = {
  wood: { color: '#c98a3d', dark: '#8a5a22', width: 7, strength: 0.18, label: 'Wood' },
  steel: { color: '#aeb9c6', dark: '#6b7684', width: 6, strength: 0.35, label: 'Steel' },
  rope: { color: '#e3cd8f', dark: '#a08c4e', width: 3, strength: 0.5, label: 'Rope' },
  rubber: { color: '#e5534b', dark: '#8f2f29', width: 6, strength: 0.25, label: 'Rubber' },
};

export const PALETTE = {
  backdrop: '#10131a', skyTop: '#2b3a55', skyBottom: '#8fb4d6',
  hill: '#5d7a52', ground: '#3d2f22', grass: '#5da24a',
  panel: '#171b26', text: '#eef1f5', muted: '#8b93a3', gold: '#f2c94c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'tumble-yard.best-collapse';
