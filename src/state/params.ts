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
  starRays: 0.15,
  starPulse: 0.9,
  streakStrength: 0.35,
  enableRays: true,
  raySize: 0.8,
  eyeScale: 1.4,
  starDensity: 4000,
  starSpeed: 0.0003,
  hueShift: 0.2,
  blueDepth: 1.15,
  blueNoiseScale: 4.2,
  bluePatchiness: 0.35,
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

export const params: Writable<VisualizationParams> = writable({ ...defaultParams });

export function updateParams(partial: Partial<VisualizationParams>) {
  params.update((current) => ({ ...current, ...partial }));
}
