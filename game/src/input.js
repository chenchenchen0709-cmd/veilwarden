// Keyboard + mouse input, in canvas coordinates.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 0, y: 0, down: false, clicked: false, clickX: 0, clickY: 0 },
    anyKey: false,
  };

  const key = (e) => e.key.toLowerCase();
  window.addEventListener('keydown', (e) => {
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key(e))) e.preventDefault();
    input.keys.add(key(e));
    input.anyKey = true;
  });
  window.addEventListener('keyup', (e) => input.keys.delete(key(e)));
  window.addEventListener('blur', () => input.keys.clear());

  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * canvas.width,
      y: ((e.clientY - r.top) / r.height) * canvas.height,
    };
  };
  canvas.addEventListener('mousemove', (e) => {
    const p = pos(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = pos(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.down = true;
    input.mouse.clicked = true;
    input.mouse.clickX = p.x;
    input.mouse.clickY = p.y;
    input.anyKey = true;
  });
  window.addEventListener('mouseup', () => { input.mouse.down = false; });

  input.consumeClick = () => {
    const c = input.mouse.clicked;
    input.mouse.clicked = false;
    return c;
  };
  input.consumeKey = () => {
    const k = input.anyKey;
    input.anyKey = false;
    return k;
  };
  input.down = (...names) => names.some((n) => input.keys.has(n));
  return input;
}
