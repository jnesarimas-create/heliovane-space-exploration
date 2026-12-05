// HELIOVANE main loop: fixed-timestep simulation, mode transitions, ?shot= staging hook.
// Domain modules are imported first so the dossier outline leads with them.
import { buildSector, mulberry32 } from './sector.js';
import { stepFlight, predictTrajectory } from './flight.js';
import { startScan, stepScan } from './scanner.js';
import { enterSurface, stepSurface, liftOff } from './surface.js';
import { addLog, formatClock } from './logbook.js';
import { drawSpace } from './render-space.js';
import { drawChart } from './render-chart.js';
import { drawSurface } from './render-surface.js';
import { drawHud } from './hud.js';
import { initAudio, setThrustSound, playScan, playDiscovery } from './audio.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';
import { PALETTE, BALANCE } from './config.js';

export const DT = 1 / 60;
export const VIEW = { w: 1280, h: 720 };

export function createState(seed) {
  const rng = mulberry32(seed);
  // Config is injected here (main.js imports config LAST) so sector/flight/
  // scanner/surface never import it and the dossier outline leads with them.
  const sector = buildSector(rng, PALETTE, BALANCE);
  const state = {
    seed,
    tick: 0,
    time: 0,
    mode: 'flight',
    sector,
    balance: BALANCE,
    ship: { x: 510, y: 548, vx: 0, vy: 0, angle: -Math.PI / 2, fuel: BALANCE.startFuel, thrusting: false },
    trail: [],
    data: 0,
    worldsFound: 0,
    sitesFound: 0,
    tech: { skim: false, slipstream: false, drill2: false, deepscan: false },
    flare: BALANCE.flareCycle,
    flareFlash: 0,
    scan: null,
    scanCooldown: 0,
    log: [],
    callout: null,
    banner: null,
    surface: null,
    chartTarget: 'varkesh',
    shot: null,
    shotReady: false,
    input: null,
  };
  addLog(state, '◈', 'VANE-04 cleared dock — HELIOVANE survey open', '10 WORLDS · 18 SITES');
  return state;
}

function step(state) {
  state.tick += 1;
  state.time += DT;
  const input = state.input;

  // Mode toggles (edge-triggered).
  if (input.consume('Tab') || input.consume('KeyM')) {
    state.mode = state.mode === 'chart' ? 'flight' : 'chart';
    if (state.mode === 'chart') addLog(state, '◎', 'Astrolabe chart open — routes under flare clock', '');
  }
  if (input.consume('KeyE')) {
    if (state.mode === 'flight') enterSurface(state);
    else if (state.mode === 'surface') liftOff(state);
  }
  if (input.scanRequested) {
    input.scanRequested = false;
    if (state.mode === 'flight' || state.mode === 'chart') startScan(state);
  }

  if (state.mode === 'flight') stepFlight(state, input, DT);
  else if (state.mode === 'surface' && state.surface) stepSurface(state, input, DT);
  else if (state.mode === 'chart') predictTrajectory(state, 90);

  stepScan(state, DT);

  // Solar flare clock: deterministic, tick-based.
  state.flare -= DT;
  if (state.flareFlash > 0) state.flareFlash -= DT;
  if (state.flare <= 0) {
    state.flare = BALANCE.flareCycle;
    state.flareFlash = 1.2;
    if (state.mode === 'flight') {
      state.ship.fuel = Math.max(0, state.ship.fuel - BALANCE.flareFuelLoss);
      addLog(state, '☀', 'SOLAR FLARE — shielding held', `-${BALANCE.flareFuelLoss} FUEL`);
    } else {
      addLog(state, '☀', 'SOLAR FLARE — sheltered in chart/surface', 'NO LOSS');
    }
  }

  if (state.scanCooldown > 0) state.scanCooldown -= DT;

  // Audio follows simulation state only (never before a user gesture).
  if (state.scanFired) {
    state.scanFired = false;
    playScan();
  }
  const found = state.worldsFound + state.sitesFound;
  if (state._found !== undefined && found > state._found) playDiscovery();
  state._found = found;
  setThrustSound(state.mode === 'flight' && state.ship.thrusting);
}

function render(state) {
  const ctx = state.ctx;
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  if (state.mode === 'flight') drawSpace(ctx, state);
  else if (state.mode === 'chart') drawChart(ctx, state);
  else if (state.mode === 'surface') drawSurface(ctx, state);
  drawHud(ctx, state);
}

function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const seed = Number.parseInt(params.get('seed') || '42', 10) || 42;
  const shot = params.get('shot');
  const state = createState(seed);
  state.ctx = ctx;
  state.input = createInput(canvas);
  state.shot = shot;
  window.__state = state;

  if (shot) {
    // Deterministic staging: run the fixed-timestep sim, render once, signal ready.
    stageShot(state, shot);
    render(state);
    state.shotReady = true;
    window.__shotReady = true;
    return;
  }

  initAudio(state.input);
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    let steps = 0;
    while (acc >= DT && steps < 5) {
      step(state);
      acc -= DT;
      steps += 1;
    }
    render(state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Keep audio hooks reachable for the modules that raise game events.
export function onScanFired() { playScan(); }
export function onDiscovery() { playDiscovery(); }
export function clockText(state) { return formatClock(state.flare); }

boot();
