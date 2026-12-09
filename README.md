<p align="center">
  <img src="assets/neon-velocity-logo.png" alt="NEON VELOCITY" width="520" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Three.js-0.160.0-00f0ff?style=for-the-badge&logo=threedotjs&logoColor=white&labelColor=0d061f" alt="Three.js" />
  <img src="https://img.shields.io/badge/WebGL-Shaders-ff2a85?style=for-the-badge&logo=webgl&logoColor=white&labelColor=0d061f" alt="WebGL" />
  <img src="https://img.shields.io/badge/Web_Audio-FFT_Beat_Sync-9d4edd?style=for-the-badge&labelColor=0d061f" alt="Web Audio FFT" />
  <img src="https://img.shields.io/badge/Soundtrack-12_Tracks-ffe600?style=for-the-badge&labelColor=0d061f" alt="12 Tracks" />
  <img src="https://img.shields.io/badge/Build-Zero_Setup-00ff9d?style=for-the-badge&labelColor=0d061f" alt="Zero Build" />
  <img src="https://img.shields.io/badge/Release-v1.0.0-f72585?style=for-the-badge&labelColor=0d061f" alt="v1.0.0" />
</p>

<p align="center">
  <a href="https://houssemdub.github.io/neon-velocity/">
    <img src="https://img.shields.io/badge/▶_PLAY_NOW-NEON_VELOCITY_LIVE-00f0ff?style=for-the-badge&labelColor=ff2a85" alt="Play Now" />
  </a>
</p>

# NEON VELOCITY // Overdrive

A 3D WebGL synthwave arcade racer powered by Three.js and Web Audio FFT spectrum analysis. Drive a curved, hilly neon highway synced to the soundtrack, thread Synth Gates to charge Overdrive and your Pulse Cannon, battle Rival Bosses, or chill in Free Roam mode.

## Quick Start

1. Double-click [start.bat](start.bat) (requires Python or Node.js `npx` in `PATH`), **or** run a local HTTP server from the project folder:
   ```pwsh
   python -m http.server 8080
   ```
2. Open `http://localhost:8080` in a modern browser.
3. Choose a car in the **Cyber Garage**, pick a **Track**, select **Arcade Battle** or **Free Roam**, and click **IGNITE ENGINE**.

> **Note:** An HTTP server is required because browser ES modules and Web Audio `MediaElementAudioSourceNode` do not load over `file://`.

## Game Modes

- **Arcade Battle**: Progressive obstacle ramp (4 active at start, scaling up to 11), AI Rival Cyber-Racers (`SLIPSTREAM!` & `TAKEDOWN!`), Rival Boss battles (`GARY-01` / `DAVID-X`) with laser lanes and shockwave rings, 3–4 Shields, Credits, and High Score tracking.
- **Free Roam (Chill)**: Open highway with zero obstacles, zero rivals, and zero bosses — just Synth Gates, Collectible Orbs, Jump Pads, 3D curves/hills, and music.

## Controls

| Key | Action |
|---|---|
| `A` / `D`, `Q` / `D`, `←` / `→` | Steer |
| `W` / `Z` / `↑` / `Space` | Nitro Boost |
| `S` / `↓` | Brake |
| `Shift` / `F` | Jump (clears ground hazards & shockwaves) |
| `E` / `Left Click` | Fire Pulse Cannon |
| `V` | Cycle Camera (`CHASE` / `BUMPER` / `WIDE`) |
| `1` – `3` | Switch MP3 Track |
| `M` | Mute / Unmute Audio |
| `P` / `Esc` | Pause / Resume |
| `R` | Restart after Crash |
| `Backspace` | Return to Title / Garage |

## Soundtrack

1. **Cyber Duel** (`assets/audio/Cyber Duel.mp3`)
2. **Laser Horizon** (`assets/audio/Laser Horizon.mp3` — auto-plays by default)
3. **Neon Overdrive** (`assets/audio/Neon Overdrive.mp3`)
4. **Turbo Midnight** (`assets/audio/Turbo Midnight.mp3` — Darksynth, 118 BPM)
5. **Chrome Pulse** (`assets/audio/Chrome Pulse.mp3` — Electro, 136 BPM)
6. **Solaris Drift** (`assets/audio/Solaris Drift.mp3` — Sunset, 104 BPM)
7. **Neon Shuffle** (`assets/audio/Neon Shuffle.mp3` — Hard Shuffle, 140 BPM)
8. **Hardline Step** (`assets/audio/Hardline Step.mp3` — Hard Shuffle, 142 BPM)
9. **Midnight Cruise** (`assets/audio/Midnight Cruise.mp3` — Night Drive, 98 BPM)
10. **Velvet Highway** (`assets/audio/Velvet Highway.mp3` — Night Drive, 102 BPM)
11. **Chrome Ghost** (`assets/audio/Chrome Ghost.mp3` — Cyberpunk, 128 BPM)
12. **Protocol Zero** (`assets/audio/Protocol Zero.mp3` — Cyberpunk, 130 BPM)

## Cyber Garage

Earn Credits (`CR`) from runs (`max(10, floor(score / 20))`) to unlock cars and neon trail colors:

| Car | Cost | Stats |
|---|---|---|
| **Interceptor** | Free | Balanced speed & handling (`steer: 20`, `3` Shields) |
| **Drift Viper** | `500 CR` | Agile steering & faster Nitro regen (`steer: 27`, `nitroRegen: 15`) |
| **Titan Tank** | `1200 CR` | `4` Shields & wide Pulse Cannon shots (`steer: 17`) |
