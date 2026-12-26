# Phase 2: event-light comparison lab

Phase 1 accepted appearance: illuminated asphalt, P1 racing wing, secondary team-colored lap strip, subtle braking option 03 (rear ember + trail luminance), and race date.

Build with `python scripts/build_phase2.py`, then open `dist/phase2.html` directly. No network or server is required. The build reuses the Phase 1 drawing functions and the existing OSM circuit/map assets.

- A: accepted art with the new event effect disabled.
- B: selected event effect, same scripted positions and time.
- Play loops the 12-second scenario; Jump to event pauses at a representative moment.
- Zoomed scene isolates the relevant cars. Full circuit restores all 22 cars (safety car is full circuit only).
- Use the A/B full-size switches or side-by-side. Speed defaults to 0.5×.

| Issue | Scenario | Variants |
|---|---|---|
| #6 | Overtake | Fine ring, geometric arcs, track-edge ripple |
| #7 | Lead change | Golden P1 accent, light handoff |
| #8 | Safety car | Subdued amber edges, traveling amber segments |
| #9 | Active aero | Twin thin filaments, tapered wing wake |
| #11 | Racing duel | Shared trail intensity, longer luminous traces |
| #12 | Marina reflections | Soft water reflection, fine rippling reflection |

All events and car movement are scripted visual fixtures, not actual race telemetry or an assertion that the events occurred. The water mask is the exact existing OSM-rendered water-fill pixels; buildings, piers, land and road pixels are excluded. A pixel-level test verifies that the full-screen reflection variant changes water pixels only. Pit stops require separately sourced and verified lane geometry. Race finish and final-lap treatments remain future experiments. No new effect is accepted by default.

Test: `python tests/phase2_smoke.py /path/to/chromium` (requires Playwright).
