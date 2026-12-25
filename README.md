# Formula in Motion

A living digital motorsport artwork. The first edition is a map-led Swiss/Bauhaus interpretation of Yas Marina, Abu Dhabi, using its real circuit and mapped marina landscape. Small vector F1 silhouettes leave selectable, fading trails along their actual paths.

![Static preview](assets/preview.jpg)

## Run the prototype

Open `index.html` in a current browser. For a local web server:

```bash
python3 -m http.server 8000
# Open http://localhost:8000
```

No network access is needed to run this prototype. Select any of nine presets, mix silhouette and trail styles, change size and trail duration, adjust speed, or enter fullscreen. If a file viewer disables JavaScript, the embedded static image remains visible.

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
- Large red lap number, engraved red progress rule with amber example safety-car laps, bold diagonal red/cream stripes.
- Entire circuit dominates the composition; standings run the full left side.
- Default wing glyph abstracts the front and rear wings into a small luminous marker (11 design pixels). Other silhouettes remain available.
- Trails are separate from the car icons; multiple designs can be mixed.

## Status and next steps

The circuit path uses actual OSM coordinates and is closed. The current scene uses **simulated** vehicles, timing, gaps, and team-code markers. It is not a historical 2026 replay. The lap-progress rule advances with simulated leader distance; amber laps are illustrative, not verified race events. The current level of detail is map-derived, not a surveyed engineering model.

1. Add an authorized historical race telemetry ingest; validate coverage, gaps, timestamps, units, and attribution.
2. Match GPS positions to the projected circuit and preserve pit-lane positions.
3. Replace simulated standings and team markers with verified, authorized race data and assets.
4. Implement variable-length position-history trails, braking and overtaking effects.
5. Test smooth motion, typography, color contrast, and fullscreen display at 4K.

## Data and rights

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), licensed under the Open Database License (ODbL). See `data/PROVENANCE.md`. Constructor branding and Formula 1 trademarks belong to their respective owners; this prototype uses demo codes/colors, not licensed official logos. No affiliation implied. Confirm rights before commercial distribution.
