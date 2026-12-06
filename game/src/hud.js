// HUD: identical instrument frame in every mode — top rail (FUEL / FLARE CLOCK /
// DATA / TECH pills), docked Discovery Log right rail, contextual hint bar.
// Dual-scale: numerals ≥26px, arcs 4–6px, so the frame reads at ~250px cell width.
import { formatClock } from './logbook.js';
import { PALETTE } from './config.js';

const TECH_DEFS = [
  ['skim', 'SKIM'],
  ['slipstream', 'SLIP'],
  ['drill2', 'DRILL II'],
  ['deepscan', 'DEEP'],
];

function drawTopRail(ctx, state) {
  ctx.fillStyle = 'rgba(9,14,26,0.96)';
  ctx.fillRect(0, 0, 1280, 64);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(0, 64, 1280, 2);

  // Title block.
  ctx.font = 'bold 24px monospace';
  ctx.fillStyle = PALETTE.brass;
  ctx.fillText('HELIOVANE', 16, 28);
  ctx.font = '11px monospace';
  ctx.fillStyle = 'rgba(200,210,230,0.85)';
  ctx.fillText('VANE-04 · ASTROLABE SURVEY', 16, 46);

  // FUEL: bar + big numeral.
  const fuel = state.ship.fuel;
  ctx.font = 'bold 12px monospace';
  ctx.fillStyle = '#dfe9ff';
  ctx.fillText('FUEL', 210, 22);
  ctx.fillStyle = '#1a2438';
  ctx.fillRect(210, 28, 200, 14);
  ctx.fillStyle = fuel > 30 ? PALETTE.brass : PALETTE.vermilion;
  ctx.fillRect(210, 28, Math.max(0, 200 * (fuel / 100)), 14);
  ctx.strokeStyle = 'rgba(200,210,230,0.5)';
  ctx.strokeRect(210, 28, 200, 14);
  ctx.font = 'bold 28px monospace';
  ctx.fillStyle = fuel > 30 ? '#ffffff' : PALETTE.vermilion;
  ctx.fillText(String(Math.round(fuel)), 420, 44);

  // Rev 4 low-fuel warning: under the bar, vermilion, pulsing on the
  // deterministic mission tick (blinks 1/s in live play; full-on in staged
  // shots whose tick % 60 < 30). Points the player at the recovery move.
  if (fuel < 30) {
    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = (state.tick % 60) < 30 ? PALETTE.vermilion : 'rgba(232,90,79,0.45)';
    ctx.fillText('⚠ LOW FUEL — SKIM A CRYO PLUME', 210, 58);
  }

  // FLARE CLOCK: mm:ss + arc.
  ctx.font = 'bold 12px monospace';
  ctx.fillStyle = '#dfe9ff';
  ctx.fillText('FLARE CLOCK', 500, 22);
  ctx.font = 'bold 28px monospace';
  ctx.fillStyle = state.flare < 60 ? PALETTE.vermilion : '#ffffff';
  ctx.fillText(formatClock(state.flare), 500, 44);
  const frac = state.flare / 360;
  ctx.strokeStyle = 'rgba(120,150,200,0.4)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(648, 30, 13, 0, 6.2832);
  ctx.stroke();
  ctx.strokeStyle = state.flare < 60 ? PALETTE.vermilion : PALETTE.brass;
  ctx.beginPath();
  ctx.arc(648, 30, 13, -1.5708, -1.5708 + frac * 6.2832);
  ctx.stroke();

  // DATA + worlds found.
  ctx.font = 'bold 12px monospace';
  ctx.fillStyle = '#dfe9ff';
  ctx.fillText('DATA', 690, 22);
  ctx.font = 'bold 28px monospace';
  ctx.fillStyle = PALETTE.teal;
  ctx.fillText(String(state.data), 690, 44);
  ctx.font = 'bold 13px monospace';
  ctx.fillStyle = '#dfe9ff';
  ctx.fillText(`${state.worldsFound}/10 WORLDS`, 790, 40);

  // TECH pills.
  let px = 930;
  ctx.font = 'bold 11px monospace';
  for (const [key, label] of TECH_DEFS) {
    const on = state.tech[key];
    const w = ctx.measureText(label).width + 16;
    ctx.fillStyle = on ? PALETTE.teal : '#1a2438';
    ctx.fillRect(px, 20, w, 24);
    ctx.strokeStyle = on ? PALETTE.teal : 'rgba(120,150,200,0.5)';
    ctx.strokeRect(px, 20, w, 24);
    ctx.fillStyle = on ? '#07131a' : 'rgba(200,210,230,0.7)';
    ctx.fillText(label, px + 8, 36);
    px += w + 8;
  }

  // Mode tag.
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = PALETTE.brass;
  ctx.fillText(state.mode.toUpperCase(), 1180, 56);
}

function drawLogRail(ctx, state) {
  ctx.fillStyle = 'rgba(9,14,26,0.94)';
  ctx.fillRect(1020, 72, 244, 640);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(1020, 72, 2, 640);
  ctx.font = 'bold 15px monospace';
  ctx.fillStyle = PALETTE.brass;
  ctx.fillText('DISCOVERY LOG', 1036, 96);
  ctx.strokeStyle = 'rgba(242,184,75,0.5)';
  ctx.beginPath();
  ctx.moveTo(1036, 104);
  ctx.lineTo(1248, 104);
  ctx.stroke();

  // Six entries (Rev 3 fix h): five slots let 4 consecutive +40 DATA
  // anomaly lines push every tech unlock out of view; six keeps the unlock
  // chain visible in the chart and outer-core shots. Layout still fits:
  // entries end at y=602, the SITES LOGGED footer sits at y=700.
  const entries = state.log.slice(0, 6);
  let y = 118;
  entries.forEach((entry, i) => {
    const h = 78;
    if (i === 0 && state.lastDiscovery) {
      ctx.fillStyle = 'rgba(242,184,75,0.14)';
      ctx.fillRect(1028, y - 14, 228, h);
      ctx.strokeStyle = 'rgba(242,184,75,0.6)';
      ctx.strokeRect(1028, y - 14, 228, h);
    }
    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = PALETTE.teal;
    ctx.fillText(`${entry.glyph}  ${entry.t}`, 1036, y + 2);
    ctx.font = '12px monospace';
    ctx.fillStyle = '#e8ecf5';
    wrapText(ctx, entry.text, 1036, y + 20, 212, 15);
    if (entry.effect) {
      ctx.font = 'bold 12px monospace';
      ctx.fillStyle = PALETTE.brass;
      ctx.fillText(entry.effect, 1036, y + 52);
    }
    y += h + 6;
  });
  if (entries.length === 0) {
    ctx.font = '12px monospace';
    ctx.fillStyle = 'rgba(200,210,230,0.7)';
    ctx.fillText('No discoveries yet —', 1036, 140);
    ctx.fillText('right-click to scan.', 1036, 158);
  }
  // Rail footer: sites logged — 10 world sites + 8 anomaly sites = 18.
  // Both counters are real staged state, never a hardcoded total.
  ctx.font = 'bold 12px monospace';
  ctx.fillStyle = '#dfe9ff';
  ctx.fillText(`${state.worldsFound + state.sitesFound}/18 SITES LOGGED`, 1036, 700);
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lh;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
}

function drawHintBar(ctx, state) {
  ctx.fillStyle = 'rgba(9,14,26,0.85)';
  ctx.fillRect(0, 700, 1012, 20);
  ctx.font = '11px monospace';
  ctx.fillStyle = 'rgba(200,210,230,0.85)';
  let hint = 'WASD / ARROWS thrust · MOUSE steer · RIGHT-CLICK scan · TAB chart · E land';
  if (state.mode === 'chart') hint = 'TAB / M back to flight · routes priced live · flare clock keeps running';
  if (state.mode === 'surface') hint = 'A / D drive rover · SPACE drill at a node · E lift off · watch PWR + O2';
  ctx.fillText(hint, 16, 714);
}

export function drawHud(ctx, state) {
  drawTopRail(ctx, state);
  drawLogRail(ctx, state);
  drawHintBar(ctx, state);
  if (state.banner) {
    ctx.font = 'bold 16px monospace';
    const w = ctx.measureText(state.banner).width + 32;
    ctx.fillStyle = 'rgba(7,11,20,0.94)';
    ctx.fillRect(510 - w / 2, 76, w, 30);
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 2;
    ctx.strokeRect(510 - w / 2, 76, w, 30);
    ctx.fillStyle = PALETTE.brass;
    ctx.textAlign = 'center';
    ctx.fillText(state.banner, 510, 96);
    ctx.textAlign = 'left';
  }
}
