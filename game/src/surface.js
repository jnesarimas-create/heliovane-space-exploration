// Surface mode: 2.5D curved-horizon branching ridge diorama for rover Gimble-2.
// Fork: Shallow Shelf (safe, -8 PWR) vs Deep Fissure Vault (high yield, -20 PWR,
// needs Core Drill Mk.II). Rover Power + O2 are the surface budgets.
// Balance comes from state.balance (injected by main.js) — no config import.
import { addLog } from './logbook.js';

export const SHELF_NODE = { x: -185, label: 'SHALLOW SHELF', cost: 8, yield: 60 };
export const VAULT_NODE = { x: 185, label: 'DEEP FISSURE VAULT', cost: 20, yield: 160 };

export function ridgeY(x) {
  // Deterministic curved horizon: gentle swell plus a fork dip past the centre.
  return 556 - 26 * Math.cos(x / 170) - (x > 30 ? 14 * Math.sin((x - 30) / 120) : 0);
}

export function enterSurface(state) {
  const world = state.nearWorld;
  if (!world || state.mode !== 'flight') return false;
  state.mode = 'surface';
  state.surface = {
    world,
    roverX: -30,
    roverVX: 0,
    power: state.balance.roverPower,
    o2: state.balance.roverO2,
    drillT: 0,
    drilling: null,
    drilled: { shelf: false, vault: false },
    dust: [],
  };
  addLog(state, '▼', `LANDED — ${world.name} surface · Gimble-2 deployed`, `${world.biome.toUpperCase()} RIDGE`);
  return true;
}

export function liftOff(state) {
  const s = state.surface;
  if (!s) return false;
  state.ship.x = s.world.x;
  state.ship.y = s.world.y - s.world.r - 46;
  state.ship.vx = 0;
  state.ship.vy = -40;
  state.ship.fuel = Math.max(0, state.ship.fuel - 3);
  state.mode = 'flight';
  state.surface = null;
  addLog(state, '▲', `LIFT-OFF from ${s.world.name} — back to survey`, '-3 FUEL');
  return true;
}

export function stepSurface(state, input, dt) {
  const s = state.surface;
  if (!s) return;
  let ax = 0;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) ax -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) ax += 1;
  s.roverVX += ax * 260 * dt;
  s.roverVX *= Math.pow(0.35, dt);
  if (Math.abs(s.roverVX) > 150) s.roverVX = Math.sign(s.roverVX) * 150;
  s.roverX += s.roverVX * dt;
  if (s.roverX < -270) { s.roverX = -270; s.roverVX = 0; }
  if (s.roverX > 270) { s.roverX = 270; s.roverVX = 0; }
  if (Math.abs(s.roverVX) > 8) s.power = Math.max(0, s.power - 0.35 * dt);
  s.o2 = Math.max(0, s.o2 - 0.22 * dt);

  // Drill at the nearest node while Space is held.
  const nearShelf = Math.abs(s.roverX - SHELF_NODE.x) < 34;
  const nearVault = Math.abs(s.roverX - VAULT_NODE.x) < 34;
  let node = null;
  if (nearShelf) node = 'shelf';
  else if (nearVault) node = 'vault';
  s.drilling = null;
  if (node && (input.keys.has('Space'))) {
    if (node === 'vault' && !state.tech.drill2) {
      s.drillDenied = true;
    } else if ((node === 'shelf' && !s.drilled.shelf) || (node === 'vault' && !s.drilled.vault)) {
      s.drilling = node;
      s.drillT += dt / 2.6;
      if (s.drillT >= 1) {
        s.drillT = 0;
        completeDrill(state, node);
      }
    }
  } else {
    s.drillT = Math.max(0, s.drillT - dt * 0.5);
    s.drillDenied = false;
  }

  // Deterministic dust: positions derive from tick only.
  if (state.tick % 5 === 0 && Math.abs(s.roverVX) > 20) {
    s.dust.push({ x: s.roverX - Math.sign(s.roverVX) * 18, y: ridgeY(s.roverX) - 4, t: 0 });
  }
  for (const d of s.dust) d.t += dt;
  s.dust = s.dust.filter((d) => d.t < 0.9);

  if (s.power <= 0) addLog(state, '!', 'ROVER POWER DEPLETED — lift off to recharge', 'PWR 0');
  if (s.o2 <= 0) addLog(state, '!', 'O2 CRITICAL — lift off now', 'O2 0');
}

function completeDrill(state, node) {
  const s = state.surface;
  const def = node === 'shelf' ? SHELF_NODE : VAULT_NODE;
  s.drilled[node] = true;
  const mult = state.tech.drill2 ? 2 : 1;
  const gain = def.yield * mult;
  s.power = Math.max(0, s.power - def.cost);
  state.data += gain;
  addLog(
    state,
    '⬢',
    `${def.label} drilled — ${s.world.name} core sample`,
    `+${gain} DATA · -${def.cost} PWR${mult > 1 ? ' · MK.II ×2' : ''}`,
  );
}
