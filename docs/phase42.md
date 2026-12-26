# Phase 4.2 — selected visual direction

Selections from the owner on 2026-12-26:

| Feature | Selected treatment |
|---|---|
| Race memory | 01 engraved pass marks (preferred, tentative) |
| Standings | 02 slide + team-color edge |
| Race fingerprint | A, the original lap progress strip and leadership history |
| Bauhaus stripes | 03 geometric flip; primary red/yellow/winner color, neutral cream |
| Start | 04 hybrid (five red apertures + countdown, then switch to the normal header) |
| Finish | Accepted winner ribbon, with unfinished drivers' own lights retained |

Map framing and speed sculpture remain open. Existing visual approvals from phase 1–3 are unchanged. The hybrid start is a scripted artistic countdown, not official timing: the apertures accumulate while the numeric count progresses from 05 to 01. At the launch, all lights go dark and 00 appears for .35 seconds; the lap counter and original progress strip resume. The grid's motion remains synchronized to lights-out. The original designs remain selectable.

Build with `python scripts/build_phase42.py`. The standalone lab opens on the hybrid starting header in B focus. Replay event, Grid detail, and Full artwork allow other views.

Run `node tests/test_phase42.cjs src/phase42.js` for deterministic countdown/renderer checks. No historical data is integrated in this lab; the next milestone is the unified race replay backed by validated positional and timing data.
