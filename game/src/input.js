// Verdant Hollow — mouse and keyboard input: where the pointer is, which
// plot or button it hits, and the keyboard shortcuts for tools and days.
import { TOOLS } from './config.js';

export function createInput(canvas, onAction) {
  const input = {
    mouse: { x: -1, y: -1, inside: false },
    hoverPlot: -1,
    hoverButton: null,
  };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(event);
    input.mouse = { x: p.x, y: p.y, inside: true };
    onAction({ type: 'move', x: p.x, y: p.y });
  });
  canvas.addEventListener('mouseleave', () => {
    input.mouse.inside = false;
    onAction({ type: 'move', x: -1, y: -1 });
  });
  canvas.addEventListener('click', (event) => {
    const p = canvasPoint(event);
    onAction({ type: 'click', x: p.x, y: p.y });
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const tool = TOOLS.find((t) => t.key === event.key);
    if (tool) { onAction({ type: 'tool', tool: tool.id }); return; }
    if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); onAction({ type: 'endday' }); }
    if (event.key === 'm' || event.key === 'M') onAction({ type: 'mute' });
    if (event.key === 'h' || event.key === 'H') onAction({ type: 'help' });
    if (event.key === 'Escape') onAction({ type: 'tool', tool: 'water' });
  });

  return input;
}
