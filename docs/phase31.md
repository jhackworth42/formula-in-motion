# Phase 3.1 — revised event lighting

Build with `python scripts/build_phase31.py` and open `dist/phase31.html`. The previous Phase 3 source and build are preserved.

- Approved pit treatment: option 03 pit-box glow; no need to compare rejected pit treatments here.
- Sector record means the fastest split time of a particular sector across the field, not the fastest full lap. A/B show the same scripted split crossing; B adds a temporary S1 BEST marker and a choice of completed-sector highlight, split-line flare, or enhanced trail following the record-setting driver. No purple lighting.
- Final lap choices: whole-track breathing, leader-following pulse, or both. Continuous smooth wave intensity, less than one cycle per second, builds throughout the compressed lap. The combination is the initial comparison, not an accepted design.
- Finish: only the winning team's ribbon, starting at the scripted control-line crossing. Non-winning car markers and trails fade over 1.25 seconds, standings remain intact, and the winner remains on the circuit. This is an artwork transition, not an actual classification sequence. The ribbon completes one sweep and holds.
- Checkered start/finish mark is visible in all full-circuit views. The location remains an illustrative estimate using the original timing-line approximation; route geometry is unchanged.

The accepted Ink Atlas, Expressive trails, P1 wing, brake flare, and no-marina-effects baseline are retained. Race inputs are synthetic. 
Browser validation: `python tests/phase31_smoke.py [chromium-executable]`.
