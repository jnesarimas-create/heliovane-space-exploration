// Input: keyboard + mouse, edge-triggered consume() for mode toggles, right-click scan.
// No Date.now, no randomness: input is pure event state read by the fixed-step sim.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    mouse: { x: 0, y: 0, down: false },
    scanRequested: false,
    onFirstGesture: null,
  };
  let gestured = false;
  function gesture() {
    if (gestured) return;
    gestured = true;
    if (typeof input.onFirstGesture === 'function') input.onFirstGesture();
  }
  window.addEventListener('keydown', (e) => {
    gesture();
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) {
      input.keys.add(e.code);
      input.pressed.add(e.code);
    }
  });
  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.code);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
  });
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = e.clientX - rect.left;
    input.mouse.y = e.clientY - rect.top;
  });
  canvas.addEventListener('mousedown', (e) => {
    gesture();
    if (e.button === 0) input.mouse.down = true;
    if (e.button === 2) input.scanRequested = true;
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) input.mouse.down = false;
  });
  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
  });
  input.consume = function consume(code) {
    if (input.pressed.has(code)) {
      input.pressed.delete(code);
      return true;
    }
    return false;
  };
  return input;
}
