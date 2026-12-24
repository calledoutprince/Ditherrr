# Changelog

All notable changes to Ditherrr will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [0.9.0] - 2026-12-24

### Added
- **Edge-Docked Figma UI3 × Paper.design Shell**:
  - 48px vertical icon rail (`File`, `Agents`, `Assets`, `Looks` + `⌘K`, `Connect`, `Theme`, `Guide`).
  - 224px collapsible left sidebar with document switcher, `Pages` (active checkmarks + `+`), and clean `Layers` tree.
  - 268px right inspector with integrated `Undo`/`Redo`/`Zoom`/`Connect`/`Export` header, **6-button Figma Alignment Strip**, compact `Blending` row, collapsible `+` accordion sections, and upgraded **`Shaders`** tab pinning **Active Shaders** above a searchable **Add Shader** library.
- **Vite Code Splitting**: Added `manualChunks` (`vendor-motion`, `vendor-icons`) in `vite.config.js` to eliminate >500kB bundle warnings.
- **Production Stack Blueprint**: Added `research/architecture-stack.md`.

### Removed
- Removed 15 obsolete legacy UI files and root lint/debug dumps (`clean.js`, `clean.py`, `eslint_out.*`, `lint*.txt`, `refactor-breakdown.cjs`, and unused v1 sidebar/toolbar components).

---

## [0.8.0] - 2026-12-24

### Added
- **Empty Dimensioned Frames (`FramePickerPopover.jsx`, `framePresets.js`)**: Spawn clean solid `#FFFFFF` or `#111114` frames across Paper, Social, Devices, and Print presets plus custom `W × H` inputs — zero unsolicited gradients.
- **Multi-Page Support**: Figma/Paper-style `Pages` section in the left panel with `+` creation, double-click rename, and per-page layer/timeline state.
- **AI Agent Bridge & MCP Server (`agentBridge.js`, `AgentBar.jsx`)**:
  - Floating in-app Agent Prompt Bar (`A` shortcut or dock icon) with local deterministic intent parsing (`"create 1080×1350 frame"`, `"add puff sticker"`, `"apply thermal shader"`, `"open motion timeline"`).
  - Ready-to-run downloadable `ditherrr-mcp-server.mjs` (Model Context Protocol stdio server) and copyable MCP JSON configuration for Claude Desktop, Claude Code, Cursor, Antigravity, and Windsurf.
  - Live `window.DITHERRR_AGENT` browser API for programmatic inspection and mutation.
- **Multi-3D Software Connectors (`bridges.js`, `BridgeModal.jsx`)**: Added **Cinema 4D** Python export script (`ditherrr_c4d_bridge.py`), **Spline** guidance, and universal `.glb`/`.obj` import alongside the **Blender** add-on.
- **Neutral Brand-Ready Token System (`src/styles/brandTokens.css`, `BrandMark.jsx`)**: Removed decorative gradients from UI chrome and created drop-in brand tokens & geometric logo placeholder.
- **User Psychology & Agency Research (`research/research.md`)**: Documented cognitive psychology laws and ergonomic UX decisions powering the studio.

### Changed
- Default startup scene switched to **`Blank Frame`** (`640 × 380` solid `#FFFFFF` frame) matching Figma & Paper.design calm onboarding; all 8 rich showcase scenes remain in the top-left scene menu.
- Added Figma UI3-style floating **`Open Motion timeline`** pill above the bottom dock.

---

## [0.7.0] - 2026-12-24

### Added
- **Die-Cut Sticker Engine (`StickerRenderer.js`)**: 7 archetypes (`Puff`, `Starburst`, `Pill`, `Ticket`, `Tear-off`, `Stamp`, `Keycap`).
- **Modular Swiss Grid & Interactive Mesh Engine (`GridMeshRenderer.js`)**: Omega/Bauhaus/Truchet/Dots grids with center cutout window + draggable Paper.design color pins.
- **Lightweight WebGL 3D Engine (`Mesh3DRenderer.js`)**: Procedural geometry, real `.obj` and `.glb` binary parsers, and 6 live materials (`Iridescent`, `Chrome`, `Clay`, `Thermal`, `Depth`, `Wireframe`).
- **Figma UI3 × Paper.design Redesign**: Floating bottom dock with springy `Design | Motion` mode switch, translucent floating panels, `⌘K` Command Palette, and `research/agency-user-research.md`.

---

## [0.6.0] - 2026-12-24

### Added
- Single-context shared WebGL compositor (`WebGLCompositor.js`) powering unlimited canvas layers.
- 20 real-time GLSL ES 1.00 shaders including `Thermal / Infrared`, `Rounded Mosaic`, `Stipple / Riso`, and `Depth & 3D Parallax`.
- Smart background removal (`Cutout`) with `Subject` / `BG` shader target scoping.
- Auto depth map estimation & custom depth upload with Inferno/Viridis/Gray previews.
- Multi-shader draggable **Shader Region** masks, inline editorial text shaders, keyframe timeline (`TimelinePanel.jsx`), and 7-step interactive `OnboardingTour.jsx`.

---

## [0.5.0] - 2026-12-24

### Added
- Complete WebGL studio shell with 16 curated Looks, real-time offscreen thumbnail generation, multi-step Undo/Redo, Favorites persistence, and PNG/JPEG/WebP/WebM/SVG export.

---

## [0.3.0] - 2026-03-02

### Added
- "Copy to Clipboard" functionality for dithered layers
- Custom `ColorPickerPopover` with drag/positioning support
- Dedicated `colors.js` and `dither.js` utility modules
- `roadmap.md` for project planning

---

## [0.1.0] - 2026-03-01

### Added
- Full canvas functionality with physics engine (`usePhysics` hook)
- Effect engine via `EffectEngine.jsx`, `PhysicsElement.jsx`, and `integrations.js`
- Vitest test suite for core utilities and components

---

## [0.0.0] - Initial scaffold
- Vite + React project initialized
