// Astrolabe chart renderer: 3-ring overview with the route decision made visible —
// direct vermilion burn vs golden slipstream detour, both priced in FUEL and seconds.
import { CENTER, RINGS, BIOME_GLYPH, ringLabel } from './sector.js';
import { PALETTE } from './config.js';

export function drawChart(ctx, state) {
  const sector = state.sector;
  // Faint starfield behind the chart.
  for (const s of sector.stars) {
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r * 0.8, 0, 6.2832);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Radial spokes.
  ctx.strokeStyle = 'rgba(120,150,200,0.18)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * 6.2832;
    ctx.beginPath();
    ctx.moveTo(CENTER.x, CENTER.y);
    ctx.lineTo(CENTER.x + Math.cos(a) * RINGS[2], CENTER.y + Math.sin(a) * RINGS[2]);
    ctx.stroke();
  }
  // Rings.
  for (let i = 0; i < 3; i += 1) {
    ctx.strokeStyle = i === 2 ? 'rgba(242,184,75,0.6)' : 'rgba(120,150,200,0.4)';
    ctx.lineWidth = i === 2 ? 2 : 1.5;
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, RINGS[i], 0, 6.2832);
    ctx.stroke();
    ctx.fillStyle = 'rgba(160,180,220,0.8)';
    ctx.font = 'bold 11px monospace';
    if (i === 0) {
      // Inner-ring label tucks inside the ring's lower-left, clear of the slipstream arc.
      ctx.textAlign = 'right';
      ctx.fillText(ringLabel(i), CENTER.x - 6, CENTER.y + RINGS[i] - 22);
      ctx.textAlign = 'left';
    } else {
      ctx.fillText(ringLabel(i), CENTER.x + 6, CENTER.y - RINGS[i] + 14);
    }
  }

  const pv = state.preview || { directCost: 0, directEta: 0, slipCost: 0, slipEta: 0, target: null };
  const target = pv.target || sector.worlds[sector.worlds.length - 1];
  const ship = state.ship;

  // Rev 4 fog-of-war: the haze now starts inside the explored edge and
  // deepens to 0.55, and undiscovered worlds (except the route target) are
  // drawn dimmed — explored space reads as known, the outer dark as unknown.
  const exploredR = Math.max(140, ...sector.worlds.filter((w) => w.discovered).map((w) => RINGS[w.ring])) + 40;
  const fog = ctx.createRadialGradient(CENTER.x, CENTER.y, exploredR, CENTER.x, CENTER.y, RINGS[2] + 45);
  fog.addColorStop(0, 'rgba(7,11,20,0)');
  fog.addColorStop(1, 'rgba(7,11,20,0.55)');
  ctx.fillStyle = fog;
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, RINGS[2] + 45, 0, 6.2832);
  ctx.fill();

  // Slipstream detour (golden, via corridor control point) — only when unlocked.
  if (state.tech.slipstream) {
    const c = sector.corridor;
    // Rev 7: terminate the gold arc at the target's name-plate top (with
    // margin) instead of the planet centre — the arc approaches almost
    // vertically from the corridor control point, so the full-length arc
    // entered through the K/E of VARKESH's label on Shot 2. Scan the
    // quadratic from t=1 down for the largest t outside the expanded plate
    // and >= 18 world units from the target, then subdivide (de Casteljau).
    // The route tag still sits at the full curve's midpoint (t=0.5).
    const qPt = (t) => {
      const mt = 1 - t;
      return {
        x: mt * mt * ship.x + 2 * mt * t * c.ctrl.x + t * t * target.x,
        y: mt * mt * ship.y + 2 * mt * t * c.ctrl.y + t * t * target.y,
      };
    };
    ctx.font = 'bold 12px monospace';
    const nameText = `${target.discovered ? '✓ ' : ''}${target.name}`;
    const tw = ctx.measureText(nameText).width;
    let lx = target.x;
    for (const s of sector.sites) {
      if (Math.abs(s.x - lx) < tw / 2 + 14 && Math.abs(s.y - (target.y - 20)) < 13) {
        lx += s.x < lx ? 30 : -30;
        break;
      }
    }
    const plate = {
      x0: lx - tw / 2 - 5 - 4,
      y0: target.y - 20 - 12 - 4,
      x1: lx + tw / 2 + 5 + 4,
      y1: target.y - 20 - 12 + 17 + 4,
    };
    let tEnd = 1;
    for (let i = 1000; i >= 0; i -= 1) {
      const t = i / 1000;
      const p = qPt(t);
      const inPlate = p.x >= plate.x0 && p.x <= plate.x1 && p.y >= plate.y0 && p.y <= plate.y1;
      const d = Math.hypot(p.x - target.x, p.y - target.y);
      if (!inPlate && d >= 18) { tEnd = t; break; }
    }
    const c1x = ship.x + (c.ctrl.x - ship.x) * tEnd;
    const c1y = ship.y + (c.ctrl.y - ship.y) * tEnd;
    const e = qPt(tEnd);
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.quadraticCurveTo(c1x, c1y, e.x, e.y);
    ctx.stroke();
    ctx.setLineDash([]);
    const mx = (ship.x + 2 * c.ctrl.x + target.x) / 4;
    const my = (ship.y + 2 * c.ctrl.y + target.y) / 4;
    routeTag(ctx, mx, my - 12, `SLIPSTREAM  −${pv.slipCost} FUEL · ${pv.slipEta}s`, PALETTE.brass);
  }
  // Direct burn (vermilion straight line).
  ctx.strokeStyle = PALETTE.vermilion;
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 7]);
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const dx = (ship.x + target.x) / 2;
  const dy = (ship.y + target.y) / 2;
  routeTag(ctx, dx, dy + 22, `DIRECT  −${pv.directCost} FUEL · ${pv.directEta}s`, PALETTE.vermilion);

  // World nodes: big, labelled, discovery state visible. Undiscovered worlds
  // (except the route target) are dimmed — fog-of-war. Name + data lines sit
  // on dark plates so rings, route lines and diamonds never strike the glyphs;
  // a label steps sideways if an anomaly diamond sits inside its span.
  for (const w of sector.worlds) {
    // Rev 6: undiscovered worlds (except the route target) at 0.68 alpha with
    // a crisp dashed 1.5px uncharted ring — Rev 5's 0.5 alpha dropped four
    // of ten planets into near-invisible smudges at ~250px.
    const undiscovered = !w.discovered && w.id !== target.id;
    ctx.globalAlpha = w.discovered ? 1 : (w.id === target.id ? 0.85 : 0.68);
    ctx.fillStyle = w.discovered ? PALETTE.teal : w.color;
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.id === target.id ? 12 : 8, 0, 6.2832);
    ctx.fill();
    ctx.strokeStyle = w.id === target.id ? PALETTE.brass : 'rgba(230,235,245,0.6)';
    ctx.lineWidth = w.id === target.id ? 3 : 1.5;
    if (undiscovered) ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.id === target.id ? 16 : 11, 0, 6.2832);
    ctx.stroke();
    ctx.setLineDash([]);
    chartLabel(ctx, state, `${w.discovered ? '✓ ' : ''}${w.name}`, w.x, w.y - 20, 'bold 12px monospace', w.discovered ? PALETTE.teal : '#e8ecf5');
    chartLabel(ctx, state, `${BIOME_GLYPH[w.biome]} ${w.data} DATA`, w.x, w.y + 24, '11px monospace', 'rgba(200,210,230,0.85)');
  }
  ctx.globalAlpha = 1;
  // Ship marker on the chart.
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  ctx.fillStyle = '#f4ead2';
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, -7);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-10, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = PALETTE.brass;
  ctx.fillText('VANE-04', ship.x + 18, ship.y + 4);
  // No bottom-left legend box (Rev 1 regression): it overlapped the outer ring
  // and duplicated the footer hint bar. The route tags + hint bar carry it.
}

function chartLabel(ctx, state, text, x, y, font, color) {
  ctx.font = font;
  const w = ctx.measureText(text).width;
  let lx = x;
  for (const s of state.sector.sites) {
    if (Math.abs(s.x - lx) < w / 2 + 14 && Math.abs(s.y - y) < 13) {
      lx += s.x < lx ? 30 : -30;
      break;
    }
  }
  ctx.fillStyle = 'rgba(7,11,20,0.82)';
  ctx.fillRect(lx - w / 2 - 5, y - 12, w + 10, 17);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.fillText(text, lx, y);
  ctx.textAlign = 'left';
}

function routeTag(ctx, x, y, text, color) {
  ctx.font = 'bold 14px monospace';
  const w = ctx.measureText(text).width + 18;
  ctx.fillStyle = 'rgba(7,11,20,0.92)';
  ctx.fillRect(x - w / 2, y - 16, w, 26);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.strokeRect(x - w / 2, y - 16, w, 26);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y + 2);
  ctx.textAlign = 'left';
}
