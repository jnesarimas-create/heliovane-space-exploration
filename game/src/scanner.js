// Scanner: right-click / Space expanding ring. Reaching a world or anomaly site
// discovers it, banks its DATA, and applies its tech unlock exactly once.
// Balance comes from state.balance (injected by main.js) — no config import.
import { BIOME_GLYPH } from './sector.js';
import { addLog } from './logbook.js';

export function scanRadius(state) {
  return state.balance.scanBase * (state.tech.deepscan ? 1.55 : 1);
}

export function startScan(state) {
  if (state.scan || state.scanCooldown > 0) return false;
  if (state.ship.fuel < state.balance.scanCost) {
    addLog(state, '!', 'SCAN DENIED — fuel below scan cost', `${state.balance.scanCost} FUEL`);
    return false;
  }
  state.ship.fuel -= state.balance.scanCost;
  state.scan = { x: state.ship.x, y: state.ship.y, r: 8, speed: 300 };
  state.scanFired = true;
  return true;
}

export function stepScan(state, dt) {
  const scan = state.scan;
  if (!scan) return;
  scan.r += scan.speed * dt;
  const maxR = scanRadius(state);
  for (const w of state.sector.worlds) {
    if (w.discovered) continue;
    if (Math.hypot(w.x - scan.x, w.y - scan.y) <= scan.r + w.r * 0.5) discoverWorld(state, w);
  }
  for (const s of state.sector.sites) {
    if (s.discovered) continue;
    if (Math.hypot(s.x - scan.x, s.y - scan.y) <= scan.r) discoverSite(state, s);
  }
  if (scan.r >= maxR) {
    state.scan = null;
    state.scanCooldown = 1.5;
  }
}

function applyTech(state, effect) {
  const BALANCE = state.balance;
  if (effect === 'skim' && !state.tech.skim) {
    state.tech.skim = true;
    state.ship.fuel = Math.min(BALANCE.maxFuel, state.ship.fuel + BALANCE.skimFuel);
    return `ORBITAL SKIM REFUEL +${BALANCE.skimFuel} FUEL`;
  }
  if (effect === 'slipstream' && !state.tech.slipstream) {
    state.tech.slipstream = true;
    return 'SLIPSTREAM CORRIDOR -60% FUEL';
  }
  if (effect === 'drill2' && !state.tech.drill2) {
    state.tech.drill2 = true;
    return 'CORE DRILL MK.II — VAULT OPEN';
  }
  if (effect === 'deepscan' && !state.tech.deepscan) {
    state.tech.deepscan = true;
    return 'DEEP SCANNER +55% RADIUS';
  }
  return null;
}

export function discoverWorld(state, world) {
  if (world.discovered) return;
  world.discovered = true;
  state.worldsFound += 1;
  state.data += world.data;
  const effect = applyTech(state, world.site.effect);
  const glyph = BIOME_GLYPH[world.biome] || '◈';
  addLog(
    state,
    glyph,
    `${world.name} — ${world.site.name} · ${world.biome.toUpperCase()}`,
    effect || `+${world.data} DATA`,
  );
  state.lastDiscovery = world.id;
  state.discoveryFlash = 1.0;
  if (state.worldsFound === 10) {
    state.banner = 'CORE CHARTED · 10/10 WORLDS';
    addLog(state, '✦', 'CORE CHARTED — the astrolabe is complete', 'ALL WORLDS FOUND');
  }
}

export function discoverSite(state, site) {
  if (site.discovered) return;
  site.discovered = true;
  state.sitesFound += 1;
  state.data += site.data;
  addLog(state, '◇', `${site.name} — anomaly logged`, `+${site.data} DATA`);
  state.lastDiscovery = site.id;
}
