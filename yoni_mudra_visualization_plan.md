# Yoni Mudra Visualization — Reproduction Guide

This document describes the current implementation (Three.js + Svelte + Vite) so another agent can recreate or maintain it accurately.

## Stack & Build
- Vite + Svelte (no SSR), static export only.
- Three.js WebGL renderer with a fullscreen quad shader for the eye/tunnel/rays and a separate starfield `Points`.
- No Babylon.js code remains.
- Build: `npm install` then `npm run build` → static assets in `dist/`.
- For GitHub Pages set `base` in `vite.config.ts` to `'/REPO_NAME/'` before building.

## Key Files
- `src/app/App.svelte` — UI, persistence (localStorage), preset saving/loading/export/import, HUD toggle.
- `src/state/params.ts` — parameter store and defaults.
- `src/lib/render/threeScene.ts` — Three.js setup, fragment shader, starfield, panning, persistence of view offset.

## Rendering Pipeline (threeScene.ts)
- Orthographic camera with a fullscreen quad using a custom fragment shader.
- Shader uniforms drive the eye: blue field, gold ring, tunnel rings, starburst/rays, exposure, glow, hue shift, patchiness, color saturation.
- Eye scale uses `viewOffset` + `eyeScale` to keep centered; viewOffset is persisted for panning.
- Starburst is disabled entirely when `enableRays` is false (no residual glow).
- Blue diameter is fixed inside shader (~1.4) with mask to never bleed past the inner gold ring.
- Color saturation mixes grayscale/color; no blur softness control.
- Tunnel strength small range (0–0.04).
- Starfield: spherical distribution around camera, density scales with viewport area (baseline 1920x1080). Renders with additive blending, depth disabled. Rotates slowly per `starSpeed`.

## Controls (App.svelte)
- HUD toggle: `M` (ignored while the preset name input is focused). HUD visibility persisted (`yoni-mudra-hud-visible`). Defaults hidden.
- Sliders:
  - Star intensity (0.4–1.6), Rays + pulse (0.2–1.4), Ray count `starRays` (0–1.5, only when rays enabled), Ray size (0–1), Rays enable checkbox.
  - Eye size slider 0–100 maps to `eyeScale` 0.3–2.4 (relative to min viewport dimension).
  - Ring intensity (0.1–1.6), Ring width (0.08–0.4), Ring patchiness (0–0.7).
  - Tunnel strength (0–0.04 step 0.001).
  - Blue depth (0.2–1.6), Blue patchiness (0–0.2 step 0.001).
  - Color saturation (0–1).
  - Starfield motion `starSpeed` (0–0.001 step 0.0001).
  - Starfield density (4000–40000 step 1000).
- Reset button: restores `defaultParams` from `params.ts`.
- Presets:
  - Built-in: `default` (hardcoded from former `yoni-mudra-config.json`) and `follow the dot` (from `follow-the-dot.json` values).
  - User presets: enter a name and “Save preset”; list shows built-ins + saved. Built-ins cannot be deleted. Saved presets stored in `localStorage` (`yoni-mudra-saved-presets`).
- Export/Import:
  - Export downloads JSON of current params, saved presets, and viewOffset. Filename is slugified from the current preset name (or `yoni-mudra-config`).
  - Import JSON merges params (over default), presets, and viewOffset; file input is hidden and triggered by the button.

## State & Persistence
- Params store: `src/state/params.ts` defines defaults (e.g., `starSpeed` default 0.0003, `starRays` default 0.15, colorSaturation 1.0, ringPatchiness 0.6, etc.). No blurStrength, blueDiameter control, or ring softness in state.
- LocalStorage keys:
  - `yoni-mudra-params` — latest params.
  - `yoni-mudra-saved-presets` — user presets.
  - `yoni-mudra-view-offset` — panning offset.
  - `yoni-mudra-hud-visible` — HUD visibility.
- On mount: load stored params/presets; if none, seed from hardcoded default config. Seed viewOffset from hardcoded default if none stored.

## Interaction
- Panning: pointer drag on canvas updates `viewOffset` (persists). Cursor becomes grab/grabbing.
- Starfield always visible; rotates per `starSpeed` (very small range); density rescales on resize and density change.
- Rays: if disabled, starburst contribution is zero.

## Built-in Hardcoded Configs
- Default preset params: starSize 0.15, starIntensity 0.4, starRays 1.5, starPulse 0.2, streakStrength 0.35, enableRays true, raySize 0, eyeScale 1.833, starDensity 29000, starSpeed 0.0001, hueShift 0.2, blueDepth 1.6, blueNoiseScale 4.2, bluePatchiness 0.034, ringRadius 0.38, ringWidth 0.12, ringIntensity 0.8, ringPatchiness 0.26, tunnelFrequency 8, tunnelSpeed 0.45, tunnelStrength 0.012, exposure 1.2, glowLevel 0.8, colorSaturation 1.
- Follow-the-dot preset: same except raySize -0.6, blueDepth 0.2, ringWidth 0.17, ringIntensity 0.94, ringPatchiness 0.33, tunnelStrength 0, colorSaturation 0.

## Deployment
- Static hosting only; no runtime server needed.
- Build: `npm run build`; deploy `dist/`.
- For GH Pages: set `base` in `vite.config.ts` to repo name, push `dist` to `gh-pages`, configure Pages to use that branch.

## Acceptance Notes
- Uses Three.js WebGL (no Babylon).
- HUD defaults to hidden; remembers state.
- Rays disabled → no star core/glow visible.
- Blue never bleeds past inner gold ring (fixed diameter in shader).
- Sliders/presets persist; camera drift removed; panning allowed.
