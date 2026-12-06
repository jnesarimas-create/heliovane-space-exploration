# HELIOVANE Rev 5 — Audit Brief (vs Rev 4 commit 344e7cd)

Base: Rev 4 (344e7cd) — fuel-scarcity staging 64/41/54/29 + LOW FUEL warning,
surface diorama, chart fog-of-war. Rev 5 keeps all of that. Parent of Rev 4 is
Rev 3 (5661f17), the graded R2 entry (#183/11,434, score 705,763).

## Why Rev 5 exists
- Gemini Rev 4 audit: HOLD INCUMBENT, pairwise ~60% (<65% bar). One verified
  regression: drawMicroGrazes sliced the ✓ of "✓ FROZEN CHOIR II". Two Rev 3
  cover text grazes still unfixed (ribbon vs "320 DATA", trajectory dash vs
  "120 DATA").
- Blind gate (R2, true 256x160, sealed until reveal): STARLIT wins 3-0-1,
  HELIX draws 1-1-2. Separator in both pairs = 250px signature-element
  legibility. HELIOVANE's signature was information density that does not
  survive the downscale; STARLIT's banner/hero planet/sun/100% arc and
  HELIX's gold trajectory line do. Rev 5 direction: cleaner cover + ONE hero
  focal (bold trajectory), legibility first, depth only as background.

## Changes (2 source files + 4 screenshots)
### game/src/render-space.js
1. DELETED drawMicroGrazes + GRAZE_OFFSETS + its call (Rev 4 regression).
   No diagonal streaks remain anywhere on the cover.
2. Trajectory preview is now the cover hero focal: bow 0.22 -> 0.32 (also
   clears KETH's "✓ ✿ 120 DATA" plate — the old arc passed through world
   (624,375), plate at y 355..372; the new arc clears it by ~10 world
   units), glow under-pass (9px, teal 0.25), main dashes 2.5 -> 4.5px with
   [10,7] dash, endpoint dot r 4 -> 6.
3. NEW labelPlate() helper (exact drawLabel placement: site-diamond nudge,
   screen clamp) shared by drawLabel and labelPlateRects(); drawTrail now
   clips the drift ribbon against every world label plate (name + data,
   8-unit margin) so it passes BEHIND the plates. Fixes the ribbon crossing
   THALE's "✓ ◆ 320 DATA" plate at world (270,398) — verified numerically
   from the staged sim (probe /tmp/probe-cover.mjs: trail tail screen
   (463,304), plate screen x 401..495 y 261..276).

### game/src/render-surface.js
4. Rover Gimble-2 +25% (scale 1.25 -> 1.5625, translate y-2 keeps wheel
   bottoms on the ridge). Drill beam moved to the scaled bit tip (bx x+59,
   by y-11); drill progress ring (x+65, y-37) r20, "DRILLING…" at (x+92,
   y-33); mast shortened and anchored to the taller chassis top.
5. Descent lander +25% (scale 1.25 about its base point; feet stay on the
   ridge, dish/beacon/label scale with it).
6. Fork signs float 12px higher (plate y-92..y-66, text y-74) so the bigger
   rover's mast and drill ring clear the plate bottom; VAULT LOCKED denial
   text moved up the same 12px (y-104) to keep its 12px clearance.
7. Two distant layered horizon ridge silhouettes in drawRidge (baselines
   y≈430 and y≈465, indigo 0.5/0.65 alpha) — depth as background layers.

## Verification (all run, all recorded)
- Screenshots re-captured (Playwright Chromium, ?shot=<name>&seed=42, JPEG
  q91, 1280x720): 1-cover-flight.jpg 145,421 B; 2-sector-chart.jpg
  126,227 B; 3-surface-rover.jpg 135,752 B; 4-outer-core.jpg 167,182 B.
  All ≤256 KiB. Contact sheet (tmp/contact-sheet.png, dossier-view/v1)
  inspected: bold trajectory arc is the cover focal; no grazes on any
  plate; all four modes read distinct at ~250px.
- Playtest (capture.mjs playtest): boot flight, thrust moves ship + burns
  fuel, right-click scan, Tab chart/flight, E lands on Sable, rover drives,
  lift-off back to flight, 5 log entries. CONSOLE_ERRORS [], PAGE_ERRORS [].
- Drill (capture.mjs drill): shelf drilled, +60 DATA, -8 PWR, correct log
  line. No errors.
- Determinism double-run: MAKEFUN_OUTPUT_DIR=/tmp/mf_det_a vs /tmp/mf_det_b,
  sha256 diff EMPTY (PASS). Vendor sha dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129 (unchanged).
- Dossier 877,537 B (≤1.5 MiB). game/ 15 files, 106,685 B (≤993, ≤48 MiB).
- Kit check --worktree: 4 passed (competition_open, snapshot, license_osi,
  entrypoint), 1 failed (transcripts_present — no bundle yet, expected at
  this stage, same as Rev 4), 15 skipped, 5 submission-time checks pending
  (repo_public, repo_owner, repo_created_after_open, commit_in_repo,
  duplicate_snapshot — pass only at submission from GitHub).

## What the audit must verify
1. Zero regressions vs Rev 3 (the graded incumbent): fuel staging numerals
   (64/41/54/29), LOW FUEL warning on shot 4, surface diorama, chart
   fog-of-war, log contents — all unchanged from Rev 4.
2. The three Rev 4 audit defects are gone at full size AND at 256x160:
   no streak through "✓ FROZEN CHOIR II"; ribbon clear of "320 DATA";
   trajectory clear of "120 DATA".
3. Cover reads at 250px with ONE hero focal (bold trajectory arc) and the
   trajectory label pill "→ VARKESH 56 FUEL · 24s" legible.
4. Rover/lander visibly bigger on shot 3 at 250px; no overlap between the
   rover mast/drill ring and the DEEP FISSURE VAULT sign.
5. Horizon ridges read as background depth on shot 3, not clutter.
6. Pairwise vs Rev 3 incumbent + vs STARLIT/HELIX separators: does the
   cleaner cover + hero trajectory close the legibility gap the blind gate
   found? Displacement gate: APPROVE only at ≥65% pairwise confidence (or
   strictly higher verified oracle score) with zero regressions.

## NOT done (parent agent's job, not this build)
- No GitHub push, no submission, no Gemini audit. The audit runs in the
  parent agent's browser (Gemini 4 Neon, Thinking HIGH, same space chat).
- No bundle/transcripts: the transcript gate needs the parent's session
  bundle at submit time.
