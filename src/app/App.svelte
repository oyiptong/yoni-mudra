<script lang="ts">
  import { onMount } from 'svelte';
  import { params, presets, updateParams, defaultParams } from '../state/params';
  import { autoState, stopAutoMode, triggerPreset, startAutoMode } from '../state/automode';
  import { startVisualization, type VisualizationHandle } from '../lib/render/threeScene';

  let canvasEl: HTMLCanvasElement;
  let showHud = true;
  let handle: VisualizationHandle | null = null;
  let paramsUnsub: (() => void) | null = null;
  const toNumber = (event: Event) =>
    parseFloat((event.currentTarget as HTMLInputElement).value);
  // Eye size slider maps 0–100 to an eyeScale that uses the min viewport dimension.
  // At 100, the outer gold ring (~0.6 radius in shader space) spans ~90% of the viewport.
  const eyeScaleMin = 0.3;
  const eyeScaleMax = 2.4;
  const eyeScaleToPercent = (s: number) =>
    Math.min(100, Math.max(0, ((s - eyeScaleMin) / (eyeScaleMax - eyeScaleMin)) * 100));
  const percentToEyeScale = (p: number) =>
    eyeScaleMin + (eyeScaleMax - eyeScaleMin) * (Math.min(100, Math.max(0, p)) / 100);

  const STORAGE_KEY = 'yoni-mudra-params';

  onMount(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          params.set({ ...defaultParams, ...parsed });
        }
      }
    } catch (err) {
      console.warn('[app] failed to load persisted params', err);
    }

    paramsUnsub = params.subscribe((p) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
      } catch (err) {
        console.warn('[app] failed to persist params', err);
      }
    });

    const init = async () => {
      handle = await startVisualization(canvasEl, params);
      console.log('[app] visualization started');
    };
    init();

    return () => {
      paramsUnsub?.();
      stopAutoMode();
      handle?.dispose();
    };
  });

  const onKey = (event: KeyboardEvent) => {
    if (event.key.toLowerCase() === 'm') {
      showHud = !showHud;
      console.log('[app] toggle HUD via M', { showHud });
    }
  };

  const onAutoClick = () => {
    if ($autoState.enabled) {
      console.log('[app] stop auto mode click');
      stopAutoMode();
    } else {
      console.log('[app] start auto mode click');
      startAutoMode(params);
    }
  };

</script>

<svelte:window on:keydown={onKey} />

<div class="app-shell">
  <canvas bind:this={canvasEl} aria-label="yoni mudra visualization"></canvas>

  {#if showHud}
    <div class="hud">
      <h1>Yoni Mudra</h1>
      <small>Press M to toggle panel — all effects run client-side</small>

      <div class="row" style="margin-bottom: 0.75rem">
        {#each Object.keys(presets) as name}
          <button class="secondary" on:click={() => triggerPreset(name)}>{name}</button>
        {/each}
      </div>

      <div class="control">
        <label for="starIntensity">Star intensity</label>
        <input
          id="starIntensity"
          type="range"
          min="0.4"
          max="1.6"
          step="0.01"
          value={$params.starIntensity}
          on:input={(e) => updateParams({ starIntensity: toNumber(e) })}
        />
      </div>
      <div class="control">
        <label for="starPulse">Rays + pulse</label>
        <input
          id="starPulse"
          type="range"
          min="0.2"
          max="1.4"
          step="0.01"
          value={$params.starPulse}
          on:input={(e) => updateParams({ starPulse: toNumber(e) })}
        />
      </div>
      <div class="control">
        <label for="enableRays">Rays</label>
        <input
          id="enableRays"
          type="checkbox"
          checked={$params.enableRays}
          on:change={(e) => updateParams({ enableRays: e.currentTarget.checked })}
        />
      </div>
      {#if $params.enableRays}
      <div class="control">
        <label for="starRays">Number of rays</label>
        <input
          id="starRays"
          type="range"
          min="0.0"
          max="1.5"
          step="0.01"
          value={$params.starRays}
          on:input={(e) => updateParams({ starRays: toNumber(e) })}
        />
      </div>
      <div class="control">
        <label for="raySize">Ray size</label>
        <input
          id="raySize"
          type="range"
          min="0.0"
          max="1.0"
          step="0.01"
          value={$params.raySize}
          on:input={(e) => updateParams({ raySize: toNumber(e) })}
        />
      </div>
      {/if}
    <div class="control">
      <label for="eyeScale">Eye size</label>
      <input
        id="eyeScale"
        type="range"
        min="0"
        max="100"
        step="1"
        value={eyeScaleToPercent($params.eyeScale)}
        on:input={(e) => updateParams({ eyeScale: percentToEyeScale(toNumber(e)) })}
      />
    </div>
      <div class="control">
        <label for="ringIntensity">Ring intensity</label>
        <input
          id="ringIntensity"
          type="range"
          min="0.1"
          max="1.6"
          step="0.01"
          value={$params.ringIntensity}
          on:input={(e) => updateParams({ ringIntensity: toNumber(e) })}
        />
      </div>
      <div class="control">
        <label for="ringWidth">Ring width</label>
        <input
          id="ringWidth"
          type="range"
          min="0.08"
          max="0.4"
          step="0.01"
          value={$params.ringWidth}
          on:input={(e) => updateParams({ ringWidth: toNumber(e) })}
        />
      </div>
      <div class="control">
        <label for="ringPatchiness">Patchiness</label>
        <input
          id="ringPatchiness"
          type="range"
          min="0.0"
          max="0.7"
          step="0.01"
          value={$params.ringPatchiness}
          on:input={(e) => updateParams({ ringPatchiness: toNumber(e) })}
        />
      </div>
      <div class="control">
        <label for="tunnelStrength">Tunnel strength</label>
        <input
          id="tunnelStrength"
          type="range"
          min="0.0"
          max="0.04"
          step="0.001"
          value={$params.tunnelStrength}
          on:input={(e) => updateParams({ tunnelStrength: toNumber(e) })}
        />
      </div>
      <div class="control">
        <label for="blueDepth">Blue depth</label>
        <input
          id="blueDepth"
          type="range"
          min="0.2"
          max="1.6"
          step="0.01"
          value={$params.blueDepth}
          on:input={(e) => updateParams({ blueDepth: toNumber(e) })}
        />
      </div>
      <div class="control">
        <label for="bluePatchiness">Blue patchiness</label>
        <input
          id="bluePatchiness"
          type="range"
          min="0.0"
          max="1.0"
          step="0.01"
          value={$params.bluePatchiness}
          on:input={(e) => updateParams({ bluePatchiness: toNumber(e) })}
        />
      </div>
      <div class="control">
        <label for="blueDiameter">Blue diameter</label>
        <input
          id="blueDiameter"
          type="range"
          min="0.6"
          max="1.4"
          step="0.01"
          value={$params.blueDiameter}
          on:input={(e) => updateParams({ blueDiameter: toNumber(e) })}
        />
      </div>
      <div class="control">
        <label for="colorSaturation">Color saturation</label>
        <input
          id="colorSaturation"
          type="range"
          min="0.0"
          max="1.0"
          step="0.01"
          value={$params.colorSaturation}
          on:input={(e) => updateParams({ colorSaturation: toNumber(e) })}
        />
      </div>
      <div class="control">
        <label for="starSpeed">Starfield motion</label>
        <input
          id="starSpeed"
          type="range"
          min="0.0"
          max="0.05"
          step="0.0005"
          value={$params.starSpeed}
          on:input={(e) => updateParams({ starSpeed: toNumber(e) })}
        />
      </div>
      <div class="control">
        <label for="starDensity">Starfield density</label>
        <input
          id="starDensity"
          type="range"
          min="4000"
          max="40000"
          step="1000"
          value={$params.starDensity}
          on:input={(e) => updateParams({ starDensity: toNumber(e) })}
        />
      </div>

      <div class="row" style="margin-top: 0.5rem">
        <button on:click={onAutoClick}>
          {$autoState.enabled ? 'Stop auto' : 'Start auto mode'}
        </button>
        <button class="secondary" on:click={() => params.set({ ...defaultParams })}>Reset</button>
      </div>

      {#if $autoState.enabled}
        <div class="control" style="margin-top: 0.5rem">
          <span class="label">Auto progress</span>
          <div class="pill">
            {$autoState.currentPreset} → {$autoState.nextPreset} —
            {Math.round($autoState.progress * 100)}%
          </div>
        </div>
      {/if}
    </div>
  {/if}

  <div class="floating-hint">Press M to toggle controls</div>
</div>
