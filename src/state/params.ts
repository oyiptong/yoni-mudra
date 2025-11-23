import { writable, type Writable } from 'svelte/store';

export type VisualizationParams = {
  starSize: number;
  starIntensity: number;
  starRays: number;
  starPulse: number;
  streakStrength: number;
  enableRays: boolean;
  raySize: number;
  hueShift: number;
  blueDepth: number;
  blueNoiseScale: number;
  bluePatchiness: number;
  blueDiameter: number;
  eyeScale: number;
  starDensity: number;
  starSpeed: number;
  ringRadius: number;
  ringWidth: number;
  ringIntensity: number;
  ringPatchiness: number;
  tunnelFrequency: number;
  tunnelSpeed: number;
  tunnelStrength: number;
  exposure: number;
  glowLevel: number;
  colorSaturation: number;
};

export const defaultParams: VisualizationParams = {
  starSize: 0.35,
  starIntensity: 0.9,
  starRays: 0.2,
  starPulse: 0.9,
  streakStrength: 0.35,
  enableRays: true,
  raySize: 0.8,
  eyeScale: 1.4,
  starDensity: 4000,
  starSpeed: 0.01,
  hueShift: 0.2,
  blueDepth: 1.15,
  blueNoiseScale: 4.2,
  bluePatchiness: 0.35,
  blueDiameter: 1.0,
  ringRadius: 0.38,
  ringWidth: 0.22,
  ringIntensity: 1.0,
  ringPatchiness: 0.6,
  tunnelFrequency: 8.0,
  tunnelSpeed: 0.45,
  tunnelStrength: 0.01,
  exposure: 1.2,
  glowLevel: 0.8,
  colorSaturation: 1.0
};

export const presets: Record<string, VisualizationParams> = {
  gentle: {
    ...defaultParams,
    starSize: 0.28,
    starIntensity: 0.9,
    ringWidth: 0.18,
    ringPatchiness: 0.35,
    tunnelSpeed: 0.25,
    bluePatchiness: 0.25,
    blueDiameter: 0.9,
    starDensity: 4000,
    starSpeed: 0.006,
    hueShift: 0.18,
    eyeScale: 1.3
  },
  radiant: {
    ...defaultParams,
    starSize: 0.45,
    starIntensity: 1.05,
    streakStrength: 0.5,
    enableRays: true,
    raySize: 0.9,
    eyeScale: 1.6,
    starDensity: 6000,
    starSpeed: 0.012,
    bluePatchiness: 0.45,
    blueDiameter: 1.05,
    ringIntensity: 1.05,
    ringPatchiness: 0.72,
    tunnelFrequency: 10.0,
    tunnelSpeed: 0.6,
    tunnelStrength: 0.008,
    hueShift: 0.35
  },
  deep: {
    ...defaultParams,
    blueDepth: 1.2,
    blueNoiseScale: 5.5,
    starSize: 0.3,
    ringWidth: 0.28,
    ringIntensity: 0.9,
    tunnelStrength: 0.012,
    hueShift: 0.12,
    raySize: 0.7,
    eyeScale: 1.25,
    bluePatchiness: 0.3,
    blueDiameter: 0.85,
    starDensity: 5000,
    starSpeed: 0.008
  },
  focus: {
    ...defaultParams,
    ringRadius: 0.32,
    ringWidth: 0.16,
    ringIntensity: 1.25,
    starSize: 0.33,
    starIntensity: 1.1,
    streakStrength: 0.75,
    enableRays: true,
    raySize: 0.8,
    eyeScale: 1.5,
    tunnelFrequency: 12.0,
    tunnelSpeed: 0.5,
    tunnelStrength: 0.006,
    bluePatchiness: 0.35,
    blueDiameter: 0.95,
    starDensity: 5000,
    starSpeed: 0.01,
    hueShift: 0.08
  }
};

export const params: Writable<VisualizationParams> = writable({ ...defaultParams });

export function updateParams(partial: Partial<VisualizationParams>) {
  params.update((current) => ({ ...current, ...partial }));
}

export function applyPreset(name: string) {
  const preset = presets[name];
  if (preset) {
    params.set({ ...preset });
  }
}

export function lerpParams(a: VisualizationParams, b: VisualizationParams, t: number) {
  const mix = <K extends keyof VisualizationParams>(key: K) => a[key] + (b[key] - a[key]) * t;
  return {
    starSize: mix('starSize'),
    starIntensity: mix('starIntensity'),
    starRays: mix('starRays'),
    starPulse: mix('starPulse'),
    streakStrength: mix('streakStrength'),
    enableRays: t < 0.5 ? a.enableRays : b.enableRays,
    raySize: mix('raySize'),
    eyeScale: mix('eyeScale'),
    starDensity: mix('starDensity'),
    starSpeed: mix('starSpeed'),
    hueShift: mix('hueShift'),
    blueDepth: mix('blueDepth'),
    blueNoiseScale: mix('blueNoiseScale'),
    ringRadius: mix('ringRadius'),
    ringWidth: mix('ringWidth'),
    ringIntensity: mix('ringIntensity'),
    ringPatchiness: mix('ringPatchiness'),
    tunnelFrequency: mix('tunnelFrequency'),
    tunnelSpeed: mix('tunnelSpeed'),
    tunnelStrength: mix('tunnelStrength'),
    exposure: mix('exposure'),
    glowLevel: mix('glowLevel'),
    colorSaturation: mix('colorSaturation')
  } satisfies VisualizationParams;
}
