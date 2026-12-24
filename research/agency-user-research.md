# Ditherrr — Multidisciplinary Design Studio User Research

**Target audience:** Multidisciplinary design agencies & creative studios (brand identity, motion, 3D, interactive web, art direction).

---

## 1. Studio Personas & Jobs-to-be-Done (JTBD)

| Role | Primary Tools Today | Core Job-to-be-Done in Ditherrr |
|---|---|---|
| **Brand Identity Designer** | Figma, Illustrator, Paper.design | Generate cohesive visual systems—die-cut sticker packs, Swiss modular grids, risograph/dither posters, and tactile brand badges—fast enough to explore 5 directions in one sprint. |
| **Motion Designer** | After Effects, Cavalry, Rive | Animate procedural shaders, region masks, and 3D turntables with clean easing curves and export looping WebM/PNG assets without opening a heavy node graph. |
| **3D Generalist** | Blender, Cinema 4D | Import `.glb` / `.obj` geometry directly from Blender, apply iridescent/chrome/thermal/depth materials, post-process with ASCII/Bricks/Glass shaders, and hand off live scenes to brand & web designers. |
| **Creative Technologist** | Framer, React, WebGL | Copy production-ready Framer Code Components (`addPropertyControls`), clean React snippets, or SVG grids straight from the artboard instead of rebuilding effects from scratch. |
| **Creative Director** | Figma, Pitch, Loom | Review multiple aesthetic directions side-by-side in a calm, distraction-free canvas (`Design` mode), toggle `Motion` only when reviewing timing, and approve exportable campaign kits. |

---

## 2. Agency Tool-Chain Friction Audit

Traditional multidisciplinary campaigns pay a heavy **"handoff tax"**:

```
Figma (layout) → Blender (3D render) → Photoshop (cutout / grain) → After Effects (motion) → Framer (rebuild)
```

Every time a client asks *"can we shift the blue a little warmer?"* or *"can the lens sweep slower?"*, the team has to re-render across 3–4 apps.

### How Ditherrr Eliminates the Handoff Tax
1. **Non-destructive multi-engine composition:** Frames, die-cut stickers, modular symbol grids, interactive mesh gradients, 3D meshes, images, videos, and editorial typography all live on one canvas and share one **20-shader WebGL pipeline**.
2. **Real-time regional masking:** Purple **Shader Regions** let designers blend two completely different shaders on different sections of the same image, video, or 3D render—replacing complex AE track mattes.
3. **One-click Blender & tool bridges:** The bundled `ditherrr_blender_bridge.py` add-on exports selected Blender meshes straight to `.glb`, while Figma/Framer/React exports turn explorations directly into client-ready deliverables.

---

## 3. Interaction & Craft Principles (Emil Kowalski × Figma UI3 × Paper.design)

- **Canvas-first calm (`Paper.design`):** The artwork is the hero. Floating translucent glass panels (`backdrop-filter: blur(20px)`) with crisp hairline borders keep peripheral chrome serene and unobtrusive. Both dark (`#161618`) and light (`#F3F3F5`) modes maintain neutral contrast so artwork colors are never skewed.
- **Floating Bottom Dock (`Figma UI3`):** Moving the primary tool strip to a centered floating capsule at the bottom frees vertical space at the top and puts creation tools (`Select`, `Hand`, `Frame`, `Sticker`, `Mesh/Grid`, `3D/Blender`, `Image`, `Video`, `Text`, `Region`) right within natural cursor reach.
- **Progressive Disclosure (`Design | Motion`):** Opening a static poster shouldn't show a 180px timeline. The spring-animated `Design | Motion` segmented control keeps `Design` mode clean and smoothly elevates the floating dock when `Motion` reveals the keyframe drawer.
- **Tactile Physics & Speed (`Emil Kowalski`):**
  - Interruptible Framer Motion springs and shared `layoutId` pills give mode switches and tabs a physical, connected feel.
  - Buttons give subtle tactile press feedback (`scale(0.97)`).
  - Scrubbable numeric labels (`X`, `Y`, `W`, `H`, `°`, `R`) with `Shift` 4× multiplier make precision adjustments effortless.
  - `⌘K` Command Palette lets senior designers execute any engine, template, bridge, or look action without leaving the keyboard.

---

## 4. Agency Workflow Playbooks

### Playbook A: Brand Launch Sticker & Specimen System
1. Open **Engines → Sticker** or switch to the **Sticker Collage** starter scene.
2. Customize archetypes (`Puff`, `Starburst`, `Ticket`, `Tear-off`, `Stamp`, `Keycap`) to match client brand tokens.
3. Optionally stack `Grain` or `Thin film` shaders for a holographic print finish.
4. Export crisp transparent PNGs for pitch decks or social launch packs.

### Playbook B: Modular Campaign Key Visual (Omega Grid)
1. Spawn a **Modular Grid** engine (`G` or **Engines → Modular Grid**).
2. Choose symbol sets (`Omega`, `Bauhaus`, `Truchet`, `Dots`), flow pattern, and brand palette.
3. Toggle **Center Cutout** to place crisp hero typography or product photography inside the grid window.
4. Copy directly into **Figma** or export as a **Framer Code Component**.

### Playbook C: Blender → Shader Poster → Motion Loop
1. In **Connect → Blender & 3D**, download `ditherrr_blender_bridge.py` and install it in Blender 3.x/4.x.
2. Export any hero mesh as `.glb` or `.obj` and drop it onto the Ditherrr canvas.
3. Choose a real-time material (`Iridescent`, `Chrome`, `Clay`, `Thermal`, `Depth`, or `Wireframe`), then post-process with `ASCII`, `Bricks`, or `Stipple / Riso`.
4. Switch to **`Motion`** mode, keyframe `Rot Y` and shader uniforms, and export a looping **WebM**.

---

## 5. Recommended Next-Phase Studio Roadmap

- **Shared Brand Kits:** Save client color palettes, fonts, sticker presets, and shader stacks into reusable JSON workspace bundles.
- **Realtime Multiplayer Comments:** Lightweight WebSocket pins for Creative Director review directly on the canvas.
- **Live Blender Sync Server:** Optional local WebSocket watcher so hitting *Export* in Blender automatically refreshes the active Ditherrr 3D layer in place.
- **Batch Campaign Matrix:** Auto-export a single composition across `1:1`, `4:5`, `9:16`, and `16:9` frames in one click.
