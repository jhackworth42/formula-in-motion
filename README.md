# Formula in Motion

A living digital motorsport artwork. The first edition is a map-led Swiss/Bauhaus interpretation of Yas Marina, Abu Dhabi, using its real circuit and mapped marina landscape. Small vector F1 silhouettes leave selectable, fading trails along their actual paths.

![Static preview](assets/preview.jpg)

## Run the prototype

Open `index.html` in a current browser. For a local web server:

```bash
python3 -m http.server 8000
# Open http://localhost:8000
```

No network access is needed to run this prototype. Playback starts paused; use the red Play button in the sticky top toolbar or press Space. Select any of nine presets, mix silhouette and trail styles, change size and trail duration, adjust speed, or enter fullscreen. If a file viewer disables JavaScript, the embedded static image remains visible.

Build a portable single-file version after modifying the source:

```bash
python3 scripts/build.py
python3 -m unittest discover -s tests
```

## Project structure

- `src/`: HTML template and Canvas 2D motion renderer.
- `data/`: route coordinates and geographically derived map SVG.
- `assets/`: static preview; the full animated comparison is retained in the separate downloadable project bundle.
- `index.html`: static app entry point; standalone export is built into `dist/index.html`.
- `scripts/build.py`: deterministic packaging into the standalone preview.
- `tests/`: data and build consistency tests.

## Design decisions

- Deep black ground, charcoal context, ink-blue water, cream racing line.
- Large red lap number, engraved red progress rule with amber example safety-car laps, bold parallel red/cream stripes that bleed off the lower-right edges.
- Entire circuit dominates the composition; standings run the full left side.
- Default wing glyph abstracts the front and rear wings into a small luminous marker (11 design pixels). Other silhouettes remain available.
- Trails are separate from the car icons; multiple designs can be mixed. The current simulated leader is labeled P1 on the track and highlighted in the dynamically sorted standings. Select label + ring, ring only or off.

## Status and next steps

The circuit path uses actual OSM coordinates and is closed. The current scene uses **simulated** vehicles, timing and gaps; constructor identities follow the published 2026 entry list. It is not a historical 2026 replay. The offline HTML has passed a real Chromium smoke test (local file playback, embedded font/logo loading, pause and car style switches). Run `python tests/browser_smoke.py /path/to/chromium` with Playwright installed to reproduce. The lap-progress rule advances with simulated leader distance; amber laps are illustrative, not verified race events. The current level of detail is map-derived, not a surveyed engineering model.

1. Add an authorized historical race telemetry ingest; validate coverage, gaps, timestamps, units, and attribution.
2. Match GPS positions to the projected circuit and preserve pit-lane positions.
3. Replace simulated standings and team markers with verified, authorized race data and assets.
4. Implement variable-length position-history trails, braking and overtaking effects.
5. Test smooth motion, typography, color contrast, and fullscreen display at 4K.

## Typography and team emblems

- Geometric title uses Jost Bold with its built-in single-storey a; the lap number uses Jost Bold Italic and standings use Manrope. Font licenses are under `assets/fonts/` and embedded in the portable brand pack.
- The 11 constructor emblems come from [this 2026 logo collection](https://github.com/teresakrchen/f1-team-logo-2026); constructor assignments are based on the [2026 Formula 1 teams list](https://www.formula1.com/en/teams). Three transparent PNG emblem sets (artwork colors, ivory, source) are selectable; users can also load a local custom PNG for any team for the current session. Selected monochrome logos are tinted to suit the artwork. All logos retain their original mark geometry; this is a visual prototype, not licensed commercial branding.
- `python scripts/build_brand.py` creates `data/brand.js` from local assets (Pillow and fontTools required). `python scripts/render_preview.py` rebuilds the static fallback (Pillow and Inkscape required).
- The existing circuit geometry and the wing-glyph/trail system are unchanged.

## Data and rights

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), licensed under the Open Database License (ODbL). See `data/PROVENANCE.md`. Constructor branding and Formula 1 trademarks belong to their respective owners; this prototype uses constructor emblem images for design review, not licensed commercial branding. No affiliation implied. Confirm rights before commercial distribution.
