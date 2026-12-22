// Keyboard and mouse, both first-class: arrows or WASD drive, SHIFT
// drifts, SPACE spends the item; the mouse steers by where it rests and
// a click spends the item too. Menus answer to clicks and ENTER.

export function makeInput(canvas) {
  const keys = new Set();
  const input = {
    steer: 0, up: false, down: false, drift: false,
    itemPressed: false, startPressed: false, restartPressed: false,
    mouseX: -1, mouseY: -1, clicked: null, anyKey: false,
  };
  const down = (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) {
      if (k === ' ' || k === 'enter' && false) input.itemPressed = true;
      if (k === ' ') input.itemPressed = true;
      if (k === 'enter') input.startPressed = true;
      if (k === 'r') input.restartPressed = true;
    }
    keys.add(k);
    input.anyKey = true;
  };
  const up = (e) => keys.delete(e.key.toLowerCase());
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - r.left) / r.width) * canvas.width;
    input.mouseY = ((e.clientY - r.top) / r.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', () => {
    input.clicked = { x: input.mouseX, y: input.mouseY };
    input.itemPressed = true;
    input.anyKey = true;
  });
  canvas.addEventListener('touchstart', (e) => {
    const t = e.touches[0], r = canvas.getBoundingClientRect();
    input.mouseX = ((t.clientX - r.left) / r.width) * canvas.width;
    input.mouseY = ((t.clientY - r.top) / r.height) * canvas.height;
    input.clicked = { x: input.mouseX, y: input.mouseY };
    input.itemPressed = true;
  }, { passive: true });

  input.poll = () => {
    const left = keys.has('a') || keys.has('arrowleft');
    const right = keys.has('d') || keys.has('arrowright');
    input.up = keys.has('w') || keys.has('arrowup');
    input.down = keys.has('s') || keys.has('arrowdown');
    input.drift = keys.has('shift') || keys.has('x');
    if (left || right) input.steer = (right ? 1 : 0) - (left ? 1 : 0);
    else if (input.mouseX >= 0 && input.up) {
      // Mouse steering: rest left or right of centre to lean that way.
      const lean = (input.mouseX / canvas.width - 0.5) * 2;
      input.steer = Math.abs(lean) < 0.12 ? 0 : Math.max(-1, Math.min(1, lean * 1.4));
    } else input.steer = 0;
    return input;
  };
  input.consume = () => {
    const out = { item: input.itemPressed, start: input.startPressed,
                  restart: input.restartPressed, click: input.clicked };
    input.itemPressed = input.startPressed = input.restartPressed = false;
    input.clicked = null;
    return out;
  };
  return input;
}
