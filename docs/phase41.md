# Phase 4.1 — focused comparison lab

Run `python scripts/build_phase41.py` and open `dist/phase41.html` offline. No production art changes; Phase 4's full composition, timeline and variants are retained.

The lab opens on **Race memory** in **Focus on effect / All options**, with baseline and every candidate side by side. Focus is a presentation camera over the same original artwork coordinates; the selected area is rendered at a larger resolution, not an inaccurate crop of generated track geometry.

- Map scale: entire map window without header/standings.
- Race memory: fixed overtake location; only the two involved drivers are rendered in the live view. Historical pass cluster mode hides all racing cars. Permanent marks remain tied to the true simulated event location.
- Standings: enlarged six-row window follows the next/recent positional exchange.
- Race fingerprint: header close-up with the original lap number and line, synchronized across variants.
- Bauhaus stripes: lower-right geometric corner, no distracting car trails.
- Race start: enlarged header (starting lights/countdown), or Grid detail to track all 22 cars at launch.
- Speed sculpture: PIA alone, with a dynamic common camera framing the full maximum-length trail.
- Victory lap: common camera follows the winner and any passing cars; choose Entire circuit or let the ribbon finish to see the full circuit.

Choose Compare this on a candidate to switch to a large A/B comparison; All options restores the synchronized gallery. Full artwork restores the original art in A/B or individually. Replay event plays a short interval around the selected jump-to moment, rather than replaying the entire fixture (the start/speed clip includes their complete motion). Save current artwork always exports the full 1920×1080 selected art, even while focused. C opens the comparison gallery, F switches focus/full art, A and B select individual views, Space toggles playback.

All motion/events remain simulated. The unrelated cars are omitted only from the focused visual study; actual full artwork is unaffected. The browser test checks distinct synchronized canvases across all groups, dynamic focus, playback, snapshot, and pixel-equivalent Phase 4 full artwork for an identical scenario/time/variant.

`python tests/phase41_smoke.py [chromium-executable]`
