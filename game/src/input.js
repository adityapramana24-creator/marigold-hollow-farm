// Marigold Hollow — input: keyboard movement and mouse clicks.
// Translates raw events into game intents (move, use tool, buy, sleep)
// and hands them to main.js through a small callback table.

import { TOOLS, TOOL_ORDER } from './config.js';

/** Keys held down right now, by event.code. */
export function createInput() {
  return {
    keys: new Set(),
    mouse: { x: 0, y: 0, down: false },
    callbacks: {},
  };
}

/** Register one handler: on('useTool', ...) etc. */
export function on(input, event, handler) {
  input.callbacks[event] = handler;
}

function emit(input, event, ...args) {
  const handler = input.callbacks[event];
  if (handler) handler(...args);
}

/** Wire keyboard + mouse listeners onto the canvas and the window. */
export function attachInput(input, canvas) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.keys.add(event.code);
    const toolIndex = TOOL_ORDER.findIndex((t) => TOOLS[t].key === event.key);
    if (toolIndex >= 0) emit(input, 'selectTool', TOOL_ORDER[toolIndex]);
    else if (event.code === 'Space') {
      event.preventDefault();
      emit(input, 'useToolAtFarmer');
    } else if (event.code === 'KeyE') emit(input, 'cycleTool');
    else if (event.code === 'KeyN') emit(input, 'sleep');
    else if (event.code === 'KeyB') emit(input, 'buySeed');
    else if (event.code === 'KeyM') emit(input, 'mute');
    else if (event.code === 'Escape') emit(input, 'closeModal');
    else if (event.code === 'Enter') emit(input, 'confirm');
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    emit(input, 'hover', input.mouse.x, input.mouse.y);
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    input.mouse.down = true;
    emit(input, 'click', x, y);
  });
  window.addEventListener('mouseup', () => {
    input.mouse.down = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
}

/** Movement vector from held keys, normalized to length 1 at most. */
export function moveVector(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) x -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) x += 1;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) y -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) y += 1;
  if (x !== 0 && y !== 0) {
    x *= Math.SQRT1_2;
    y *= Math.SQRT1_2;
  }
  return { x, y };
}
