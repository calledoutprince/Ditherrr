# Ditherrr — Recommended Production Code Stack

This document answers: *"What code stack is best for building a Figma × Paper.design × Blender-connected creative studio?"*

---

## 1. Current Working Stack (Optimal for Rapid Studio Iteration)
| Layer | Current Choice | Why It Works Here |
|---|---|---|
| **UI Framework** | **React 19 + Vite 7** | Fast HMR, zero-config ESM builds, massive ecosystem for design tools. |
| **Motion & Micro-interactions** | **Framer Motion** | Shared `layoutId` spring pills, interruptible drawers, press feedback. |
| **Graphics / Shaders** | **Vanilla WebGL2/1 (GLSL ES 1.00)** | Zero external bloat, single-context shared compositor across unlimited layers. |
| **3D Engine** | **Custom Lightweight WebGL 3D** | Fast `.obj` / `.glb` parsing & real-time Fresnel/Chrome/Thermal/Depth shaders. |
| **Icons** | **Lucide React** | Crisp monochrome 16px iconography matching Figma UI3 & Paper.design. |
| **Testing** | **Vitest + jsdom** | Sub-second unit tests for shaders, scene graph, timeline, and bridges. |

---

## 2. Recommended Target Stack (As Ditherrr Scales to Agency Production)

| Layer | Recommended Upgrade | Concrete Payoff |
|---|---|---|
| **Language** | **TypeScript (gradual `.ts`/`.tsx`)** | Strict contracts across scene nodes, 20 shader uniform maps, timeline keyframes, and MCP tool payloads prevent silent bugs. |
| **State & History** | **Zustand + Immer + Zundo** | Eliminates prop drilling from `App.jsx`, isolates re-renders to the single mutated layer, and gives effortless 100-step undo/redo. |
| **2D/Shader GPU Engine** | **WebGL2 → WebGPU (with WGSL fallback)** | True compute shaders for instant Floyd-Steinberg / Atkinson error diffusion, optical flow, and multi-pass Gaussian blur at 4K 60fps. |
| **3D / Blender Pipeline** | **Three.js / React Three Fiber** (lazy-loaded) | Full glTF 2.0 PBR materials, Draco compression, shadows, skeletal animation, and HDRI lighting for complex Blender/C4D/Spline imports. |
| **AI Background & Depth** | **Transformers.js (ONNX Runtime WebGPU)** | Runs **RMBG-1.4** (real hair-accurate cutout) and **Depth Anything V2** (true monocular depth map) 100% locally in-browser with zero server cost. |
| **Video Export** | **WebCodecs + `mp4-muxer`** | Frame-accurate offline MP4/H.264 & ProRes-quality exports instead of real-time `MediaRecorder`. |
| **Desktop & Local Bridges** | **Tauri v2 (Rust shell)** | Lightweight ~10MB native app (Mac/Win) that runs a real local **MCP stdio/HTTP server** and watches Blender export folders live. |
| **Persistence & Collab** | **IndexedDB (local-first) + Yjs + Supabase** | Instant crash-proof auto-save, real-time multiplayer agency review cursors, and shared Brand Kits. |

### Migration Rule
Keep the current **React 19 + Vite 7 + Vanilla WebGL** core today — it is fast, clean, and ships with zero bloat. Introduce **TypeScript**, **Zustand + Zundo**, **Transformers.js**, and **Tauri v2** incrementally without rewriting working shaders or components.
