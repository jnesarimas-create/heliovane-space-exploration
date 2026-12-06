// Flight renderer: starfield, 3-ring astrolabe, worlds, Vane-04 clipper with plasma
// plume + drift ribbon, live trajectory preview, scan ring, diegetic relic callout.
//
// Rev 2: local zoomed flight camera (state.camera) for cover/outer-core so the
// full 3-ring overview belongs only to the chart shot; procedural offscreen-cached
// planet textures; trajectory spline aimed at the chart target with a clamped
// screen-space label; label backing plates + diamond nudges so no site marker or
// ring ever strikes through a name or data line.
import { CENTER, RINGS, BIOME_GLYPH, ringLabel, mulberry32, worldById } from './sector.js';
import { PALETTE } from './config.js';

// World -> screen under the zoomed camera (identity when no camera is set).
function w2s(state, x, y) {
  const cam = state.camera;
  if (!cam) return { x, y };
  return { x: 506 + (x - cam.cx) * cam.zoom, y: 386 + (y - cam.cy) * cam.zoom };
}

function drawStars(ctx, state) {
  for (const s of state.sector.stars) {
    const tw = 0.55 + 0.45 * Math.sin(state.tick * 0.03 + s.phase);
    ctx.globalAlpha = tw * (s.r > 1.6 ? 0.95 : 0.7);
    ctx.fillStyle = s.warm ? '#ffd9a0' : '#dfe9ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, 6.2832);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawNebulae(ctx, state) {
  for (const n of state.sector.nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, n.hue + Math.round(n.a * 255).toString(16).padStart(2, '0'));
    g.addColorStop(1, n.hue + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, 6.2832);
    ctx.fill();
  }
}

// Rev 3 (fix b): warm indigo-gold nebula wash filling the cover's empty
// starfield. Anchored to the camera centre in world space (so it scales
// with the zoom), drawn behind the worlds, dim enough that the plated
// labels and HUD stay legible. Cover only — the outer-core shot has its
// own pulsar backdrop and the chart is a full-system view.
function drawCoverWash(ctx, state) {
  const cam = state.camera;
  if (state.shot !== 'cover-flight' || !cam) return;
  const washes = [
    { dx: -170, dy: 150, r: 430, c0: 'rgba(58,42,110,0.42)' },
    { dx: 230, dy: -130, r: 400, c0: 'rgba(96,58,22,0.36)' },
    { dx: 60, dy: 190, r: 380, c0: 'rgba(30,52,96,0.30)' },
  ];
  for (const w of washes) {
    const x = cam.cx + w.dx;
    const y = cam.cy + w.dy;
    const g = ctx.createRadialGradient(x, y, 0, x, y, w.r);
    g.addColorStop(0, w.c0);
    g.addColorStop(1, 'rgba(7,11,20,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - w.r, y - w.r, w.r * 2, w.r * 2);
  }
}

function drawRings(ctx, state) {
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i += 1) {
    ctx.strokeStyle = i === 2 ? 'rgba(242,184,75,0.55)' : 'rgba(120,150,200,0.35)';
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, RINGS[i], 0, 6.2832);
    ctx.stroke();
    ctx.setLineDash([]);
    // Ring labels are skipped under the zoomed camera: they land half off-frame
    // and read as truncated text at the edge (Rev 2 cover "INNER RIN").
    if (state.camera) continue;
    ctx.fillStyle = 'rgba(160,180,220,0.75)';
    ctx.font = 'bold 11px monospace';
    if (i === 0) {
      // Inner-ring label tucks inside the ring's lower-left, clear of the slipstream arc.
      ctx.textAlign = 'right';
      ctx.fillText(ringLabel(i), CENTER.x - 6, CENTER.y + RINGS[i] - 22);
      ctx.textAlign = 'left';
    } else {
      ctx.textAlign = 'left';
      ctx.fillText(ringLabel(i), CENTER.x + 6, CENTER.y - RINGS[i] + 14);
    }
  }
  // Rev 6 (cover only): warm radial central star corona — the tiny centre
  // dot becomes a golden-amber spatial anchor with subtle flare rays,
  // matching the warmth that helped STARLIT win at 250px. World space,
  // inside the camera transform, drawn behind the worlds.
  if (state.shot === 'cover-flight') {
    const corona = ctx.createRadialGradient(CENTER.x, CENTER.y, 0, CENTER.x, CENTER.y, 130);
    corona.addColorStop(0, 'rgba(242,184,75,0.30)');
    corona.addColorStop(0.5, 'rgba(242,184,75,0.10)');
    corona.addColorStop(1, 'rgba(242,184,75,0)');
    ctx.fillStyle = corona;
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, 130, 0, 6.2832);
    ctx.fill();
    ctx.strokeStyle = 'rgba(242,184,75,0.13)';
    ctx.lineWidth = 2;
    for (const a of [0.3, 1.1, 2.2, 3.4, 4.4, 5.5]) {
      ctx.beginPath();
      ctx.moveTo(CENTER.x + Math.cos(a) * 18, CENTER.y + Math.sin(a) * 18);
      ctx.lineTo(CENTER.x + Math.cos(a) * 95, CENTER.y + Math.sin(a) * 95);
      ctx.stroke();
    }
    // Rev 7: brighter inner core — a crisp warm ivory-gold disc (r=12) +
    // 0.36 inner halo (r=40) so the star reads as a vivid spatial anchor
    // even at 256x160, without competing with AURIC. The outer falloff
    // stays soft (the 0.30 gradient above). Drawn before the beacon ring,
    // which keeps its brass outline on top of the disc.
    const core = ctx.createRadialGradient(CENTER.x, CENTER.y, 0, CENTER.x, CENTER.y, 40);
    core.addColorStop(0, 'rgba(255,236,190,0.36)');
    core.addColorStop(1, 'rgba(255,236,190,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, 40, 0, 6.2832);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,236,190,0.9)';
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, 12, 0, 6.2832);
    ctx.fill();
  }
  // Centre beacon: the HELIOVANE astrolabe hub.
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, 10, 0, 6.2832);
  ctx.stroke();
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, 3.5, 0, 6.2832);
  ctx.fill();
}

// --- Procedural planet textures, offscreen-cached per world (fix h). ---
// One canvas per world id: base gradient + biome surface detail + directional
// terminator shadow + atmospheric limb glow. Seeded per world, so the texture
// is identical on every deterministic run.
const texCache = new Map();

function planetTexture(w, index) {
  if (texCache.has(w.id)) return texCache.get(w.id);
  const pad = 6;
  const size = (w.r + pad) * 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;
  const r = w.r;
  const base = g.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
  base.addColorStop(0, '#ffffff');
  base.addColorStop(0.25, w.color);
  base.addColorStop(1, '#0a0f1e');
  g.fillStyle = base;
  g.beginPath();
  g.arc(cx, cy, r, 0, 6.2832);
  g.fill();
  g.save();
  g.beginPath();
  g.arc(cx, cy, r, 0, 6.2832);
  g.clip();
  const rng = mulberry32(4200 + index * 131);
  if (w.id === 'auric') {
    // Banded storms: wavy horizontal bands + one great storm spot.
    for (let i = 0; i < 6; i += 1) {
      const y0 = cy - r + ((i + 0.5) * 2 * r) / 6;
      g.fillStyle = i % 2 === 0 ? 'rgba(120,70,20,0.28)' : 'rgba(255,220,140,0.20)';
      g.beginPath();
      g.moveTo(cx - r, y0 - r / 9);
      for (let x = -r; x <= r; x += 8) {
        g.lineTo(cx + x, y0 + Math.sin(x / 18 + i) * 3 - r / 9);
      }
      for (let x = r; x >= -r; x -= 8) {
        g.lineTo(cx + x, y0 + Math.sin(x / 18 + i) * 3 + r / 9);
      }
      g.closePath();
      g.fill();
    }
    g.fillStyle = 'rgba(150,60,30,0.55)';
    g.beginPath();
    g.ellipse(cx + r * 0.28, cy + r * 0.12, r * 0.30, r * 0.17, 0.2, 0, 6.2832);
    g.fill();
    g.strokeStyle = 'rgba(255,200,120,0.55)';
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(cx + r * 0.28, cy + r * 0.12, r * 0.20, r * 0.10, 0.2, 0, 6.2832);
    g.stroke();
  } else if (w.biome === 'Cryo') {
    // Fracture lines: pale cracks crossing the ice.
    for (let i = 0; i < 7; i += 1) {
      let x = cx + (rng() - 0.5) * 2 * r;
      let y = cy + (rng() - 0.5) * 2 * r;
      g.strokeStyle = i % 2 === 0 ? 'rgba(225,242,255,0.6)' : 'rgba(140,200,230,0.45)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(x, y);
      for (let s = 0; s < 3; s += 1) {
        x += (rng() - 0.5) * r * 0.9;
        y += (rng() - 0.5) * r * 0.9;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  } else if (w.biome === 'Mantle') {
    // Magma cracks: jagged glowing fissures.
    for (let i = 0; i < 6; i += 1) {
      let x = cx + (rng() - 0.5) * 1.6 * r;
      let y = cy + (rng() - 0.5) * 1.6 * r;
      const pts = [[x, y]];
      for (let s = 0; s < 3; s += 1) {
        x += (rng() - 0.5) * r * 0.8;
        y += (rng() - 0.5) * r * 0.8;
        pts.push([x, y]);
      }
      g.strokeStyle = 'rgba(255,90,30,0.65)';
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (const p of pts.slice(1)) g.lineTo(p[0], p[1]);
      g.stroke();
      g.strokeStyle = 'rgba(255,205,90,0.9)';
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (const p of pts.slice(1)) g.lineTo(p[0], p[1]);
      g.stroke();
    }
  } else if (w.biome === 'Verdant') {
    // Cloud swirls: soft pale arcs over green, kept off-centre so they never
    // cross into an X over the disc.
    const swirls = [[-0.42, -0.28], [0.36, 0.26], [-0.18, 0.42], [0.44, -0.34]];
    for (let i = 0; i < 4; i += 1) {
      const x = cx + swirls[i][0] * r + (rng() - 0.5) * r * 0.12;
      const y = cy + swirls[i][1] * r + (rng() - 0.5) * r * 0.12;
      g.strokeStyle = 'rgba(255,255,255,0.32)';
      g.lineWidth = 3 + rng() * 3;
      g.beginPath();
      g.ellipse(x, y, r * (0.25 + rng() * 0.3), r * (0.10 + rng() * 0.12), rng() * 3, 0.3, 2.6);
      g.stroke();
    }
  } else if (w.biome === 'Prism') {
    // Crystal facets: straight cuts from the heart to the rim.
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * 6.2832 + 0.3;
      g.strokeStyle = 'rgba(235,215,255,0.55)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      g.stroke();
    }
    g.strokeStyle = 'rgba(255,255,255,0.4)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(cx - r * 0.5, cy + r * 0.3);
    g.lineTo(cx + r * 0.4, cy - r * 0.55);
    g.lineTo(cx + r * 0.7, cy + r * 0.4);
    g.closePath();
    g.stroke();
  } else if (w.biome === 'Pulsar') {
    // Dark mottling + violet speckles on obsidian rock.
    for (let i = 0; i < 9; i += 1) {
      g.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.35)' : 'rgba(180,120,255,0.28)';
      g.beginPath();
      g.arc(cx + (rng() - 0.5) * 1.6 * r, cy + (rng() - 0.5) * 1.6 * r, 2 + rng() * 4, 0, 6.2832);
      g.fill();
    }
  }
  // Directional terminator: light from the upper-left, dark lower-right.
  const term = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  term.addColorStop(0.42, 'rgba(5,8,18,0)');
  term.addColorStop(1, 'rgba(5,8,18,0.55)');
  g.fillStyle = term;
  g.fillRect(0, 0, size, size);
  g.restore();
  // Atmospheric limb glow on the lit (upper-left) rim.
  g.strokeStyle = 'rgba(255,255,255,0.32)';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(cx, cy, r - 1, Math.PI * 0.62, Math.PI * 1.52);
  g.stroke();
  texCache.set(w.id, c);
  return c;
}

// Label plate geometry (Rev 5): shared by drawLabel and the trail clipper so
// the ribbon can never strike through a plate. Returns the world-space plate
// rect {lx, x0, y0, x1, y1} and the adjusted centre lx, or null when the
// label is skipped (off-frame vertically). Placement mirrors drawLabel
// exactly: site-diamond nudge, screen clamp, world-space plate.
// Rev 6: secondary cover payouts (IOLANTHE, HALCYON, KETH) get a smaller,
// dimmer data line on the cover so the eye locks Ship → Trajectory →
// AURIC instead of reading six equal payouts. Names stay full size. Used by
// both drawWorld and labelPlateRects so clip rects match the drawn plates.
const SECONDARY_COVER = ['iolanthe', 'halcyon', 'keth'];
function worldLabelStyle(state, w) {
  const dim = state.shot === 'cover-flight' && SECONDARY_COVER.includes(w.id);
  return {
    nameFont: 'bold 13px monospace',
    dataFont: dim ? '10px monospace' : '11px monospace',
    nameColor: w.discovered ? PALETTE.teal : '#e8ecf5',
    dataColor: dim
      ? (w.discovered ? 'rgba(63,224,197,0.55)' : 'rgba(200,210,230,0.5)')
      : (w.discovered ? PALETTE.teal : 'rgba(200,210,230,0.8)'),
  };
}

function labelPlate(ctx, state, text, x, y, font) {
  ctx.font = font;
  const w = ctx.measureText(text).width;
  const zoom = state.camera ? state.camera.zoom : 1;
  let lx = x;
  for (const s of state.sector.sites) {
    if (Math.abs(s.x - lx) < w / 2 + 14 && Math.abs(s.y - y) < 13) {
      lx += s.x < lx ? 30 : -30;
      break;
    }
  }
  const sc = w2s(state, lx, y);
  if (sc.y < 70 || sc.y > 700) return null;
  const halfW = (w / 2) * zoom;
  sc.x = Math.min(Math.max(sc.x, 12 + halfW), 1006 - halfW);
  const cam = state.camera;
  if (cam) lx = cam.cx + (sc.x - 506) / cam.zoom;
  else lx = sc.x;
  return { lx, x0: lx - w / 2 - 5, y0: y - 12, x1: lx + w / 2 + 5, y1: y + 5 };
}

function drawLabel(ctx, state, text, x, y, font, color) {
  const p = labelPlate(ctx, state, text, x, y, font);
  if (!p) return x;
  ctx.fillStyle = 'rgba(7,11,20,0.82)';
  ctx.fillRect(p.x0, p.y0, p.x1 - p.x0, p.y1 - p.y0);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.fillText(text, p.lx, y);
  ctx.textAlign = 'left';
  return p.lx;
}

// Rev 5: every world label plate as a world-space rect (name + data), with
// the trail's half-width as margin — same placement branches as drawWorld.
// The drift ribbon is clipped against these so it passes BEHIND the plates
// instead of grazing their edges (cover: the ribbon crossed THALE's
// "✓ ◆ 320 DATA" plate at world (270,398)).
// Rev 7: anomaly site diamonds + discovered-site label plates are appended
// here too, mirroring drawSites exactly (screen guard, banner shift, ship
// shift) — Rev 6's probe missed the IRON BLOOM collision because the clip
// set held only world plates, so the hero arc sliced the diamond and the
// "✓ IRON BLOOM" label. Both drawTrail and the trajectory clip use this
// one set, so every stroke passes BEHIND every plate and diamond.
function labelPlateRects(ctx, state) {
  const rects = [];
  const M = 8; // margin: trail half-width (4.5) + slack
  const push = (text, x, y, font) => {
    const p = labelPlate(ctx, state, text, x, y, font);
    if (p) rects.push({ x0: p.x0 - M, y0: p.y0 - M, x1: p.x1 + M, y1: p.y1 + M });
  };
  for (const w of state.sector.worlds) {
    const c = w2s(state, w.x, w.y);
    const zoom = state.camera ? state.camera.zoom : 1;
    const rScreen = w.r * zoom;
    if (c.x < -rScreen || c.x > 1020 + rScreen || c.y < 66 - rScreen || c.y > 700 + rScreen) continue;
    const labelX = state.shot === 'outer-core' && w.id === 'sable' ? w.x - 55 : w.x;
    const nameScreenY = w2s(state, w.x, w.y - w.r - 10).y;
    const dataScreenY = w2s(state, w.x, w.y + w.r + 38).y;
    const mark = w.discovered ? '✓ ' : '';
    const name = w.name;
    const data = `${mark}${BIOME_GLYPH[w.biome]} ${w.data} DATA`;
    const st = worldLabelStyle(state, w);
    if (nameScreenY < 84) {
      push(name, labelX, w.y + w.r + 16, st.nameFont);
      push(data, labelX, w.y + w.r + 32, st.dataFont);
    } else if (dataScreenY > 688) {
      push(data, labelX, w.y - w.r - 10, st.dataFont);
      push(name, labelX, w.y - w.r - 26, st.nameFont);
    } else {
      push(name, labelX, w.y - w.r - 10, st.nameFont);
      push(data, labelX, w.y + w.r + 38, st.dataFont);
    }
  }
  // Anomaly sites: diamond (rotated 10x10 square -> half-diagonal ~7.07)
  // for every in-frame site, plus the discovered-site label plate.
  // Placement mirrors drawSites exactly so clip rects match drawn plates.
  const zoom = state.camera ? state.camera.zoom : 1;
  for (const s of state.sector.sites) {
    const sc = w2s(state, s.x, s.y);
    if (sc.y + 8 > 700 || sc.y - 8 < 66 || sc.x + 8 > 1020 || sc.x - 8 < 0) continue;
    let dyWorld = 0;
    if (state.banner && sc.y < 122) dyWorld = (122 - sc.y) / zoom;
    const sx = s.x;
    const sy = s.y + dyWorld;
    // Diamond margin MD=6 (not M=8): the diamond is a rotated 10x10 square,
    // so its axis-aligned bounding box over-covers the corners — M=8 hid
    // the arc where it passed 17+ units from the diamond centre (Rev 7
    // probe: a 24% hidden run on the cover). The diamond's true extent is
    // ±7.07 and the widest stroke is 4.5 half-width, so ±13.07 still covers
    // diamond + glow with 1.5 slack and zero overlap is preserved.
    const MD = 6;
    rects.push({ x0: sx - 7.1 - MD, y0: sy - 7.1 - MD, x1: sx + 7.1 + MD, y1: sy + 7.1 + MD });
    if (s.discovered) {
      const label = '✓ ' + s.name.toUpperCase();
      ctx.font = '10px monospace';
      const w = ctx.measureText(label).width;
      let lx = sx;
      let ly = sy + 20;
      if (Math.hypot(state.ship.x - lx, state.ship.y - ly) < 90) {
        lx = sx - 70;
        ly = sy + 4;
      }
      rects.push({ x0: lx - w / 2 - 4 - M, y0: ly - 10 - M, x1: lx + w / 2 + 4 + M, y1: ly + 5 + M });
    }
  }
  return rects;
}

function drawWorld(ctx, state, w, index) {
  // Atmosphere halo.
  const halo = ctx.createRadialGradient(w.x, w.y, w.r * 0.6, w.x, w.y, w.r * 1.9);
  halo.addColorStop(0, w.color + '44');
  halo.addColorStop(1, w.color + '00');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(w.x, w.y, w.r * 1.9, 0, 6.2832);
  ctx.fill();
  // Textured body (offscreen-cached).
  const tex = planetTexture(w, index);
  ctx.drawImage(tex, w.x - w.r - 6, w.y - w.r - 6);
  if (w.id === 'auric') {
    ctx.strokeStyle = 'rgba(242,184,75,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(w.x, w.y, w.r * 1.7, w.r * 0.42, -0.35, 0, 6.2832);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(242,184,75,0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(w.x, w.y, w.r * 1.95, w.r * 0.52, -0.35, 0, 6.2832);
    ctx.stroke();
  }
  if (w.id === 'nyx') {
    // Pulsar accretion belt: rotating dashed ring (angle from tick, deterministic).
    ctx.save();
    ctx.translate(w.x, w.y);
    ctx.rotate(state.tick * 0.01);
    ctx.strokeStyle = 'rgba(232,90,79,0.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.ellipse(0, 0, w.r * 1.8, w.r * 0.5, 0, 0, 6.2832);
    ctx.stroke();
    ctx.restore();
    ctx.setLineDash([]);
  }
  if (w.id === 'varkesh') {
    ctx.strokeStyle = 'rgba(63,224,197,0.7)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.r + 9, 0, 6.2832);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Name + biome glyph, always legible. Placement is decided from SCREEN
  // position (under the zoomed camera a world can sit near the frame edge):
  // name above the body unless it would leave the top, both labels above the
  // body when the data line would leave the bottom. A world whose disc is
  // itself off-frame gets no labels — they would float detached at the edge.
  const mark = w.discovered ? '✓ ' : '';
  const st = worldLabelStyle(state, w);
  const nameColor = st.nameColor;
  const dataColor = st.dataColor;
  const c = w2s(state, w.x, w.y);
  const zoom = state.camera ? state.camera.zoom : 1;
  const rScreen = w.r * zoom;
  if (c.x < -rScreen || c.x > 1020 + rScreen || c.y < 66 - rScreen || c.y > 700 + rScreen) {
    return;
  }
  // Rev 3 (fix f): in the outer-core shot SABLE's labels sit on VARKESH's
  // accretion disk / vault ring — both labels step left clear of the ring.
  const labelX = state.shot === 'outer-core' && w.id === 'sable' ? w.x - 55 : w.x;
  const nameScreenY = w2s(state, w.x, w.y - w.r - 10).y;
  const dataScreenY = w2s(state, w.x, w.y + w.r + 38).y;
  if (nameScreenY < 84) {
    drawLabel(ctx, state, w.name, labelX, w.y + w.r + 16, st.nameFont, nameColor);
    drawLabel(ctx, state, `${mark}${BIOME_GLYPH[w.biome]} ${w.data} DATA`, labelX, w.y + w.r + 32, st.dataFont, dataColor);
  } else if (dataScreenY > 688) {
    drawLabel(ctx, state, `${mark}${BIOME_GLYPH[w.biome]} ${w.data} DATA`, labelX, w.y - w.r - 10, st.dataFont, dataColor);
    drawLabel(ctx, state, w.name, labelX, w.y - w.r - 26, st.nameFont, nameColor);
  } else {
    drawLabel(ctx, state, w.name, labelX, w.y - w.r - 10, st.nameFont, nameColor);
    // Data line sits 38px below the body so the scan ring clears the biome glyph.
    drawLabel(ctx, state, `${mark}${BIOME_GLYPH[w.biome]} ${w.data} DATA`, labelX, w.y + w.r + 38, st.dataFont, dataColor);
  }
}

function drawSites(ctx, state) {
  const zoom = state.camera ? state.camera.zoom : 1;
  for (const s of state.sector.sites) {
    // Screen-space guard (Rev 3 fix f): a diamond that would be clipped by
    // the frame edge or the top HUD is skipped outright — a half-clipped
    // diamond reads as a bug, an off-frame marker is simply invisible. One
    // sitting under the CORE SIGNAL LOCKED banner is shifted down clear of
    // it instead (the banner spans screen y 76..106; the diamond needs its
    // centre at y >= 122). The shift is in world units so it tracks the zoom.
    const sc = w2s(state, s.x, s.y);
    if (sc.y + 8 > 700 || sc.y - 8 < 66 || sc.x + 8 > 1020 || sc.x - 8 < 0) continue;
    let dyWorld = 0;
    if (state.banner && sc.y < 122) dyWorld = (122 - sc.y) / zoom;
    const sx = s.x;
    const sy = s.y + dyWorld;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = s.discovered ? PALETTE.teal : 'rgba(242,184,75,0.9)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-5, -5, 10, 10);
    ctx.restore();
    if (s.discovered) {
      // Discovered-site name on a dark plate. If Vane-04 sits on the label's
      // spot (cover: the ship parks on Frozen Choir II), the label steps left
      // of its diamond instead of hiding under the ship.
      const label = '✓ ' + s.name.toUpperCase();
      ctx.font = '10px monospace';
      let lx = sx;
      let ly = sy + 20;
      if (Math.hypot(state.ship.x - lx, state.ship.y - ly) < 90) {
        lx = sx - 70;
        ly = sy + 4;
      }
      const w = ctx.measureText(label).width;
      ctx.fillStyle = 'rgba(7,11,20,0.82)';
      ctx.fillRect(lx - w / 2 - 4, ly - 10, w + 8, 15);
      ctx.fillStyle = PALETTE.teal;
      ctx.textAlign = 'center';
      ctx.fillText(label, lx, ly);
      ctx.textAlign = 'left';
    }
  }
}

// Drift ribbon + RCS puffs (Rev 3 fix c): a tapered luminous golden-teal
// inertial ribbon — bright gold under-glow, teal core, near-white spine —
// with small luminous gold puffs instead of the flat grey circles Rev 2
// showed. Drawn BEFORE the sites and worlds (see drawSpace) so the trail
// passes behind planet discs and label plates instead of striking through
// them: the cover's flight path runs straight through THALE's data plate.
function drawTrail(ctx, state) {
  const ship = state.ship;
  if (state.trail.length < 2) return;
  // Rev 5: clip the ribbon against the label plates — a segment whose
  // midpoint or either end falls inside a plate rect is skipped, so the
  // ribbon reads as passing BEHIND the plate instead of grazing its glyphs.
  const plates = labelPlateRects(ctx, state);
  const inPlate = (x, y) => plates.some((r) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1);
  const skip = new Array(state.trail.length).fill(false);
  for (let i = 1; i < state.trail.length; i += 1) {
    const a = state.trail[i - 1];
    const b = state.trail[i];
    skip[i] = inPlate((a.x + b.x) / 2, (a.y + b.y) / 2) || inPlate(a.x, a.y) || inPlate(b.x, b.y);
  }
  for (let i = 1; i < state.trail.length; i += 1) {
    if (skip[i]) continue;
    const f = i / state.trail.length;
    ctx.strokeStyle = `rgba(242,184,75,${(f * 0.5).toFixed(3)})`;
    ctx.lineWidth = 3 + f * 6;
    ctx.beginPath();
    ctx.moveTo(state.trail[i - 1].x, state.trail[i - 1].y);
    ctx.lineTo(state.trail[i].x, state.trail[i].y);
    ctx.stroke();
  }
  for (let i = 1; i < state.trail.length; i += 1) {
    if (skip[i]) continue;
    const f = i / state.trail.length;
    ctx.strokeStyle = `rgba(63,224,197,${(f * 0.95).toFixed(3)})`;
    ctx.lineWidth = 1.5 + f * 3;
    ctx.beginPath();
    ctx.moveTo(state.trail[i - 1].x, state.trail[i - 1].y);
    ctx.lineTo(state.trail[i].x, state.trail[i].y);
    ctx.stroke();
  }
  for (let i = 1; i < state.trail.length; i += 1) {
    if (skip[i]) continue;
    const f = i / state.trail.length;
    ctx.strokeStyle = `rgba(220,255,245,${(f * 0.8).toFixed(3)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(state.trail[i - 1].x, state.trail[i - 1].y);
    ctx.lineTo(state.trail[i].x, state.trail[i].y);
    ctx.stroke();
  }
  // RCS puffs: small luminous gold exhaust blooms at fixed trail offsets.
  const puffAlpha = ship.thrusting ? 0.6 : 0.18;
  for (const back of [6, 12, 18]) {
    const idx = state.trail.length - 1 - back;
    if (idx < 0) continue;
    const p = state.trail[idx];
    ctx.fillStyle = `rgba(255,217,160,${(puffAlpha * (1 - back / 42)).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2 + back * 0.28, 0, 6.2832);
    ctx.fill();
  }
}

function drawShip(ctx, state) {
  const ship = state.ship;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  // Plasma plume (visible thrust).
  if (ship.thrusting) {
    const flick = 14 + 6 * Math.sin(state.tick * 0.9);
    const plume = ctx.createLinearGradient(-14, 0, -14 - flick - 16, 0);
    plume.addColorStop(0, 'rgba(242,184,75,0.95)');
    plume.addColorStop(0.5, 'rgba(232,90,79,0.7)');
    plume.addColorStop(1, 'rgba(232,90,79,0)');
    ctx.fillStyle = plume;
    ctx.beginPath();
    ctx.moveTo(-13, -4);
    ctx.lineTo(-14 - flick - 16, 0);
    ctx.lineTo(-13, 4);
    ctx.closePath();
    ctx.fill();
  }
  // Vane-04: asymmetric crescent-winged brass-and-ivory survey clipper.
  ctx.fillStyle = '#f4ead2';
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-8, -7);
  ctx.lineTo(-16, -3);
  ctx.lineTo(-10, 0);
  ctx.lineTo(-16, 3);
  ctx.lineTo(-8, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Crescent upper wing.
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.moveTo(6, -6);
  ctx.quadraticCurveTo(2, -22, -14, -24);
  ctx.quadraticCurveTo(-4, -12, -2, -5);
  ctx.closePath();
  ctx.fill();
  // Lower wing, shorter (asymmetric).
  ctx.beginPath();
  ctx.moveTo(4, 6);
  ctx.quadraticCurveTo(0, 16, -10, 18);
  ctx.quadraticCurveTo(-2, 10, 0, 5);
  ctx.closePath();
  ctx.fill();
  // Cockpit jewel.
  ctx.fillStyle = PALETTE.teal;
  ctx.beginPath();
  ctx.arc(8, 0, 3, 0, 6.2832);
  ctx.fill();
  ctx.restore();

  // Trajectory preview (fix d): a guidance spline aimed DIRECTLY from Vane-04
  // to its actual chart target — never the ballistic drift line. The bow bends
  // toward the drift side so the curve still reads as a flown route.
  const pv = state.preview;
  if (pv && pv.target) {
    const tx = pv.target.x;
    const ty = pv.target.y;
    const dx = tx - ship.x;
    const dy = ty - ship.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;
    let px = -ny;
    let py = nx;
    if (ship.vx * px + ship.vy * py < 0) { px = -px; py = -py; }
    // Rev 7: bow 0.32 -> 0.20 (Gemini: -0.08 inward toward the central star,
    // then a further -0.04 from the probe: at 0.24 the arc still threaded
    // IRON BLOOM's diamond clip rect, leaving a 24% hidden run; at 0.20 the
    // arc clears the diamond entirely — min distance 16.3 vs the 15.1 clip
    // reach — and the hidden run splits into the THALE plate (~3%, same
    // occlusion Rev 6's audit already accepted) plus the IRON BLOOM plate
    // (~8%). The clip in labelPlateRects() is the hard guarantee; the bow
    // keeps the arc's hidden run short so it reads as passing BEHIND the
    // labels, not as a broken arc.
    const bow = dist * 0.20;
    const cxp = (ship.x + tx) / 2 + px * bow;
    const cyp = (ship.y + ty) / 2 + py * bow;
    // Rev 6: terminate the arc at the target's outer orbital rim
    // (dist - (r + 14)) instead of the planet centre, and clip the strokes
    // against the label plates — Rev 5's thickened arc braided over VESSA,
    // sliced KETH, grazed THALE on the cover, and blobbed VARKESH's K/E on
    // Shot 4 (probe-verified: VESSA disc -12.6, KETH disc -11.8, THALE plate
    // hit at t=0.07, VARKESH plate hit at t=0.64). Quadratic subdivision
    // (de Casteljau) at tEnd; the endpoint dot sits at the subdivided end,
    // never on a disc or a name.
    const curvePt = (t) => {
      const mt = 1 - t;
      return {
        x: mt * mt * ship.x + 2 * mt * t * cxp + t * t * tx,
        y: mt * mt * ship.y + 2 * mt * t * cyp + t * t * ty,
      };
    };
    const rim = pv.target.r + 14;
    let tEnd = 0;
    if (dist > rim) {
      // Largest t with |curve(t) - target| >= rim: full 101-point scan for
      // the last such t, then 24 bisection steps on the 0.01 tail.
      let lo = 0;
      for (let i = 0; i <= 100; i += 1) {
        const t = i / 100;
        const p = curvePt(t);
        if (Math.hypot(p.x - tx, p.y - ty) >= rim) lo = t;
      }
      let hi = Math.min(1, lo + 0.01);
      for (let i = 0; i < 24; i += 1) {
        const mid = (lo + hi) / 2;
        const p = curvePt(mid);
        if (Math.hypot(p.x - tx, p.y - ty) >= rim) lo = mid; else hi = mid;
      }
      tEnd = lo;
    }
    if (tEnd > 0.02) {
      // Subdivided control + end (de Casteljau at tEnd).
      const c1x = ship.x + (cxp - ship.x) * tEnd;
      const c1y = ship.y + (cyp - ship.y) * tEnd;
      const e = curvePt(tEnd);
      // Clip against the label plates (even-odd: playfield minus plates) so
      // no dash or glow pixel can strike a glyph, whatever the route.
      const plates = labelPlateRects(ctx, state);
      const clip = new Path2D();
      clip.rect(-4000, -4000, 9000, 9000);
      for (const r of plates) clip.rect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
      ctx.save();
      ctx.clip(clip, 'evenodd');
      ctx.strokeStyle = 'rgba(63,224,197,0.25)';
      ctx.lineWidth = 9;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.moveTo(ship.x, ship.y);
      ctx.quadraticCurveTo(c1x, c1y, e.x, e.y);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(63,224,197,0.9)';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(ship.x, ship.y);
      ctx.quadraticCurveTo(c1x, c1y, e.x, e.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = PALETTE.teal;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 6, 0, 6.2832);
      ctx.fill();
      ctx.restore();
      // Label at t = 0.5 of the spline, centred, clamped inside the playfield
      // and left of the Discovery Log rail (screen space, drawn after restore).
      // Rev 3: t was 0.35, which put the pill on top of VESSA's disc under the
      // 1.5x cover camera; the spline midpoint sits in clear space in both
      // zoomed shots. Rev 6: 17px bold so the route-cost decision survives
      // 768x480 and thumbnail scale (Rev 5's 12px pill collapsed to ~2.5px).
      // Rev 7: the pill is offset 150px LEFT of the arc point into open dark
      // space (below SCAN 45% on the cover, clear of the pulsar jets on
      // Shot 4) with a hairline leader tick back to the arc — Rev 6's pill
      // sat ON the dashes and occluded its own hero arc on both zoomed
      // shots, so the glowing teal arc now runs unbroken Vane-04 -> rim.
      const t = Math.min(0.5, tEnd * 0.6);
      const mt = 1 - t;
      const lx = mt * mt * ship.x + 2 * mt * t * cxp + t * t * tx;
      const ly = mt * mt * ship.y + 2 * mt * t * cyp + t * t * ty;
      const text = `→ ${pv.target.name}  ${pv.directCost} FUEL · ${pv.directEta}s`;
      const s = w2s(state, lx, ly);
      state._trajLabel = { x: s.x - 150, y: s.y + 8, text, leaderX: s.x, leaderY: s.y };
    }
  }
}

// Rev 5: drawMicroGrazes DELETED — its 10 diagonal dust streaks sliced the
// ✓ of "✓ FROZEN CHOIR II" on the cover (Gemini Rev 4 audit, verified
// regression). Speed/depth now comes from the bold trajectory spline alone.

function drawScan(ctx, state) {
  const scan = state.scan;
  if (!scan) return;
  const maxR = 120 * (state.tech.deepscan ? 1.55 : 1);
  ctx.strokeStyle = 'rgba(63,224,197,0.9)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(scan.x, scan.y, scan.r, 0, 6.2832);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(63,224,197,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(scan.x, scan.y, Math.max(4, scan.r * 0.62), 0, 6.2832);
  ctx.stroke();
  // Tick marks around the expanding ring.
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * 6.2832;
    ctx.beginPath();
    ctx.moveTo(scan.x + Math.cos(a) * (scan.r - 6), scan.y + Math.sin(a) * (scan.r - 6));
    ctx.lineTo(scan.x + Math.cos(a) * (scan.r + 6), scan.y + Math.sin(a) * (scan.r + 6));
    ctx.stroke();
  }
  // Screen-space tag (drawn after restore so the camera never scales the type).
  const s = w2s(state, Math.max(12, scan.x - scan.r - 4), scan.y + scan.r + 18);
  state._scanLabel = { x: s.x, y: s.y, text: `SCAN ${Math.round((scan.r / maxR) * 100)}%` };
}

// Second ring (outer-core staging): a sweep centred on the vault itself.
// No text label — the ring is self-evident and a tag here collides with the
// VARKESH name and the trajectory label under the zoomed camera. It stays
// late (drawn after the worlds) because it is small, centred on VARKESH,
// and never crosses a label plate — unlike the ship ring, which is drawn
// early (see drawSpace) so it can never slice through a site label.
function drawScan2(ctx, state) {
  const scan2 = state.scan2;
  if (!scan2) return;
  ctx.strokeStyle = 'rgba(242,184,75,0.9)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(scan2.x, scan2.y, scan2.r, 0, 6.2832);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawCallout(ctx, state) {
  const c = state.callout;
  if (!c) return;
  // Diegetic telemetry callout anchored to the relic by a leader line — never a banner.
  // Screen space: the anchor is transformed through the camera, the box sits
  // up-left of it and is clamped inside the playfield.
  const a = w2s(state, c.x, c.y);
  ctx.font = 'bold 13px monospace';
  const w = ctx.measureText(c.text).width + 20;
  let bx = a.x - 70 - w / 2;
  let by = a.y - 90 - 12;
  bx = Math.min(Math.max(bx, 12), 1006 - w);
  by = Math.min(Math.max(by, 84), 664);
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(bx + w / 2, by + 24);
  ctx.stroke();
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(a.x, a.y, 3, 0, 6.2832);
  ctx.fill();
  ctx.fillStyle = 'rgba(7,11,20,0.92)';
  ctx.fillRect(bx, by, w, 24);
  ctx.strokeStyle = PALETTE.brass;
  ctx.strokeRect(bx, by, w, 24);
  ctx.fillStyle = PALETTE.brass;
  ctx.textAlign = 'center';
  ctx.fillText(c.text, bx + w / 2, by + 17);
  ctx.textAlign = 'left';
}

// --- Outer-Core biome (fix i): amber-violet Binary Pulsar backdrop, tilted
// pulsar jets, accretion disk and obsidian shard belt around VARKESH. ---
function drawPulsarBackdrop(ctx, state) {
  const v = worldById(state.sector, 'varkesh');
  const bg = ctx.createRadialGradient(v.x, v.y, 40, v.x, v.y, 760);
  bg.addColorStop(0, 'rgba(150,74,28,0.55)');
  bg.addColorStop(0.45, 'rgba(74,22,96,0.5)');
  bg.addColorStop(1, 'rgba(7,11,20,0)');
  ctx.fillStyle = bg;
  ctx.fillRect(v.x - 760, v.y - 760, 1520, 1520);
  // Tilted pulsar jets from the vault core (binary pair axis).
  ctx.save();
  ctx.translate(v.x, v.y);
  ctx.rotate(-0.6);
  for (const dir of [1, -1]) {
    const grad = ctx.createLinearGradient(0, 0, 0, dir * 260);
    grad.addColorStop(0, 'rgba(255,240,200,0.9)');
    grad.addColorStop(0.35, 'rgba(200,120,255,0.45)');
    grad.addColorStop(1, 'rgba(120,60,200,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(8, 0);
    ctx.lineTo(2, dir * 260);
    ctx.lineTo(-2, dir * 260);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawAccretionDisk(ctx, state) {
  const v = worldById(state.sector, 'varkesh');
  ctx.save();
  ctx.translate(v.x, v.y);
  ctx.rotate(-0.45);
  const bands = [
    [96, 0.20, 2],
    [74, 0.32, 3],
    [56, 0.5, 5],
  ];
  for (const [rx, a, w] of bands) {
    ctx.strokeStyle = `rgba(242,160,60,${a})`;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, rx * 0.32, 0, 0, 6.2832);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,220,150,0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 42, 42 * 0.32, 0, 0, 6.2832);
  ctx.stroke();
  ctx.restore();
}

function drawShardBelt(ctx, state) {
  const v = worldById(state.sector, 'varkesh');
  const rng = mulberry32(7700);
  for (let i = 0; i < 14; i += 1) {
    const a = rng() * 6.2832;
    const rr = v.r + 28 + rng() * 36;
    const x = v.x + Math.cos(a) * rr * 1.15;
    const y = v.y + Math.sin(a) * rr * 0.55;
    const s = 5 + rng() * 9;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rng() * 6.2832);
    ctx.fillStyle = '#14101e';
    ctx.strokeStyle = 'rgba(180,120,255,0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.7, 0);
    ctx.lineTo(0, s);
    ctx.lineTo(-s * 0.7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawScreenTag(ctx, tag, color, font) {
  if (!tag) return;
  ctx.font = font || 'bold 12px monospace';
  const w = ctx.measureText(tag.text).width + 16;
  let x = tag.x;
  let y = tag.y;
  if (tag.centered) {
    x = Math.min(Math.max(x, 12 + w / 2), 1006 - w / 2);
  } else {
    x = Math.min(Math.max(x, 12), 1006 - w);
  }
  y = Math.min(Math.max(y, 86), 690);
  // Rev 7: optional hairline leader tick from the pill's edge to a point in
  // the scene (the trajectory pill's arc point) — drawn first so the pill
  // plate caps the tick's start. Used by the offset trajectory pill.
  if (tag.leaderX !== undefined && tag.leaderY !== undefined) {
    const right = tag.centered ? x + w / 2 : x + w;
    const left = tag.centered ? x - w / 2 : x;
    const ex = tag.leaderX >= x ? right : left;
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ex, y - 2);
    ctx.lineTo(tag.leaderX, tag.leaderY);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = 'rgba(7,11,20,0.88)';
  ctx.fillRect(tag.centered ? x - w / 2 : x, y - 13, w, 22);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(tag.centered ? x - w / 2 : x, y - 13, w, 22);
  ctx.fillStyle = color;
  ctx.textAlign = tag.centered ? 'center' : 'left';
  ctx.fillText(tag.text, tag.centered ? x : x + 8, y + 4);
  ctx.textAlign = 'left';
}

export function drawSpace(ctx, state) {
  state._trajLabel = null;
  state._scanLabel = null;
  const cam = state.camera;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 66, 1020, 634);
  ctx.clip();
  if (cam) {
    ctx.translate(506, 386);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.cx, -cam.cy);
  }
  if (state.shot === 'outer-core') drawPulsarBackdrop(ctx, state);
  drawNebulae(ctx, state);
  drawCoverWash(ctx, state);
  drawStars(ctx, state);
  // Slipstream corridor (golden arc) once unlocked — glow pass + bright core.
  if (state.tech.slipstream) {
    const c = state.sector.corridor;
    ctx.strokeStyle = 'rgba(242,184,75,0.28)';
    ctx.lineWidth = 7;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(c.from.x, c.from.y);
    ctx.quadraticCurveTo(c.ctrl.x, c.ctrl.y, c.to.x, c.to.y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(242,184,75,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(c.from.x, c.from.y);
    ctx.quadraticCurveTo(c.ctrl.x, c.ctrl.y, c.to.x, c.to.y);
    ctx.stroke();
    ctx.setLineDash([]);
    // Corridor label only on the full view — under the zoomed camera the
    // diegetic callout already carries the message and the label would crowd it.
    if (!cam) {
      const mx = 0.25 * c.from.x + 0.5 * c.ctrl.x + 0.25 * c.to.x;
      const my = 0.25 * c.from.y + 0.5 * c.ctrl.y + 0.25 * c.to.y;
      ctx.font = 'bold 11px monospace';
      ctx.fillStyle = PALETTE.brass;
      ctx.fillText('SLIPSTREAM CORRIDOR · -60% FUEL', mx - 110, my - 14);
    }
  }
  drawRings(ctx, state);
  // Rev 3 (fix d/f): the ship scan ring and the drift trail sit BEHIND the
  // sites, worlds and ship — a ring stroke or trail segment must never slice
  // through a label plate or a diamond. The opaque plates cover the ring
  // where they overlap. The vault ring (drawScan2) stays late: it is small,
  // centred on VARKESH, and never crosses a plate.
  drawScan(ctx, state);
  drawTrail(ctx, state);
  drawSites(ctx, state);
  // Shard belt BEFORE the worlds: a shard must never sit on top of a planet
  // name plate (Rev 2 shot 4: a shard struck the "B" in SABLE). The accretion
  // disk stays after the worlds — its front arc belongs over the vault.
  if (state.shot === 'outer-core') drawShardBelt(ctx, state);
  state.sector.worlds.forEach((w, i) => drawWorld(ctx, state, w, i));
  if (state.shot === 'outer-core') {
    drawAccretionDisk(ctx, state);
  }
  drawShip(ctx, state);
  drawScan2(ctx, state);
  ctx.restore();

  // Screen-space tags (never scaled by the camera).
  if (state._trajLabel) {
    // Rev 6: 17px bold — the Rev 5 12px pill collapsed to ~2.5px at 250px.
    drawScreenTag(ctx, { ...state._trajLabel, centered: true }, PALETTE.teal, 'bold 17px monospace');
  }
  if (state._scanLabel) {
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = PALETTE.teal;
    const x = Math.min(Math.max(state._scanLabel.x, 12), 1000);
    const y = Math.min(Math.max(state._scanLabel.y, 86), 690);
    ctx.fillText(state._scanLabel.text, x, y);
  }
  drawCallout(ctx, state);

  if (state.nearWorld) {
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0b1220';
    const label = `E — LAND AT ${state.nearWorld.name}`;
    const w = ctx.measureText(label).width + 24;
    ctx.fillStyle = 'rgba(242,184,75,0.95)';
    ctx.fillRect(510 - w / 2, 668, w, 28);
    ctx.fillStyle = '#0b1220';
    ctx.fillText(label, 510, 687);
    ctx.textAlign = 'left';
  }
  if (state.inCorridor && state.tech.slipstream) {
    // Dark-backed telemetry pill (Rev 3 fix f): the bare text let the outer
    // scan ring strike through "BURN" — the opaque pill covers the ring.
    const s = w2s(state, state.ship.x + 26, state.ship.y - 18);
    drawScreenTag(ctx, { x: s.x, y: s.y, text: 'IN SLIPSTREAM — BURN ×0.4', centered: true }, PALETTE.brass, 'bold 12px monospace');
  }
  if (state.flareFlash > 0) {
    ctx.fillStyle = `rgba(232,90,79,${(state.flareFlash * 0.14).toFixed(3)})`;
    ctx.fillRect(0, 0, 1280, 720);
  }
}
