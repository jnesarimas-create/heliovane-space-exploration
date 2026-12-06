# HELIOVANE Rev 7 — Audit Brief (vs Rev 6 commit ab0f8c6)

Base: Rev 6 (ab0f8c6) — hero arc re-routed to ringed AURIC, rim termination
+ plate clipping, 17px pill, corona, chart 0.68 + dashed uncharted rings,
amber horizon glow. Rev 7 keeps ALL of that. Graded incumbent is Rev 3
(5661f17), R2 #183/11,434, score 705,763.

## Why Rev 7 exists
- Gemini Rev 6 audit (~08:18 WIB Dec 6): HOLD INCUMBENT, pairwise ~78% vs
  Rev 3 (BETTER by a wide margin), ~54% vs STARLIT #138, ~66% vs Top-200
  cut. Single hero focal genuinely achieved (bold arc + ringed AURIC +
  17px pill). All 7 planet labels verified CLEAN. Both Rev 5 defects gone.
  Gate fails on ONE verified new collision: the thick teal trajectory
  dash on the cover slices through the IRON BLOOM anomaly diamond and
  draws over the B and L of "✓ IRON BLOOM". The probe missed it because
  labelPlateRects() clipped only WORLD plates, not anomaly site
  labels/diamonds.
- Blind gate (R2, true 256x160): STARLIT wins 3-0-1, HELIX draws 1-1-2.
  Separator in both pairs = 250px signature-element legibility.
- Probe-verified Rev 6 collision before the fix (/tmp/probe7.mjs, staged
  sim): cover curve through IRON BLOOM diamond centre at 1.4 world units,
  diamond hit at t=0.19, plate hit at t=0.24; the arc passed THROUGH the
  anomaly instead of behind it.

## Changes (2 source files + 3 screenshots; shot 3 byte-identical)
### game/src/render-space.js
1. CRITICAL — labelPlateRects() now clips anomaly sites too: every
   in-frame anomaly diamond (rotated 10x10 square, half-diagonal ~7.07)
   AND every discovered-site label plate are appended to the clip set,
   mirroring drawSites exactly (screen guard, banner shift, ship shift).
   Both drawTrail and the trajectory clip use this one set, so no dash,
   glow pixel, or ribbon can strike a diamond or an anomaly label —
   the Rev 6 gap (world plates only) is closed by construction.
   Diamond clip margin is 6, not 8: a diamond's axis-aligned bounding box
   over-covers its corners, and M=8 hid the arc where it passed 17+
   units from the diamond centre. The diamond's true extent is ±7.07
   and the widest stroke is 4.5 half-width, so ±13.07 still covers
   diamond + glow with 1.5 slack and zero overlap is preserved.
2. Trajectory bow 0.32 -> 0.20 (Gemini: -0.08 inward toward the central
   star, then a further -0.04 from the probe: at 0.24 the arc still
   threaded IRON BLOOM's diamond clip rect, leaving a 24.3% hidden run
   with min distance 11.1 to the diamond centre; at 0.20 the arc clears
   the diamond entirely — min distance 16.0). The clip is the hard
   guarantee; the bow keeps the arc's hidden run short so it reads as
   passing BEHIND the labels, not as a broken arc. Bow 0.16 was tried
   on paper and rejected: same IRON BLOOM plate run, flatter arc.
   Moving the IRON BLOOM label left was rejected: the moved plate
   (screen ~200-332, 303-326) would collide with the ECHO callout box
   (screen ~12-312, 313-337).
3. Trajectory pill offset + leader tick: the 17px "→ AURIC 31 FUEL · 13s"
   pill is now offset 150px LEFT of the arc point (screen space) into
   open dark space — below SCAN 45% on the cover, clear of the pulsar
   jets on Shot 4 — with a 1.5px hairline leader tick from the pill's
   right edge back to the arc point (drawn first so the pill plate caps
   the tick's start). Rev 6's pill sat ON the dashes and occluded its
   own hero arc on both zoomed shots; the glowing teal arc now runs
   unbroken (modulo label occlusions) from Vane-04 to the rim.
   NOTE for the audit: the Shot 4 pill was ALREADY 17px bold in Rev 6
   (drawSpace calls drawScreenTag with 'bold 17px monospace' for
   _trajLabel on both shots) — the Rev 6 audit's "12px" claim about the
   Shot 4 pill is inaccurate; only its position changed in Rev 7.
   Verified visually: Shot 4 pill is the same size as the cover pill.
4. Cover central star core brightened (cover only): crisp warm
   ivory-gold disc r=12 at 0.9 alpha + 0.36 inner halo (r=40 gradient)
   inside the existing soft 0.30 corona, drawn before the brass beacon
   ring (which keeps its outline on top of the disc). The star now reads
   as a vivid spatial anchor even at 256x160 without competing with
   AURIC. Corona clear of the Slipstream corridor (unchanged from Rev 6).

### game/src/render-chart.js
5. Shot 2 — gold Slipstream arc terminates at the target's name-plate
   top: the quadratic is scanned from t=1 down for the largest t outside
   the expanded VARKESH name-plate rect (plate geometry replicated
   exactly from chartLabel, including the site-nudge) and >= 18 world
   units from the target, then subdivided (de Casteljau). The full-length
   arc entered through the K/E of VARKESH's label because it approaches
   almost vertically from the corridor control point; it now ends at the
   plate top, just above the rim. The SLIPSTREAM route tag still sits at
   the full curve's midpoint (t=0.5). The direct vermilion line is
   unchanged (it already clears the plate to the left).

## Verification (all run, all recorded)
- Geometry probe (/tmp/probe7.mjs, both zoomed shots, bow 0.20, MD=6):
  - Cover: ctrl (265,517), tEnd 0.837. Pill screen (314.7,426.1), rect
    (194-435, 413-435), ZERO overlaps vs every world plate / site
    diamond / site plate / scan label; leader tick ZERO hits. IRON BLOOM
    min distance to diamond centre 16.0 at t=0.24 (was 1.4 in Rev 6).
    Corridor (gold Slipstream) zero site hits.
  - Outer-core: ctrl (825,360), tEnd 0.731. Pill screen (379.1,365.8),
    rect (253-505, 353-375), ZERO overlaps; leader ZERO hits. No site
    hits on the drawn curve. Ember Vent min distance 72.5.
  - Hidden runs (arc inside a clip rect — i.e. passing BEHIND a label,
    the established occlusion pattern, NOT overlap): cover [0.131-0.218]
    THALE data plate, [0.219-0.229] diamond-corner sliver, [0.267-0.368]
    IRON BLOOM plate; longest run 0.101 of t. Outer-core [0.629-0.731]
    VARKESH name plate (arc tail, same as Rev 6).
  - HONEST NOTE on the probe's siteHits: it still lists IRON BLOOM
    diamondHitAtT 0.21 / plateHitAtT 0.26. Those are RAW-curve square
    tests (9-unit margin, pre-clip geometry), NOT rendered pixels — the
    renderer clips the stroke against the exact plate/diamond rects, so
    zero pixels are drawn over them. The rendered screenshots are the
    ground truth (see pixel check below).
- Pixel-level IRON BLOOM check (rendered cover JPEG, teal-dash detector):
  teal pixels inside the diamond interior 49 (Rev 6, defective) -> 2
  (Rev 7, JPEG noise around the outline). Plate top/bottom/left/right
  strips show only glyph-edge JPEG ringing plus the arc segment ABOVE
  the plate (outside the rect). Zoomed 4x crop (tmp/ironbloom-zoom.png)
  viewed: diamond dark-interior clean, "✓ IRON BLOOM" fully legible,
  no dash over any letter. 100% clean at full size AND at 256x160.
- Pixel-level Shot 2 VARKESH check: 4 gold pixels in the label text
  band (JPEG noise). Zoomed 4x crop (tmp/varkesh-chart-zoom.png)
  viewed: "VARKESH" clean, gold dashes end above the label, vermilion
  line stops at the rim.
- Screenshots re-captured (Playwright Chromium, ?shot=<name>&seed=42,
  JPEG q91, 1280x720): 1-cover-flight.jpg 149,715 B; 2-sector-chart.jpg
  126,740 B; 3-surface-rover.jpg 137,782 B (BYTE-IDENTICAL to Rev 6 —
  no surface changes, deterministic re-capture); 4-outer-core.jpg
  166,930 B. All ≤256 KiB. Contact sheet (tmp/contact-sheet.png,
  dossier-view/v1) inspected: ONE hero focal (bold arc + ringed AURIC),
  pill legible with leader tick, star core bright, all four modes
  distinct at ~250px.
- 256x160 blind-scale check (tmp/blind7/*-256x160.png, viewed): cover
  IRON BLOOM diamond + label 100% clean, pill legible, arc + AURIC read
  as one focal; chart VARKESH label clean, gold arc ends at the plate;
  surface unchanged; Shot 4 pill legible left of the arc, VARKESH name
  clean, arc stops at the rim.
- Playtest (capture.mjs playtest): boot flight, thrust moves ship +
  burns fuel, right-click scan, Tab chart/flight, E lands on Sable,
  rover drives to -270, lift-off back to flight, 5 log entries.
  CONSOLE_ERRORS [], PAGE_ERRORS [], local requests only.
- Drill (capture.mjs drill): shelf drilled, +60 DATA, -8 PWR, correct
  log line. No errors.
- Determinism double-run: MAKEFUN_OUTPUT_DIR=/tmp/mf_det_a vs
  /tmp/mf_det_b, sha256 diff EMPTY (PASS). Vendor sha
  dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129
  (unchanged).
- Dossier 897,517 B (≤1.5 MiB, generated by the double-run). game/ 15
  files, 152K (≤993, ≤48 MiB).
- Kit check --worktree: 4 passed (competition_open, snapshot,
  license_osi, entrypoint), 1 failed (transcripts_present — no bundle
  yet, expected at this stage, same as Rev 4/Rev 5/Rev 6), 15 skipped,
  5 submission-time checks pending (repo_public, repo_owner,
  repo_created_after_open, commit_in_repo, duplicate_snapshot — pass
  only at submission from GitHub).

## What the audit must verify
1. Zero regressions vs Rev 3 (the graded incumbent): fuel staging
   numerals (64/41/54/29), LOW FUEL warning on shot 4, surface diorama,
   chart fog-of-war, log contents — all unchanged from Rev 6.
2. THE Rev 6 audit defect is gone at full size AND at 256x160 —
   explicit per-label + per-anomaly collision check: IRON BLOOM diamond
   + "✓ IRON BLOOM" label 100% clean on the cover (no teal dash on the
   diamond, no dash over any letter); FROZEN CHOIR II, EMBER VENT and
   every other anomaly diamond/label clean on both zoomed shots; all 7
   planet name + data plates clean (THALE, VESSA, KETH, HALCYON, AURIC,
   IOLANTHE, VARKESH, SABLE).
3. Cover reads at 250px with ONE hero focal (bold arc + ringed AURIC),
   the offset 17px "→ AURIC 31 FUEL · 13s" pill legible with its leader
   tick, the brightened star core a vivid anchor not clutter; the arc
   passing BEHIND the THALE and IRON BLOOM plates reads as occlusion,
   not a broken arc.
4. Shot 2: gold Slipstream arc terminates at the VARKESH name-plate top
   with zero gold on the label; the direct vermilion line still clears
   the plate; undiscovered worlds still read at 250px (0.68 + rings).
5. Shot 4: "→ VARKESH 14 FUEL · 6s" pill sits cleanly left of the arc
   (17px bold, same size as the cover pill), leader tick to the arc,
   VARKESH name + "✓ ✦ 900 DATA" clean, arc stops at the rim.
6. Pairwise vs Rev 3 incumbent + vs STARLIT (#138) separator: does the
   IRON BLOOM fix + pill offset + star core close the remaining gap the
   Rev 6 audit priced at ~54% vs STARLIT? Displacement gate: APPROVE
   only at ≥65% pairwise confidence (or strictly higher verified oracle
   score) with zero regressions.

## NOT done (parent agent's job, not this build)
- No GitHub push, no submission, no Gemini audit. The audit runs in the
  parent agent's browser (Gemini 4 Neon, Thinking HIGH, same space chat).
- No bundle/transcripts: the transcript gate needs the parent's session
  bundle at submit time.
