// Deterministic shot staging: each ?shot=<name>&seed=42 load steps the real
// simulation with the fixed 1/60s timestep and seeded PRNG, then renders once.
// No Math.random / Date.now: every staged value is a fixed constant or sim output.
//
// MISSION CLOCK (fix b): the Discovery Log timestamps are mission elapsed time
// (state.tick / 60). The flare cycle is 360s, so a staged shot with flare F has
// elapsed (360 - F)s and its final tick is (360 - F) * 60. Every discovery below
// is staged at a tick inside that window, so log times and the FLARE CLOCK always
// agree (elapsed + remaining = 6:00).
//
// SITES LOGGED (fix a): the HUD footer shows worldsFound + sitesFound out of 18
// (10 world sites + 8 anomaly sites). Anomaly sites are discovered here with the
// REAL scan mechanic (surveySweep runs stepScan from a scan origin), never by
// hand-setting a counter. Counts: cover 4 worlds + 2 anomalies = 6/18,
// chart 5 + 4 = 9/18, surface 2 + 2 = 4/18, outer-core 9 + 7 = 16/18.
import { worldById } from './sector.js';
import { stepFlight, predictTrajectory } from './flight.js';
import { startScan, stepScan, discoverWorld } from './scanner.js';
import { enterSurface, stepSurface } from './surface.js';

const DT = 1 / 60;
const FLARE_CYCLE = 360;

function fakeInput(codes) {
  return { keys: new Set(codes), mouse: { x: 0, y: 0, down: false }, scanRequested: false, consume: () => false };
}

function runFlight(state, codes, steps) {
  const input = fakeInput(codes);
  for (let i = 0; i < steps; i += 1) {
    state.tick += 1;
    state.time += DT;
    stepFlight(state, input, DT);
  }
}

function thrustToward(state, tx, ty) {
  const codes = [];
  if (tx < state.ship.x - 4) codes.push('KeyA');
  if (tx > state.ship.x + 4) codes.push('KeyD');
  if (ty < state.ship.y - 4) codes.push('KeyW');
  if (ty > state.ship.y + 4) codes.push('KeyS');
  return codes;
}

// Pin the mission clock: flare F seconds remaining means (360 - F)s elapsed.
function setMissionClock(state, flare) {
  state.flare = flare;
  state.tick = Math.round((FLARE_CYCLE - flare) * 60);
  state.time = state.tick / 60;
}

function discoverAt(state, id, elapsedSeconds) {
  state.tick = Math.round(elapsedSeconds * 60);
  state.time = state.tick / 60;
  discoverWorld(state, worldById(state.sector, id));
}

// Run a REAL scan from (x, y) at mission time `elapsedSeconds`: the expanding
// ring discovers whatever worlds/anomaly sites lie inside scanRadius — exactly
// what a player scan does. Used to log anomaly sites truthfully in staging.
function surveySweep(state, x, y, elapsedSeconds) {
  state.tick = Math.round(elapsedSeconds * 60);
  state.time = state.tick / 60;
  state.scanCooldown = 0;
  state.ship.fuel = Math.max(0, state.ship.fuel - state.balance.scanCost);
  state.scan = { x, y, r: 8, speed: 300 };
  state.scanFired = true;
  let guard = 0;
  while (state.scan && guard < 200) {
    state.tick += 1;
    state.time += DT;
    stepScan(state, DT);
    guard += 1;
  }
  state.scanCooldown = 0;
}

export const SHOT_NAMES = ['cover-flight', 'sector-chart', 'surface-rover', 'outer-core'];

function stageCoverFlight(state) {
  // Pre-discover three worlds so the log is populated and the skim tech is live.
  discoverAt(state, 'vessa', 25);
  discoverAt(state, 'keth', 55);
  discoverAt(state, 'brume', 85);
  const thale = worldById(state.sector, 'thale');
  // Ship mid-flight past Auric toward the Prism Monolith, plume + ribbon live.
  state.ship.x = 300;
  state.ship.y = 430;
  state.ship.vx = -45;
  state.ship.vy = -55;
  runFlight(state, thrustToward(state, thale.x, thale.y), 50);
  // The scan that unlocks the Prism Gate (fix c): first a survey sweep from
  // (145,365) logs the two anomaly sites inside its radius (Iron Bloom +
  // Frozen Choir II — THALE is 139px out, safely beyond the 131px reach), then
  // THALE is discovered LAST so it is the gold-bordered top log entry with the
  // SLIPSTREAM CORRIDOR -60% FUEL effect, the SLIP pill lit, corridor drawn.
  surveySweep(state, 145, 365, 100);
  discoverAt(state, 'thale', 105);
  // Visual scan ring, frozen mid-collapse on the Prism Monolith.
  state.scanCooldown = 0;
  startScan(state);
  const d = Math.hypot(thale.x - state.scan.x, thale.y - state.scan.y);
  state.scan.r = Math.max(10, d - 14);
  // Diegetic telemetry callout anchored to the relic (never a floating banner).
  state.callout = {
    x: thale.x,
    y: thale.y,
    text: 'ECHO: PRISM GATE → SLIPSTREAM -60% FUEL',
  };
  // Preview aims at the chart target (AURIC, Rev 6) — the re-routed hero
  // arc runs down-right from Vane-04 to the ringed giant, clear of
  // THALE/VESSA/KETH and the Slipstream lane. Spline + clamped label.
  state.chartTarget = 'auric';
  state.preview = predictTrajectory(state, 90);
  setMissionClock(state, 245);
  // Rev 4 fuel-scarcity staging: the cover flight is mid-mission on 64 FUEL —
  // enough to thrust, low enough that the route math matters. Pinned after
  // every burn (thrust + sweeps + scan) so the staged HUD numeral is exact.
  state.ship.fuel = 64;
  // Rev 3 cover camera (fix a): ~1.5x on the midpoint of Vane-04 and AURIC,
  // so the ringed golden giant anchors the lower frame while THALE + VESSA
  // anchor the top — Rev 2's 1.8x ship-centred camera pushed AURIC off-screen
  // and left ~55% empty starfield. Computed from the staged positions, never
  // hardcoded, so it stays correct if staging moves.
  const auric = worldById(state.sector, 'auric');
  state.camera = {
    cx: (state.ship.x + auric.x) / 2,
    cy: (state.ship.y + auric.y) / 2,
    zoom: 1.5,
  };
  state.lastDiscovery = 'thale';
}

function stageSectorChart(state) {
  state.mode = 'chart';
  // Rev 3 log curation (fix h): the anomaly sweeps run FIRST and the unlock
  // worlds are discovered AFTER them, so the visible log shows the tech
  // chain (ORBITAL SKIM, SLIPSTREAM) instead of 4 consecutive +40 DATA
  // lines. The sweeps are real scans — and they discover nearby worlds
  // themselves, in distance order, which is what puts the unlocks last:
  //   B (726,233): Ember Vent, then KETH at r=118 (just inside the 120 ring)
  //   D (230,425): Iron Bloom, then THALE at r=90 (SLIPSTREAM)
  //   C (241,310): Frozen Choir II only (THALE already found)
  //   A (422,309): VESSA at r=7 (ORBITAL SKIM), then Tide Pool at r=53
  // then BRUME and SABLE last. Visible log: SABLE, BRUME, VESSA (skim),
  // Tide Pool, THALE (slipstream). Counts unchanged: 5 worlds + 4 anomalies.
  surveySweep(state, 726, 233, 120);
  surveySweep(state, 230, 425, 125);
  surveySweep(state, 241, 310, 130);
  surveySweep(state, 422, 309, 135);
  discoverAt(state, 'brume', 140);
  discoverAt(state, 'sable', 145);
  const target = worldById(state.sector, 'varkesh');
  state.chartTarget = 'varkesh';
  // Ship placed so the live route math reads DIRECT −38 FUEL · 16s vs SLIPSTREAM −15 · 23s.
  state.ship.x = target.x - 399;
  state.ship.y = target.y - 135;
  state.ship.vx = 18;
  state.ship.vy = -10;
  state.ship.angle = Math.atan2(target.y - state.ship.y, target.x - state.ship.x);
  state.preview = predictTrajectory(state, 90);
  setMissionClock(state, 198);
  // Rev 4 fuel-scarcity staging: 41 FUEL at the chart — the DIRECT −38 burn
  // would leave 3 FUEL, so the golden slipstream detour (−15) is the only
  // survivable route. The route decision is the shot.
  state.ship.fuel = 41;
  state.lastDiscovery = 'sable';
}

function stageSurfaceRover(state) {
  discoverAt(state, 'iolanthe', 20);
  discoverAt(state, 'vessa', 60);
  // Pre-landing survey sweep near the descent lane: Silent Relay + Derelict Ark.
  surveySweep(state, 600, 560, 150);
  const sable = worldById(state.sector, 'sable');
  state.ship.x = sable.x;
  state.ship.y = sable.y - sable.r - 30;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.nearWorld = sable;
  state.tick = Math.round(180 * 60);
  state.time = 180;
  enterSurface(state);
  const s = state.surface;
  // Rev 3 (fix e): stage mid-drill resource tension — a rover that has been
  // driving and drilling reads PWR 72 / O2 84, not full tanks. These are the
  // staged starting budgets for this mid-mission snapshot; drilling still
  // spends them live (a completed vault drill costs -20 PWR).
  s.power = 72;
  s.o2 = 84;
  s.roverX = 165;
  s.roverVX = 30;
  // Hold Space at the vault node: mid-drill, progress ring visible, dust live.
  const input = fakeInput(['Space']);
  for (let i = 0; i < 100; i += 1) {
    state.tick += 1;
    state.time += DT;
    stepSurface(state, input, DT);
  }
  setMissionClock(state, 172);
  // Rev 4 fuel-scarcity staging: 54 FUEL — the ship is parked in orbit with
  // a workable reserve while the rover spends PWR/O2 on the surface.
  state.ship.fuel = 54;
  state.lastDiscovery = 'iolanthe';
}

function stageOuterCore(state) {
  // 9 of 10 worlds found: every tech unlocked, core signal locked.
  // Rev 3 log curation (fix h): the 4 unlock worlds are discovered LAST
  // (after the anomaly sweeps), so the visible log shows the unlock chain
  // (DEEP SCANNER, ORBITAL SKIM, CORE DRILL MK.II, SLIPSTREAM) instead of
  // 4 consecutive +40 DATA lines. Non-unlock worlds go first; the sweeps
  // use radius 120 (no deepscan yet) with origins chosen to reach exactly
  // the intended sites without touching an undiscovered unlock world —
  // except where a sweep legitimately discovers one late, in distance order:
  //   (770,295): Ember Vent only
  //   (866,624): Hollow Beacon only (VARKESH 185px out)
  //   (616,654): Derelict Ark only (IOLANTHE 145px out)
  //   (180,370): Iron Bloom, Frozen Choir II, then THALE (SLIPSTREAM)
  //   (579,511): IOLANTHE (DRILL II), then Silent Relay
  //   (400,250): Tide Pool, then VESSA (ORBITAL SKIM)
  // then NYX (DEEP SCANNER) and VARKESH (top entry) last. HALCYON stays
  // undiscovered. Counts unchanged: 9 worlds + 7 anomalies = 16/18.
  // Discovery times sit late in the mission (200–255s of 264s elapsed) so
  // the top log entry stays recent against the 01:36 FLARE CLOCK.
  discoverAt(state, 'keth', 20);
  discoverAt(state, 'brume', 50);
  discoverAt(state, 'sable', 80);
  discoverAt(state, 'auric', 110);
  surveySweep(state, 770, 295, 200);
  surveySweep(state, 866, 624, 210);
  surveySweep(state, 616, 654, 220);
  surveySweep(state, 180, 370, 230);
  surveySweep(state, 579, 511, 240);
  surveySweep(state, 400, 250, 245);
  // VARKESH is discovered LAST so it stays the gold-bordered top log entry.
  discoverAt(state, 'nyx', 250);
  discoverAt(state, 'varkesh', 255);
  const varkesh = worldById(state.sector, 'varkesh');
  state.banner = 'CORE SIGNAL LOCKED · 9/10 WORLDS';
  // Ship surfing the golden Slipstream lane (fix i): on the corridor curve at
  // t = 0.6 (181px off VARKESH, so the ship, scan ring and vault labels never
  // pile onto each other), velocity along the curve tangent.
  const c = state.sector.corridor;
  const t = 0.6;
  const mt = 1 - t;
  state.ship.x = mt * mt * c.from.x + 2 * mt * t * c.ctrl.x + t * t * c.to.x;
  state.ship.y = mt * mt * c.from.y + 2 * mt * t * c.ctrl.y + t * t * c.to.y;
  const tx = 2 * mt * (c.ctrl.x - c.from.x) + 2 * t * (c.to.x - c.ctrl.x);
  const ty = 2 * mt * (c.ctrl.y - c.from.y) + 2 * t * (c.to.y - c.ctrl.y);
  const tl = Math.hypot(tx, ty) || 1;
  state.ship.vx = (tx / tl) * 55;
  state.ship.vy = (ty / tl) * 55;
  state.ship.angle = Math.atan2(state.ship.vy, state.ship.vx);
  runFlight(state, [], 40);
  // Dual scan rings: ship ring + a second ring sweeping the vault itself.
  state.scanCooldown = 0;
  startScan(state);
  state.scan.r = 100;
  state.scan2 = { x: varkesh.x, y: varkesh.y, r: 58 };
  state.chartTarget = 'varkesh';
  state.preview = predictTrajectory(state, 90);
  setMissionClock(state, 96);
  // Rev 4 fuel-scarcity staging: 29 FUEL at the outer core — below the 30
  // threshold, so the HUD shows the LOW FUEL warning on this shot. The
  // breakthrough is bought with the last of the tank.
  state.ship.fuel = 29;
  // Local zoomed flight camera (fix g): 2x centred BETWEEN the ship and
  // VARKESH, so both heroes sit in-frame with clear space around each.
  state.camera = {
    cx: (state.ship.x + varkesh.x) / 2,
    cy: (state.ship.y + varkesh.y) / 2,
    zoom: 2.0,
  };
  state.lastDiscovery = 'varkesh';
}

export function stageShot(state, name) {
  if (name === 'cover-flight') stageCoverFlight(state);
  else if (name === 'sector-chart') stageSectorChart(state);
  else if (name === 'surface-rover') stageSurfaceRover(state);
  else if (name === 'outer-core') stageOuterCore(state);
  else throw new Error(`unknown shot: ${name}`);
  state.shot = name;
}
