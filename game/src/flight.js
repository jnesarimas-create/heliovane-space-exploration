// Flight model: inertial thrust, gravity assist from the two massive bodies,
// drift ribbon trail, and the live trajectory preview with fuel burn + cycle ETA.
// Balance comes from state.balance (injected by main.js) — no config import,
// so config.js stays after the domain modules in the dossier outline.
import { CENTER, nearestWorld } from './sector.js';

const GRAVITY_BODIES = [
  { id: 'auric', g: 15000, cap: 70 },
  { id: 'varkesh', g: 7000, cap: 45 },
];

export function gravityAt(state, x, y) {
  let ax = 0;
  let ay = 0;
  for (const body of GRAVITY_BODIES) {
    const w = state.sector.worlds.find((v) => v.id === body.id);
    if (!w) continue;
    const dx = w.x - x;
    const dy = w.y - y;
    const d2 = dx * dx + dy * dy;
    const d = Math.sqrt(d2) || 1;
    const a = Math.min(body.cap, body.g / Math.max(d2, 900));
    ax += (a * dx) / d;
    ay += (a * dy) / d;
  }
  return { ax, ay };
}

export function stepFlight(state, input, dt) {
  const ship = state.ship;
  const BALANCE = state.balance;
  let tx = 0;
  let ty = 0;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) ty -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) ty += 1;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) tx -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) tx += 1;
  if (input.mouse.down) {
    const dx = input.mouse.x - ship.x;
    const dy = input.mouse.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d > 12) { tx = dx / d; ty = dy / d; }
  }
  const mag = Math.hypot(tx, ty);
  ship.thrusting = false;
  if (mag > 0.01 && ship.fuel > 0) {
    const nx = tx / (mag || 1);
    const ny = ty / (mag || 1);
    const thrust = BALANCE.thrust * (state.tech.slipstream && state.inCorridor ? 1.25 : 1);
    ship.vx += nx * thrust * dt;
    ship.vy += ny * thrust * dt;
    ship.angle = Math.atan2(ny, nx);
    ship.fuel = Math.max(0, ship.fuel - BALANCE.thrustBurn * dt);
    ship.thrusting = true;
  }
  const g = gravityAt(state, ship.x, ship.y);
  ship.vx += g.ax * dt;
  ship.vy += g.ay * dt;
  const drag = Math.pow(BALANCE.drag, dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > BALANCE.maxSpeed) {
    ship.vx = (ship.vx / speed) * BALANCE.maxSpeed;
    ship.vy = (ship.vy / speed) * BALANCE.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Soft sector bounds: the astrolabe edge pushes the ship back in.
  const dx = ship.x - CENTER.x;
  const dy = ship.y - CENTER.y;
  const dc = Math.hypot(dx, dy);
  if (dc > 400) {
    ship.x = CENTER.x + (dx / dc) * 400;
    ship.y = CENTER.y + (dy / dc) * 400;
    ship.vx *= -0.25;
    ship.vy *= -0.25;
  }
  if (ship.y < 78) { ship.y = 78; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > 706) { ship.y = 706; ship.vy = -Math.abs(ship.vy) * 0.4; }
  if (ship.x < 14) { ship.x = 14; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > 1006) { ship.x = 1006; ship.vx = -Math.abs(ship.vx) * 0.4; }

  // Drift ribbon trail (last 42 positions, deterministic from motion).
  state.trail.push({ x: ship.x, y: ship.y });
  if (state.trail.length > 42) state.trail.shift();

  // Slipstream corridor proximity (golden arc between Thale and Varkesh).
  const c = state.sector.corridor;
  state.inCorridor = pointToQuadBezier(
    { x: ship.x, y: ship.y }, c.from, c.ctrl, c.to,
  ) < 26;

  state.preview = predictTrajectory(state, 90);
  const near = nearestWorld(state.sector, ship.x, ship.y);
  state.nearWorld = near.dist < near.world.r + 30 && Math.hypot(ship.vx, ship.vy) < 90
    ? near.world
    : null;
}

function pointToQuadBezier(p, a, c, b) {
  let best = Infinity;
  for (let i = 0; i <= 24; i += 1) {
    const t = i / 24;
    const x = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * c.x + t * t * b.x;
    const y = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * c.y + t * t * b.y;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < best) best = d;
  }
  return best;
}

// Forward-simulate current velocity + gravity only: the live trajectory preview.
// Returns screen points plus the fuel burn and cycle ETA to the chart target.
export function predictTrajectory(state, steps) {
  const ship = state.ship;
  const BALANCE = state.balance;
  let x = ship.x;
  let y = ship.y;
  let vx = ship.vx;
  let vy = ship.vy;
  const points = [];
  const dt = 1 / 60;
  for (let i = 0; i < steps; i += 1) {
    const g = gravityAt(state, x, y);
    vx += g.ax * dt;
    vy += g.ay * dt;
    const drag = Math.pow(BALANCE.drag, dt);
    vx *= drag;
    vy *= drag;
    x += vx * dt;
    y += vy * dt;
    if (i % 3 === 0) points.push({ x, y });
  }
  const target = state.sector.worlds.find((w) => w.id === state.chartTarget)
    || state.sector.worlds[state.sector.worlds.length - 1];
  const dist = Math.hypot(target.x - ship.x, target.y - ship.y);
  const directCost = Math.round(dist * 0.09);
  const directEta = Math.max(1, Math.round(dist / 26));
  return {
    points,
    directCost,
    directEta,
    slipCost: Math.round(directCost * 0.4),
    slipEta: Math.round(directEta * 1.44),
    target,
  };
}
