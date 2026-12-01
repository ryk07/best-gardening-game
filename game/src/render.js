// Verdant Hollow — canvas renderer: the garden beds, the gardener with
// her watering can, the season calendar, the seed shop, the tool belt and
// the title screen. Everything on screen is drawn by this file.
import {
  CROPS, DAYS_PER_YEAR, PLOT_COLS, PLOT_ROWS, SEASONS, TOOLS,
} from './config.js';
import { cropById, cropStage, dayInSeason, goalProgress, seasonOf } from './state.js';

export const W = 1280;
export const H = 720;
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';

// Layout: the garden sits between the seed shop (left) and the tool belt
// (right); the season calendar runs across the top bar.
export function layout() {
  const garden = { x: 236, y: 108, w: 800, h: 500 };
  const plotW = (garden.w - 30) / PLOT_COLS;
  const plotH = (garden.h - 20) / PLOT_ROWS;
  const plots = [];
  for (let r = 0; r < PLOT_ROWS; r += 1) {
    for (let c = 0; c < PLOT_COLS; c += 1) {
      plots.push({
        x: garden.x + 10 + c * plotW + 6,
        y: garden.y + 8 + r * plotH + 6,
        w: plotW - 12,
        h: plotH - 12,
      });
    }
  }
  const tools = TOOLS.map((t, i) => ({
    id: t.id, x: 1052, y: 118 + i * 62, w: 212, h: 54,
  }));
  const seeds = CROPS.map((c, i) => ({
    id: c.id, x: 16, y: 150 + i * 52, w: 204, h: 46,
  }));
  return {
    garden, plots, tools, seeds,
    endDay: { x: 1052, y: 570, w: 212, h: 52 },
    mute: { x: 1052, y: 632, w: 100, h: 36 },
    help: { x: 1164, y: 632, w: 100, h: 36 },
    start: { x: 490, y: 560, w: 300, h: 64 },
  };
}

function hit(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function pickAt(x, y) {
  const L = layout();
  for (let i = 0; i < L.plots.length; i += 1) if (hit(L.plots[i], x, y)) return { kind: 'plot', index: i };
  for (const t of L.tools) if (hit(t, x, y)) return { kind: 'tool', id: t.id };
  for (const s of L.seeds) if (hit(s, x, y)) return { kind: 'seed', id: s.id };
  if (hit(L.endDay, x, y)) return { kind: 'endday' };
  if (hit(L.mute, x, y)) return { kind: 'mute' };
  if (hit(L.help, x, y)) return { kind: 'help' };
  if (hit(L.start, x, y)) return { kind: 'start' };
  return { kind: 'none' };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px Georgia, serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// --- drawn weather icons (no emoji, so screenshots render anywhere) ---
function drawWeather(ctx, id, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  if (id === 'sunny') {
    ctx.fillStyle = '#f2b705';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f2b705'; ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * s * 0.7, Math.sin(a) * s * 0.7);
      ctx.lineTo(Math.cos(a) * s * 0.95, Math.sin(a) * s * 0.95);
      ctx.stroke();
    }
  } else if (id === 'cloudy') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-s * 0.3, 0, s * 0.4, 0, Math.PI * 2); ctx.arc(s * 0.2, -s * 0.15, s * 0.45, 0, Math.PI * 2); ctx.arc(s * 0.45, s * 0.1, s * 0.35, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#8fa8bf';
    ctx.beginPath(); ctx.arc(-s * 0.25, -s * 0.1, s * 0.4, 0, Math.PI * 2); ctx.arc(s * 0.25, -s * 0.2, s * 0.45, 0, Math.PI * 2); ctx.arc(s * 0.4, s * 0.05, s * 0.35, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3a7bd5'; ctx.lineWidth = 2.5;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * s * 0.4, s * 0.35);
      ctx.lineTo(i * s * 0.4 - s * 0.12, s * 0.7);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// --- the gardener: a small gardener with a straw hat, standing in the
// garden path, holding the currently selected tool ---
function drawGardener(ctx, x, y, tool, seedColor) {
  ctx.save();
  ctx.translate(x, y);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(0, 46, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
  // legs
  ctx.fillStyle = '#5b4636';
  ctx.fillRect(-12, 22, 10, 24);
  ctx.fillRect(2, 22, 10, 24);
  // apron body
  ctx.fillStyle = '#3f7a3a';
  roundRect(ctx, -16, -8, 32, 34, 8); ctx.fill();
  ctx.fillStyle = '#f2e3c6';
  roundRect(ctx, -16, -8, 32, 14, 8); ctx.fill();
  // arms
  ctx.strokeStyle = '#f2c89b'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-14, 2); ctx.lineTo(14, 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, 2); ctx.lineTo(22, 16); ctx.stroke();
  // head + straw hat
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(0, -18, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath(); ctx.ellipse(0, -26, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -28, 12, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(-12, -30, 24, 4);
  // the tool in hand
  if (tool === 'water') {
    ctx.fillStyle = '#5b9bd5';
    roundRect(ctx, 18, 6, 26, 16, 4); ctx.fill();
    ctx.fillRect(40, 2, 14, 5);
    ctx.strokeStyle = '#5b9bd5'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(18, 8); ctx.quadraticCurveTo(8, 2, 10, -8); ctx.stroke();
    // droplets
    ctx.fillStyle = '#7ec8f2';
    for (const [dx, dy] of [[52, 14], [58, 22], [48, 26]]) {
      ctx.beginPath(); ctx.arc(dx, dy, 3, 0, Math.PI * 2); ctx.fill();
    }
  } else if (tool === 'hoe') {
    ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(20, 10); ctx.lineTo(44, -14); ctx.stroke();
    ctx.fillStyle = '#9aa0a6';
    ctx.beginPath(); ctx.moveTo(44, -14); ctx.lineTo(56, -6); ctx.lineTo(48, 0); ctx.closePath(); ctx.fill();
  } else if (tool === 'seed') {
    ctx.fillStyle = seedColor;
    for (const [dx, dy] of [[26, 14], [32, 18], [24, 20]]) {
      ctx.beginPath(); ctx.arc(dx, dy, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (tool === 'harvest') {
    ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(20, 12); ctx.arc(28, 16, 10, 0, Math.PI); ctx.stroke();
    ctx.fillStyle = '#e07b39';
    ctx.beginPath(); ctx.arc(28, 12, 5, 0, Math.PI * 2); ctx.fill();
  } else if (tool === 'compost') {
    ctx.fillStyle = '#6b4a2f';
    roundRect(ctx, 20, 8, 22, 16, 3); ctx.fill();
    ctx.fillStyle = '#4da337';
    ctx.beginPath(); ctx.arc(26, 6, 4, 0, Math.PI * 2); ctx.arc(34, 4, 4, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(20, 10); ctx.lineTo(46, 22); ctx.stroke();
    ctx.fillStyle = '#9aa0a6';
    ctx.beginPath(); ctx.moveTo(46, 22); ctx.lineTo(58, 30); ctx.lineTo(52, 36); ctx.lineTo(42, 28); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// --- one crop plant, drawn by growth stage ---
function drawCrop(ctx, crop, stage, cx, baseY, size, ready) {
  const color = crop.stages[stage];
  ctx.save();
  ctx.translate(cx, baseY);
  if (ready) {
    ctx.fillStyle = 'rgba(242,183,5,0.35)';
    ctx.beginPath(); ctx.arc(0, -size * 0.7, size * 0.85, 0, Math.PI * 2); ctx.fill();
  }
  if (stage === 0) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(-size * 0.18, -size * 0.15, size * 0.16, size * 0.08, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(size * 0.18, -size * 0.15, size * 0.16, size * 0.08, 0.5, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = '#3d8a2c'; ctx.lineWidth = Math.max(3, size * 0.08);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(0, -size * 0.5, 0, -size * (0.5 + stage * 0.18)); ctx.stroke();
    ctx.fillStyle = color;
    for (let i = 0; i < 2 + stage; i += 1) {
      const a = -Math.PI / 2 + (i - (1 + stage) / 2) * 0.55;
      const r = size * (0.35 + stage * 0.14);
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * r * 0.5, -size * 0.45 + Math.sin(a) * r * 0.5, size * 0.22, size * 0.12, a, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (stage >= 2) {
    // fruit / flower heads
    ctx.fillStyle = crop.id === 'sunflower' ? '#f2b705' : crop.stages[3];
    const n = stage === 2 ? 2 : 4;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2 + 0.4;
      ctx.beginPath(); ctx.arc(Math.cos(a) * size * 0.32, -size * (0.55 + stage * 0.16) + Math.sin(a) * size * 0.18, size * 0.14, 0, Math.PI * 2); ctx.fill();
    }
    if (crop.id === 'sunflower') {
      ctx.fillStyle = '#6b4a2f';
      ctx.beginPath(); ctx.arc(0, -size * 0.85, size * 0.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawPlot(ctx, plot, rect, hover) {
  const { x, y, w, h } = rect;
  ctx.save();
  // soil
  ctx.fillStyle = plot.tilled ? (plot.watered > 0 ? '#5b3a24' : '#7a5230') : '#8a9a5b';
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  if (!plot.tilled) {
    ctx.fillStyle = '#7d8f52';
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath(); ctx.arc(x + 20 + i * 32, y + h - 22 - (i % 2) * 8, 5, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, 'untilled', x + w / 2, y + h / 2, 13, 'rgba(255,255,255,0.75)', 'center');
  } else {
    // furrow lines
    ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 2;
    for (let i = 1; i < 4; i += 1) {
      ctx.beginPath(); ctx.moveTo(x + 8, y + (h / 4) * i); ctx.lineTo(x + w - 8, y + (h / 4) * i); ctx.stroke();
    }
  }
  if (plot.crop) {
    const crop = cropById(plot.crop);
    const stage = cropStage(plot);
    drawCrop(ctx, crop, stage, x + w / 2, y + h - 14, Math.min(w, h) * 0.42, plot.ready);
    text(ctx, crop.name, x + w / 2, y + 16, 12, '#ffffff', 'center', true);
    // growth bar
    const ratio = Math.min(1, plot.growth / crop.days);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(ctx, x + 14, y + h - 10, w - 28, 6, 3); ctx.fill();
    ctx.fillStyle = plot.ready ? '#f2b705' : '#7ec850';
    roundRect(ctx, x + 14, y + h - 10, (w - 28) * ratio, 6, 3); ctx.fill();
    if (plot.ready) text(ctx, 'RIPE — harvest!', x + w / 2, y + h - 26, 13, '#ffe066', 'center', true);
    if (plot.watered > 0 && !plot.ready) {
      ctx.fillStyle = '#7ec8f2';
      for (let i = 0; i < plot.watered; i += 1) {
        ctx.beginPath(); ctx.arc(x + w - 16 - i * 12, y + 16, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (plot.fed) text(ctx, '+compost', x + 10, y + 34, 11, '#e8f7d0', 'left', true);
  }
  if (plot.weed) {
    ctx.fillStyle = '#4da337';
    for (let i = 0; i < 4; i += 1) {
      const wx = x + 16 + i * 18;
      ctx.beginPath(); ctx.moveTo(wx, y + h - 8); ctx.lineTo(wx + 4, y + h - 26); ctx.lineTo(wx + 8, y + h - 8); ctx.fill();
    }
    text(ctx, 'weeds!', x + w - 10, y + 34, 11, '#d8f7c0', 'right', true);
  }
  if (plot.pest) {
    ctx.fillStyle = '#3a2b1f';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath(); ctx.arc(x + 24 + i * 20, y + 22, 5, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, 'pests!', x + w - 10, y + 34, 11, '#ffb3a0', 'right', true);
  }
  if (hover) {
    ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 3;
    roundRect(ctx, x + 1, y + 1, w - 2, h - 2, 10); ctx.stroke();
  }
  ctx.restore();
}

function drawCalendar(ctx, state) {
  const x0 = 330;
  const y0 = 14;
  const cw = 21;
  const ch = 34;
  text(ctx, 'SEASON CALENDAR', x0, y0 - 2, 10, '#5b4636', 'left', true);
  for (let d = 1; d <= DAYS_PER_YEAR; d += 1) {
    const season = seasonOf(d);
    const x = x0 + (d - 1) * cw;
    ctx.fillStyle = season.color;
    ctx.globalAlpha = d === state.day ? 1 : 0.55;
    roundRect(ctx, x + 1, y0 + 8, cw - 2, ch, 4); ctx.fill();
    ctx.globalAlpha = 1;
    if (d === state.day) {
      ctx.strokeStyle = '#2b1d0e'; ctx.lineWidth = 2;
      roundRect(ctx, x + 1, y0 + 8, cw - 2, ch, 4); ctx.stroke();
    }
    text(ctx, String(d), x + cw / 2, y0 + 25, 11, '#2b1d0e', 'center', d === state.day);
  }
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = '#f7ead0';
  ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = '#3f7a3a';
  ctx.fillRect(0, 64, W, 4);
  text(ctx, 'Verdant Hollow', 16, 22, 26, '#2e5b2a', 'left', true);
  text(ctx, 'a four-season garden', 16, 46, 12, '#6b7a5b', 'left');
  drawCalendar(ctx, state);
  const season = seasonOf(state.day);
  text(ctx, `Day ${state.day} · ${season.name} ${dayInSeason(state.day)}/7`, 950, 22, 15, '#2b1d0e', 'left', true);
  drawWeather(ctx, state.weather.id, 1150, 46, 11);
  text(ctx, state.weather.name, 1168, 46, 13, '#2b1d0e', 'left');
  ctx.fillStyle = '#f2b705';
  ctx.beginPath(); ctx.arc(1150, 22, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6d00';
  ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('¢', 1150, 22);
  text(ctx, `${state.coins} coins`, 1166, 22, 15, '#2b1d0e', 'left', true);
  text(ctx, `Level ${state.level} · ${state.xp} XP · ${state.harvested} harvested`, 950, 46, 12, '#6b7a5b', 'left');
}

function drawSeedShop(ctx, state, ui) {
  const L = layout();
  ctx.fillStyle = '#f7ead0';
  roundRect(ctx, 8, 76, 220, 560, 12); ctx.fill();
  text(ctx, 'SEED SHOP', 118, 96, 15, '#2e5b2a', 'center', true);
  text(ctx, 'click a seed to plant it', 118, 114, 11, '#6b7a5b', 'center');
  for (const row of L.seeds) {
    const crop = cropById(row.id);
    const locked = crop.level > state.level;
    const selected = state.selectedCrop === row.id;
    const have = state.seeds[row.id] ?? 0;
    ctx.fillStyle = selected ? '#d8f7c0' : '#ffffff';
    roundRect(ctx, row.x, row.y, row.w, row.h, 8); ctx.fill();
    if (selected) { ctx.strokeStyle = '#3f7a3a'; ctx.lineWidth = 2; roundRect(ctx, row.x, row.y, row.w, row.h, 8); ctx.stroke(); }
    ctx.fillStyle = crop.stages[3];
    ctx.beginPath(); ctx.arc(row.x + 18, row.y + 23, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(row.x + 18, row.y + 23, 4, 0, Math.PI * 2); ctx.fill();
    text(ctx, locked ? `${crop.name}  (Lv ${crop.level})` : crop.name, row.x + 36, row.y + 16, 13, locked ? '#9a9a9a' : '#2b1d0e', 'left', true);
    text(ctx, locked ? 'locked' : `${crop.days}d · ${crop.seed}¢ · sells ${crop.sell}¢${crop.season === seasonOf(state.day).id ? ' · IN SEASON ×2' : ''}`, row.x + 36, row.y + 33, 11, locked ? '#b0b0b0' : '#6b7a5b', 'left');
    text(ctx, `×${have}`, row.x + row.w - 12, row.y + 23, 14, '#2e5b2a', 'right', true);
    if (ui.hoverSeed === row.id) { ctx.strokeStyle = '#f2b705'; ctx.lineWidth = 2; roundRect(ctx, row.x, row.y, row.w, row.h, 8); ctx.stroke(); }
  }
  // harvest basket
  const by = 580;
  text(ctx, 'HARVEST BASKET', 118, by, 13, '#2e5b2a', 'center', true);
  const entries = Object.entries(state.basket);
  if (entries.length === 0) text(ctx, 'nothing picked yet', 118, by + 20, 12, '#6b7a5b', 'center');
  entries.slice(0, 4).forEach(([id, n], i) => {
    const crop = cropById(id);
    ctx.fillStyle = crop.stages[3];
    ctx.beginPath(); ctx.arc(40, by + 20 + i * 18, 6, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${crop.name} ×${n}`, 54, by + 20 + i * 18, 12, '#2b1d0e', 'left');
  });
}

function drawToolBelt(ctx, state, ui) {
  const L = layout();
  ctx.fillStyle = '#f7ead0';
  roundRect(ctx, 1044, 76, 228, 484, 12); ctx.fill();
  text(ctx, 'TOOL BELT', 1158, 96, 15, '#2e5b2a', 'center', true);
  for (const btn of L.tools) {
    const tool = TOOLS.find((t) => t.id === btn.id);
    const active = state.tool === btn.id;
    ctx.fillStyle = active ? '#3f7a3a' : '#ffffff';
    roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 8); ctx.fill();
    if (ui.hoverTool === btn.id) { ctx.strokeStyle = '#f2b705'; ctx.lineWidth = 2; roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 8); ctx.stroke(); }
    text(ctx, `${tool.key}  ${tool.name}`, btn.x + 14, btn.y + 20, 14, active ? '#ffffff' : '#2b1d0e', 'left', true);
    text(ctx, tool.hint, btn.x + 14, btn.y + 38, 11, active ? '#d8f7c0' : '#6b7a5b', 'left');
  }
  // season goal
  const goal = goalProgress(state);
  const gy = 505;
  if (goal) {
    text(ctx, 'SEASON GOAL', 1158, gy + 8, 12, '#8a6d00', 'center', true);
    text(ctx, goal.text, 1158, gy + 28, 12, '#2b1d0e', 'center');
    text(ctx, `${goal.got}/${goal.count} · reward ${goal.reward}¢`, 1158, gy + 46, 12, goal.done ? '#3f7a3a' : '#6b7a5b', 'center', goal.done);
  }
}

function drawEndDay(ctx, state, ui) {
  const L = layout();
  const b = L.endDay;
  ctx.fillStyle = '#e07b39';
  roundRect(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
  if (ui.hoverButton === 'endday') { ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 3; roundRect(ctx, b.x, b.y, b.w, b.h, 10); ctx.stroke(); }
  text(ctx, 'END DAY  (Space)', b.x + b.w / 2, b.y + 20, 16, '#ffffff', 'center', true);
  text(ctx, 'crops grow overnight', b.x + b.w / 2, b.y + 38, 11, '#ffe8d0', 'center');
  const m = L.mute;
  const h = L.help;
  for (const [rect, label, key] of [[m, state.muted ? 'Sound: OFF' : 'Sound: ON', 'mute'], [h, 'Help (H)', 'help']]) {
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8); ctx.fill();
    text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2, 12, '#2b1d0e', 'center', ui.hoverButton === key);
  }
}

function drawLog(ctx, state) {
  const L = layout();
  const lines = state.log.slice(0, 3);
  lines.forEach((line, i) => {
    text(ctx, line, 360, 640 + i * 20, 12, i === 0 ? '#1d2b1a' : '#3d5a3a', 'left', i === 0);
  });
  if (state.message) {
    text(ctx, state.message, L.garden.x + L.garden.w - 14, 640, 13, '#c22e1a', 'right', true);
  }
}

function drawGardenScene(ctx, state, ui) {
  const L = layout();
  const season = seasonOf(state.day);
  // sky / grass backdrop
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 68, W, H - 68);
  ctx.fillStyle = '#8fce6e';
  ctx.fillRect(0, 100, W, H - 100);
  // fence
  ctx.fillStyle = '#a67c52';
  for (let x = 240; x < 1040; x += 46) ctx.fillRect(x, 96, 8, 16);
  ctx.fillRect(236, 100, 800, 6);
  // plots
  state.plots.forEach((plot, i) => drawPlot(ctx, plot, L.plots[i], ui.hoverPlot === i));
  // the gardener stands on the path below the beds, can in hand
  const crop = cropById(state.selectedCrop);
  drawGardener(ctx, 300, 648, state.tool, crop ? crop.stages[3] : '#7ec850');
  drawSeedShop(ctx, state, ui);
  drawToolBelt(ctx, state, ui);
  drawEndDay(ctx, state, ui);
  drawLog(ctx, state);
  if (ui.showHelp) {
    ctx.fillStyle = 'rgba(20,30,15,0.82)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f7ead0';
    roundRect(ctx, 340, 110, 600, 480, 16); ctx.fill();
    text(ctx, 'How to garden', 640, 150, 26, '#2e5b2a', 'center', true);
    const lines = [
      '1  Hoe — till a plot of grass into soil.',
      '2  Seeds — pick a seed in the shop, click a tilled plot.',
      '3  Watering Can — water every day or crops stall.',
      '4  Harvest Basket — pick ripe crops for coins.',
      '5  Compost — feed a crop to grow a day faster.',
      '6  Shovel — clear weeds, pests and spent plants.',
      '',
      'Rain waters everything for free. Crops in their',
      'favourite season grow faster and sell for double.',
      'Finish the season goal before the season turns!',
      '',
      'Keys: 1–6 tools · Space end day · M sound · H help',
    ];
    lines.forEach((line, i) => text(ctx, line, 640, 196 + i * 28, 15, '#2b1d0e', 'center'));
    text(ctx, 'Press H or click anywhere to close', 640, 556, 13, '#6b7a5b', 'center');
  }
}

function drawTitle(ctx, state) {
  // Title over a lively garden backdrop: beds at every growth stage.
  drawGardenScene(ctx, state, { hoverPlot: -1, hoverTool: null, hoverSeed: null, hoverButton: null, showHelp: false });
  ctx.fillStyle = 'rgba(20,40,15,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#f7ead0';
  roundRect(ctx, 290, 120, 700, 330, 20); ctx.fill();
  text(ctx, 'VERDANT HOLLOW', 640, 180, 52, '#2e5b2a', 'center', true);
  text(ctx, 'A Four-Season Garden', 640, 226, 22, '#6b7a5b', 'center');
  text(ctx, 'Till the soil. Plant the seeds. Water every day.', 640, 272, 17, '#2b1d0e', 'center');
  text(ctx, 'Harvest in season for double coins — and mind', 640, 300, 17, '#2b1d0e', 'center');
  text(ctx, 'the weeds, the pests and the turning year.', 640, 328, 17, '#2b1d0e', 'center');
  text(ctx, '12 beds · 8 crops · 4 seasons · 6 tools', 640, 372, 15, '#6b7a5b', 'center', true);
  const b = layout().start;
  ctx.fillStyle = '#3f7a3a';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
  text(ctx, 'START GARDENING', b.x + b.w / 2, b.y + b.h / 2, 20, '#ffffff', 'center', true);
}

export function draw(ctx, state, ui) {
  ctx.clearRect(0, 0, W, H);
  if (ui.screen === SCREEN_TITLE) drawTitle(ctx, state);
  else drawGardenScene(ctx, state, ui);
  drawTopBar(ctx, state);
}
