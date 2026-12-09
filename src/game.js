import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SynthEngine, TRACKS } from './synth-engine.js';
import { createRoadMaterial, RadialChromaticShader } from './shaders.js';
import {
  trackCurve,
  placeOnTrack,
  createSkyscrapers,
  createSearchlights,
  buildCarBody,
  buildBossShip,
  createObstacleMesh,
  createRivalRacer,
  createShockwaveRing,
} from './world.js';

// --- DOM REFS ---
const canvas = document.getElementById('game-canvas');
const overlay = document.getElementById('overlay');
const gameoverOverlay = document.getElementById('gameover-overlay');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const hud = document.getElementById('hud');
const scoreEl = document.getElementById('score-val');
const bestEl = document.getElementById('best-val');
const biomeEl = document.getElementById('biome-val');
const speedEl = document.getElementById('speed-val');
const speedArcFill = document.getElementById('speed-arc-fill');
const trackProgressFill = document.getElementById('track-progress-fill');
const comboEl = document.getElementById('combo-val');
const nitroFillEl = document.getElementById('nitro-fill');
const nitroPctEl = document.getElementById('nitro-pct');
const overdriveFillEl = document.getElementById('overdrive-fill');
const overdrivePctEl = document.getElementById('overdrive-pct');
const ammoValEl = document.getElementById('ammo-val');
const ammoPipsEl = document.getElementById('ammo-pips');
const shieldPipsEl = document.getElementById('shield-pips');
const bossHud = document.getElementById('boss-hud');
const bossNameEl = document.getElementById('boss-name');
const bossHpTextEl = document.getElementById('boss-hp-text');
const bossHpFillEl = document.getElementById('boss-hp-fill');
const overdriveBanner = document.getElementById('overdrive-banner');
const eventFeed = document.getElementById('event-feed');
const spectrumBar = document.getElementById('spectrum-bar');
const trackBar = document.getElementById('track-bar');
const overlayTracks = document.getElementById('overlay-tracks');
const creditsEl = document.getElementById('credits-val');
const carGridEl = document.getElementById('car-grid');
const trailRowEl = document.getElementById('trail-row');

const finalScoreEl = document.getElementById('final-score');
const finalBestEl = document.getElementById('final-best');
const finalCreditsEl = document.getElementById('final-credits');

const synth = new SynthEngine();

// --- PERSISTENCE: HIGH SCORE & GARAGE ---
const SCORE_KEY = 'neonvelocity_highscore_v1';
const GARAGE_KEY = 'neonvelocity_garage_v1';

const CARS = [
  { id: 'interceptor', name: 'Interceptor', desc: 'Balanced speed', cost: 0, steer: 20, nitroRegen: 10, shields: 3 },
  { id: 'viper', name: 'Drift Viper', desc: '+Agile & +Nitro', cost: 500, steer: 27, nitroRegen: 15, shields: 3 },
  { id: 'titan', name: 'Titan Tank', desc: '4 Shields & Wide Shot', cost: 1200, steer: 17, nitroRegen: 11, shields: 4 },
];
const TRAILS = [
  { id: 'cyan', hex: 0x00f0ff, css: '#00f0ff' },
  { id: 'magenta', hex: 0xff2a85, css: '#ff2a85' },
  { id: 'gold', hex: 0xffe600, css: '#ffe600' },
  { id: 'emerald', hex: 0x5effb3, css: '#5effb3' },
];

let highScore = Number(localStorage.getItem(SCORE_KEY) || 0);
let garage = JSON.parse(localStorage.getItem(GARAGE_KEY) || 'null') || {
  credits: 0,
  unlocked: ['interceptor'],
  equippedCar: 'interceptor',
  trail: 'cyan',
};
bestEl.textContent = highScore.toLocaleString();

function saveGarage() {
  localStorage.setItem(GARAGE_KEY, JSON.stringify(garage));
}

function activeCarSpec() {
  return CARS.find((c) => c.id === garage.equippedCar) || CARS[0];
}

function activeTrail() {
  return TRAILS.find((t) => t.id === garage.trail) || TRAILS[0];
}

// --- BIOMES ---
const BIOMES = [
  { name: 'OUTRUN', grid: 0xff2a85, fog: 0x130329, rail: 0x00f0ff, sun: 0xff4fa3 },
  { name: 'MEGACITY', grid: 0x00f0ff, fog: 0x05142e, rail: 0xff2a85, sun: 0x00d9ff },
  { name: 'HYPERGRID', grid: 0x5effb3, fog: 0x062418, rail: 0xffe600, sun: 0xffe600 },
];
let biomeIdx = 0;

// --- THREE.JS SCENE & POST-FX ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060111);
scene.fog = new THREE.FogExp2(BIOMES[0].fog, 0.0072);

const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 420);
camera.position.set(0, 3.6, 8.8);
camera.lookAt(0, 1.4, -22);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.38,
  0.3,
  0.72
);
composer.addPass(bloomPass);
const fxPass = new ShaderPass(RadialChromaticShader);
composer.addPass(fxPass);

scene.add(new THREE.AmbientLight(0x7433a3, 1.4));
const sunLight = new THREE.DirectionalLight(0xff4fa3, 2.4);
sunLight.position.set(0, 18, -70);
scene.add(sunLight);

// --- STARFIELD ---
const starCount = 700;
const starPos = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  starPos[i * 3] = (Math.random() - 0.5) * 340;
  starPos[i * 3 + 1] = 8 + Math.random() * 115;
  starPos[i * 3 + 2] = -30 - Math.random() * 260;
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.75, transparent: true, opacity: 0.85 })));

// --- RETRO SUN ---
const sunMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uEnergy: { value: 0 } },
  vertexShader: `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: `
    varying vec2 vUv;
    uniform float uTime;
    uniform float uEnergy;
    void main() {
      vec3 top = vec3(1.0, 0.94, 0.3);
      vec3 mid = vec3(1.0, 0.22, 0.58);
      vec3 bot = vec3(0.55, 0.04, 0.72);
      vec3 col = mix(bot, mix(mid, top, smoothstep(0.32, 0.94, vUv.y)), smoothstep(0.0, 0.62, vUv.y));
      if (vUv.y < 0.54) {
        float stripe = fract(vUv.y * 15.0 - uTime * 0.28);
        if (stripe < (0.56 - vUv.y) * 0.92) discard;
      }
      col += uEnergy * 0.35;
      gl_FragColor = vec4(col, 1.0);
    }
  `,
  transparent: true,
});
const sunMesh = new THREE.Mesh(new THREE.CircleGeometry(38, 48), sunMat);
sunMesh.position.set(0, 24, -185);
scene.add(sunMesh);

// --- WET-ASPHALT REFLECTIVE HIGHWAY ---
const roadMat = createRoadMaterial();
const roadPlane = new THREE.Mesh(new THREE.PlaneGeometry(340, 340, 20, 88), roadMat);
roadPlane.rotation.x = -Math.PI / 2;
roadPlane.position.set(0, 0, -110);
scene.add(roadPlane);

const railMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
const railSegGeo = new THREE.BoxGeometry(0.28, 0.24, 9.5);
const railSegments = [];
for (let z = 10; z > -240; z -= 10) {
  for (const side of [-10.5, 10.5]) {
    const seg = new THREE.Mesh(railSegGeo, railMat);
    seg.userData = { tx: side, tz: z };
    placeOnTrack(seg, side, 0.12, z);
    scene.add(seg);
    railSegments.push(seg);
  }
}

const laneDashes = [];
const dashMat = new THREE.MeshBasicMaterial({ color: 0xff2a85 });
const dashGeo = new THREE.BoxGeometry(0.16, 0.04, 3.2);
for (let z = 0; z > -240; z -= 12) {
  for (const lx of [-3.5, 3.5]) {
    const dash = new THREE.Mesh(dashGeo, dashMat);
    dash.userData = { tx: lx, tz: z };
    placeOnTrack(dash, lx, 0.03, z);
    scene.add(dash);
    laneDashes.push(dash);
  }
}

// Overhead Cyber-Arches for 3D depth & speed sensation
const arches = [];
const archMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.55 });
for (let i = 0; i < 6; i++) {
  const arch = new THREE.Group();
  const pGeo = new THREE.BoxGeometry(0.35, 9.5, 0.35);
  const pL = new THREE.Mesh(pGeo, archMat);
  pL.position.set(-11.2, 4.75, 0);
  const pR = new THREE.Mesh(pGeo, archMat);
  pR.position.set(11.2, 4.75, 0);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(22.8, 0.35, 0.35), archMat);
  beam.position.set(0, 9.5, 0);
  arch.add(pL, pR, beam);
  const tz = -35 - i * 42;
  arch.userData = { tz };
  placeOnTrack(arch, 0, 0, tz);
  scene.add(arch);
  arches.push(arch);
}

// --- EQUALIZER TOWERS & MOUNTAINS ---
const eqTowers = [];
const eqGeo = new THREE.BoxGeometry(2.2, 1, 2.2);
for (let i = 0; i < 24; i++) {
  const side = i % 2 === 0 ? -1 : 1;
  const idx = Math.floor(i / 2);
  const mat = new THREE.MeshStandardMaterial({
    color: side < 0 ? 0x00f0ff : 0xff2a85,
    emissive: side < 0 ? 0x00f0ff : 0xff2a85,
    emissiveIntensity: 0.75,
    roughness: 0.25,
  });
  const tower = new THREE.Mesh(eqGeo, mat);
  const tx = side * 14.5;
  const tz = -idx * 18 - 10;
  tower.position.set(tx, 0.5, tz);
  tower.userData = { bin: (idx * 3) % 48, tx, tz };
  scene.add(tower);
  eqTowers.push(tower);
}

const mountains = [];
const mtGeo = new THREE.ConeGeometry(13, 24, 5);
const mtMat = new THREE.MeshStandardMaterial({ color: 0x16042e, emissive: 0x3b0764, emissiveIntensity: 0.45, flatShading: true });
const mtWireMat = new THREE.MeshBasicMaterial({ color: 0xff2a85, wireframe: true });
for (let i = 0; i < 28; i++) {
  const side = i % 2 === 0 ? -1 : 1;
  const scaleY = 0.7 + Math.random() * 1.5;
  const m = new THREE.Mesh(mtGeo, mtMat);
  const mx = side * (25 + Math.random() * 36);
  const my = 11 * scaleY - 1;
  const mz = -i * 11;
  m.scale.set(1 + Math.random() * 0.8, scaleY, 1 + Math.random() * 0.8);
  m.position.set(mx, my, mz);
  m.userData = { tx: mx, baseY: my, tz: mz };
  m.add(new THREE.Mesh(mtGeo, mtWireMat));
  scene.add(m);
  mountains.push(m);
}

const skyscrapers = createSkyscrapers(scene);
const searchlights = createSearchlights(scene);

// --- PLAYER CAR ---

const car = new THREE.Group();
let carMesh = buildCarBody(garage.equippedCar, false);
car.add(carMesh);

function refreshPlayerCarModel() {
  car.remove(carMesh);
  carMesh = buildCarBody(garage.equippedCar, false);
  car.add(carMesh);
}
const thrusterGeo = new THREE.ConeGeometry(0.22, 1.1, 8);
thrusterGeo.rotateX(Math.PI / 2);
const thrusterMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.85 });
const leftThruster = new THREE.Mesh(thrusterGeo, thrusterMat);
leftThruster.position.set(-0.55, 0.48, 2.75);
const rightThruster = new THREE.Mesh(thrusterGeo, thrusterMat);
rightThruster.position.set(0.55, 0.48, 2.75);
car.add(leftThruster, rightThruster);

const underglowMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.42, side: THREE.DoubleSide });
const underglow = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 4.7), underglowMat);
underglow.rotation.x = -Math.PI / 2;
underglow.position.y = 0.04;
car.add(underglow);

const shieldBubbleMat = new THREE.MeshBasicMaterial({ color: 0xffe600, wireframe: true, transparent: true, opacity: 0 });
const shieldBubble = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 1), shieldBubbleMat);
shieldBubble.position.y = 0.7;
car.add(shieldBubble);
scene.add(car);

// --- SPEED LINES & PARTICLES ---
const speedLines = [];
const lineGeo = new THREE.BoxGeometry(0.04, 0.04, 6.5);
const lineMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.45 });
for (let i = 0; i < 36; i++) {
  const l = new THREE.Mesh(lineGeo, lineMat);
  l.position.set((Math.random() - 0.5) * 32, 1.5 + Math.random() * 12, -10 - Math.random() * 120);
  scene.add(l);
  speedLines.push(l);
}

const particles = [];
const particleGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
function spawnBurst(x, y, z, color, count = 16, speedScale = 1) {
  for (let i = 0; i < count; i++) {
    const p = new THREE.Mesh(particleGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 }));
    p.position.set(x, y, z);
    p.userData = {
      vx: (Math.random() - 0.5) * 14 * speedScale,
      vy: (2 + Math.random() * 9) * speedScale,
      vz: (Math.random() - 0.5) * 12 * speedScale,
      life: 0.5 + Math.random() * 0.35,
      maxLife: 0.85,
    };
    scene.add(p);
    particles.push(p);
  }
}

// --- OBSTACLES, GATES, CANNON BOLTS & BOSS ---
const obstacles = [];
const gates = [];
const bolts = [];

function spawnObstacle(zPos) {
  const obs = createObstacleMesh(zPos);
  scene.add(obs);
  obstacles.push(obs);
}

function spawnGate(zPos) {
  const group = new THREE.Group();
  const pillarGeo = new THREE.BoxGeometry(0.35, 4.6, 0.35);
  const gateMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
  const left = new THREE.Mesh(pillarGeo, gateMat);
  left.position.set(-2.3, 2.3, 0);
  const right = new THREE.Mesh(pillarGeo, gateMat);
  right.position.set(2.3, 2.3, 0);
  const top = new THREE.Mesh(new THREE.BoxGeometry(4.95, 0.35, 0.35), gateMat);
  top.position.set(0, 4.6, 0);
  const inner = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 4.2),
    new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.14, side: THREE.DoubleSide })
  );
  inner.position.set(0, 2.3, 0);
  group.add(left, right, top, inner);
  const gx = (Math.random() - 0.5) * 14;
  group.userData = { tx: gx, tz: zPos };
  placeOnTrack(group, gx, 0, zPos);
  scene.add(group);
  gates.push(group);
}

for (let i = 1; i <= 11; i++) {
  spawnObstacle(-45 - i * 22);
  if (i % 2 === 0) spawnGate(-60 - i * 30);
}

// Collectible Synth Orbs (curved arcs)
const orbs = [];
const orbGeo = new THREE.OctahedronGeometry(0.45, 0);
const orbMat = new THREE.MeshBasicMaterial({ color: 0xffe600 });
for (let i = 0; i < 18; i++) {
  const orb = new THREE.Mesh(orbGeo, orbMat);
  const arcX = Math.sin(i * 0.65) * 6.5;
  const tz = -40 - i * 14;
  orb.userData = { tx: arcX, tz };
  placeOnTrack(orb, arcX, 0.9, tz);
  scene.add(orb);
  orbs.push(orb);
}

// Neon Jump Pads
const jumpPads = [];
const padGeo = new THREE.BoxGeometry(3.2, 0.12, 4.2);
const padMat = new THREE.MeshBasicMaterial({ color: 0x5effb3 });
for (let i = 0; i < 3; i++) {
  const pad = new THREE.Mesh(padGeo, padMat);
  const tx = (i - 1) * 5.2;
  const tz = -85 - i * 85;
  pad.userData = { tx, tz };
  placeOnTrack(pad, tx, 0.08, tz);
  scene.add(pad);
  jumpPads.push(pad);
}

// HUD Spectrum Visualizer Columns
const specCols = [];
for (let i = 0; i < 16; i++) {
  const col = document.createElement('div');
  col.className = 'spec-col';
  spectrumBar.appendChild(col);
  specCols.push(col);
}

// Rival Boss Ship & Shockwave Ring
const { bossGroup, bossRing } = buildBossShip(scene);
const shockwaveRing = createShockwaveRing(scene);

// AI Rival Cyber-Racers (Arcade)
const rivals = [
  createRivalRacer(scene, -5.5, -130),
  createRivalRacer(scene, 5.5, -195),
  createRivalRacer(scene, 0, -260),
];

// Boss Laser Lane Hazard
const bossLaserMat = new THREE.MeshBasicMaterial({ color: 0xffe600, transparent: true, opacity: 0.55 });
const bossLaser = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.25, 95), bossLaserMat);
bossLaser.position.set(0, 0.6, -20);
bossLaser.visible = false;
scene.add(bossLaser);

// --- HUD & GARAGE RENDERERS ---
function renderTrackBars() {
  trackBar.innerHTML = '';
  overlayTracks.innerHTML = '';

  TRACKS.forEach((track, idx) => {
    const isActive = idx === synth.trackIndex;
    const selectTrack = () => {
      synth.setTrack(idx);
      renderTrackBars();
      if (isRunning) pushToast(`TRACK: ${track.name.toUpperCase()}`, track.color);
    };

    // Compact pill for in-game HUD
    const pill = document.createElement('button');
    pill.className = 'track-pill' + (isActive ? ' active' : '');
    pill.style.setProperty('--track-color', track.color);
    pill.textContent = `${idx + 1}. ${track.name}`;
    pill.title = `${track.style} • ${track.bpm} BPM`;
    pill.onclick = selectTrack;
    trackBar.appendChild(pill);

    // Rich card for start menu
    const card = document.createElement('button');
    card.className = 'track-card' + (isActive ? ' active' : '');
    card.style.setProperty('--track-color', track.color);
    card.innerHTML = `
      <span class="track-card-top">
        <span class="track-num">${String(idx + 1).padStart(2, '0')}</span>
        <span class="track-bpm">${track.bpm} BPM</span>
      </span>
      <span class="track-name">${track.name}</span>
      <span class="track-style">${track.style}</span>
    `;
    card.onclick = selectTrack;
    overlayTracks.appendChild(card);
  });
}

function renderGarage() {
  creditsEl.textContent = garage.credits.toLocaleString();
  carGridEl.innerHTML = '';
  CARS.forEach((c) => {
    const owned = garage.unlocked.includes(c.id);
    const equipped = garage.equippedCar === c.id;
    const btn = document.createElement('button');
    btn.className = 'car-card' + (equipped ? ' equipped' : '');
    btn.innerHTML = `<h4>${c.name}</h4><p>${c.desc}</p><span>${
      equipped ? 'EQUIPPED' : owned ? 'SELECT' : `${c.cost} CR`
    }</span>`;
    btn.onclick = () => {
      if (owned) {
        garage.equippedCar = c.id;
      } else if (garage.credits >= c.cost) {
        garage.credits -= c.cost;
        garage.unlocked.push(c.id);
        garage.equippedCar = c.id;
      }
      saveGarage();
      refreshPlayerCarModel();
      renderGarage();
    };
    carGridEl.appendChild(btn);
  });

  trailRowEl.innerHTML = '<span>NEON TRAIL:</span>';
  TRAILS.forEach((t) => {
    const sw = document.createElement('button');
    sw.className = 'trail-swatch' + (garage.trail === t.id ? ' active' : '');
    sw.style.background = t.css;
    sw.onclick = () => {
      garage.trail = t.id;
      saveGarage();
      refreshPlayerCarModel();
      renderGarage();
    };
    trailRowEl.appendChild(sw);
  });
}

renderTrackBars();
renderGarage();

function pushToast(text, color = '#00f0ff') {
  const el = document.createElement('div');
  el.className = 'event-toast';
  el.style.color = color;
  el.textContent = text;
  eventFeed.appendChild(el);
  setTimeout(() => el.remove(), 1150);
}

function renderShields(count, max) {
  shieldPipsEl.innerHTML = '';
  for (let i = 0; i < max; i++) {
    const pip = document.createElement('div');
    pip.className = 'shield-pip' + (i >= count ? ' lost' : '');
    shieldPipsEl.appendChild(pip);
  }
}

function renderAmmo(count) {
  ammoValEl.textContent = `${count}/5`;
  ammoPipsEl.innerHTML = '';
  for (let i = 0; i < 5; i++) {
    const pip = document.createElement('div');
    pip.className = 'ammo-pip' + (i < count ? ' ready' : '');
    ammoPipsEl.appendChild(pip);
  }
}

// --- GAME STATE ---
const keys = {};
const keyNames = {};
let gameStarted = false;
let isRunning = false;
let isPaused = false;
let isGameOver = false;
let gameMode = 'arcade'; // 'arcade' | 'freeroam'
const CAM_MODES = ['chase', 'bumper', 'wide'];
let camModeIdx = 0;

document.querySelectorAll('.mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    gameMode = btn.dataset.mode;
    document.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('active', b === btn));
  });
});

let speed = 48;
let score = 0;
let combo = 1;
let shields = 3;
let maxShields = 3;
let nitro = 100;
let ammo = 2;
let overdriveCharge = 0;
let overdriveTimer = 0;
let invulnTimer = 0;
let shakeTimer = 0;
let hitStopTimer = 0;
let hitFxTimer = 0;
let carX = 0;
let carY = 0;
let carVy = 0;
let barrelRoll = 0;
let runTime = 0;

// Boss state
let bossActive = false;
let bossHp = 100;
let bossMaxHp = 100;
let nextBossScore = 3500;
let bossLaserState = 'idle'; // idle | warn | fire
let bossLaserTimer = 0;
let bossLaserX = 0;

function fireCannon() {
  if (!isRunning || isPaused || ammo <= 0) return;
  ammo -= 1;
  renderAmmo(ammo);
  synth.playSfx('cannon');

  const isWide = activeCarSpec().id === 'titan';
  const bolt = new THREE.Mesh(
    new THREE.BoxGeometry(isWide ? 1.1 : 0.45, 0.35, 2.8),
    new THREE.MeshBasicMaterial({ color: 0xffe600 })
  );
  bolt.position.set(car.position.x, 0.9, car.position.z - 2.5);
  bolt.userData = { isWide };
  scene.add(bolt);
  bolts.push(bolt);
}

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  keyNames[e.key.toLowerCase()] = true;

  const keyNum = parseInt(e.key, 10);
  if (!Number.isNaN(keyNum) && keyNum >= 1 && keyNum <= Math.min(9, TRACKS.length)) {
    const track = synth.setTrack(keyNum - 1);
    renderTrackBars();
    if (isRunning) pushToast(`TRACK: ${track.name.toUpperCase()}`, track.color);
  }
  if (e.key === '[' || e.key === ']') {
    const delta = e.key === ']' ? 1 : -1;
    const track = synth.setTrack(synth.trackIndex + delta);
    renderTrackBars();
    if (isRunning) pushToast(`TRACK: ${track.name.toUpperCase()}`, track.color);
  }
  if (e.code === 'KeyE' || e.key.toLowerCase() === 'e') fireCannon();
  if ((e.code === 'KeyV' || e.key.toLowerCase() === 'v') && isRunning) {
    camModeIdx = (camModeIdx + 1) % CAM_MODES.length;
    pushToast(`CAMERA: ${CAM_MODES[camModeIdx].toUpperCase()}`, '#00f0ff');
  }
  if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyF' || e.key.toLowerCase() === 'f') && isRunning && !isPaused && carY <= 0.02) {
    carVy = 14.5;
    synth.playWhoosh(0);
  }
  if (e.code === 'KeyM' || e.key.toLowerCase() === 'm') {
    const muted = synth.toggleMute();
    if (isRunning) pushToast(muted ? 'AUDIO MUTED' : 'AUDIO ACTIVE', '#ffe600');
  }
  if ((e.code === 'KeyP' || e.code === 'Escape') && gameStarted && !isGameOver) {
    isPaused = !isPaused;
    if (isPaused) {
      synth.pause();
      pushToast('PAUSED', '#ffe600');
    } else {
      synth.resume();
    }
  }
  if ((e.code === 'KeyR' || e.key.toLowerCase() === 'r') && isGameOver) resetRun();
  if (e.code === 'Backspace' && gameStarted) {
    isRunning = false;
    isPaused = false;
    synth.pause();
    hud.classList.add('hidden');
    gameoverOverlay.classList.add('hidden');
    overlay.classList.remove('hidden');
    startBtn.textContent = 'IGNITE ENGINE';
  }
});

window.addEventListener('mousedown', (e) => {
  if (e.button === 0 && isRunning && !isPaused) fireCannon();
});
window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
  keyNames[e.key.toLowerCase()] = false;
});
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

function spawnBoss() {
  bossActive = true;
  bossMaxHp = 100 + Math.floor(score / 4000) * 40;
  bossHp = bossMaxHp;
  bossGroup.visible = true;
  bossGroup.position.set(0, 4.6, -52);
  bossLaserState = 'idle';
  bossLaserTimer = 2.0;
  bossLaser.visible = false;

  const isGary = Math.random() < 0.5;
  bossNameEl.textContent = isGary ? 'RIVAL // GARY-01' : 'RIVAL // DAVID-X';
  bossHpFillEl.style.width = '100%';
  bossHpTextEl.textContent = '100%';
  bossHud.classList.remove('hidden');
  pushToast('WARNING: RIVAL BOSS!', '#ff2a85');
}

function resetRun() {
  const spec = activeCarSpec();
  isGameOver = false;
  isPaused = false;
  isRunning = true;
  speed = 48;
  score = 0;
  combo = 1;
  maxShields = spec.shields;
  shields = maxShields;
  nitro = 100;
  ammo = 2;
  overdriveCharge = 0;
  overdriveTimer = 0;
  invulnTimer = 0;
  shakeTimer = 0;
  hitStopTimer = 0;
  hitFxTimer = 0;
  carX = 0;
  runTime = 0;
  biomeIdx = 0;
  biomeEl.textContent = BIOMES[0].name;

  bossActive = false;
  nextBossScore = 3500;
  bossGroup.visible = false;
  bossLaser.visible = false;
  shockwaveRing.visible = false;
  shockwaveRing.userData.active = false;
  bossHud.classList.add('hidden');
  rivals.forEach((r, i) => {
    r.visible = gameMode === 'arcade';
    r.userData.tz = -130 - i * 65;
    r.userData.nearPassed = false;
  });

  carX = 0;
  carY = 0;
  carVy = 0;
  barrelRoll = 0;
  refreshPlayerCarModel();
  car.position.set(0, 0, 0);
  car.visible = true;

  obstacles.forEach((obs, i) => {
    obs.userData.tx = (Math.random() - 0.5) * 16;
    obs.userData.tz = -110 - i * 42;
    obs.userData.nearMissed = false;
    obs.visible = gameMode === 'arcade' && i < 4;
    placeOnTrack(obs, obs.userData.tx, obs.userData.baseY, obs.userData.tz);
  });
  gates.forEach((g, i) => {
    g.userData.tx = (Math.random() - 0.5) * 14;
    g.userData.tz = -70 - i * 48;
    placeOnTrack(g, g.userData.tx, 0, g.userData.tz);
  });

  if (gameMode === 'freeroam') {
    pushToast('FREE ROAM // PURE DRIVE', '#5effb3');
  }

  renderShields(shields, maxShields);
  renderAmmo(ammo);
  overdriveBanner.classList.add('hidden');
  gameoverOverlay.classList.add('hidden');
  hud.classList.remove('hidden');
  synth.start();
}

startBtn.addEventListener('click', async () => {
  startBtn.textContent = 'LOADING AUDIO...';
  await synth.init();
  gameStarted = true;
  overlay.classList.add('hidden');
  resetRun();
});

restartBtn.addEventListener('click', resetRun);

function triggerGameOver() {
  isRunning = false;
  isGameOver = true;
  synth.pause();
  bossHud.classList.add('hidden');
  bossLaser.visible = false;

  const final = Math.floor(score);
  const earned = Math.max(10, Math.floor(final / 20));
  garage.credits += earned;
  saveGarage();
  renderGarage();

  if (final > highScore) {
    highScore = final;
    localStorage.setItem(SCORE_KEY, String(highScore));
    bestEl.textContent = highScore.toLocaleString();
  }
  finalScoreEl.textContent = final.toLocaleString();
  finalBestEl.textContent = highScore.toLocaleString();
  finalCreditsEl.textContent = `+${earned} CR`;
  gameoverOverlay.classList.remove('hidden');
}

// --- MAIN LOOP ---
let lastTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const rawDt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  // Hit-stop micro-freeze for impact juice
  if (hitStopTimer > 0) {
    hitStopTimer -= rawDt;
    composer.render();
    return;
  }
  const dt = rawDt;

  const spec = synth.getSpectrum(now);
  sunMat.uniforms.uTime.value = now * 0.001;
  sunMat.uniforms.uEnergy.value = spec.bass;
  roadMat.uniforms.uTime.value = now * 0.001;
  roadMat.uniforms.uEnergy.value = spec.bass;
  roadMat.uniforms.uCarX.value = car.position.x;

  const sunScale = 1 + spec.bass * 0.16;
  sunMesh.scale.set(sunScale, sunScale, 1);

  if (spec.bins) {
    for (let i = 0; i < specCols.length; i++) {
      const v = spec.bins[i * 3] / 255;
      specCols[i].style.height = `${Math.round(4 + v * 22)}px`;
    }
  }

  for (const tower of eqTowers) {
    const val = spec.bins ? spec.bins[tower.userData.bin] / 255 : 0.1;
    const h = 1.5 + val * (biomeIdx === 1 ? 24 : 18);
    tower.scale.y += (h - tower.scale.y) * 14 * dt;
    tower.position.y = tower.scale.y * 0.5;
    tower.material.emissiveIntensity = 0.65 + val * 1.45;
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.userData.life -= dt;
    p.position.x += p.userData.vx * dt;
    p.position.y += p.userData.vy * dt;
    p.position.z += p.userData.vz * dt;
    p.userData.vy -= 18 * dt;
    p.material.opacity = Math.max(0, p.userData.life / p.userData.maxLife);
    if (p.userData.life <= 0) {
      scene.remove(p);
      particles.splice(i, 1);
    }
  }

  if (isRunning && !isPaused) {
    runTime += dt;
    const carSpec = activeCarSpec();
    const trailSpec = activeTrail();

    // Biome progression
    const targetBiome = Math.floor(score / 4500) % BIOMES.length;
    if (targetBiome !== biomeIdx) {
      biomeIdx = targetBiome;
      biomeEl.textContent = BIOMES[biomeIdx].name;
      pushToast(`BIOME: ${BIOMES[biomeIdx].name}`, '#00f0ff');
    }
    const b = BIOMES[biomeIdx];
    roadMat.uniforms.uGridColor.value.lerp(new THREE.Color(b.grid), 2.5 * dt);
    roadMat.uniforms.uSunColor.value.lerp(new THREE.Color(b.sun), 2.5 * dt);
    scene.fog.color.lerp(new THREE.Color(b.fog), 2.5 * dt);
    railMat.color.lerp(new THREE.Color(b.rail), 2.5 * dt);

    const inOverdrive = overdriveTimer > 0;
    if (inOverdrive) {
      overdriveTimer -= dt;
      overdriveCharge = Math.max(0, (overdriveTimer / 7) * 100);
      if (overdriveTimer <= 0) overdriveBanner.classList.add('hidden');
    }

    if (invulnTimer > 0) {
      invulnTimer -= dt;
      car.visible = Math.floor(invulnTimer * 18) % 2 === 0;
    } else {
      car.visible = true;
    }

    const wantsBoost = keys['KeyW'] || keyNames['z'] || keyNames['w'] || keys['ArrowUp'] || keys['Space'];
    const braking = keys['KeyS'] || keyNames['s'] || keys['ArrowDown'];
    const boosting = (wantsBoost && nitro > 1) || inOverdrive;

    if (wantsBoost && !inOverdrive && nitro > 0) {
      nitro = Math.max(0, nitro - 32 * dt);
    } else if (!wantsBoost) {
      nitro = Math.min(100, nitro + carSpec.nitroRegen * dt);
    }

    const difficultyBonus = Math.min(22, score * 0.0005);
    const targetSpeed = inOverdrive ? 98 : boosting ? 86 + difficultyBonus * 0.4 : braking ? 26 : 48 + difficultyBonus;
    speed += (targetSpeed - speed) * 4.5 * dt;
    synth.updateEngine((speed - 24) / 76, true);

    // Post-FX & FOV
    fxPass.uniforms.uBoost.value += ((boosting ? 1 : 0) - fxPass.uniforms.uBoost.value) * 6 * dt;
    if (hitFxTimer > 0) hitFxTimer -= dt;
    fxPass.uniforms.uHit.value = Math.max(0, hitFxTimer * 2.5);

    const targetFov = boosting ? 82 : braking ? 62 : 68;
    camera.fov += (targetFov - camera.fov) * 6 * dt;
    camera.updateProjectionMatrix();

    const thrusterScale = boosting ? 1.8 + Math.random() * 0.5 : 0.7;
    leftThruster.scale.set(1, 1, thrusterScale);
    rightThruster.scale.set(1, 1, thrusterScale);
    thrusterMat.color.setHex(inOverdrive ? 0xffe600 : trailSpec.hex);
    underglowMat.color.setHex(inOverdrive ? 0xffe600 : trailSpec.hex);
    shieldBubbleMat.opacity = inOverdrive ? 0.35 + Math.sin(now * 0.02) * 0.12 : 0;
    shieldBubble.rotation.y += 2.2 * dt;

    // Steering, Jump & Drift Sparks
    const steer =
      (keys['KeyD'] || keyNames['d'] || keys['ArrowRight'] ? 1 : 0) -
      (keys['KeyA'] || keyNames['q'] || keyNames['a'] || keys['ArrowLeft'] ? 1 : 0);
    carX = THREE.MathUtils.clamp(carX + steer * carSpec.steer * dt, -8.8, 8.8);
    car.position.x += (carX - car.position.x) * 13 * dt;

    if (carY > 0 || carVy > 0) {
      carVy -= 36 * dt;
      carY += carVy * dt;
      if (barrelRoll > 0) {
        barrelRoll = Math.max(0, barrelRoll - 10.5 * dt);
      }
      if (carY <= 0) {
        carY = 0;
        carVy = 0;
        barrelRoll = 0;
        spawnBurst(car.position.x, 0.2, car.position.z, trailSpec.hex, 8, 0.6);
      }
    }
    car.position.y = carY;
    car.rotation.z = -steer * 0.17 + barrelRoll;
    car.rotation.y = -steer * 0.09;
    car.rotation.x = carVy * 0.02;

    if ((Math.abs(steer) > 0 && boosting) || inOverdrive) {
      if (Math.random() < 0.45) {
        spawnBurst(car.position.x - 0.75, 0.12, car.position.z + 1.8, trailSpec.hex, 1, 0.35);
        spawnBurst(car.position.x + 0.75, 0.12, car.position.z + 1.8, trailSpec.hex, 1, 0.35);
      }
    }

    // Dynamic 3D sweeping curves & rolling hills
    trackCurve.curve = Math.sin(runTime * 0.24) * 16.0 + Math.sin(runTime * 0.11) * 8.0;
    trackCurve.hill = 5.5 + Math.sin(runTime * 0.17) * 3.5;
    trackCurve.hillPhase += speed * dt * 0.024;
    roadMat.uniforms.uCurve.value = trackCurve.curve;
    roadMat.uniforms.uHill.value = trackCurve.hill;
    roadMat.uniforms.uHillPhase.value = trackCurve.hillPhase;
    sunMesh.position.x = trackCurve.curve * 1.4;

    // Subtle centrifugal pull on sharp curves
    carX = THREE.MathUtils.clamp(carX - trackCurve.curve * 0.09 * dt, -8.8, 8.8);

    let shakeX = 0;
    let shakeY = 0;
    if (shakeTimer > 0) {
      shakeTimer -= dt;
      shakeX = (Math.random() - 0.5) * 0.65;
      shakeY = (Math.random() - 0.5) * 0.45;
    }
    const camMode = CAM_MODES[camModeIdx];
    const targetCamX = camMode === 'bumper' ? car.position.x : car.position.x * 0.52;
    const targetCamY = camMode === 'bumper' ? 1.55 + carY * 0.8 : camMode === 'wide' ? 5.2 + carY * 0.4 : 3.6 + carY * 0.45;
    const targetCamZ = camMode === 'bumper' ? -1.4 : camMode === 'wide' ? 12.2 : 8.8;
    camera.position.x += (targetCamX - camera.position.x) * 8 * dt + shakeX;
    camera.position.y += (targetCamY - camera.position.y) * 8 * dt + shakeY;
    camera.position.z += (targetCamZ - camera.position.z) * 6 * dt;
    camera.rotation.z += (-steer * 0.045 - trackCurve.curve * 0.0028 - camera.rotation.z) * 5 * dt;

    // Skyscrapers & beat-synced sky searchlights
    for (const sk of skyscrapers) {
      sk.userData.tz += speed * dt;
      if (sk.userData.tz > 22) sk.userData.tz -= 260;
      placeOnTrack(sk, sk.userData.tx, sk.userData.baseY, sk.userData.tz);
    }
    const feverActive = combo >= 6 || inOverdrive;
    for (const beam of searchlights) {
      beam.rotation.z = Math.sin(runTime * 1.1 + beam.userData.phase) * 0.45;
      beam.material.opacity = feverActive ? 0.16 + spec.bass * 0.14 : 0.05 + spec.bass * 0.07;
    }

    // Scroll world along 3D curved/hilly highway
    roadMat.uniforms.uScroll.value += speed * dt;
    for (const seg of railSegments) {
      seg.userData.tz += speed * dt;
      if (seg.userData.tz > 15) seg.userData.tz -= 250;
      placeOnTrack(seg, seg.userData.tx, 0.12, seg.userData.tz);
    }
    for (const dash of laneDashes) {
      dash.userData.tz += speed * dt;
      if (dash.userData.tz > 12) dash.userData.tz -= 240;
      placeOnTrack(dash, dash.userData.tx, 0.03, dash.userData.tz);
    }
    for (const arch of arches) {
      arch.userData.tz += speed * dt;
      if (arch.userData.tz > 14) arch.userData.tz -= 252;
      placeOnTrack(arch, 0, 0, arch.userData.tz);
    }
    for (const m of mountains) {
      m.userData.tz += speed * dt;
      if (m.userData.tz > 25) m.userData.tz -= 308;
      placeOnTrack(m, m.userData.tx, m.userData.baseY, m.userData.tz);
    }
    for (const tower of eqTowers) {
      tower.userData.tz += speed * dt;
      if (tower.userData.tz > 20) tower.userData.tz -= 216;
      placeOnTrack(tower, tower.userData.tx, tower.scale.y * 0.5, tower.userData.tz);
    }
    for (const l of speedLines) {
      l.position.z += speed * (boosting ? 2.4 : 1.4) * dt;
      l.visible = speed > 56;
      if (l.position.z > 12) l.position.z = -120 - Math.random() * 40;
    }

    // Boss logic (Arcade only)
    if (gameMode === 'arcade' && !bossActive && score >= nextBossScore) spawnBoss();
    if (gameMode === 'arcade' && bossActive) {
      const bossTx = Math.sin(runTime * 1.4) * 7.2;
      const bossTy = 4.4 + Math.sin(runTime * 3.0) * 0.4;
      placeOnTrack(bossGroup, bossTx, bossTy, -52);
      bossRing.rotation.z += 1.8 * dt;
      bossLaserTimer -= dt;

      if (bossLaserState === 'idle' && (bossLaserTimer <= 0 || spec.beatDrop)) {
        bossLaserState = 'warn';
        bossLaserTimer = 1.05;
        bossLaserX = car.position.x;
        bossLaser.position.x = bossLaserX;
        bossLaser.scale.set(0.25, 1, 1);
        bossLaserMat.color.setHex(0xffe600);
        bossLaser.visible = true;
      } else if (bossLaserState === 'warn' && bossLaserTimer <= 0) {
        bossLaserState = 'fire';
        bossLaserTimer = 0.55;
        bossLaser.scale.set(1.25, 1, 1);
        bossLaserMat.color.setHex(0xff0055);
        synth.playSfx('laser');
      } else if (bossLaserState === 'fire') {
        if (carY < 1.6 && Math.abs(car.position.x - bossLaserX) < 1.8 && !inOverdrive && invulnTimer <= 0) {
          synth.playSfx('crash');
          shakeTimer = 0.35;
          hitFxTimer = 0.35;
          invulnTimer = 1.6;
          shields -= 1;
          combo = 1;
          renderShields(shields, maxShields);
          pushToast('LASER HIT!', '#ff3366');
          if (shields <= 0) {
            triggerGameOver();
            return;
          }
        }
        if (bossLaserTimer <= 0) {
          bossLaserState = 'idle';
          bossLaserTimer = 2.2;
          bossLaser.visible = false;
        }
      }

      // Boss Shockwave Ring on beat drop (jump over it!)
      if (!shockwaveRing.userData.active && spec.beatDrop && Math.random() < 0.45) {
        shockwaveRing.userData.active = true;
        shockwaveRing.userData.tz = -50;
        shockwaveRing.visible = true;
      }
      if (shockwaveRing.userData.active) {
        shockwaveRing.userData.tz += (speed + 18) * dt;
        placeOnTrack(shockwaveRing, 0, 0.55, shockwaveRing.userData.tz);
        if (Math.abs(shockwaveRing.userData.tz - car.position.z) < 1.3 && carY < 1.4 && !inOverdrive && invulnTimer <= 0) {
          synth.playSfx('crash');
          shakeTimer = 0.3;
          hitFxTimer = 0.3;
          invulnTimer = 1.4;
          shields -= 1;
          combo = 1;
          renderShields(shields, maxShields);
          pushToast('SHOCKWAVE HIT! JUMP!', '#ff7b00');
          shockwaveRing.userData.active = false;
          shockwaveRing.visible = false;
          if (shields <= 0) {
            triggerGameOver();
            return;
          }
        } else if (shockwaveRing.userData.tz > 8) {
          shockwaveRing.userData.active = false;
          shockwaveRing.visible = false;
        }
      }
    }

    // AI Rival Cyber-Racers (Slipstream & Takedown in Arcade)
    if (gameMode === 'arcade') {
      for (const r of rivals) {
        r.userData.tz += (speed - r.userData.speedOffset) * dt;
        placeOnTrack(r, r.userData.tx, 0, r.userData.tz);
        const dz = Math.abs(r.userData.tz - car.position.z);
        const dx = Math.abs(r.userData.tx - car.position.x);
        if (dz < 3.6 && dx < 1.9 && carY < 1.6) {
          if (boosting || inOverdrive) {
            synth.playSfx('bosshit');
            hitStopTimer = 0.035;
            spawnBurst(r.position.x, 1.0, r.position.z, 0x00f0ff, 22, 1.4);
            score += 600 * combo;
            pushToast(`TAKEDOWN! +${600 * combo}`, '#00f0ff');
            r.userData.tz = -220 - Math.random() * 60;
            r.userData.tx = (Math.random() - 0.5) * 14;
            r.userData.nearPassed = false;
          } else if (invulnTimer <= 0) {
            synth.playSfx('crash');
            invulnTimer = 1.2;
            speed = 26;
            pushToast('BUMPED RIVAL!', '#ff7b00');
          }
        } else if (!r.userData.nearPassed && r.userData.tz > car.position.z + 2.5 && dx < 3.4) {
          r.userData.nearPassed = true;
          synth.playWhoosh((r.userData.tx - car.position.x) / 3.4);
          score += 200 * combo;
          nitro = Math.min(100, nitro + 15);
          pushToast(`SLIPSTREAM! +${200 * combo}`, '#5effb3');
        }
        if (r.userData.tz > 14 || r.userData.tz < -320) {
          r.userData.tz = -220 - Math.random() * 60;
          r.userData.tx = (Math.random() - 0.5) * 14;
          r.userData.nearPassed = false;
        }
      }
    }

    // Cannon bolts
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i];
      b.position.z -= 130 * dt;
      if (bossActive && Math.abs(b.position.z - bossGroup.position.z) < 4.0 && Math.abs(b.position.x - bossGroup.position.x) < (b.userData.isWide ? 4.8 : 3.8)) {
        bossHp -= 22;
        synth.playSfx('bosshit');
        spawnBurst(bossGroup.position.x, bossGroup.position.y, bossGroup.position.z, 0xffe600, 18, 1.3);
        scene.remove(b);
        bolts.splice(i, 1);
        const pct = Math.max(0, Math.round((bossHp / bossMaxHp) * 100));
        bossHpFillEl.style.width = `${pct}%`;
        bossHpTextEl.textContent = `${pct}%`;
        if (bossHp <= 0) {
          bossActive = false;
          bossGroup.visible = false;
          bossLaser.visible = false;
          bossHud.classList.add('hidden');
          nextBossScore = score + 5000;
          hitStopTimer = 0.045;
          shakeTimer = 0.45;
          shields = Math.min(maxShields, shields + 1);
          renderShields(shields, maxShields);
          const bonus = 2500 * combo;
          score += bonus;
          spawnBurst(bossGroup.position.x, 4.5, -52, 0xff2a85, 42, 2.0);
          pushToast(`BOSS DESTROYED! +${bonus}`, '#ffe600');
        }
        continue;
      }
      if (b.position.z < -180) {
        scene.remove(b);
        bolts.splice(i, 1);
      }
    }

    // Obstacles (Arcade only, progressive ramp from 4 -> 11)
    if (gameMode === 'arcade') {
      const activeLimit = Math.min(obstacles.length, 4 + Math.floor(score / 1500));
      for (let oi = 0; oi < obstacles.length; oi++) {
        const obs = obstacles[oi];
        if (oi >= activeLimit) {
          obs.visible = false;
          continue;
        }
        obs.visible = true;
      obs.userData.tz += speed * dt;
      if (obs.userData.kind === 'mine') {
        obs.rotation.y += 2.6 * dt;
        obs.rotation.x += 1.4 * dt;
      } else if (obs.userData.kind === 'drone') {
        obs.userData.tx += Math.sin(now * 0.003 + obs.userData.phase) * 4.8 * dt;
        obs.userData.tx = THREE.MathUtils.clamp(obs.userData.tx, -8.5, 8.5);
        obs.rotation.z = Math.cos(now * 0.003 + obs.userData.phase) * 0.25;
      }
      placeOnTrack(obs, obs.userData.tx, obs.userData.baseY, obs.userData.tz);

      const dz = Math.abs(obs.userData.tz - car.position.z);
      const dx = Math.abs(obs.userData.tx - car.position.x);

      if (dz < 2.1 && dx < obs.userData.halfW && carY < 1.75) {
        if (inOverdrive) {
          synth.playSfx('gate');
          hitStopTimer = 0.032;
          spawnBurst(obs.position.x, 1.2, obs.position.z, 0xffe600, 22, 1.4);
          score += 400 * combo;
          pushToast(`SMASH! +${400 * combo}`, '#ffe600');
          obs.userData.tz = -245 - Math.random() * 45;
          obs.userData.tx = (Math.random() - 0.5) * 16;
          obs.userData.nearMissed = false;
        } else if (invulnTimer <= 0) {
          synth.playSfx('crash');
          spawnBurst(car.position.x, 1.0, car.position.z, 0xff2a85, 28, 1.5);
          shakeTimer = 0.35;
          hitFxTimer = 0.35;
          invulnTimer = 1.6;
          combo = 1;
          speed = 24;
          shields -= 1;
          renderShields(shields, maxShields);
          pushToast(shields > 0 ? 'SHIELD HIT!' : 'CRITICAL CRASH!', '#ff3366');
          obs.userData.tz = -245 - Math.random() * 45;
          if (shields <= 0) {
            triggerGameOver();
            break;
          }
        }
      } else if (
        !obs.userData.nearMissed &&
        obs.userData.tz > car.position.z + 1.8 &&
        obs.userData.tz < car.position.z + 4.0 &&
        dx < 2.9
      ) {
        obs.userData.nearMissed = true;
        const pan = (obs.userData.tx - car.position.x) / 3.0;
        synth.playWhoosh(pan);
        nitro = Math.min(100, nitro + 22);
        score += 150 * combo;
        spawnBurst(car.position.x, 0.7, car.position.z, 0x5effb3, 10, 0.8);
        pushToast(`NEAR MISS! +${150 * combo}`, '#5effb3');
      }

      if (obs.userData.tz > 8) {
        obs.userData.tz = -245 - Math.random() * 45;
        obs.userData.tx = (Math.random() - 0.5) * 16;
        obs.userData.nearMissed = false;
      }
      }
    }

    // Synth Gates
    for (const g of gates) {
      g.userData.tz += speed * dt;
      placeOnTrack(g, g.userData.tx, 0, g.userData.tz);
      if (Math.abs(g.userData.tz - car.position.z) < 1.9 && Math.abs(g.userData.tx - car.position.x) < 2.6) {
        synth.playSfx('gate');
        spawnBurst(g.position.x, 2.2, g.position.z, 0x00f0ff, 22, 1.2);
        combo = Math.min(combo + 1, 12);
        const pts = 250 * combo * (inOverdrive ? 2 : 1);
        score += pts;
        nitro = Math.min(100, nitro + 18);
        if (ammo < 5) {
          ammo += 1;
          renderAmmo(ammo);
        }

        if (!inOverdrive) {
          overdriveCharge = Math.min(100, overdriveCharge + 25);
          if (overdriveCharge >= 100) {
            overdriveTimer = 7.0;
            synth.playSfx('overdrive');
            overdriveBanner.classList.remove('hidden');
            pushToast('OVERDRIVE ENGAGED!', '#ffe600');
          } else {
            pushToast(`GATE +${pts}`, '#00f0ff');
          }
        } else {
          pushToast(`GATE +${pts}`, '#ffe600');
        }
        g.userData.tz = -265 - Math.random() * 40;
        g.userData.tx = (Math.random() - 0.5) * 14;
      } else if (g.userData.tz > 8) {
        g.userData.tz = -265 - Math.random() * 40;
        g.userData.tx = (Math.random() - 0.5) * 14;
      }
    }

    // Collectible Synth Orbs (with magnet pull)
    for (let i = 0; i < orbs.length; i++) {
      const o = orbs[i];
      o.userData.tz += speed * dt;
      o.rotation.y += 3.5 * dt;
      const dx = car.position.x - o.userData.tx;
      const dz = car.position.z - o.userData.tz;
      const dist = Math.hypot(dx, dz);
      if (dist < 4.5) {
        o.userData.tx += dx * 9 * dt;
        o.userData.tz += dz * 9 * dt;
      }
      placeOnTrack(o, o.userData.tx, 0.9, o.userData.tz);
      if (dist < 1.75 && carY < 2.4) {
        synth.playWhoosh(0);
        score += 50 * combo;
        nitro = Math.min(100, nitro + 6);
        if (!inOverdrive) overdriveCharge = Math.min(100, overdriveCharge + 4);
        o.userData.tz = -255 - Math.random() * 30;
        o.userData.tx = Math.sin((runTime + i) * 1.1) * 6.5;
      } else if (o.userData.tz > 8) {
        o.userData.tz = -255 - Math.random() * 30;
        o.userData.tx = Math.sin((runTime + i) * 1.1) * 6.5;
      }
    }

    // Neon Jump Pads
    for (const pad of jumpPads) {
      pad.userData.tz += speed * dt;
      placeOnTrack(pad, pad.userData.tx, 0.08, pad.userData.tz);
      if (Math.abs(pad.userData.tz - car.position.z) < 2.4 && Math.abs(pad.userData.tx - car.position.x) < 2.1 && carY < 0.8) {
        carVy = 20.5;
        barrelRoll = Math.PI * 2;
        synth.playSfx('gate');
        score += 200 * combo;
        pushToast(`AIR BOOST! +${200 * combo}`, '#5effb3');
        pad.userData.tz = -255 - Math.random() * 40;
        pad.userData.tx = (Math.random() - 0.5) * 13;
      } else if (pad.userData.tz > 8) {
        pad.userData.tz = -255 - Math.random() * 40;
        pad.userData.tx = (Math.random() - 0.5) * 13;
      }
    }

    // Score & HUD
    score += speed * dt * combo * (inOverdrive ? 1.1 : 0.55);
    scoreEl.textContent = Math.floor(score).toLocaleString();
    const kmh = Math.round(speed * 3.2);
    speedEl.innerHTML = `${kmh} <small>KM/H</small>`;
    const speedNorm = THREE.MathUtils.clamp((kmh - 60) / 260, 0, 1);
    speedArcFill.style.width = `${(speedNorm * 100).toFixed(0)}%`;
    const speedCol = inOverdrive ? '#ffe600' : boosting ? '#5effb3' : '#00f0ff';
    speedArcFill.style.backgroundColor = speedCol;
    speedArcFill.style.boxShadow = `0 0 10px ${speedCol}`;
    trackProgressFill.style.width = `${(synth.getProgress() * 100).toFixed(1)}%`;
    comboEl.textContent = `x${combo}`;

    nitroFillEl.style.width = `${nitro.toFixed(0)}%`;
    nitroPctEl.textContent = `${Math.round(nitro)}%`;
    overdriveFillEl.style.width = `${overdriveCharge.toFixed(0)}%`;
    overdrivePctEl.textContent = `${Math.round(overdriveCharge)}%`;
  }

  composer.render();
}

requestAnimationFrame(animate);
