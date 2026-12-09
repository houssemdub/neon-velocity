# Neon Velocity Technical Documentation

## Project Structure

| File | Responsibility |
|---|---|
| `index.html` | HUD layout, SVG/DOM overlays, Cyber Garage UI, ES module importmap (`three@0.160.0`) |
| `styles/style.css` | Neon arcade HUD styling, responsive bars, overlays, animations |
| `src/game.js` | Main game loop, input handling, physics, collision, scoring, boss AI, persistence |
| `src/world.js` | 3D curve/hill projection, procedural Megacity skyscrapers, searchlights, car/boss/enemy builders |
| `src/shaders.js` | Custom GLSL `ShaderMaterial` for the curved wet-asphalt road & `RadialChromaticShader` post-FX |
| `src/synth-engine.js` | Exact `.mp3` playback, Web Audio FFT spectrum & beat detection, turbine hum, spatial SFX |
| `start.bat` | Local HTTP server launcher on port `8080` (`python`, `py`, or `npx serve`) |

---

## Audio Engine (`src/synth-engine.js`)

`SynthEngine` routes 12 HTML5 `<audio>` tracks in `assets/audio/` (spanning Synthwave, Outrun, Darksynth, Electro, Sunset, Hard Shuffle, Night Drive, and Cyberpunk) through a Web Audio graph:

```text
Audio Element -> MediaElementAudioSourceNode -> musicGain -> AnalyserNode (fftSize=256) -> destination
SFX Oscillators -> sfxGain -> destination
Turbine Oscillators (sawtooth + triangle) -> BiquadFilter (lowpass) -> engineGain -> destination
```

- **Spectrum & Beat Detection (`getSpectrum`)**: Averages 128 frequency bins into `bass` (0–7), `mid` (8–31), and `high` (32–71), plus a `beatDrop` onset trigger (`bass - prevBass > 0.11 && bass > 0.42` with a `260ms` cooldown).
- **Dynamic Turbine (`updateEngine`)**: Modulates pitch and lowpass cutoff continuously with vehicle speed.
- **Spatial Whoosh (`playWhoosh(pan)`)**: Uses `StereoPannerNode` to pan near-miss and slipstream audio left/right based on relative X offset.

---

## 3D World & Shader Pipeline (`src/world.js`, `src/shaders.js`)

### Curved & Hilly Highway
The highway keeps the player car at `z = 0` for crisp steering and exact collision math while bending the world ahead using matching formulas in `src/shaders.js` (GLSL vertex shader) and `src/world.js` (`curveOffsetX`, `hillOffsetY`, `placeOnTrack`):

- Horizontal curve: `curve * pow(max(0, -z) / 95, 1.85)`
- Vertical hill: `hill * sin(dist * 0.024 + hillPhase) * smoothstep(0, 38, dist)`

### Post-Processing Stack (`src/game.js`)
1. `RenderPass`
2. `UnrealBloomPass` (`strength: 0.38`, `radius: 0.3`, `threshold: 0.72`)
3. `ShaderPass(RadialChromaticShader)` — applies chromatic aberration and 4-tap radial speed blur driven by `uBoost` and `uHit`.

### Dynamic Biomes
Every `4,500` score points cycles through 3 biomes (`OUTRUN`, `MEGACITY`, `HYPERGRID`), smoothly lerping road grid color, sun reflection color, fog color, and rail color.

---

## Gameplay Systems (`src/game.js`)

- **Obstacles (`createObstacleMesh`)**:
  - `drone`: V-wing hunter drone with lateral sine strafing.
  - `mine`: Rotating spiked plasma core with containment ring.
  - `barricade`: Twin-pylon horizontal laser barrier (jumpable when `carY >= 1.75`).
  - Only `4` obstacles are active at score `0`, scaling up to `11` (`4 + floor(score / 1500)`).
- **Synth Gates & Overdrive**: Passing a gate awards `+250 * combo` (2x in Overdrive), `+18` Nitro, `+1` Cannon ammo (max `5`), and `+25%` Overdrive charge. Reaching `100%` activates `7s` of Overdrive (invincibility + obstacle smashing for `+400 * combo`).
- **Rival Bosses**: Spawn at `3,500` score (and every `+5,000` after defeat). Bosses fire telegraphed laser lanes (`warn` -> `fire`) and beat-triggered expanding **Shockwave Rings** (`shockwaveRing`).
- **Rival Cyber-Racers**: AI traffic cars in Arcade mode; passing closely triggers `SLIPSTREAM! +200 * combo`, and ramming during Boost/Overdrive triggers `TAKEDOWN! +600 * combo` with a `35ms` hit-stop freeze.
- **Persistence (`localStorage`)**:
  - `neonvelocity_highscore_v1`: Best score.
  - `neonvelocity_garage_v1`: Credits, unlocked cars, equipped car, and selected neon trail.
