# Ditherrr — User Psychology, UX Ergonomics & Studio Research

> Companion docs: [agency-user-research.md](./agency-user-research.md) · [ai-models-research.md](./ai-models-research.md) · [architecture-stack.md](./architecture-stack.md) · [Figma Paper Research](./Figma%20Paper%20Research)

This document captures the **cognitive psychology laws** and **agency UX principles** that govern every interface decision in Ditherrr.

---

## 1. Core UX Psychology Laws Applied

| Psychology Law / Principle | What It Means | How Ditherrr Applies It |
|---|---|---|
| **Hick's Law** | Decision time increases with the number and complexity of choices. | Default startup shows a **calm Blank `#FFFFFF` Frame** in `Design` mode with zero shader sliders or timeline clutter. Advanced tools appear through progressive disclosure (`Open Motion timeline`, `Shaders` tab, `Frame Picker`, `⌘K`). |
| **Fitts's Law** | Time to hit a target depends on distance and target size. | The primary creation dock floats at **bottom-center** right along natural cursor flow, with generous `34×34px` hit targets, clear iconography, and direct-manipulation resize handles / mesh pins on the canvas itself. |
| **Jakob's Law** | Users prefer products that work like the tools they already know. | Shortcuts and panel geography follow **Figma & Paper.design** conventions (`V` Select, `H` Hand, `F` Frame, `T` Text, `⌘K` Command Palette, `⌘Z` Undo, `Pages` above `Layers`, right-hand `Design` / `Shaders` inspector). |
| **Aesthetic-Usability Effect** | Users perceive refined, calm interfaces as easier to use and trust them more. | Neutral monochrome chrome with **no unsolicited gradients** lets client artwork and brand palettes own 100% of visual attention. Translucent frosted glass panels preserve spatial continuity. |
| **Doherty Threshold (< 400ms)** | Productivity stays in flow when responses feel instant. | Single-context shared WebGL compositing, Framer Motion springs (`stiffness: 460, damping: 34`), scrubbable numeric inputs, and deterministic local Agent parsing keep feedback instantaneous. |
| **Blank-Canvas Anxiety Reduction** | Starting from nothing can stall exploration — but noisy defaults frustrate pros. | We pair an ultra-clean **Blank Frame** default (`640 × 380` `#FFFFFF`) with instant categorized **Frame Dimension Presets** (`Paper`, `Social`, `Devices`, `Print`) and 8 optional **Studio Scenes** in the top-left menu. |
| **Human-in-the-Loop AI Trust** | Designers trust AI assistants when actions are transparent, reversible, and non-destructive. | Every command executed through the **Agent Bar** or **MCP Server (`window.DITHERRR_AGENT`)** commits through the standard undoable history stack (`Ctrl/⌘+Z`) and reports concise status feedback immediately. |
| **Zeigarnik Effect & Spatial Memory** | Users remember where tools live when layout geometry stays stable. | Top corner pills, floating left/right panels, and the centered bottom dock never teleport unexpectedly — toggling `Motion` mode simply lifts the dock cleanly above the timeline drawer with a spring transition. |

---

## 2. Why Empty Frames Matter (Away with Forced Gradients)

Early shader apps often greet users with loud rainbow gradients on startup. For a **multidisciplinary agency**, this creates three real problems:
1. **Color bias:** Forced gradients corrupt a designer's perception of client brand colors.
2. **Extra friction:** Every new campaign starts with *deleting* or *resetting* the demo gradient before placing a logo, frame, or photo.
3. **Unprofessional handoff:** Agencies expect **Figma/Paper fidelity** — clean artboards (`#FFFFFF` or `#111114`) with exact dimensions (`1080×1080`, `540×675`, `393×852`, `800×450`, `A4`).

By making `Blank Frame` the default and putting gradients/shaders strictly behind opt-in **Looks**, **Engines**, and **Shaders**, Ditherrr respects professional creative judgment.

---

## 3. Agentic & Multi-3D Workflow Strategy

- **AI Agents (MCP):** Modern studios automate repetitive scaffolding (generating social resize frames, populating sticker packs, toggling shaders across pages). Exposing a clean stdio **MCP server (`ditherrr-mcp-server.mjs`)** plus `window.DITHERRR_AGENT` lets **Claude, Cursor, Antigravity, and Windsurf** collaborate on live artboards.
- **Multi-3D Interoperability:** Agencies rarely use just one 3D tool. Alongside the **Blender 3.6+ add-on**, providing a **Cinema 4D export script** plus universal **`.glb` / `.obj`** drop-to-canvas support ensures Blender, C4D, Spline, Maya, and Houdini assets all land directly inside Ditherrr's shader & motion pipeline.

---

## 4. Brand-System Readiness

All UI tokens live in [`src/styles/brandTokens.css`](../src/styles/brandTokens.css) and the placeholder logo lives in [`src/components/BrandMark.jsx`](../src/components/BrandMark.jsx). When your final agency logo and color system are ready, swapping those two files re-themes the entire studio cleanly with zero component rewrites.
