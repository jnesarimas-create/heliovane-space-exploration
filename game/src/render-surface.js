// Surface renderer: 2.5D curved-horizon branching ridge diorama. Parent giant in the
// sky, lander at the left, rover Gimble-2 mid-ridge at the Shallow Shelf / Deep
// Fissure Vault fork, drill progress and diegetic fork signs — no modal, ever.
//
// Rev 2: layered rock strata + glowing crystal veins + silhouette boulders on the
// ridge, a detailed brass descent lander, a larger articulated 6-wheel rover with
// an ACTIVE luminous vertical core-drill beam + rising sparks at the vault, the
// two branch tracks visually separated (shelf rides high, vault descends low),
// and PWR + O2 gauges on the surface console strip.
import { ridgeY, SHELF_NODE, VAULT_NODE } from './surface.js';
import { PALETTE } from './config.js';
import { mulberry32 } from './sector.js';

const PLAY_CX = 510;

function drawSky(ctx, state) {
  const sky = ctx.createLinearGradient(0, 72, 0, 560);
  sky.addColorStop(0, '#0a0f24');
  sky.addColorStop(0.55, '#1c2340');
  sky.addColorStop(0.85, '#4a2c33');
  sky.addColorStop(1, '#7a3b2e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 72, 1012, 500);
  // Stars.
  for (const s of state.sector.stars) {
    if (s.y > 520) continue;
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(state.tick * 0.03 + s.phase);
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, 6.2832);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Parent giant (Auric) hanging in the sky with its ring.
  const gx = 790;
  const gy = 190;
  const gr = 92;
  const g = ctx.createRadialGradient(gx - 30, gy - 34, 10, gx, gy, gr);
  g.addColorStop(0, '#f2c96b');
  g.addColorStop(0.6, '#c98a2e');
  g.addColorStop(1, '#5e3a12');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(gx, gy, gr, 0, 6.2832);
  ctx.fill();
  ctx.strokeStyle = 'rgba(242,184,75,0.8)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(gx, gy, gr * 1.55, gr * 0.34, -0.28, 0, 6.2832);
  ctx.stroke();
  ctx.font = 'bold 12px monospace';
  ctx.fillStyle = 'rgba(230,235,245,0.85)';
  ctx.fillText('AURIC — PARENT GIANT', gx - 78, gy + gr + 22);
}

function drawRidge(ctx, state) {
  // Rev 6: faint warm amber atmospheric limb glow behind the distant ridges
  // — the surface sky-to-ground silhouette reads with instant atmospheric
  // separation at 250px. Radial falloff so it never bands; drawn first so
  // every ridge silhouettes over it, and far enough from the parent giant
  // (790,190) that the giant stays clean.
  const haze = ctx.createRadialGradient(510, 455, 20, 510, 455, 400);
  haze.addColorStop(0, 'rgba(242,164,60,0.22)');
  haze.addColorStop(0.55, 'rgba(242,164,60,0.08)');
  haze.addColorStop(1, 'rgba(242,164,60,0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 72, 1012, 500);
  // Rev 5: two distant layered horizon ridge silhouettes — depth as
  // BACKGROUND layers in the sky band, never foreground clutter. Each sits
  // higher and paler than the last; the far ridge and the near ridge draw
  // over them, and the fork signs sit over all of it.
  const distant = [
    { base: 430, amp: 12, c1: 210, c2: 97, tone: 'rgba(46,34,64,0.5)' },
    { base: 465, amp: 14, c1: 150, c2: 71, tone: 'rgba(34,24,48,0.65)' },
  ];
  for (const d of distant) {
    ctx.fillStyle = d.tone;
    ctx.beginPath();
    ctx.moveTo(0, 712);
    for (let x = 0; x <= 1012; x += 16) {
      ctx.lineTo(x, d.base - d.amp * Math.cos(x / d.c1) - 7 * Math.sin(x / d.c2));
    }
    ctx.lineTo(1012, 712);
    ctx.closePath();
    ctx.fill();
  }
  // Far ridge silhouette.
  ctx.fillStyle = '#241a2e';
  ctx.beginPath();
  ctx.moveTo(0, 560);
  for (let x = 0; x <= 1012; x += 16) {
    ctx.lineTo(x, 500 - 18 * Math.cos(x / 130) - 8 * Math.sin(x / 61));
  }
  ctx.lineTo(1012, 712);
  ctx.lineTo(0, 712);
  ctx.closePath();
  ctx.fill();
  // Near ridge the rover drives on.
  const ground = ctx.createLinearGradient(0, 480, 0, 712);
  ground.addColorStop(0, '#4a3226');
  ground.addColorStop(1, '#1c1210');
  ctx.fillStyle = ground;
  ctx.beginPath();
  ctx.moveTo(0, ridgeY(-510) + 120);
  for (let x = -510; x <= 510; x += 12) {
    ctx.lineTo(PLAY_CX + x, ridgeY(x));
  }
  ctx.lineTo(1012, 712);
  ctx.lineTo(0, 712);
  ctx.closePath();
  ctx.fill();
  // Layered curved rock strata following the ridge swell.
  const strataTones = ['rgba(58,38,32,0.85)', 'rgba(44,26,22,0.85)', 'rgba(36,18,16,0.9)'];
  for (let b = 0; b < 3; b += 1) {
    const off = 30 + b * 28;
    ctx.fillStyle = strataTones[b];
    ctx.beginPath();
    ctx.moveTo(PLAY_CX - 510, ridgeY(-510) + off);
    for (let x = -510; x <= 510; x += 12) {
      ctx.lineTo(PLAY_CX + x, ridgeY(x) + off);
    }
    for (let x = 510; x >= -510; x -= 12) {
      ctx.lineTo(PLAY_CX + x, ridgeY(x) + off + 14);
    }
    ctx.closePath();
    ctx.fill();
  }
  // Glowing subsurface crystal veins in the ridge face.
  const rng = mulberry32(99);
  for (let v = 0; v < 4; v += 1) {
    const vx = -380 + v * 230 + (rng() - 0.5) * 60;
    let x = vx;
    let y = ridgeY(vx) + 10;
    const pts = [[x, y]];
    for (let s = 0; s < 4; s += 1) {
      x += (rng() - 0.5) * 36;
      y += 12 + rng() * 10;
      pts.push([x, y]);
    }
    for (const [w, col] of [[5, 'rgba(63,224,197,0.18)'], [2, 'rgba(63,224,197,0.85)'], [0.8, 'rgba(220,255,245,0.95)']]) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(PLAY_CX + pts[0][0], pts[0][1]);
      for (const p of pts.slice(1)) ctx.lineTo(PLAY_CX + p[0], p[1]);
      ctx.stroke();
    }
  }
  // Silhouette boulders on the ridge.
  const boulderX = [-430, -300, -95, 70, 310, 430];
  for (let i = 0; i < boulderX.length; i += 1) {
    const bx = boulderX[i];
    const by = ridgeY(bx);
    const bw = 12 + (i * 7) % 16;
    const bh = 12 + (i * 5) % 14;
    ctx.fillStyle = '#120c0a';
    ctx.beginPath();
    ctx.moveTo(PLAY_CX + bx - bw, by);
    ctx.lineTo(PLAY_CX + bx - bw * 0.4, by - bh);
    ctx.lineTo(PLAY_CX + bx + bw * 0.5, by - bh * 0.8);
    ctx.lineTo(PLAY_CX + bx + bw, by);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(242,184,75,0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(PLAY_CX + bx - bw * 0.4, by - bh);
    ctx.lineTo(PLAY_CX + bx + bw * 0.5, by - bh * 0.8);
    ctx.stroke();
  }
  // Fork: the ridge visibly splits past the centre — the shelf branch rides
  // HIGH (teal, upper track) and the vault branch descends LOW (red, lower
  // track), so the two routes read as separate ground at a glance.
  ctx.strokeStyle = 'rgba(63,224,197,0.6)';
  ctx.lineWidth = 3;
  ctx.setLineDash([9, 7]);
  ctx.beginPath();
  ctx.moveTo(PLAY_CX + 40, ridgeY(40));
  ctx.quadraticCurveTo(PLAY_CX - 60, ridgeY(-60) - 14, PLAY_CX - 200, ridgeY(-200) + 6);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(232,90,79,0.75)';
  ctx.beginPath();
  ctx.moveTo(PLAY_CX + 40, ridgeY(40));
  ctx.quadraticCurveTo(PLAY_CX + 120, ridgeY(120) + 40, PLAY_CX + 210, ridgeY(210) + 52);
  ctx.stroke();
  ctx.setLineDash([]);
  // Hazard chevrons on the vault branch.
  ctx.fillStyle = 'rgba(232,90,79,0.85)';
  for (let i = 0; i < 4; i += 1) {
    const x = PLAY_CX + 130 + i * 26;
    const y = ridgeY(130 + i * 26) + 30 + i * 5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 10, y + 8);
    ctx.lineTo(x, y + 16);
    ctx.lineTo(x + 5, y + 8);
    ctx.closePath();
    ctx.fill();
  }
  // Rev 4: matching teal chevrons on the shelf branch (pointing up-track,
  // toward the safe fork) so both branches read as driven routes at a glance.
  ctx.fillStyle = 'rgba(63,224,197,0.85)';
  for (let i = 0; i < 4; i += 1) {
    const x = PLAY_CX - 60 - i * 26;
    const y = ridgeY(-60 - i * 26) + 2;
    ctx.beginPath();
    ctx.moveTo(x + 10, y);
    ctx.lineTo(x, y + 8);
    ctx.lineTo(x + 10, y + 16);
    ctx.lineTo(x + 5, y + 8);
    ctx.closePath();
    ctx.fill();
  }
}

function forkSign(ctx, x, y, node, locked, done) {
  const label = `${node.label}  −${node.cost} PWR  +${node.yield} DATA`;
  ctx.font = 'bold 14px monospace';
  const w = ctx.measureText(label).width + 18;
  ctx.fillStyle = 'rgba(7,11,20,0.92)';
  // Rev 5: plate floats 12px higher (y-92..y-66) so the +25% rover's mast
  // and drill ring clear its bottom edge; the VAULT LOCKED denial text
  // moves up the same 12px to keep its 12px clearance above the plate.
  ctx.fillRect(x - w / 2, y - 92, w, 26);
  ctx.strokeStyle = done ? PALETTE.teal : locked ? PALETTE.vermilion : PALETTE.brass;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x - w / 2, y - 92, w, 26);
  ctx.fillStyle = done ? PALETTE.teal : locked ? PALETTE.vermilion : PALETTE.brass;
  ctx.textAlign = 'center';
  ctx.fillText(done ? `✓ ${label}` : locked ? `🔒 ${label} · NEEDS DRILL MK.II` : label, x, y - 74);
  ctx.textAlign = 'left';
  // Node marker: diamond + ring.
  ctx.save();
  ctx.translate(x, y - 8);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = done ? PALETTE.teal : PALETTE.brass;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-8, -8, 16, 16);
  ctx.restore();
  ctx.strokeStyle = 'rgba(242,184,75,0.5)';
  ctx.beginPath();
  ctx.arc(x, y - 8, 16, 0, 6.2832);
  ctx.stroke();
}

function drawLander(ctx, state) {
  const x = 150;
  const y = ridgeY(-360) - 6;
  // Rev 5: +25% — the whole lander scales about its base point, so the feet
  // stay on the ridge line. All coordinates below are relative to (x, y).
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.25, 1.25);
  ctx.fillStyle = '#8a94a8';
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  // Double-strut tripod legs.
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 34, 0);
    ctx.lineTo(side * 12, -44);
    ctx.moveTo(side * 28, 0);
    ctx.lineTo(side * 8, -44);
    ctx.stroke();
  }
  // Thruster bell under the capsule.
  ctx.fillStyle = '#3a3f4a';
  ctx.beginPath();
  ctx.moveTo(-12, -44);
  ctx.lineTo(12, -44);
  ctx.lineTo(18, -24);
  ctx.lineTo(-18, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(242,184,75,0.85)';
  ctx.beginPath();
  ctx.moveTo(-18, -24);
  ctx.lineTo(18, -24);
  ctx.lineTo(14, -18);
  ctx.lineTo(-14, -18);
  ctx.closePath();
  ctx.fill();
  // Capsule with panel lines and brass trim.
  ctx.fillStyle = '#9aa4b8';
  ctx.beginPath();
  ctx.moveTo(-28, -44);
  ctx.lineTo(28, -44);
  ctx.lineTo(18, -78);
  ctx.lineTo(-18, -78);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(11,18,32,0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-25, -56);
  ctx.lineTo(25, -56);
  ctx.moveTo(-21, -68);
  ctx.lineTo(21, -68);
  ctx.stroke();
  // Viewport.
  ctx.fillStyle = PALETTE.teal;
  ctx.beginPath();
  ctx.arc(0, -62, 6, 0, 6.2832);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -62, 6, 0, 6.2832);
  ctx.stroke();
  // Dish antenna + blinking beacon on the capsule roof.
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-8, -78);
  ctx.lineTo(-14, -94);
  ctx.stroke();
  ctx.fillStyle = '#c9c2ae';
  ctx.beginPath();
  ctx.ellipse(-16, -96, 9, 4, -0.5, 0, 6.2832);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = state.tick % 60 < 30 ? PALETTE.vermilion : '#7a1f1a';
  ctx.beginPath();
  ctx.arc(12, -82, 4, 0, 6.2832);
  ctx.fill();
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = '#dfe9ff';
  ctx.fillText('LANDER', -24, 16);
  ctx.restore();
}

function drawRover(ctx, state) {
  const s = state.surface;
  const x = PLAY_CX + s.roverX;
  const y = ridgeY(s.roverX);
  // Dust puffs.
  for (const d of s.dust) {
    ctx.globalAlpha = Math.max(0, 0.5 - d.t * 0.5);
    ctx.fillStyle = '#c9a582';
    ctx.beginPath();
    ctx.arc(PLAY_CX + d.x, d.y - d.t * 14, 3 + d.t * 7, 0, 6.2832);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Rev 4: tread ruts from the lander to the rover — the driven path reads
  // as a journey across the ridge at thumbnail scale.
  ctx.strokeStyle = 'rgba(12,8,6,0.7)';
  ctx.lineWidth = 5;
  ctx.setLineDash([6, 10]);
  ctx.beginPath();
  for (let rx = -360; rx <= s.roverX; rx += 12) {
    const ry = ridgeY(rx) + 2;
    if (rx === -360) ctx.moveTo(PLAY_CX + rx, ry);
    else ctx.lineTo(PLAY_CX + rx, ry);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  const drilling = s.drilling !== null;
  // ACTIVE luminous vertical core-drill beam + rising sparks at the drill point.
  // Rev 5: beam sits at the scaled drill-bit tip (local (38,-6) x 1.5625).
  if (drilling) {
    const bx = x + 59;
    const by = y - 11;
    // Rev 4: ground-glow pool where the beam meets the ridge — the drill
    // strike reads as a hot spot even at thumbnail scale.
    const glow = ctx.createRadialGradient(bx, y + 24, 0, bx, y + 24, 34);
    glow.addColorStop(0, 'rgba(63,224,197,0.5)');
    glow.addColorStop(1, 'rgba(63,224,197,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(bx, y + 24, 34, 10, 0, 0, 6.2832);
    ctx.fill();
    ctx.strokeStyle = 'rgba(63,224,197,0.4)';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx, y + 26);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(190,255,242,0.95)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx, y + 26);
    ctx.stroke();
    ctx.fillStyle = 'rgba(63,224,197,0.4)';
    ctx.beginPath();
    ctx.ellipse(bx, y + 24, 18, 6, 0, 0, 6.2832);
    ctx.fill();
    // Rising spark/dust particles, deterministic from tick.
    for (let i = 0; i < 8; i += 1) {
      const px = bx + ((i * 37) % 29) - 14;
      const rise = (state.tick * 0.9 + i * 17) % 46;
      const py = y + 20 - rise;
      ctx.globalAlpha = Math.max(0, 0.9 - rise / 52);
      ctx.fillStyle = i % 2 === 0 ? '#ffe9a8' : '#3fe0c5';
      ctx.beginPath();
      ctx.arc(px, py, 2.5, 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.save();
  ctx.translate(x, y - 2);
  // Rev 5: rover +25% (1.25 -> 1.5625) so Gimble-2 reads at 250px; the -2
  // keeps the wheel bottoms on the ridge line after the scale.
  ctx.scale(1.5625, 1.5625);
  // Six wheels with hub spokes.
  ctx.fillStyle = '#14100c';
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 1.5;
  for (const wx of [-32.5, -19.5, -6.5, 6.5, 19.5, 32.5]) {
    ctx.beginPath();
    ctx.arc(wx, -4, 8, 0, 6.2832);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx - 8, -4);
    ctx.lineTo(wx + 8, -4);
    ctx.moveTo(wx, -12);
    ctx.lineTo(wx, 4);
    ctx.stroke();
  }
  // Chassis.
  ctx.fillStyle = '#e8e2d0';
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-34, -10);
  ctx.lineTo(34, -10);
  ctx.lineTo(27, -30);
  ctx.lineTo(-27, -30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Chassis panel line + sample bay.
  ctx.strokeStyle = 'rgba(11,18,32,0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-30, -20);
  ctx.lineTo(30, -20);
  ctx.stroke();
  ctx.fillStyle = 'rgba(63,224,197,0.35)';
  ctx.fillRect(-14, -28, 16, 7);
  // Articulated drill arm + spinning bit.
  ctx.strokeStyle = '#c9c2ae';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(22, -28);
  ctx.lineTo(38, drilling ? -8 : -14);
  ctx.stroke();
  ctx.save();
  ctx.translate(38, drilling ? -6 : -12);
  ctx.rotate(drilling ? state.tick * 0.5 : 0.3);
  ctx.strokeStyle = PALETTE.teal;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-7, -7);
  ctx.lineTo(7, 7);
  ctx.moveTo(7, -7);
  ctx.lineTo(-7, 7);
  ctx.stroke();
  ctx.restore();
  ctx.restore();
  // Mast + beacon (Rev 5: anchored to the taller 1.5625 chassis top, kept
  // short so it clears the fork-sign plate raised in forkSign).
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 47);
  ctx.lineTo(x - 10, y - 54);
  ctx.stroke();
  ctx.fillStyle = state.tick % 60 < 30 ? PALETTE.vermilion : '#7a1f1a';
  ctx.beginPath();
  ctx.arc(x - 10, y - 54, 4, 0, 6.2832);
  ctx.fill();
  // Drill progress ring beside the rover (clear of the fork sign above it).
  // Rev 5: moved out to the scaled drill-arm tip, radius 20.
  if (s.drilling) {
    ctx.strokeStyle = 'rgba(63,224,197,0.4)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x + 65, y - 37, 20, 0, 6.2832);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.teal;
    ctx.beginPath();
    ctx.arc(x + 65, y - 37, 20, -1.5708, -1.5708 + s.drillT * 6.2832);
    ctx.stroke();
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = PALETTE.teal;
    ctx.textAlign = 'left';
    // Label sits right of the progress ring, clear of the vault sign above it.
    ctx.fillText('DRILLING…', x + 92, y - 33);
  }
  if (s.drillDenied) {
    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = PALETTE.vermilion;
    ctx.textAlign = 'center';
    // Centered ABOVE the vault sign (y-92): the sign spans y-92..y-66 after
    // the Rev 5 lift, so the text baseline sits 12px clear of the sign top
    // in open sky. It cannot go below the sign — only 8px separate the sign
    // bottom (y-66) from the mast beacon top (y-58) — and it cannot go right
    // of the ring like DRILLING… did: at 41 chars it is ~320px wide. Rover x
    // varies ±34px near the node, so clearance above the sign stays ≥7px in
    // every denial frame.
    ctx.fillText('VAULT LOCKED — CORE DRILL MK.II REQUIRED', x, y - 104);
    ctx.textAlign = 'left';
  }
}

function drawConsoleStrip(ctx, state) {
  // PWR + O2 gauges (fix e): the footer hint says "watch PWR + O2" — now the
  // gauges are actually rendered, live from the rover's real budgets.
  const s = state.surface;
  ctx.fillStyle = 'rgba(7,11,20,0.88)';
  ctx.fillRect(16, 652, 506, 44);
  ctx.strokeStyle = 'rgba(242,184,75,0.5)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(16, 652, 506, 44);
  const gauge = (label, value, color, gx) => {
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = '#dfe9ff';
    ctx.fillText(label, gx, 670);
    ctx.fillStyle = '#1a2438';
    ctx.fillRect(gx + 42, 660, 140, 14);
    ctx.fillStyle = value > 30 ? color : PALETTE.vermilion;
    ctx.fillRect(gx + 42, 660, Math.max(0, 140 * (value / 100)), 14);
    ctx.strokeStyle = 'rgba(200,210,230,0.5)';
    ctx.strokeRect(gx + 42, 660, 140, 14);
    ctx.font = 'bold 18px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(Math.round(value)), gx + 190, 676);
  };
  gauge('PWR', s.power, PALETTE.teal, 28);
  gauge('O2', s.o2, '#7ec8e8', 268);
}

export function drawSurface(ctx, state) {
  const s = state.surface;
  drawSky(ctx, state);
  drawRidge(ctx, state);
  forkSign(ctx, PLAY_CX + SHELF_NODE.x, ridgeY(SHELF_NODE.x), SHELF_NODE, false, s.drilled.shelf);
  forkSign(ctx, PLAY_CX + VAULT_NODE.x, ridgeY(VAULT_NODE.x), VAULT_NODE, !state.tech.drill2, s.drilled.vault);
  drawLander(ctx, state);
  drawRover(ctx, state);
  // Surface status strip, diegetic, above the ridge.
  ctx.font = 'bold 13px monospace';
  ctx.fillStyle = '#dfe9ff';
  ctx.fillText(
    `${s.world.name.toUpperCase()} SURFACE · ${s.world.biome.toUpperCase()} RIDGE   A/D DRIVE · SPACE DRILL · E LIFT OFF`,
    16, 96,
  );
  drawConsoleStrip(ctx, state);
}
