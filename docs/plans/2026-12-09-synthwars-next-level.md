# SynthWars Next-Level Upgrade Plan

## Goal
Elevate `SynthWars` from a 3D arcade prototype into a cohesive, high-immersion synthwave racer with living megacity visuals, multi-camera perspectives, rival traffic takedowns, boss shockwave mechanics, and a clean modular architecture.

## Architecture & File Boundaries
1. **`world.js` (New Module)**:
   - Encapsulates procedural 3D environment & entity builders:
     - **Neon Megacity Skyline**: Procedural skyscrapers with glowing window-grid textures flanking the highway.
     - **Beat-Synced Sky Searchlights**: Rotating volumetric-style laser cones sweeping the horizon on beat drops and Fever mode.
     - **Detailed Vehicles & Enemies**: `buildCarBody(carId, isGhost)`, `buildBossShip()`, `spawnObstacle(kind, zPos)`, `buildRivalRacer()`, and `buildShockwaveRing()`.
     - **3D Curve & Hill Math**: `curveOffsetX(z)`, `hillOffsetY(z)`, `placeOnTrack(obj, tx, ty, tz)`.
2. **`index.html` & `style.css`**:
   - **SVG Arc Speedometer**: Live needle + glowing arc gauge synced to KM/H and Nitro.
   - **MP3 Track Progress Bar**: Slim neon progress bar showing current track playback position.
   - **Camera Toggle (`V`) & Fever Badge**: HUD controls hint + Fever state indicator.
3. **`game.js`**:
   - **3 Camera Modes (`V`)**: Chase Cam, Low Bumper Cam (maximum speed sensation), and Cinematic Wide Cam.
   - **Rival Cyber-Racers (Arcade)**: AI traffic cars cruising ahead with tail-light trails; close pass = `SLIPSTREAM! +200`, Overdrive/Nitro ram = `TAKEDOWN! +600`.
   - **Boss Shockwave Rings**: Boss fires expanding ground shockwave rings on beat drops that players jump over (`Shift`/`F`).
   - **Hyper Fever (`x6+` Combo)**: Activates sky searchlights and boosted visual energy.
   - **Free Roam Preservation**: Zero obstacles, zero rival traffic, zero boss — pure open highway joy.
4. **Verification**:
   - `node --check` on `synth-engine.js`, `shaders.js`, `world.js`, and `game.js`.
