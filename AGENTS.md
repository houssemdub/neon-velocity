# AGENTS.md

Guidance for AI coding agents working in **NEON VELOCITY**.

## Project Overview

Zero-build 3D WebGL synthwave arcade racer powered by Three.js (`0.160.0` via ES module importmap) and Web Audio FFT spectrum analysis.

## Repository Layout

- `index.html` — Entry point, HUD/overlay DOM, Three.js importmap, loads `styles/style.css` and `src/game.js`
- `src/game.js` — Main game loop, input handling, physics, collisions, scoring, boss AI, garage persistence, track UI
- `src/world.js` — 3D curve/hill projection (`curveOffsetX`, `hillOffsetY`, `placeOnTrack`), procedural Megacity, car/boss/enemy builders
- `src/shaders.js` — Custom GLSL `ShaderMaterial` for the curved wet-asphalt road & `RadialChromaticShader` post-FX
- `src/synth-engine.js` — `TRACKS` registry (12 MP3 tracks), Web Audio FFT spectrum/beat detection, turbine hum, spatial SFX
- `styles/style.css` — Neon arcade HUD, responsive bars, track selection cards/pills, overlays
- `assets/neon-velocity-logo.png` — Transparent RGBA title logo
- `assets/audio/*.mp3` — 12 soundtrack MP3s
- `START.bat` — Windows local HTTP server launcher
- `README.md` & `DOCS.md` — User and architecture documentation

## Running Locally

Serve the repository root over HTTP (required for ES modules and audio):

```pwsh
python -m http.server 8080
```

## Conventions

- Keep `src/world.js` curve/hill math in sync with `src/shaders.js` vertex displacement.
- When adding audio tracks to `assets/audio/`, register them in `TRACKS` in `src/synth-engine.js` with `id`, `name`, `style`, `bpm`, `src`, and `color`, and update `README.md`.
- No build step or bundler is used; keep all imports browser-compatible ES modules.
