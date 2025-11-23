<script lang="ts">
  import { onMount } from 'svelte';
  import { params, updateParams, defaultParams } from '../state/params';
  import { stopAutoMode } from '../state/automode';
  import { startVisualization, type VisualizationHandle } from '../lib/render/threeScene';

  let canvasEl: HTMLCanvasElement;
  let showHud = true;
  let handle: VisualizationHandle | null = null;
  let paramsUnsub: (() => void) | null = null;
  let presetName = '';
  let savedPresets: { name: string; params: typeof defaultParams }[] = [];
  let selectedPreset = '';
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
  const PRESETS_KEY = 'yoni-mudra-saved-presets';

  onMount(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          params.set({ ...defaultParams, ...parsed });
        }
      }
      const rawPresets = localStorage.getItem(PRESETS_KEY);
      if (rawPresets) {
        const parsed = JSON.parse(rawPresets);
        if (Array.isArray(parsed)) {
          savedPresets = parsed;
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

  const savePreset = () => {
    if (!presetName.trim()) return;
    const next = savedPresets.filter((p) => p.name !== presetName.trim());
    next.push({ name: presetName.trim(), params: $params });
    savedPresets = next;
    try {
      localStorage.setItem(PRESETS_KEY, JSON.stringify(savedPresets));
    } catch (err) {
      console.warn('[app] failed to persist presets', err);
    }
  };

  const loadPreset = (name: string) => {
    const found = savedPresets.find((p) => p.name === name);
    if (found) {
      params.set({ ...found.params });
    }
  };

  const handlePresetSelect = (event: Event) => {
    const value = (event.currentTarget as HTMLSelectElement).value;
    selectedPreset = value;
    if (value) {
      loadPreset(value);
    }
  };

  const deletePreset = (name: string) => {
    if (!name) return;
    savedPresets = savedPresets.filter((p) => p.name !== name);
    selectedPreset = '';
    try {
      localStorage.setItem(PRESETS_KEY, JSON.stringify(savedPresets));
    } catch (err) {
      console.warn('[app] failed to persist presets', err);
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

      <div class="row" style="margin-bottom: 0.75rem; gap: 0.5rem; flex-wrap: wrap;">
        <input
          type="text"
          placeholder="Preset name"
          value={presetName}
          on:input={(e) => (presetName = e.currentTarget.value)}
          style="flex:2; min-width: 140px;"
        />
        <button class="secondary" on:click={savePreset}>Save preset</button>
        {#if savedPresets.length}
          <select
            bind:value={selectedPreset}
            on:change={handlePresetSelect}
            style="flex:2; min-width: 140px;"
          >
            <option value="">Load preset</option>
            {#each savedPresets as p}
              <option value={p.name}>{p.name}</option>
            {/each}
          </select>
          <button class="secondary" on:click={() => deletePreset(selectedPreset)} disabled={!selectedPreset}>
            Delete
          </button>
        {/if}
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
          max="0.2"
          step="0.001"
          value={$params.bluePatchiness}
          on:input={(e) => updateParams({ bluePatchiness: toNumber(e) })}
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
          max="0.001"
          step="0.0001"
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
        <button class="secondary" on:click={() => params.set({ ...defaultParams })}>Reset</button>
      </div>
    </div>
  {/if}

  <div class="floating-hint">Press M to toggle controls</div>
</div>
