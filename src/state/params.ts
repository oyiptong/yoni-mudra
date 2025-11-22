import { writable, type Writable } from 'svelte/store';

export type VisualizationParams = {
  starSize: number;
  starIntensity: number;
  starRays: number;
  starPulse: number;
  streakStrength: number;
  hueShift: number;
  blueDepth: number;
  blueNoiseScale: number;
  ringRadius: number;
  ringWidth: number;
  ringIntensity: number;
  ringPatchiness: number;
  tunnelFrequency: number;
  tunnelSpeed: number;
  tunnelStrength: number;
  autoRotateSpeed: number;
  exposure: number;
  glowLevel: number;
};

export const defaultParams: VisualizationParams = {
  starSize: 0.35,
  starIntensity: 1.0,
  starRays: 0.45,
  starPulse: 1.15,
  streakStrength: 0.65,
  hueShift: 0.25,
  blueDepth: 0.8,
  blueNoiseScale: 3.8,
  ringRadius: 0.38,
  ringWidth: 0.22,
  ringIntensity: 1.0,
  ringPatchiness: 0.6,
  tunnelFrequency: 8.0,
  tunnelSpeed: 0.45,
  tunnelStrength: 0.85,
  autoRotateSpeed: 0.3,
  exposure: 1.2,
  glowLevel: 0.8
};

export const presets: Record<string, VisualizationParams> = {
  gentle: {
    ...defaultParams,
    starSize: 0.28,
    starIntensity: 0.9,
    ringWidth: 0.18,
    ringPatchiness: 0.35,
    tunnelSpeed: 0.25,
    hueShift: 0.18
  },
  radiant: {
    ...defaultParams,
    starSize: 0.45,
    starIntensity: 1.2,
    streakStrength: 0.85,
    ringIntensity: 1.1,
    ringPatchiness: 0.72,
    tunnelFrequency: 10.0,
    tunnelSpeed: 0.6,
    hueShift: 0.35
  },
  deep: {
    ...defaultParams,
    blueDepth: 1.2,
    blueNoiseScale: 5.5,
    starSize: 0.3,
    ringWidth: 0.28,
    ringIntensity: 0.9,
    tunnelStrength: 1.1,
    autoRotateSpeed: 0.15,
    hueShift: 0.12
  },
  focus: {
    ...defaultParams,
    ringRadius: 0.32,
    ringWidth: 0.16,
    ringIntensity: 1.25,
    starSize: 0.33,
    starIntensity: 1.1,
    streakStrength: 0.75,
    tunnelFrequency: 12.0,
    tunnelSpeed: 0.5,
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
    autoRotateSpeed: mix('autoRotateSpeed'),
    exposure: mix('exposure'),
    glowLevel: mix('glowLevel')
  } satisfies VisualizationParams;
}
