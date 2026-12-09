import * as THREE from 'three';

// Shared 3D curve & hill state (matches shaders.js vertex displacement)
export const trackCurve = { curve: 0, hill: 0, hillPhase: 0 };

export function curveOffsetX(z) {
  const dist = Math.max(0, -z);
  return trackCurve.curve * Math.pow(dist / 95, 1.85);
}

export function hillOffsetY(z) {
  const dist = Math.max(0, -z);
  const t = THREE.MathUtils.clamp(dist / 38, 0, 1);
  const s = t * t * (3 - 2 * t);
  return trackCurve.hill * Math.sin(dist * 0.024 + trackCurve.hillPhase) * s;
}

export function placeOnTrack(obj, tx, ty, tz) {
  obj.position.set(tx + curveOffsetX(tz), ty + hillOffsetY(tz), tz);
}

// Procedural lit-window texture for Synthwave Megacity skyscrapers
function createCityWindowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#090218';
  ctx.fillRect(0, 0, 128, 256);

  const colors = ['#00f0ff', '#ff2a85', '#ffe600', '#5effb3'];
  for (let y = 8; y < 248; y += 12) {
    const rowColor = colors[(y / 12) % colors.length | 0];
    for (let x = 8; x < 120; x += 14) {
      if (Math.random() < 0.62) {
        ctx.fillStyle = rowColor;
        ctx.fillRect(x, y, 8, 6);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createSkyscrapers(scene) {
  const winTex = createCityWindowTexture();
  const towers = [];
  const mat = new THREE.MeshStandardMaterial({
    map: winTex,
    emissiveMap: winTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.65,
    roughness: 0.4,
  });

  for (let i = 0; i < 26; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const w = 5 + Math.random() * 5;
    const h = 18 + Math.random() * 38;
    const d = 6 + Math.random() * 6;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    const tx = side * (22 + Math.random() * 20);
    const tz = -15 - Math.floor(i / 2) * 20;
    mesh.userData = { tx, baseY: h * 0.5 - 1, tz };
    placeOnTrack(mesh, tx, mesh.userData.baseY, tz);
    scene.add(mesh);
    towers.push(mesh);
  }
  return towers;
}

export function createSearchlights(scene) {
  const lights = [];
  const geo = new THREE.ConeGeometry(7, 90, 12, 1, true);
  geo.translate(0, 45, 0);
  for (let i = 0; i < 4; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const mat = new THREE.MeshBasicMaterial({
      color: side < 0 ? 0x00f0ff : 0xff2a85,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(geo, mat);
    beam.position.set(side * (28 + i * 8), -2, -135 - i * 14);
    beam.userData = { phase: i * 1.6, side };
    scene.add(beam);
    lights.push(beam);
  }
  return lights;
}

export function buildCarBody(carId = 'interceptor', isGhost = false) {
  const g = new THREE.Group();
  const bodyMat = isGhost
    ? new THREE.MeshBasicMaterial({ color: 0x00f0ff, wireframe: true, transparent: true, opacity: 0.35 })
    : new THREE.MeshStandardMaterial({
        color: carId === 'titan' ? 0x221a38 : carId === 'viper' ? 0x101830 : 0x18122b,
        metalness: 0.85,
        roughness: 0.18,
        flatShading: true,
      });
  const glassMat = isGhost
    ? bodyMat
    : new THREE.MeshStandardMaterial({
        color: 0x05020d,
        emissive: 0x00f0ff,
        emissiveIntensity: 0.22,
        metalness: 0.95,
        roughness: 0.08,
      });
  const accentMat = new THREE.MeshBasicMaterial({ color: carId === 'titan' ? 0xffe600 : 0xff2a85 });
  const rimMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });

  const width = carId === 'titan' ? 2.45 : carId === 'viper' ? 2.0 : 2.15;
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(width, 0.5, 4.5), bodyMat);
  chassis.position.y = 0.5;
  g.add(chassis);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(width * 0.88, 0.25, 1.6), bodyMat);
  hood.position.set(0, 0.6, -1.35);
  hood.rotation.x = 0.16;
  g.add(hood);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(carId === 'viper' ? 1.35 : 1.62, 0.45, 1.95), glassMat);
  cabin.position.set(0, 0.94, 0.08);
  g.add(cabin);

  if (!isGhost) {
    const grille = new THREE.Mesh(new THREE.BoxGeometry(width * 0.78, 0.1, 0.1), rimMat);
    grille.position.set(0, 0.42, -2.26);
    g.add(grille);

    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(width * 0.88, 0.14, 0.1), accentMat);
    tailBar.position.set(0, 0.56, 2.26);
    g.add(tailBar);

    if (carId === 'interceptor') {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.09, 0.45), bodyMat);
      wing.position.set(0, 1.08, 1.95);
      g.add(wing);
    } else if (carId === 'viper') {
      const finGeo = new THREE.BoxGeometry(0.18, 0.35, 1.8);
      const fL = new THREE.Mesh(finGeo, accentMat);
      fL.position.set(-1.05, 0.75, 1.2);
      const fR = fL.clone();
      fR.position.x = 1.05;
      g.add(fL, fR);
    } else if (carId === 'titan') {
      const cannonGeo = new THREE.CylinderGeometry(0.1, 0.12, 1.5, 8);
      cannonGeo.rotateX(Math.PI / 2);
      const cL = new THREE.Mesh(cannonGeo, accentMat);
      cL.position.set(-0.65, 1.25, -0.35);
      const cR = cL.clone();
      cR.position.x = 0.65;
      const bullBar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.3, 0.25), accentMat);
      bullBar.position.set(0, 0.46, -2.32);
      g.add(cL, cR, bullBar);
    }

    const rimGeo = new THREE.TorusGeometry(0.32, 0.07, 6, 14);
    rimGeo.rotateY(Math.PI / 2);
    const wxOff = width * 0.5 + 0.04;
    for (const [wx, wz] of [
      [-wxOff, -1.35],
      [wxOff, -1.35],
      [-wxOff, 1.35],
      [wxOff, 1.35],
    ]) {
      const wheel = new THREE.Mesh(rimGeo, rimMat);
      wheel.position.set(wx, 0.34, wz);
      g.add(wheel);
    }
  }
  return g;
}

export function buildBossShip(scene) {
  const bossGroup = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x220433,
    emissive: 0xff0055,
    emissiveIntensity: 0.65,
    flatShading: true,
  });
  const bossBody = new THREE.Mesh(new THREE.OctahedronGeometry(3.2, 1), hullMat);
  bossBody.scale.set(1.6, 0.55, 1.2);

  const core = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffe600 }));
  core.position.set(0, -0.2, 1.8);

  const bossWingL = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, 1.6), new THREE.MeshBasicMaterial({ color: 0xff2a85 }));
  bossWingL.position.set(-4.3, 0, 0.4);
  const bossWingR = bossWingL.clone();
  bossWingR.position.set(4.3, 0, 0.4);

  const bossRing = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.13, 8, 28), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
  bossRing.rotation.x = Math.PI / 2;

  bossGroup.add(bossBody, core, bossWingL, bossWingR, bossRing);
  bossGroup.position.set(0, 4.5, -52);
  bossGroup.visible = false;
  scene.add(bossGroup);
  return { bossGroup, bossRing };
}

export function createObstacleMesh(zPos) {
  const roll = Math.random();
  const kind = roll < 0.36 ? 'drone' : roll < 0.72 ? 'mine' : 'barricade';
  const group = new THREE.Group();

  if (kind === 'drone') {
    const hull = new THREE.Mesh(
      new THREE.ConeGeometry(0.95, 2.4, 4),
      new THREE.MeshStandardMaterial({ color: 0x220836, emissive: 0xff7b00, emissiveIntensity: 0.7, flatShading: true })
    );
    hull.rotation.x = Math.PI / 2;
    const wings = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.14, 0.9), new THREE.MeshBasicMaterial({ color: 0xff7b00 }));
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.2), new THREE.MeshBasicMaterial({ color: 0xff0044 }));
    eye.position.set(0, 0.15, 0.9);
    group.add(hull, wings, eye);
  } else if (kind === 'mine') {
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.05, 0),
      new THREE.MeshStandardMaterial({ color: 0xff0055, emissive: 0xff0055, emissiveIntensity: 0.9, flatShading: true })
    );
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.08, 6, 18), new THREE.MeshBasicMaterial({ color: 0xffe600 }));
    group.add(core, ring);
  } else {
    const pGeo = new THREE.BoxGeometry(0.32, 1.9, 0.32);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xff0055 });
    const pL = new THREE.Mesh(pGeo, pMat);
    pL.position.set(-1.7, 0.95, 0);
    const pR = new THREE.Mesh(pGeo, pMat);
    pR.position.set(1.7, 0.95, 0);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, 0.2), new THREE.MeshBasicMaterial({ color: 0xffe600 }));
    beam.position.set(0, 1.15, 0);
    group.add(pL, pR, beam);
  }

  const tx = (Math.random() - 0.5) * 16;
  const baseY = kind === 'barricade' ? 0 : 1.25;
  group.userData = {
    kind,
    tx,
    tz: zPos,
    baseY,
    halfW: kind === 'barricade' ? 1.85 : 1.55,
    phase: Math.random() * Math.PI * 2,
    nearMissed: false,
  };
  placeOnTrack(group, tx, baseY, zPos);
  return group;
}

export function createRivalRacer(scene, laneX, zPos) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.55, 4.0),
    new THREE.MeshStandardMaterial({ color: 0x160a2e, metalness: 0.8, roughness: 0.25 })
  );
  body.position.y = 0.5;
  const tail = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 0.12), new THREE.MeshBasicMaterial({ color: 0xff2a85 }));
  tail.position.set(0, 0.55, 2.02);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.38, 1.7), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
  roof.position.set(0, 0.9, 0);
  g.add(body, tail, roof);
  g.userData = { tx: laneX, tz: zPos, speedOffset: 16 + Math.random() * 10, nearPassed: false };
  placeOnTrack(g, laneX, 0, zPos);
  scene.add(g);
  return g;
}

export function createShockwaveRing(scene) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(6.5, 0.22, 8, 36),
    new THREE.MeshBasicMaterial({ color: 0xff7b00 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.visible = false;
  ring.userData = { active: false, tz: -52 };
  scene.add(ring);
  return ring;
}
