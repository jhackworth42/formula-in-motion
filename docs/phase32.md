# Phase 3.2 — full final-lap light and orderly finish

Build with `python scripts/build_phase32.py` and open `dist/phase32.html`. Phase 3.1 remains available unchanged.

- Final lap: as lap 58 begins, illuminate the entire OSM circuit immediately over a short ease-in. Compare full-circuit steady ivory illumination with slow full-circuit pulsing. Both remain bright throughout lap 58; the road alone is lit, not the surrounding geographical details. No fast flashing.
- Finish: in the 27-second time-compressed comparison, the winner crosses at 3s and the last car crosses at 14s. Each driver fades their car and trail individually over 0.8s after crossing; no car is hidden before its crossing. The blue Red Bull winner-color ribbon begins after the last fade at 14.8s, travels once along the full centerline over 7.2s and holds. The winner, like all other drivers, fades after crossing; final classification remains in the standings. The time/count are scripted visual examples, not historical telemetry.
- Added finish checkpoints: winner crosses, field finishing, all finished, ribbon complete.
- Retains checkered control line, accepted pit-box glow and earlier sector record comparisons. Exact OSM centerline is preserved; start/finish point is illustrative.

Browser test: `python tests/phase32_smoke.py [chromium-executable]`. Confirms broad circuit brightness coverage, no early car fade, no premature ribbon, all 22 crossed and faded before the sweep, and a complete post-race ribbon.
