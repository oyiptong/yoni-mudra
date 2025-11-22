import * as THREE from 'three';
import type { Readable } from 'svelte/store';
import type { VisualizationParams } from '../../state/params';
import { get } from 'svelte/store';

export type VisualizationHandle = {
  dispose: () => void;
  scene: THREE.Scene;
};

type Uniforms = {
  [key: string]: { value: number | THREE.Vector2 };
};

const fragmentShader = /* glsl */ `
uniform float time;
uniform vec2 resolution;
uniform float starSize;
uniform float starIntensity;
uniform float starRays;
uniform float starPulse;
uniform float streakStrength;
uniform float hueShift;
uniform float blueDepth;
uniform float blueNoiseScale;
uniform float ringRadius;
uniform float ringWidth;
uniform float ringIntensity;
uniform float ringPatchiness;
uniform float tunnelFrequency;
uniform float tunnelSpeed;
uniform float tunnelStrength;
uniform float exposure;
uniform float glowLevel;

// Simple hash
float hash(vec2 p) {
  return fract(sin(dot(p, vec2(23.17, 45.32))) * 12543.37);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

void main() {
  vec2 uv = (gl_FragCoord.xy / resolution.xy) * 2.0 - 1.0;
  uv.x *= resolution.x / resolution.y;

  float r = length(uv);
  float angle = atan(uv.y, uv.x);

  // Blue field
  float cloud = smoothstep(1.2, 0.15, r + noise(uv * blueNoiseScale + time * 0.1) * 0.35);
  float depth = mix(0.1, blueDepth, cloud);
  vec3 blue = mix(vec3(0.02, 0.08, 0.25), vec3(0.05, 0.2, 0.55), cloud);
  blue *= depth;

  // Starburst
  float rays = sin(angle * (6.0 + starRays * 6.0) + time * starPulse);
  float core = exp(-r * (6.0 + starSize * 8.0));
  float halo = pow(max(0.0, 1.0 - r * 2.0), 2.5);
  float streaks = pow(abs(rays), 3.5) * (1.0 - r) * streakStrength;
  float star = (core + halo + streaks) * starIntensity;
  vec3 starColor = mix(vec3(0.95, 0.85, 0.55), vec3(0.35, 0.65, 0.95), hueShift);

  // Ring
  float band = smoothstep(ringRadius + ringWidth, ringRadius, r) * smoothstep(ringRadius - ringWidth, ringRadius, r);
  float ringNoise = noise(uv * (4.0 + ringPatchiness * 8.0) + time * 0.6);
  float ringMask = band * (0.4 + ringNoise * 0.6);
  vec3 ringColor = vec3(0.95, 0.72, 0.25) * ringMask * ringIntensity;

  // Tunnel
  float wave = fract(r * tunnelFrequency - time * tunnelSpeed);
  float tunnelBand = smoothstep(0.02, 0.0, abs(wave - 0.5));
  float tunnelGlow = pow(max(0.0, 1.0 - r * 1.5), 2.5);
  float tunnelAmt = (tunnelBand + tunnelGlow * 0.4) * tunnelStrength;
  vec3 tunnelColor = vec3(0.2, 0.5, 1.0) * tunnelAmt;

  vec3 color = blue + starColor * star + ringColor + tunnelColor;
  color += glowLevel * 0.05;
  color = 1.0 - exp(-color * exposure);
  gl_FragColor = vec4(color, 1.0);
}
`;

const vertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 1.0);
}
`;

export async function startVisualization(
  canvas: HTMLCanvasElement,
  paramsStore: Readable<VisualizationParams>
): Promise<VisualizationHandle> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const uniforms: Uniforms = {
    time: { value: 0 },
    resolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
    starSize: { value: 0 },
    starIntensity: { value: 0 },
    starRays: { value: 0 },
    starPulse: { value: 0 },
    streakStrength: { value: 0 },
    hueShift: { value: 0 },
    blueDepth: { value: 0 },
    blueNoiseScale: { value: 0 },
    ringRadius: { value: 0 },
    ringWidth: { value: 0 },
    ringIntensity: { value: 0 },
    ringPatchiness: { value: 0 },
    tunnelFrequency: { value: 0 },
    tunnelSpeed: { value: 0 },
    tunnelStrength: { value: 0 },
    exposure: { value: 1 },
    glowLevel: { value: 0 }
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader
  });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  scene.add(quad);

  const applyParams = (p: VisualizationParams) => {
    uniforms.starSize.value = p.starSize;
    uniforms.starIntensity.value = p.starIntensity;
    uniforms.starRays.value = p.starRays;
    uniforms.starPulse.value = p.starPulse;
    uniforms.streakStrength.value = p.streakStrength;
    uniforms.hueShift.value = p.hueShift;
    uniforms.blueDepth.value = p.blueDepth;
    uniforms.blueNoiseScale.value = p.blueNoiseScale;
    uniforms.ringRadius.value = p.ringRadius;
    uniforms.ringWidth.value = p.ringWidth;
    uniforms.ringIntensity.value = p.ringIntensity;
    uniforms.ringPatchiness.value = p.ringPatchiness;
    uniforms.tunnelFrequency.value = p.tunnelFrequency;
    uniforms.tunnelSpeed.value = p.tunnelSpeed;
    uniforms.tunnelStrength.value = p.tunnelStrength;
    uniforms.exposure.value = p.exposure;
    uniforms.glowLevel.value = p.glowLevel;
  };

  applyParams(get(paramsStore));
  const unsubscribe = paramsStore.subscribe(applyParams);

  let last = performance.now();
  const renderLoop = () => {
    const now = performance.now();
    const dt = (now - last) / 1000;
    last = now;
    uniforms.time.value += dt;
    renderer.render(scene, camera);
  };
  renderer.setAnimationLoop(renderLoop);

  const onResize = () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    uniforms.resolution.value.set(window.innerWidth, window.innerHeight);
  };
  window.addEventListener('resize', onResize);

  return {
    scene,
    dispose: () => {
      window.removeEventListener('resize', onResize);
      unsubscribe();
      renderer.setAnimationLoop(null);
      renderer.dispose();
      material.dispose();
      (quad.geometry as THREE.BufferGeometry).dispose();
    }
  };
}
