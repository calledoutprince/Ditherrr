# AI Models Research for Ditherrr Studio

**Purpose:** Evaluate cloud APIs and local in-browser WebGPU models that can power Ditherrr's mockups, relighting, background removal, depth estimation, and generative Weave workflows.

## 1. Recommended Hybrid Agency Architecture

For a multidisciplinary design studio, **split inference by latency, privacy, and cost**:

1. **Zero-latency Local WebGPU (in-browser via `@huggingface/transformers` + ONNX Runtime WebGPU):**
   - Run lightweight perception models directly in a **Web Worker** with `device: 'webgpu'` and `shader-f16` capability detection (graceful WASM fallback).
   - Zero API cost, works offline, client assets never leave the machine.
2. **High-craft Cloud / Local-Server Generative APIs (opt-in via user API key or local ComfyUI):**
   - Reserve heavy diffusion/relighting/mockup generation for explicit user actions ("Relight into Mockup", "Generate Variant", "Animate Still").

---

## 2. Cloud & Local-Server Generative Models

| Capability | Model / API | Why It Fits Ditherrr | Integration Notes |
| --- | --- | --- | --- |
| **Relighting & Mockup Scene Placement** | `fal-ai/iclight-v2` (FLUX-based) | Physically plausible directional relighting + background replacement for product/poster mockups. | `image_url`, `prompt`, `background_threshold: 0.67`, `num_inference_steps: 28`, auth via `FAL_KEY` proxy. |
| **Instruction-Based Image Editing** | `FLUX.1 Kontext` | Preserves typography, logos, and product geometry while editing lighting, material, or environment. | Ideal for "Place this poster on a brushed aluminum studio monitor." |
| **Design-Grade Typography Generation** | `Ideogram 3.0` | Best-in-class crisp embedded text for editorial posters, packaging, and campaign mockups. | Route from Agent Bar (`A`) as an optional generative layer. |
| **Image-to-Video Motion** | `Kling` / `Wan 2.1` | Turns static shaded frames into 4–5s loopable hero clips ready for Ditherrr's Motion timeline. | Export selected frame PNG → job queue → import returned MP4 as a `video` node. |
| **Studio Self-Hosted Pipeline** | `ComfyUI Local API` | Full agency control over custom LoRAs, ControlNet depth/canny, and private client assets. | Connect to `http://127.0.0.1:8188/prompt` via the Connect modal (`Plug`). |

---

## 3. Local In-Browser WebGPU Models (`@huggingface/transformers`)

| Capability | Model ID | Approx. Size | Ditherrr Integration Point |
| --- | --- | --- | --- |
| **Neural Background Removal** | `briaai/RMBG-1.4` | ~45 MB | Upgrade `cutout.mode: 'smart'` from luminance/chroma heuristic to clean alpha matte. |
| **Monocular Depth Estimation** | `onnx-community/depth-anything-v2-small` | ~94 MB | Feed `depthMap.customSrc` automatically for true 3D parallax & depth-scoped shaders. |
| **Interactive Segmentation** | `Xenova/slimsam-77-uniform` | ~40 MB | Click-to-mask inside **Shader Regions** so users isolate exact objects effortlessly. |

### WebGPU Implementation Pattern
- Load models lazily inside a dedicated `src/workers/aiWorker.js` Web Worker to keep the 60fps WebGL canvas thread unblocked.
- Feature-detect `navigator.gpu` and `adapter.features.has('shader-f16')` before selecting `dtype: 'fp16'`; fall back to `'q8'` / WASM automatically.
- Cache weights in browser `Cache API` / IndexedDB after first download and display a non-blocking progress pill.

---

## 4. Next Recommended Implementation Order
1. **Phase 1 (Local Perception):** Add `briaai/RMBG-1.4` + `depth-anything-v2-small` inside an opt-in Web Worker (lazy-loaded only when the user clicks "AI Cutout" or "AI Depth").
2. **Phase 2 (Relit Mockups):** Add a lightweight proxy route / BYOK setting for `fal-ai/iclight-v2` to relight layers placed inside `Mockup` frames.
3. **Phase 3 (ComfyUI & Agent Bar):** Expose `generate_mockup` and `auto_depth` as MCP tools in `ditherrr-mcp-server.mjs`.
