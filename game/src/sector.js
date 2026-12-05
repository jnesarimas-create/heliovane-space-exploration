// Sector model: seeded starfield, 3 concentric rings, 10 worlds, 5 biomes, 18 sites.
// Every coordinate comes from Mulberry32(seed 42); zero Math.random / Date.now anywhere.
// Config is INJECTED by main.js (buildSector(rng, palette, balance)) so this module
// never imports config.js — the dossier outline then leads with the domain modules
// and config.js lands after flight/scanner/logbook/surface.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const CENTER = { x: 510, y: 392 };
export const RINGS = [140, 235, 315];
export const BIOME_GLYPH = { Cryo: '❄', Verdant: '✿', Mantle: '▲', Prism: '◆', Pulsar: '✦' };

// id, name, biome, ring index, angle (rad), body radius, colour, data value, site kind/effect.
const WORLD_TABLE = [
  ['vessa', 'VESSA', 'Cryo', 0, -2.4, 26, '#9fd8e8', 150, 'Cryo Plume', 'skim'],
  ['keth', 'KETH', 'Verdant', 0, -0.6, 20, '#7ecb8a', 120, 'Verdant Canopy', null],
  ['iolanthe', 'IOLANTHE', 'Mantle', 0, 1.3, 24, '#d98a4b', 180, 'Mantle Sample', 'drill2'],
  ['thale', 'THALE', 'Prism', 1, -2.9, 22, '#c9a7f5', 320, 'Prism Monolith', 'slipstream'],
  ['brume', 'BRUME', 'Cryo', 1, -1.2, 18, '#a8c8d8', 260, 'Frozen Choir', null],
  ['sable', 'SABLE', 'Mantle', 1, 0.4, 28, '#b06a3b', 400, 'Basalt Ridge', null],
  ['auric', 'AURIC', 'Verdant', 1, 1.9, 46, '#e0a53c', 380, 'Auric Rings', null],
  ['nyx', 'NYX', 'Pulsar', 2, -1.9, 16, '#e85a4f', 700, 'Pulsar Cipher', 'deepscan'],
  ['varkesh', 'VARKESH', 'Pulsar', 2, 0.2, 30, '#3a3f5a', 900, 'Obsidian Core Vault', null],
  ['halcyon', 'HALCYON', 'Verdant', 2, 2.3, 22, '#6fd3a7', 550, 'Halcyon Reef', null],
];

const ANOMALY_NAMES = [
  'Derelict Ark', 'Ember Vent', 'Glass Dune', 'Silent Relay',
  'Iron Bloom', 'Hollow Beacon', 'Tide Pool', 'Frozen Choir II',
];

export function buildSector(rng, palette, balance) {
  const stars = [];
  for (let i = 0; i < 220; i += 1) {
    stars.push({
      x: 8 + rng() * 1248,
      y: 68 + rng() * 644,
      r: 0.6 + rng() * 1.5,
      phase: rng() * 6.283,
      warm: rng() < 0.22,
    });
  }
  const nebulae = [];
  for (let i = 0; i < 7; i += 1) {
    nebulae.push({
      x: 60 + rng() * 920,
      y: 90 + rng() * 560,
      r: 90 + rng() * 150,
      hue: ['#1b2f5e', '#123f3a', '#3d1f4d'][i % 3],
      a: 0.16 + rng() * 0.1,
    });
  }

  const worlds = WORLD_TABLE.map((row) => {
    const [id, name, biome, ring, angle, r, color, data, siteName, effect] = row;
    const orbitR = RINGS[ring];
    const jitter = (rng() - 0.5) * 0.08;
    const a = angle + jitter;
    return {
      id, name, biome, ring, angle: a, orbitR,
      x: CENTER.x + orbitR * Math.cos(a),
      y: CENTER.y + orbitR * Math.sin(a),
      r, color, data,
      site: { name: siteName, effect },
      discovered: false,
    };
  });

  // 8 anomaly sites: 10 world sites + 8 anomalies = 18 sites.
  const sites = [];
  for (let i = 0; i < 8; i += 1) {
    const ring = RINGS[i % 3];
    const a = rng() * 6.283;
    sites.push({
      id: `anomaly-${i + 1}`,
      name: ANOMALY_NAMES[i],
      x: CENTER.x + (ring + 22 + rng() * 26) * Math.cos(a),
      y: CENTER.y + (ring + 22 + rng() * 26) * Math.sin(a),
      discovered: false,
      data: 40,
    });
  }

  // Slipstream corridor: golden arc from mid ring (Thale side) to outer ring (Varkesh side).
  const corridor = {
    from: { x: CENTER.x + RINGS[1] * Math.cos(-2.9), y: CENTER.y + RINGS[1] * Math.sin(-2.9) },
    to: { x: CENTER.x + RINGS[2] * Math.cos(0.2), y: CENTER.y + RINGS[2] * Math.sin(0.2) },
    ctrl: { x: CENTER.x + 330, y: CENTER.y - 260 },
  };

  return { stars, nebulae, worlds, sites, corridor, palette, balance };
}

export function worldById(sector, id) {
  return sector.worlds.find((w) => w.id === id) || null;
}

export function undiscoveredWorlds(sector) {
  return sector.worlds.filter((w) => !w.discovered);
}

export function nearestWorld(sector, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const w of sector.worlds) {
    const d = Math.hypot(w.x - x, w.y - y);
    if (d < bestD) { bestD = d; best = w; }
  }
  return { world: best, dist: bestD };
}

export function ringLabel(ring) {
  return ['INNER RING', 'MID RIFT', 'OUTER CORE'][ring];
}
