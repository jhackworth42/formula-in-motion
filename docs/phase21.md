# Phase 2.1 — map and motion studies

Build a portable offline preview with `python scripts/build_phase21.py`. Open `dist/phase21.html`. Ink Atlas (02) and Expressive velocity (02) are the approved defaults for all event previews. The map tab compares the previous road rendering against five variants on identical geographic geometry. Use the selected map and trail buttons to carry the choices into the individual effect tabs (session only). The speed tab compares fixed duration against two velocity profiles using a deterministic synthetic acceleration/braking test. Playback is slowed by default for inspection; all effects are synthetic, not verified race telemetry.

Retained designs: track-edge overtake ripple, gold P1 accent, full-circuit yellow under safety car (unlabelled car, no SC text), twin thin DRS filaments, shared duel intensity, Phase 1 rear brake flare. Removed marina reflections. Existing phase 1 and 2 previews remain unchanged. Map variants alter only visual styling, not track coordinates or geographic feature positions.

Browser smoke test: `python tests/phase21_smoke.py [chromium-executable]`.
