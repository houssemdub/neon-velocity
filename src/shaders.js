import * as THREE from 'three';

// Wet-asphalt reflective synthwave road with 3D curve & rolling hill displacement
export function createRoadMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uScroll: { value: 0 },
      uTime: { value: 0 },
      uEnergy: { value: 0 },
      uGridColor: { value: new THREE.Color(0xff2a85) },
      uSunColor: { value: new THREE.Color(0xff4fa3) },
      uCarX: { value: 0 },
      uCurve: { value: 0 },
      uHill: { value: 0 },
      uHillPhase: { value: 0 },
    },
    vertexShader: `
      varying vec2 vWorldXZ;
      uniform float uCurve;
      uniform float uHill;
      uniform float uHillPhase;

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float dist = max(0.0, -wp.z);
        float curveShift = uCurve * pow(dist / 95.0, 1.85);
        float hillShift = uHill * sin(dist * 0.024 + uHillPhase) * smoothstep(0.0, 38.0, dist);

        // Keep track of uncurved road coordinates for clean grid lines
        vWorldXZ = vec2(wp.x, wp.z);

        wp.x += curveShift;
        wp.y += hillShift;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec2 vWorldXZ;
      uniform float uScroll;
      uniform float uTime;
      uniform float uEnergy;
      uniform vec3 uGridColor;
      uniform vec3 uSunColor;
      uniform float uCarX;

      void main() {
        float x = vWorldXZ.x;
        float z = vWorldXZ.y - uScroll;

        // Highway mask (-10.5 to 10.5)
        float onRoad = 1.0 - smoothstep(10.2, 10.8, abs(x));

        // Scrolling neon grid
        float gx = abs(fract(x * 0.28 + 0.5) - 0.5);
        float gz = abs(fract(z * 0.18 + 0.5) - 0.5);
        float lineX = 1.0 - smoothstep(0.0, 0.045, gx);
        float lineZ = 1.0 - smoothstep(0.0, 0.055, gz);
        float grid = max(lineX, lineZ);

        // Wet asphalt micro-shimmer & sun reflection streak down center
        float shimmer = sin(x * 3.5 + uTime * 2.0) * sin(z * 1.8) * 0.5 + 0.5;
        float sunStreak = exp(-abs(x) * 0.22) * smoothstep(-10.0, -140.0, vWorldXZ.y) * (0.45 + 0.35 * shimmer);

        // Car tail-light reflection on wet road behind car
        float carRefl = exp(-abs(x - uCarX) * 1.1) * exp(-abs(vWorldXZ.y - 2.2) * 0.35) * 0.45;

        vec3 base = mix(vec3(0.02, 0.004, 0.045), vec3(0.035, 0.008, 0.07), onRoad);
        vec3 col = base;
        col += uGridColor * grid * (onRoad * 0.32 + 0.18) * (0.75 + uEnergy * 0.3);
        col += uSunColor * sunStreak * onRoad * (0.32 + uEnergy * 0.28);
        col += vec3(0.65, 0.1, 0.35) * carRefl;

        // Distance fog blend
        float fogFactor = smoothstep(45.0, 225.0, -vWorldXZ.y);
        col = mix(col, vec3(0.06, 0.01, 0.14), fogFactor * 0.88);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

// Radial Speed Blur + Chromatic Aberration Post-FX Pass
export const RadialChromaticShader = {
  uniforms: {
    tDiffuse: { value: null },
    uBoost: { value: 0 },
    uHit: { value: 0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uBoost;
    uniform float uHit;
    varying vec2 vUv;

    void main() {
      vec2 dir = vUv - vec2(0.5);
      float dist = length(dir);
      vec2 normDir = dist > 0.0001 ? dir / dist : vec2(0.0);

      float ca = (0.0012 + uBoost * 0.0065 + uHit * 0.014) * dist;

      vec3 col = vec3(0.0);
      if (uBoost > 0.02) {
        float blurAmt = uBoost * 0.012 * dist;
        for (int i = 0; i < 4; i++) {
          float s = float(i) * 0.25 * blurAmt;
          col.r += texture2D(tDiffuse, vUv - normDir * s + normDir * ca).r;
          col.g += texture2D(tDiffuse, vUv - normDir * s).g;
          col.b += texture2D(tDiffuse, vUv - normDir * s - normDir * ca).b;
        }
        col *= 0.25;
      } else {
        col.r = texture2D(tDiffuse, vUv + normDir * ca).r;
        col.g = texture2D(tDiffuse, vUv).g;
        col.b = texture2D(tDiffuse, vUv - normDir * ca).b;
      }

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};
