<script lang="ts">
  import { onMount } from 'svelte';
  import { params, updateParams, defaultParams } from '../state/params';
  import { stopAutoMode } from '../state/automode';
  import { startVisualization, type VisualizationHandle } from '../lib/render/threeScene';

  let canvasEl: HTMLCanvasElement;
  let showHud = false;
  let handle: VisualizationHandle | null = null;
  let paramsUnsub: (() => void) | null = null;
  let presetName = '';
  let presetNameInput: HTMLInputElement;
  let savedPresets: { name: string; params: typeof defaultParams }[] = [];
  let selectedPreset = '';
  let importInput: HTMLInputElement;
  let hasStoredParams = false;
  let presetOptions: { name: string; params: typeof defaultParams }[] = [];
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
  const OFFSET_STORAGE_KEY = 'yoni-mudra-view-offset';
  const HUD_KEY = 'yoni-mudra-hud-visible';

  const HARDCODED_CONFIG = {
    params: {
      starSize: 0.15,
      starIntensity: 0.4,
      starRays: 1.5,
      starPulse: 0.2,
      streakStrength: 0.35,
      enableRays: true,
      raySize: 0,
      eyeScale: 1.833,
      starDensity: 29000,
      starSpeed: 0.0001,
      hueShift: 0.2,
      blueDepth: 1.6,
      blueNoiseScale: 4.2,
      bluePatchiness: 0.034,
      ringRadius: 0.38,
      ringWidth: 0.12,
      ringIntensity: 0.8,
      ringPatchiness: 0.26,
      tunnelFrequency: 8,
      tunnelSpeed: 0.45,
      tunnelStrength: 0.012,
      exposure: 1.2,
      glowLevel: 0.8,
      colorSaturation: 1
    },
    presets: [
      {
        name: 'everyday',
        params: {
          starSize: 0.15,
          starIntensity: 0.4,
          starRays: 1.5,
          starPulse: 0.2,
          streakStrength: 0.35,
          enableRays: true,
          raySize: 0,
          eyeScale: 1.833,
          starDensity: 29000,
          starSpeed: 0.0001,
          hueShift: 0.2,
          blueDepth: 1.6,
          blueNoiseScale: 4.2,
          bluePatchiness: 0.034,
          ringRadius: 0.38,
          ringWidth: 0.12,
          ringIntensity: 0.8,
          ringPatchiness: 0.26,
          tunnelFrequency: 8,
          tunnelSpeed: 0.45,
          tunnelStrength: 0.012,
          exposure: 1.2,
          glowLevel: 0.8,
          colorSaturation: 1
        }
      }
    ],
    viewOffset: {
      x: -1.5896400562817234,
      y: -0.9921336734274022
    }
  };
  const HARDCODED_FOLLOW_DOT = {
    name: 'follow the dot',
    params: {
      starSize: 0.15,
      starIntensity: 0.4,
      starRays: 1.5,
      starPulse: 0.2,
      streakStrength: 0.35,
      enableRays: true,
      raySize: -0.6,
      eyeScale: 1.833,
      starDensity: 29000,
      starSpeed: 0.0001,
      hueShift: 0.2,
      blueDepth: 0.2,
      blueNoiseScale: 4.2,
      bluePatchiness: 0.034,
      ringRadius: 0.38,
      ringWidth: 0.17,
      ringIntensity: 0.94,
      ringPatchiness: 0.33,
      tunnelFrequency: 8,
      tunnelSpeed: 0.45,
      tunnelStrength: 0.0,
      exposure: 1.2,
      glowLevel: 0.8,
      colorSaturation: 0
    }
  };

  const cleanParams = (raw: Record<string, unknown> | null | undefined): typeof defaultParams => {
    const base = { ...defaultParams };
    if (raw && typeof raw === 'object') {
      (Object.keys(base) as (keyof typeof defaultParams)[]).forEach((key) => {
        const value = raw[key as string];
        if (typeof base[key] === 'number' && typeof value === 'number') {
          base[key] = value as any;
        }
        if (typeof base[key] === 'boolean' && typeof value === 'boolean') {
          base[key] = value as any;
        }
      });
    }
    return base;
  };

  const defaultConfigParams = cleanParams(HARDCODED_CONFIG.params);
  const configPresets: { name: string; params: typeof defaultParams }[] = Array.isArray(
    HARDCODED_CONFIG.presets
  )
    ? HARDCODED_CONFIG.presets
        .map((p: any) => ({ name: p?.name, params: cleanParams(p?.params) }))
        .filter((p: any) => p.name)
    : [];
  const defaultViewOffset =
    HARDCODED_CONFIG.viewOffset &&
    typeof HARDCODED_CONFIG.viewOffset.x === 'number' &&
    typeof HARDCODED_CONFIG.viewOffset.y === 'number'
      ? HARDCODED_CONFIG.viewOffset
      : null;

  const builtInPresets = [
    { name: 'default', params: defaultConfigParams },
    { name: HARDCODED_FOLLOW_DOT.name, params: cleanParams(HARDCODED_FOLLOW_DOT.params) },
    ...configPresets.filter((p) => p.name !== 'default' && p.name !== HARDCODED_FOLLOW_DOT.name)
  ];

  const getStoredOffset = () => {
    try {
      const raw = localStorage.getItem(OFFSET_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.x === 'number' && typeof parsed.y === 'number') {
          return parsed;
        }
      }
    } catch (err) {
      console.warn('[app] failed to load view offset', err);
    }
    return null;
  };

  $: presetOptions = [
    ...builtInPresets,
    ...savedPresets.filter((p) => !builtInPresets.some((b) => b.name === p.name))
  ];

  onMount(() => {
    try {
      const hud = localStorage.getItem(HUD_KEY);
      if (hud === 'true' || hud === 'false') {
        showHud = hud === 'true';
      }
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          hasStoredParams = true;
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

    // Seed default config when no stored params found
    if (!hasStoredParams && defaultConfigParams) {
      params.set({ ...defaultConfigParams });
    }
    // Seed default view offset if none stored
    if (!localStorage.getItem(OFFSET_STORAGE_KEY) && defaultViewOffset) {
      try {
        localStorage.setItem(OFFSET_STORAGE_KEY, JSON.stringify(defaultViewOffset));
      } catch (err) {
        console.warn('[app] failed to persist default view offset', err);
      }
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
    if (document.activeElement === presetNameInput) return;
    if (event.key.toLowerCase() === 'm') {
      showHud = !showHud;
      try {
        localStorage.setItem(HUD_KEY, String(showHud));
      } catch (err) {
        console.warn('[app] failed to persist hud state', err);
      }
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
    const found = presetOptions.find((p) => p.name === name);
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

  const slugify = (name: string) =>
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'config';

  const exportConfig = () => {
    const payload = {
      params: $params,
      presets: savedPresets,
      viewOffset: getStoredOffset()
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slugify(presetName || 'yoni-mudra-config')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onImportFile = async (event: Event) => {
    const file = (event.currentTarget as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed === 'object') {
        if (parsed.params && typeof parsed.params === 'object') {
          params.set({ ...defaultParams, ...parsed.params });
        }
        if (Array.isArray(parsed.presets)) {
          savedPresets = parsed.presets;
          localStorage.setItem(PRESETS_KEY, JSON.stringify(savedPresets));
        }
        if (parsed.viewOffset && typeof parsed.viewOffset.x === 'number' && typeof parsed.viewOffset.y === 'number') {
          localStorage.setItem(OFFSET_STORAGE_KEY, JSON.stringify(parsed.viewOffset));
          console.log('[app] applied stored view offset (takes effect immediately when panning)');
        }
      }
    } catch (err) {
      console.warn('[app] failed to import config', err);
    } finally {
      (event.currentTarget as HTMLInputElement).value = '';
    }
  };

  const triggerImport = () => {
    importInput?.click();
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
          bind:this={presetNameInput}
          style="flex:2; min-width: 140px;"
        />
        <button class="secondary" on:click={savePreset}>Save preset</button>
        {#if presetOptions.length}
          <select
            bind:value={selectedPreset}
            on:change={handlePresetSelect}
            style="flex:2; min-width: 140px;"
          >
            <option value="">Load preset</option>
            {#each presetOptions as p}
              <option value={p.name}>{p.name}</option>
            {/each}
          </select>
          <button
            class="secondary"
            on:click={() => deletePreset(selectedPreset)}
            disabled={!selectedPreset || builtInPresets.some((p) => p.name === selectedPreset)}
          >
            Delete
          </button>
        {/if}
      </div>
      <div class="row" style="margin-bottom: 0.75rem; gap: 0.5rem; flex-wrap: wrap;">
        <button class="secondary" on:click={exportConfig}>Export config</button>
        <button class="secondary" on:click={triggerImport}>Import config</button>
        <input
          type="file"
          accept="application/json"
          bind:this={importInput}
          on:change={onImportFile}
          style="display:none"
        />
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
