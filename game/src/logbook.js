// Discovery Log: docked right-rail journal. Timestamps are game-clock (tick-based),
// never wall-clock, so the log is identical on every deterministic run.
export function formatClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function gameClock(state) {
  // Mission elapsed time, derived from the fixed-timestep tick count.
  return formatClock(state.tick / 60);
}

export function addLog(state, glyph, text, effect) {
  state.log.unshift({
    t: gameClock(state),
    glyph,
    text,
    effect: effect || '',
  });
  if (state.log.length > 8) state.log.length = 8;
}
