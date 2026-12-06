# HELIOVANE Rev 6 — Audit Brief (vs Rev 5 commit d0edc39)

Base: Rev 5 (d0edc39) — fuel-scarcity staging 64/41/54/29 + LOW FUEL warning,
surface diorama (+25% rover/lander, drill glow, tread ruts, chevrons, fork
signs, horizon ridges), chart fog-of-war, micro-grazes deleted, both cover
grazes cleared. Rev 6 keeps all of that. Graded incumbent is Rev 3 (5661f17),
R2 #183/11,434, score 705,763.

## Why Rev 6 exists
- Gemini Rev 5 audit (08:00 WIB Dec 6): HOLD INCUMBENT, pairwise ~68% vs
  Rev 3 (<65% bar not the blocker — resubmission verdict BETTER than Rev 3,
  but NOT clean enough to displace under FORCE_LAST). All 3 Rev 4 defects
  GONE (verified). Two NEW verified collisions from the thickened/bowed
  hero trajectory (bow 0.32, 4.5px + 9px glow, r=6 endpoint):
  cover teal dashes onto THALE L/E + braid over gold Slipstream across
  VESSA + slice KETH + intersect VARKESH pill; Shot 4 cyan blob on VARKESH
  K/E. Cover still lacks ONE hero focal (4 competing features); Shot 2
  dimmed worlds (0.5 alpha) vanish at 250px. vs STARLIT ~45%.
- Blind gate (R2, true 256x160): STARLIT wins 3-0-1, HELIX draws 1-1-2.
  Separator in both pairs = 250px signature-element legibility.
- Probe-verified Rev 5 collisions before the fix (/tmp/probe6.mjs, staged
  sim): cover curve through VESSA disc -12.6, through KETH disc -11.8,
  THALE disc graze +2.8, THALE name plate hit at t=0.07; Shot 4 VARKESH
  name plate hit at t=0.64, endpoint on planet centre.

## Changes (4 source files + 4 screenshots)
### game/src/shots.js
1. Cover chart target re-routed VARKESH -> AURIC. The hero arc now runs
   down-right from Vane-04 to the ringed giant, clear of THALE/VESSA/KETH
   and the Slipstream lane. Pill retargets to "→ AURIC 31 FUEL · 13s"
   (dist 349, computed live by predictTrajectory). Chart + outer-core
   stagings still target VARKESH (unchanged).

### game/src/render-space.js
2. Trajectory rim termination + plate clipping: the arc now ends at the
   target's outer orbital rim (dist - (r + 14)) via quadratic subdivision
   (de Casteljau at tEnd, 101-point scan + 24 bisection steps), and all
   three stroke passes + endpoint dot are clipped against labelPlateRects()
   with an even-odd clip path (playfield minus plates), exactly like the
   drawTrail ribbon. Endpoint dot sits at the subdivided end, never on a
   disc or a name. Probe-verified drawn curve: cover endpoint (372,588),
   60 from AURIC centre (= 46+14); Shot 4 endpoint (826,400), 44 from
   VARKESH centre (= 30+14); drawn disc clearances >= 14 everywhere
   (AURIC 14 / VARKESH 14 by design, THALE 45.7, HALCYON 50.3, rest >100).
   The one remaining mathematical plate graze (HALCYON name, top edge at
   t=0.74) is cut by the clip — the line passes BEHIND the plate.
3. Cover route-cost pill upsized 12px -> 17px bold with dark solid backing
   (drawScreenTag auto-sizes the box). Rev 5's 12px pill collapsed to
   ~2.5px at 250px; the 17px pill reads at 768x480 and thumbnail scale.
4. Cover micro-label de-clutter: new worldLabelStyle() helper shared by
   drawWorld and labelPlateRects (clip rects match drawn plates exactly).
   Secondary payouts IOLANTHE/HALCYON/KETH get a 10px dimmer data line on
   the cover only (discovered teal 0.55 / undiscovered 0.5 alpha); names
   stay full size.
5. Central star corona (cover only): the tiny centre dot becomes a warm
   radial golden-amber halo (r=130 world, 0.30 -> 0) + 6 subtle flare rays
   at CENTER, drawn in world space behind the worlds — the warmth anchor
   that helped STARLIT win at 250px. Verified clear of the Slipstream
   corridor (closest approach 126 world units, alpha ~0.02 there).

### game/src/render-chart.js
6. Undiscovered worlds (except route target): alpha 0.5 -> 0.68 + crisp
   dashed 1.5px uncharted ring outline (setLineDash [4,3], distinct from
   solid bright discovered rings). NYX/IOLANTHE/AURIC/HALCYON now read as
   uncharted destinations at 250px instead of vanishing into black space.

### game/src/render-surface.js
7. Amber horizon glow (Shot 3): faint warm radial amber haze (centre
   510,455, r=400, 0.22 -> 0) drawn first in drawRidge so both indigo
   ridges silhouette over it; far enough from the parent giant (790,190)
   that the giant stays clean. Surface sky-to-ground separation at 250px.

## Verification (all run, all recorded)
- Geometry probe (/tmp/probe6.mjs, both zoomed shots): see Changes §2 —
  zero disc collisions on the drawn curve, endpoints exactly at rim
  distance, one plate graze handled by the clip.
- Screenshots re-captured (Playwright Chromium, ?shot=<name>&seed=42, JPEG
  q91, 1280x720): 1-cover-flight.jpg 149,887 B; 2-sector-chart.jpg
  126,748 B; 3-surface-rover.jpg 137,782 B; 4-outer-core.jpg 167,463 B.
  All ≤256 KiB. Contact sheet (tmp/contact-sheet.png, dossier-view/v1)
  inspected: ONE hero focal (bold arc + ringed AURIC), pill legible, all
  four modes distinct at ~250px.
- 256x160 blind-scale check (tmp/blind6/*-256x160.png, viewed): cover arc
  + AURIC read as one focal, pill legible, no grazes; chart nodes read
  with dashed rings; surface rover/lander + amber horizon clean; Shot 4
  VARKESH name clean, arc stops at the rim.
- Playtest (capture.mjs playtest): boot flight, thrust moves ship + burns
  fuel, right-click scan, Tab chart/flight, E lands on Sable, rover drives,
  lift-off back to flight, 5 log entries. CONSOLE_ERRORS [], PAGE_ERRORS [].
- Drill (capture.mjs drill): shelf drilled, +60 DATA, -8 PWR, correct log
  line. No errors.
- Determinism double-run: MAKEFUN_OUTPUT_DIR=/tmp/mf_det_a vs /tmp/mf_det_b,
  sha256 diff EMPTY (PASS). Vendor sha dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129 (unchanged).
- Dossier 892,584 B (≤1.5 MiB, generated by the double-run). game/ 15 files,
  111,888 B (≤993, ≤48 MiB).
- Kit check --worktree: 4 passed (competition_open, snapshot, license_osi,
  entrypoint), 1 failed (transcripts_present — no bundle yet, expected at
  this stage, same as Rev 4/Rev 5), 15 skipped, 5 submission-time checks
  pending (repo_public, repo_owner, repo_created_after_open, commit_in_repo,
  duplicate_snapshot — pass only at submission from GitHub).
- Rover/lander scale caution (Rev 5 lesson): NO scale edits in Rev 6.
  Verified by grep: lander scale(1.25) line 253, rover scale(1.5625)
  line 408 — distinct blocks, untouched.

## What the audit must verify
1. Zero regressions vs Rev 3 (the graded incumbent): fuel staging numerals
   (64/41/54/29), LOW FUEL warning on shot 4, surface diorama, chart
   fog-of-war, log contents — all unchanged from Rev 5.
2. The two Rev 5 audit defects are gone at full size AND at 256x160:
   no teal dashes on THALE/VESSA/KETH on the cover; no cyan blob on
   VARKESH on Shot 4; arc endpoints stop at orbital rims.
3. Cover reads at 250px with ONE hero focal (bold arc + ringed AURIC) and
   the 17px "→ AURIC 31 FUEL · 13s" pill legible; corona reads as a warm
   anchor, not clutter.
4. Shot 2 undiscovered worlds read at 250px (0.68 alpha + dashed rings);
   no planet vanishes into black space.
5. Shot 3 amber horizon glow reads as background depth, rover/lander
   still the surface heroes.
6. Pairwise vs Rev 3 incumbent + vs STARLIT (#138) separator: does the
   re-routed hero arc + rim termination + pill close the legibility gap
   the blind gate found? Displacement gate: APPROVE only at ≥65% pairwise
   confidence (or strictly higher verified oracle score) with zero
   regressions.

## NOT done (parent agent's job, not this build)
- No GitHub push, no submission, no Gemini audit. The audit runs in the
  parent agent's browser (Gemini 4 Neon, Thinking HIGH, same space chat).
- No bundle/transcripts: the transcript gate needs the parent's session
  bundle at submit time.
