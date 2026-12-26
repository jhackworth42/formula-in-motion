# Phase 3 — race-event lighting lab

Approved defaults are Ink Atlas, Expressive velocity trails, Phase 1 rear flare and P1 wing, plus the selected Phase 2 race-event treatments (track-edge overtake ripple, golden P1 accent, yellow safety-car circuit without a label, twin aero filaments, shared duel intensity). Phase 3 isolates only new effects; A/B both use the approved visual baseline.

Build with `python scripts/build_phase3.py`. Open `dist/phase3.html` offline. Each tab has three independently selectable effects, synchronized A/B views, event jump, timeline and playback speeds. The pit and sector tabs permit a close-up; final lap and finish use full circuit.

| Event | 01 | 02 | 03 |
|---|---|---|---|
| Pit stop | Team-color lane | Following filament | Pit-box glow |
| Sector record | Ivory pulse | Team-color pulse | Twin edge pulse |
| Final lap | Progressive track edges | Ivory road luminance | Traveling reveal |
| Finish | Traveling ivory pulse | Winner-color ribbon | Twin edge wave |

The same OSM XML source tile extracts as the original map contain connected Pit Lane ways 176695254, 176695255 (tunnel), 176695253. Their shared endpoint nodes match the existing circuit and the same local equirectangular projection is used. `scripts/extract_pit_lane.py` reproduces the checked-in `data/pit-lane.json` from these extracts. The pit box position is illustrative rather than a team-specific garage location. The timing-line location is estimated along the mapped centerline using the circuit diagram and nominal sector lengths (1.203, 2.349, 1.729 km), not surveyed timing-loop coordinates. Race events, car speeds and standings are synthetic. The final lap and pit journey are time-compressed for comparison, not actual race replays. No marina effect or new artistic treatment is approved until the user chooses.

Test with `python tests/phase3_smoke.py [chromium-executable]` (Playwright). Verifies all 12 variants, identical pre-event A/B, pit endpoint continuity, stationary pit box, the mapped tunnel, lap counter transition, finish fade, playback.
