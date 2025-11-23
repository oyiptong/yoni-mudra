import * as THREE from 'three';
import type { Readable } from 'svelte/store';
import type { VisualizationParams } from '../../state/params';
import { get } from 'svelte/store';

export type VisualizationHandle = {
  dispose: () => void;
  scene: THREE.Scene;
};

type Starfield = {
  points: THREE.Points;
  material: THREE.PointsMaterial;
  geometry: THREE.BufferGeometry;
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
uniform float enableRays;
uniform float raySize;
uniform float eyeScale;
uniform float hueShift;
uniform float blueDepth;
uniform float blueNoiseScale;
uniform float bluePatchiness;
uniform float blueDiameter;
uniform float ringRadius;
uniform float ringWidth;
uniform float ringIntensity;
uniform float ringPatchiness;
uniform float tunnelFrequency;
uniform float tunnelSpeed;
uniform float tunnelStrength;
uniform float exposure;
uniform float glowLevel;
uniform float colorSaturation;
uniform vec2 viewOffset;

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
  vec2 suv = (uv + viewOffset) / max(eyeScale, 0.001);

  float r = length(suv);
  float angle = atan(suv.y, suv.x);

  // Blue field
  float cloud = smoothstep(1.2, 0.15, r + noise(suv * blueNoiseScale + time * 0.1) * (0.2 + bluePatchiness));
  float depth = mix(0.05, blueDepth, cloud);
  vec3 blue = vec3(0.0, 0.0, 0.22) * depth + vec3(0.0, 0.0, 0.28) * depth * cloud;
  float innerRing = max(0.0001, ringRadius - ringWidth);
  float blueMask = 1.0 - smoothstep(innerRing - 0.06 * blueDiameter, innerRing * blueDiameter, r);
  blue *= depth * blueMask;

  // Starburst
  float raysA = sin(angle * (8.0 + starRays * 12.0) + time * (1.2 + starPulse * 0.8)) * 0.5 + 0.5;
  float raysB = sin(angle * (4.0 + starRays * 6.0) - time * 0.8) * 0.5 + 0.5;
  float rays = (raysA * raysB) * enableRays;
  float core = 0.05 / (r + 0.01);
  float maxStarR = max(0.001, (ringRadius - ringWidth * 0.3) * (0.6 + raySize * 0.8));
  float starMask = 1.0 - smoothstep(maxStarR * 0.55, maxStarR, r);
  float streaks = rays * (0.08 / (r + 0.02)) * streakStrength * enableRays;
  float star = (core + streaks) * starIntensity * (0.5 + raySize * 0.7);
  star *= starMask;
  vec3 starColor = mix(vec3(0.95, 0.85, 0.55), vec3(0.35, 0.65, 0.95), hueShift);

  // Ring
  float band = smoothstep(ringRadius + ringWidth, ringRadius, r) * smoothstep(ringRadius - ringWidth, ringRadius, r);
  float ringNoise = noise(suv * (4.0 + ringPatchiness * 8.0) + time * 0.6);
  float ringMask = band * (0.4 + ringNoise * 0.6);
  vec3 ringColor = vec3(0.95, 0.72, 0.25) * ringMask * ringIntensity;

  // Tunnel
  float ringIdx = floor(r * tunnelFrequency);
  float ringShape = noise(vec2(ringIdx * 1.3, time * 0.25)) * 0.12;
  float radialJitter = ringShape * 0.08;
  float wave = fract(r * tunnelFrequency - time * tunnelSpeed + radialJitter);
  float ringWidth = 0.02 + ringShape * 0.05;
  float tunnelBand = smoothstep(ringWidth + 0.01, 0.0, abs(wave - 0.5));
  float tunnelGlow = pow(max(0.0, 1.0 - r * 1.5), 2.5);
  float tunnelAmt = (tunnelBand + tunnelGlow * 0.4) * tunnelStrength;
  vec3 tunnelColor = vec3(0.2, 0.5, 1.0) * tunnelAmt;

  vec3 color = blue + starColor * star + ringColor + tunnelColor;
  color += glowLevel * 0.05;
  float luma = dot(color, vec3(0.299, 0.587, 0.114));
  color = mix(vec3(luma), color, colorSaturation);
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
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  camera.position.set(0, 0, 5);
  camera.lookAt(0, 0, 0);
  const OFFSET_STORAGE_KEY = 'yoni-mudra-view-offset';
  const BASE_PIXEL_AREA = 1920 * 1080;

  const computeStarCount = () => {
    const size = new THREE.Vector2();
    renderer.getSize(size);
    const area = Math.max(1, size.x * size.y);
    return Math.max(
      500,
      Math.floor((currentParams.starDensity || 4000) * (area / BASE_PIXEL_AREA))
    );
  };

  const createStarfield = (): Starfield => {
    const starCount = computeStarCount();
    const positions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const idx = i * 3;
      const dir = new THREE.Vector3(
        Math.random() * 2 - 1,
        Math.random() * 2 - 1,
        Math.random() * 2 - 1
      ).normalize();
      const radius = 6 + Math.random() * 4; // shell around camera
      positions[idx] = dir.x * radius;
      positions[idx + 1] = dir.y * radius;
      positions[idx + 2] = dir.z * radius - 2.0;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
      color: new THREE.Color(0.8, 0.9, 1.0),
      size: 0.08,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false
    });

    const points = new THREE.Points(geometry, material);
    points.renderOrder = 2;
    scene.add(points);
    return { points, material, geometry };
  };

  const uniforms: Uniforms = {
    time: { value: 0 },
    resolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
    starSize: { value: 0 },
    starIntensity: { value: 0 },
    starRays: { value: 0 },
    starPulse: { value: 0 },
    streakStrength: { value: 0 },
    enableRays: { value: 1 },
    raySize: { value: 1 },
    hueShift: { value: 0 },
    blueDepth: { value: 0 },
    blueNoiseScale: { value: 0 },
    bluePatchiness: { value: 0 },
    blueDiameter: { value: 1 },
    ringRadius: { value: 0 },
    ringWidth: { value: 0 },
    ringIntensity: { value: 0 },
    ringPatchiness: { value: 0 },
    tunnelFrequency: { value: 0 },
    tunnelSpeed: { value: 0 },
    tunnelStrength: { value: 0 },
    exposure: { value: 1 },
    glowLevel: { value: 0 },
    eyeScale: { value: 1 },
    viewOffset: { value: new THREE.Vector2(0, 0) },
    colorSaturation: { value: 1 }
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader
  });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  scene.add(quad);

  let currentParams = get(paramsStore);
  let starfield = createStarfield();
  let starCountCached = computeStarCount();
  let offset = new THREE.Vector2(0, 0);
  let isPanning = false;
  let lastPointer = new THREE.Vector2(0, 0);

  // Restore persisted offset if available
  try {
    const raw = localStorage.getItem(OFFSET_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.x === 'number' && typeof parsed.y === 'number') {
        offset.set(parsed.x, parsed.y);
      }
    }
  } catch (err) {
    console.warn('[render] failed to load view offset', err);
  }

  const applyParams = (p: VisualizationParams) => {
    currentParams = p;
    uniforms.starSize.value = p.starSize;
    uniforms.starIntensity.value = p.starIntensity;
    uniforms.starRays.value = p.starRays;
    uniforms.starPulse.value = p.starPulse;
    uniforms.streakStrength.value = p.streakStrength;
    uniforms.enableRays.value = p.enableRays ? 1.0 : 0.0;
    uniforms.raySize.value = p.raySize;
    uniforms.hueShift.value = p.hueShift;
    uniforms.blueDepth.value = p.blueDepth;
    uniforms.blueNoiseScale.value = p.blueNoiseScale;
    uniforms.bluePatchiness.value = p.bluePatchiness;
    uniforms.blueDiameter.value = p.blueDiameter;
    uniforms.ringRadius.value = p.ringRadius;
    uniforms.ringWidth.value = p.ringWidth;
    uniforms.ringIntensity.value = p.ringIntensity;
    uniforms.ringPatchiness.value = p.ringPatchiness;
    uniforms.tunnelFrequency.value = p.tunnelFrequency;
    uniforms.tunnelSpeed.value = p.tunnelSpeed;
    uniforms.tunnelStrength.value = p.tunnelStrength;
    uniforms.exposure.value = p.exposure;
    uniforms.glowLevel.value = p.glowLevel;
    uniforms.eyeScale.value = p.eyeScale;
    uniforms.colorSaturation.value = p.colorSaturation;
    const desiredCount = computeStarCount();
    if (desiredCount !== starCountCached) {
      // rebuild starfield on density or viewport change
      scene.remove(starfield.points);
      starfield.geometry.dispose();
      starfield.material.dispose();
      starfield = createStarfield();
      starCountCached = desiredCount;
    }
    starfield.material.opacity = 0.4 + p.glowLevel * 0.35;
  };

  applyParams(currentParams);
  const unsubscribe = paramsStore.subscribe(applyParams);
  uniforms.viewOffset.value.set(offset.x, offset.y);

  let last = performance.now();
  const renderLoop = () => {
    const now = performance.now();
    const dt = (now - last) / 1000;
    last = now;
    uniforms.time.value += dt;
    const spin = currentParams.starSpeed ?? 0;
    starfield.points.rotation.y += spin * 0.1;
    starfield.points.rotation.x += spin * 0.05;
    starfield.points.rotation.z += spin * 0.08;
    starfield.points.position.set(-offset.x * 2.0, -offset.y * 2.0, starfield.points.position.z);
    renderer.render(scene, camera);
  };
  renderer.setAnimationLoop(renderLoop);

  const onPointerDown = (event: PointerEvent) => {
    isPanning = true;
    lastPointer.set(event.clientX, event.clientY);
    canvas.style.cursor = 'grabbing';
  };

  const saveOffset = () => {
    try {
      localStorage.setItem(OFFSET_STORAGE_KEY, JSON.stringify({ x: offset.x, y: offset.y }));
    } catch (err) {
      console.warn('[render] failed to persist view offset', err);
    }
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!isPanning) return;
    const dx = event.clientX - lastPointer.x;
    const dy = event.clientY - lastPointer.y;
    lastPointer.set(event.clientX, event.clientY);
    const scale = 1 / Math.min(window.innerWidth, window.innerHeight);
    offset.x += dx * scale;
    offset.y -= dy * scale;
    uniforms.viewOffset.value.set(offset.x, offset.y);
    saveOffset();
  };

  const endPan = () => {
    isPanning = false;
    canvas.style.cursor = 'grab';
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', endPan);
  window.addEventListener('pointerleave', endPan);

  const onResize = () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    uniforms.resolution.value.set(window.innerWidth, window.innerHeight);
    const desiredCount = computeStarCount();
    if (desiredCount !== starCountCached) {
      scene.remove(starfield.points);
      starfield.geometry.dispose();
      starfield.material.dispose();
      starfield = createStarfield();
      starCountCached = desiredCount;
    }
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
      starfield.geometry.dispose();
      starfield.material.dispose();
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', endPan);
      window.removeEventListener('pointerleave', endPan);
    }
  };
}
