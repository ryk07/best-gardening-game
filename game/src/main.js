// Verdant Hollow — entry point: the game loop, click handling and the
// staged screenshot scenes (?shot=start|play|harvest|winter).
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { draw, pickAt, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { applyTool, buySeeds, checkGoal, endDay, newGame } from './state.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const audio = createAudio();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
let state;
let screen;
if (shot) {
  const staged = stageShot(shot);
  state = staged.state;
  screen = staged.screen;
} else {
  state = newGame();
  screen = SCREEN_TITLE;
}
state.muted = false;
state.message = '';

const ui = {
  screen,
  hoverPlot: -1,
  hoverTool: null,
  hoverSeed: null,
  hoverButton: null,
  showHelp: false,
};

function announce() {
  status.textContent = `Day ${state.day}, ${state.coins} coins, level ${state.level}. Tool: ${state.tool}.`;
}

function refresh() {
  draw(ctx, state, ui);
  announce();
}

function flash(message) {
  state.message = message;
  window.setTimeout(() => { state.message = ''; refresh(); }, 2500);
  refresh();
}

function startGame() {
  ui.screen = SCREEN_PLAY;
  audio.startMusic();
  refresh();
}

function onAction(action) {
  if (action.type === 'move') {
    const hit = pickAt(action.x, action.y);
    ui.hoverPlot = hit.kind === 'plot' ? hit.index : -1;
    ui.hoverTool = hit.kind === 'tool' ? hit.id : null;
    ui.hoverSeed = hit.kind === 'seed' ? hit.id : null;
    ui.hoverButton = hit.kind === 'endday' ? 'endday' : hit.kind === 'mute' ? 'mute' : hit.kind === 'help' ? 'help' : null;
    refresh();
    return;
  }
  if (action.type === 'mute') {
    state.muted = audio.toggleMute();
    refresh();
    return;
  }
  if (action.type === 'help') {
    if (ui.screen === SCREEN_PLAY) { ui.showHelp = !ui.showHelp; refresh(); }
    return;
  }
  if (action.type === 'tool') {
    state.tool = action.tool;
    audio.play('clear');
    refresh();
    return;
  }
  if (action.type === 'endday') {
    if (ui.screen !== SCREEN_PLAY) { startGame(); return; }
    if (ui.showHelp) { ui.showHelp = false; refresh(); return; }
    const before = state.level;
    const result = endDay(state);
    audio.play(result.grew > 0 ? 'water' : 'clear');
    if (state.level > before) { audio.play('level'); flash(`Level up! You are now level ${state.level} — new seeds unlocked.`); }
    if (result.goal) { audio.play('coin'); flash(`Season goal done! +${result.goal.reward} coins.`); }
    refresh();
    return;
  }
  if (action.type !== 'click') return;
  if (ui.showHelp) { ui.showHelp = false; refresh(); return; }
  const hit = pickAt(action.x, action.y);
  if (ui.screen === SCREEN_TITLE) {
    if (hit.kind === 'start') startGame();
    return;
  }
  if (hit.kind === 'tool') {
    state.tool = hit.id;
    audio.play('clear');
    refresh();
    return;
  }
  if (hit.kind === 'seed') {
    const before = state.seeds[hit.id] ?? 0;
    if (before > 0) {
      state.selectedCrop = hit.id;
      state.tool = 'seed';
      refresh();
      return;
    }
    const bought = buySeeds(state, hit.id, 1);
    if (bought.ok) {
      state.selectedCrop = hit.id;
      state.tool = 'seed';
      audio.play('coin');
    } else {
      audio.play('error');
      flash(bought.why);
    }
    refresh();
    return;
  }
  if (hit.kind === 'endday') {
    onAction({ type: 'endday' });
    return;
  }
  if (hit.kind === 'mute') { onAction({ type: 'mute' }); return; }
  if (hit.kind === 'help') { onAction({ type: 'help' }); return; }
  if (hit.kind === 'plot') {
    const result = applyTool(state, hit.index, state.tool);
    if (result.ok) {
      audio.play(result.sound || 'plant');
      if (result.price) { audio.play('coin'); checkGoal(state); }
    } else {
      audio.play('error');
      flash(result.why);
    }
    refresh();
  }
}

createInput(canvas, onAction);
refresh();

// Exposed for the headless play-test: the live state, screen and tools.
window.VERDANT_HOLLOW = {
  state,
  get screen() { return ui.screen; },
  start: startGame,
  endDay: () => onAction({ type: 'endday' }),
  useTool: (tool, plot) => {
    state.tool = tool;
    return applyTool(state, plot, tool);
  },
};
