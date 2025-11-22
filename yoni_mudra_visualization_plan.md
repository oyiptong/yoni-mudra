# yoni_mudra_visualization_plan.md
**Implementation Plan — Babylon.js + WebGPU + Svelte**  
**Deployment Target:** *Static Website (served via any static web server)*

This plan includes explicit instructions ensuring the final build outputs static assets suitable for deployment on **Netlify, Vercel (static), GitHub Pages, Cloudflare Pages, nginx, Apache, or any simple static file server**.

---

# 1. Project Overview

Create a fully client-side, WebGPU-accelerated visualization of the *yogic spiritual eye* (yoni mudra / kutastha chaitanya) using:

- **Babylon.js WebGPU engine** for rendering  
- **Svelte** for UI + state management  
- **WGSL shaders** for procedural textures  
- **Static hosting** (no backend needed)

The entire app compiles into static files served from `/dist`, making it ideal for static website deployment.

---

# 2. Deployment Requirement: Static Website

### ✔ You *will* use:
- Svelte + Vite build system
- Static export: `npm run build`
- Hosting the generated `/dist` folder

### ✔ You *will NOT* use:
- Node.js servers at runtime  
- Dynamic backend or SSR  
- Any server-side rendering  

### ✔ Static server compatibility:
- nginx  
- Apache  
- GitHub Pages  
- Netlify  
- Vercel (static mode)  
- Cloudflare Pages  
- Python `http.server`  
- Node `http-server`  

### WebGPU Requirement:
- Serve files from HTTPS OR localhost  
- Ensure `.wgsl` shaders served as `text/plain`

---

# 3. Folder Structure

```
/src
  /app
    App.svelte
  /lib
    render/
      engine.ts
      sceneSetup.ts
      starfield.ts
      spiritualEye.ts
      tunnel.ts
      gpuParticles.ts
      shaders/
        blueField.wgsl
        goldRingPatch.wgsl
        starburst.wgsl
  /state
    params.ts
    automode.ts
main.ts
index.html
vite.config.js
```

---

# 4. Implementation Phases

## Phase 1 — Setup
1. Create Svelte project with Vite
2. Install Babylon.js packages
3. Configure WebGPU engine
4. Ensure `.wgsl` shader files load via `vite.config.js`

---

## Phase 2 — Core Rendering Components
### A. Starfield background
### B. Central star (scintillating)
### C. Deep blue field (cloudlike, radial)
### D. Golden ring (patchy, diffused)
### E. Tunnel effect (concentric rings)
### F. Postprocessing (glow, bloom)

Each component receives parameters from Svelte stores.

---

## Phase 3 — UI with Svelte
Create overlay control panel with:

- Sliders
- Toggles
- Auto/random mode
- Preset selector

Panel toggled with a keypress (e.g. `M`).

---

## Phase 4 — Shader Work (WGSL)
Develop custom shaders:

1. `blueField.wgsl` — noise, gradient  
2. `goldRingPatch.wgsl` — patchiness + diffusion  
3. `starburst.wgsl` — rays + pulsation  

---

## Phase 5 — Auto / Meditation Mode
Use a Svelte store to animate between presets smoothly.

---

# 5. Static Build & Deployment

## Build
```
npm install
npm run build
```

Produces:

```
/dist
  index.html
  assets/
    *.js
    *.css
    shaders/
      *.wgsl
```

## Local Test
```
npx http-server ./dist
```

or

```
python3 -m http.server 8000
```

## Deploy
Upload `/dist` to:

- Netlify (drag & drop)  
- Cloudflare Pages (select dist folder)  
- GitHub Pages (gh-pages branch)  
- Vercel → “static build export”  
- nginx (`root /path/to/dist;`)  

### Nginx MIME fix:
```
types {
  text/plain wgsl;
}
```

---

# 6. Final Acceptance Criteria

✔ Renders star, ring, tunnel, blue field  
✔ Runs entirely in browser  
✔ All parameters adjustable via UI  
✔ Auto mode cycles presets  
✔ WebGPU engine enables automatically  
✔ Build outputs static files  
✔ Fully deployable on any static host  

---

This document defines everything a coding agent needs to build and deploy the **yoni mudra spiritual eye visualization** as a **static website**, using Babylon.js, WebGPU, and Svelte.
