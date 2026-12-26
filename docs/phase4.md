# Phase 4 — generative race-art exploration

Open `dist/phase4.html` offline after running `python scripts/build_phase4.py`. This is an isolated comparison lab, not a production race replay. The existing Phase 3.3 remains unchanged.

## The seven new comparison groups

- **Map scale**: the original full-route fit already uses about 95% of map width. A uniform scale and rotation of the geographic map, track, cars and event marks gives three framing alternatives without stretching, clipping turns or fabricating marina features. Tight ≈ 2% larger; atlas tilt ≈ 6%; immersive ≈ 7%. Framing is also a shared setting for the other experiments.
- **Race memory**: discrete pass-event locations persist as engraved ticks, small residual circles or a low-contrast activity contour. Historical passes and the three new pass events are deterministic simulated data. New pass locations are computed from the racing pair's crossing, not decorative coordinates. Multiple passes cluster by route distance.
- **Standings**: position numbers stay fixed. Rows slide after genuine fixture position changes; compare clean sliding, team-color edge and ivory gain mark. All options use the same race positions.
- **Race fingerprint**: 58 laps of simulated leader identity, caution and pass counts. Compare the engraved score, woven lap archive and chronology. Only completed laps contribute event/history marks; the progress line advances within the current lap.
- **Bauhaus stripes**: isolated state treatment with a red primary stripe during the race, yellow during caution, red for the final lap, and winner-team blue after the scripted win. Cream remains neutral. Compare solid state, weight change and geographic geometric flip. No mixed team colors or gradient rainbow. This fixture demonstrates palette timing, not a real yellow-flag or race-finish replay.
- **Starting grid**: five apertures, a large numerical countdown (artistic, not race telemetry), and five engraved bars. Two staggered columns, illustrative start/finish and staging locations, with cars stationary until lights out. As the race begins, the normal lap indicator returns. No countdown required for future production.
- **Speed sculpture**: compare approved expressive trails against three treatments in which speed affects trail duration, per-point luminance, and thickness. The trail remembers historical speed along its own path, so the brighter straight's wake decays naturally after braking. Braking retains team color. Speeds shown are illustrative.

The **Victory lap** tab retains the accepted Phase 3.3 sequence: the winner continues and paints the road; remaining competitors and their lights stay above it until they finish. After one complete victory lap the winner fades and the final composition remains. The standalone snapshot control saves the current art frame as PNG (A if viewing A, otherwise B).

These are independent experiments. Do not silently combine them into production without design choices. No fabricated real-race results are asserted. OSM geography is reused; timing-line/grid positions and telemetry are simulated. The actual source data has not changed.

## Build and test

`python scripts/build_phase4.py`

`python tests/phase4_smoke.py [chromium-executable]`

The browser smoke test covers all 22 variants, no-movement baseline comparison, route containment, incremental memory, three ranking swaps, grid launch, race-state palette, pace changes, winner pass, snapshot export and playback.

`python scripts/render_phase4_contact.py [output.png] [chromium-executable]` produces an actual-canvas preview of the start designs.
