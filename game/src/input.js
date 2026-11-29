// Pointer and keyboard input for the sandbox. The pointer is turned
// into field coordinates by the renderer; the loop in main.js owns
// what each tool does with a press, a drag and a release, so this file
// only reports them, plus one-shot keys (pause, clear, bomb, undo,
// gravity flip) that must never be counted twice.
export const TOOLS = ['beam', 'box', 'ball', 'wheel', 'rope', 'grab', 'pin', 'erase', 'bomb'];

export function createInput(canvas, toLogical, handlers) {
  let down = false; let start = null; let last = null;
  function pos(event) { return toLogical(event.clientX, event.clientY); }
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    down = true; start = pos(event); last = start;
    handlers.press(start, event);
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = pos(event); last = p;
    if (down) handlers.drag(start, p, event);
    else handlers.hover(p, event);
  });
  canvas.addEventListener('pointerup', (event) => {
    if (!down) return;
    down = false; handlers.release(start, pos(event), event); start = null;
  });
  canvas.addEventListener('pointercancel', () => { down = false; start = null; });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.code;
    const toolIndex = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9'].indexOf(key);
    if (toolIndex >= 0 && TOOLS[toolIndex]) handlers.tool(TOOLS[toolIndex]);
    else if (key === 'Space') { handlers.pause(); event.preventDefault(); }
    else if (key === 'KeyC') handlers.clear();
    else if (key === 'KeyB') handlers.bombMode();
    else if (key === 'KeyU') handlers.undo();
    else if (key === 'KeyG') handlers.flipGravity();
    else if (key === 'KeyD' && (event.metaKey || event.ctrlKey)) { /* drive is a button */ }
  });
  return {
    isDown() { return down; },
    lastPos() { return last; },
  };
}
