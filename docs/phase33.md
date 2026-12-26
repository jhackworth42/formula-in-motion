# Phase 3.3 — Winner paints the circuit during a victory lap

Build `python scripts/build_phase33.py` and open `dist/phase33.html` offline. Phase 3.2 remains available.

The finish scene opens paused shortly before the winner crosses. Play the scene or use the finish checkpoints. The accepted cartography, typography, motion, pit box, sector comparisons, and full-circuit final-lap treatments are unchanged.

- At the first checkered-line crossing, the winner starts a continuous victory lap and stays visible with its P1 wing. The persistent, team-colored road ribbon is computed directly from the winner's travelled distance and starts at the checkered line, not ahead of the car.
- Each other car retains its own livery and trail ABOVE the colored road; its body and trail fade individually after its own crossing. The winner's extra lap does not change the race classification. A slight lateral separation at close passes keeps the two vehicles legible.
- The scripted late backmarkers allow the winner to pass unfinished cars as the ribbon grows. The winner gradually slows, finishes one complete victory lap, then fades; the completed team-color ribbon remains. Timing and car positions are illustrative, not historical telemetry.
- The finish checkpoints cover the first crossing, an unfinished backmarker pass, the field finishing, all contenders classified, and the completed ribbon.
- The baseline shares the scripted trajectory with celebration effects disabled. The B · Variant button provides the full-size view.

The test verifies that the full road brightens in the final lap, the ribbon tracks winner progress monotonically from the first finish, both cars remain visible during passes, other cars disappear only after their respective crossings, and the entire ribbon stays visible at the end. Run `python tests/phase33_smoke.py [chromium-executable]`.
