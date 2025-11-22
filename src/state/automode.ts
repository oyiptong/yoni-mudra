import { get, writable, type Writable } from 'svelte/store';
import type { VisualizationParams } from './params';
import { applyPreset, lerpParams, params, presets } from './params';

type AutoState = {
  enabled: boolean;
  durationMs: number;
  progress: number;
  currentPreset: string;
  nextPreset: string;
};

export const autoState: Writable<AutoState> = writable({
  enabled: false,
  durationMs: 16000,
  progress: 0,
  currentPreset: 'gentle',
  nextPreset: 'radiant'
});

const presetNames = Object.keys(presets);

let rafId: number | null = null;

function pickNext(current: string) {
  const idx = (presetNames.indexOf(current) + 1) % presetNames.length;
  return presetNames[idx];
}

export function startAutoMode(paramStore: Writable<VisualizationParams> = params) {
  if (rafId !== null) {
    console.warn('[autoMode] cancelling previous RAF before starting new one');
    cancelAnimationFrame(rafId);
  }

  const state = get(autoState);
  console.log('[autoMode] start', { state });
  autoState.set({
    ...state,
    enabled: true,
    currentPreset: state.currentPreset || 'gentle',
    nextPreset: state.nextPreset || pickNext(state.currentPreset || 'gentle')
  });

  let from = get(paramStore);
  let currentName = state.currentPreset;
  let targetName = state.nextPreset || pickNext(currentName);
  let to = presets[targetName] ?? presets.gentle;
  let start = performance.now();
  console.log('[autoMode] transition', { from: currentName, to: targetName });

  const step = (now: number) => {
    if (!get(autoState).enabled) {
      console.log('[autoMode] stopped mid-loop');
      return;
    }

    const duration = get(autoState).durationMs;
    const t = Math.min(1, (now - start) / duration);
    const eased = t * t * (3 - 2 * t); // smoothstep for gentler transitions
    paramStore.set(lerpParams(from, to, eased));
    autoState.update((s) => ({ ...s, progress: t, currentPreset: currentName, nextPreset: targetName }));

    if (t >= 1) {
      from = to;
      currentName = targetName;
      targetName = pickNext(currentName);
      to = presets[targetName] ?? presets.gentle;
      start = now;
      console.log('[autoMode] new target', { currentName, targetName });
    }

    rafId = requestAnimationFrame(step);
  };

  rafId = requestAnimationFrame(step);
}

export function stopAutoMode() {
  console.log('[autoMode] stop requested');
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  autoState.update((s) => ({ ...s, enabled: false, progress: 0 }));
}

export function toggleAutoMode() {
  const state = get(autoState);
  if (state.enabled) {
    stopAutoMode();
    return;
  }
  startAutoMode();
}

export function triggerPreset(name: string) {
  console.log('[autoMode] trigger preset', name);
  applyPreset(name);
  autoState.update((s) => ({
    ...s,
    currentPreset: name,
    nextPreset: pickNext(name)
  }));
}
