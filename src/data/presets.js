import { createDefaultEffectsState, EFFECT_MAP } from './effects';

export const GRADIENT_TYPES = [
  { value: 'marble', label: 'Marble' },
  { value: 'aura', label: 'Aura' },
  { value: 'sunburst', label: 'Sunburst' },
  { value: 'plasma', label: 'Plasma' },
  { value: 'linear', label: 'Linear' },
  { value: 'radial', label: 'Radial' },
];

export const ASPECT_RATIOS = [
  { id: '1:1', label: '1:1', width: 1, height: 1 },
  { id: '4:3', label: '4:3', width: 4, height: 3 },
  { id: '16:9', label: '16:9', width: 16, height: 9 },
  { id: '4:5', label: '4:5', width: 4, height: 5 },
  { id: '9:16', label: '9:16', width: 9, height: 16 },
];

export const CURATED_PALETTES = [
  ['#1B82E6', '#A5E4F7', '#FDEBB8', '#F09235', '#449A40'], // Toy Blocks
  ['#B8B8FF', '#F3D1F4', '#FFE5D9', '#B8E0D2', '#A8DADC'], // Soft Aura
  ['#09090B', '#27272A', '#71717A', '#D4D4D8', '#FAFAFA'], // Mono Terminal
  ['#1E1B4B', '#4C1D95', '#7C3AED', '#A855F7', '#DDD6FE'], // Amethyst
  ['#04151F', '#0055FF', '#1D4ED8', '#38BDF8', '#020617'], // Electric Dot
  ['#06B6D4', '#EC4899', '#84CC16', '#8B5CF6', '#0EA5E9'], // Glitch Acid
  ['#3B0764', '#9333EA', '#E879F9', '#F5F3FF', '#4F46E5'], // Glass Violet
  ['#C2410C', '#F59E0B', '#1E293B', '#334155', '#FB923C'], // Hex Ember
  ['#729EA1', '#B5BD89', '#DFBE99', '#EC9192', '#DB5375'], // Mint Coral
  ['#03254C', '#1167B1', '#187BCD', '#2A9DF4', '#D0EFFF'], // Deep Interference
  ['#4A4E69', '#9A8C98', '#C9ADA7', '#F2E9E4', '#22223B'], // Lavender Dusk
  ['#0F172A', '#1E293B', '#E11D48', '#FDA4AF', '#FFF1F2'], // Rose Mosaic
  ['#064E3B', '#10B981', '#6EE7B7', '#FEF08A', '#022C22'], // Emerald Pulse
  ['#D97706', '#FDE68A', '#6B7280', '#1F2937', '#F59E0B'], // Light Web
];

/**
 * All 16 curated Looks in exact display order matching the reference studio.
 */
export const LOOK_PRESETS = [
  {
    id: 'aura',
    name: 'Aura',
    colors: ['#A78BFA', '#F472B6', '#FCD34D', '#7DD3FC', '#6EE7B7'],
    gradient: { type: 'aura', scale: 1.05, warp: 1.45, angle: 28, contrast: 1.02, brightness: 0.0, seed: 1.7 },
    motion: { enabled: true, speed: 0.7, mode: 'flow', interactive: true },
    effects: {
      grain: { enabled: true, params: { intensity: 0.07, size: 1.2, monochrome: true, animated: true } },
      bloom: { enabled: true, params: { intensity: 0.35, threshold: 0.68, radius: 6 } },
    },
  },
  {
    id: 'bricks',
    name: 'Bricks',
    colors: ['#1B82E6', '#A5E4F7', '#FDEBB8', '#F09235', '#449A40'],
    gradient: { type: 'marble', scale: 1.18, warp: 2.05, angle: 24, contrast: 1.14, brightness: 0.0, seed: 3.4 },
    motion: { enabled: true, speed: 0.85, mode: 'flow', interactive: true },
    effects: {
      bricks: { enabled: true, params: { style: 'lego', columns: 28, bevel: 0.65, studDepth: 0.9, gloss: 0.72 } },
    },
  },
  {
    id: 'ascii-terminal',
    name: 'ASCII Terminal',
    colors: ['#030712', '#09090B', '#374151', '#9CA3AF', '#F9FAFB'],
    gradient: { type: 'marble', scale: 1.7, warp: 2.1, angle: 42, contrast: 1.35, brightness: -0.22, seed: 4.5 },
    motion: { enabled: true, speed: 0.9, mode: 'drift', interactive: true },
    effects: {
      ascii: { enabled: true, params: { cellSize: 10, contrast: 1.35, colorMode: 'mono', bgOpacity: 0.98, tintColor: '#FFFFFF' } },
      analogScreen: { enabled: true, params: { scanlines: 0.22, lineCount: 220, curvature: 0.04, glitchBlinds: 0, phosphor: 0.12 } },
    },
  },
  {
    id: 'light-web',
    name: 'Light Web',
    colors: ['#D97706', '#FDE68A', '#94A3B8', '#334155', '#FBBF24'],
    gradient: { type: 'marble', scale: 1.35, warp: 2.8, angle: 65, contrast: 1.25, brightness: 0.04, seed: 11.4 },
    motion: { enabled: true, speed: 0.75, mode: 'flow', interactive: true },
    effects: {
      liquidGlass: { enabled: true, params: { pattern: 'web', scale: 9, refraction: 0.72, dispersion: 0.35, highlight: 0.85 } },
      lightRays: { enabled: true, params: { intensity: 0.55, decay: 0.93, density: 0.75, centerX: 0.55, centerY: 0.4 } },
    },
  },
  {
    id: 'mosaic',
    name: 'Mosaic',
    colors: ['#09090B', '#3F3F46', '#BE185D', '#FBCFE8', '#FFFFFF'],
    gradient: { type: 'marble', scale: 1.4, warp: 1.9, angle: 120, contrast: 1.4, brightness: -0.04, seed: 15.1 },
    motion: { enabled: true, speed: 0.65, mode: 'swirl', interactive: true },
    effects: {
      halftone: { enabled: true, params: { dotSize: 16, angle: 45, shape: 'diamond', contrast: 1.45, darkBg: true, mix: 0.98 } },
    },
  },
  {
    id: 'amethyst-tiles',
    name: 'Amethyst Tiles',
    colors: ['#1E1B4B', '#3B0764', '#6D28D9', '#A855F7', '#E9D5FF'],
    gradient: { type: 'plasma', scale: 1.2, warp: 1.8, angle: 15, contrast: 1.25, brightness: -0.06, seed: 19.6 },
    motion: { enabled: true, speed: 0.8, mode: 'flow', interactive: true },
    effects: {
      liquidGlass: { enabled: true, params: { pattern: 'tiles', scale: 16, refraction: 0.68, dispersion: 0.5, highlight: 0.75 } },
      thinFilm: { enabled: true, params: { intensity: 0.35, thickness: 2.6, shift: 1.4 } },
      bloom: { enabled: true, params: { intensity: 0.55, threshold: 0.5, radius: 5 } },
    },
  },
  {
    id: 'dot-screen',
    name: 'Dot Screen',
    colors: ['#020617', '#1D4ED8', '#2563EB', '#3B82F6', '#0F172A'],
    gradient: { type: 'marble', scale: 1.3, warp: 2.1, angle: 30, contrast: 1.35, brightness: 0.02, seed: 23.8 },
    motion: { enabled: true, speed: 0.75, mode: 'drift', interactive: true },
    effects: {
      dither: { enabled: true, params: { mode: 'bayer4', scale: 3.5, levels: 3, monochrome: false, contrast: 1.35 } },
      halftone: { enabled: true, params: { dotSize: 10, angle: 15, shape: 'circle', contrast: 1.25, darkBg: true, mix: 0.45 } },
    },
  },
  {
    id: 'glitch-blinds',
    name: 'Glitch Blinds',
    colors: ['#06B6D4', '#EC4899', '#84CC16', '#8B5CF6', '#38BDF8'],
    gradient: { type: 'marble', scale: 1.5, warp: 2.7, angle: 88, contrast: 1.15, brightness: 0.0, seed: 29.3 },
    motion: { enabled: true, speed: 1.15, mode: 'swirl', interactive: true },
    effects: {
      analogScreen: { enabled: true, params: { scanlines: 0.55, lineCount: 110, curvature: 0.08, glitchBlinds: 0.65, phosphor: 0.35 } },
      rgbSplit: { enabled: true, params: { amount: 0.018, angle: 8, radial: false } },
    },
  },
  {
    id: 'glass-tiles',
    name: 'Glass Tiles',
    colors: ['#312E81', '#7E22CE', '#D946EF', '#F8FAFC', '#6366F1'],
    gradient: { type: 'aura', scale: 1.25, warp: 1.65, angle: 10, contrast: 1.25, brightness: 0.02, seed: 33.7 },
    motion: { enabled: true, speed: 0.85, mode: 'flow', interactive: true },
    effects: {
      liquidGlass: { enabled: true, params: { pattern: 'fluted', scale: 14, refraction: 0.78, dispersion: 0.62, highlight: 0.82 } },
      bloom: { enabled: true, params: { intensity: 0.65, threshold: 0.52, radius: 6 } },
      rgbSplit: { enabled: true, params: { amount: 0.008, angle: 0, radial: true } },
    },
  },
  {
    id: 'liquid-light',
    name: 'Liquid Light',
    colors: ['#020617', '#0F172A', '#475569', '#CBD5E1', '#FFFFFF'],
    gradient: { type: 'marble', scale: 1.6, warp: 2.9, angle: 50, contrast: 1.5, brightness: -0.1, seed: 38.2 },
    motion: { enabled: true, speed: 1.0, mode: 'flow', interactive: true },
    effects: {
      water: { enabled: true, params: { amplitude: 0.036, frequency: 12, speed: 1.25, caustics: 0.9, concentric: false } },
      lightRays: { enabled: true, params: { intensity: 0.65, decay: 0.94, density: 0.9, centerX: 0.5, centerY: 0.5 } },
      thinFilm: { enabled: true, params: { intensity: 0.25, thickness: 1.8, shift: 0.6 } },
    },
  },
  {
    id: 'lavender-weave',
    name: 'Lavender Weave',
    colors: ['#475569', '#64748B', '#818CF8', '#A5B4FC', '#C7D2FE'],
    gradient: { type: 'marble', scale: 1.1, warp: 1.75, angle: 35, contrast: 1.1, brightness: -0.02, seed: 42.9 },
    motion: { enabled: true, speed: 0.6, mode: 'drift', interactive: true },
    effects: {
      lineScreen: { enabled: true, params: { density: 92, angle: 38, contrast: 1.35, crosshatch: true, mix: 0.72 } },
      grain: { enabled: true, params: { intensity: 0.16, size: 1.5, monochrome: true, animated: true } },
    },
  },
  {
    id: 'hex-beads',
    name: 'Hex Beads',
    colors: ['#1E293B', '#334155', '#EA580C', '#F59E0B', '#FDBA74'],
    gradient: { type: 'marble', scale: 1.45, warp: 2.4, angle: 75, contrast: 1.35, brightness: -0.02, seed: 47.4 },
    motion: { enabled: true, speed: 0.7, mode: 'swirl', interactive: true },
    effects: {
      bricks: { enabled: true, params: { style: 'hexBeads', columns: 30, bevel: 0.7, studDepth: 0.85, gloss: 0.8 } },
      vignette: { enabled: true, params: { intensity: 0.32, radius: 0.78, softness: 0.45 } },
    },
  },
  {
    id: 'led-matrix',
    name: 'LED Matrix',
    colors: ['#030712', '#0F172A', '#38BDF8', '#E2E8F0', '#FFFFFF'],
    gradient: { type: 'marble', scale: 1.55, warp: 2.25, angle: 22, contrast: 1.55, brightness: -0.08, seed: 52.1 },
    motion: { enabled: true, speed: 0.95, mode: 'flow', interactive: true },
    effects: {
      halftone: { enabled: true, params: { dotSize: 11, angle: 0, shape: 'led', contrast: 1.4, darkBg: true, mix: 1.0 } },
      bloom: { enabled: true, params: { intensity: 0.75, threshold: 0.45, radius: 5.5 } },
    },
  },
  {
    id: 'sunburst',
    name: 'Sunburst',
    colors: ['#065F46', '#6EE7B7', '#FEF9C3', '#BAE6FD', '#FB923C'],
    gradient: { type: 'sunburst', scale: 1.2, warp: 1.6, angle: 12, contrast: 1.15, brightness: 0.05, seed: 56.6 },
    motion: { enabled: true, speed: 0.8, mode: 'swirl', interactive: true },
    effects: {
      lightRays: { enabled: true, params: { intensity: 0.45, decay: 0.92, density: 0.7, centerX: 0.5, centerY: 0.5 } },
      water: { enabled: true, params: { amplitude: 0.012, frequency: 8, speed: 0.8, caustics: 0.15, concentric: false } },
    },
  },
  {
    id: 'violet-glass',
    name: 'Violet Glass',
    colors: ['#5B21B6', '#8B5CF6', '#C4B5FD', '#E0E7FF', '#F5D0FE'],
    gradient: { type: 'aura', scale: 1.15, warp: 1.9, angle: 44, contrast: 1.12, brightness: 0.04, seed: 61.3 },
    motion: { enabled: true, speed: 0.75, mode: 'flow', interactive: true },
    effects: {
      liquidGlass: { enabled: true, params: { pattern: 'liquid', scale: 7, refraction: 0.65, dispersion: 0.55, highlight: 0.72 } },
      thinFilm: { enabled: true, params: { intensity: 0.4, thickness: 2.8, shift: 2.1 } },
      blur: { enabled: true, params: { radius: 1.5, mode: 'gaussian', angle: 0 } },
    },
  },
  {
    id: 'interference',
    name: 'Interference',
    colors: ['#0C4A6E', '#0369A1', '#0284C7', '#38BDF8', '#E0F2FE'],
    gradient: { type: 'radial', scale: 1.25, warp: 1.4, angle: 0, contrast: 1.22, brightness: -0.02, seed: 66.8 },
    motion: { enabled: true, speed: 0.9, mode: 'flow', interactive: true },
    effects: {
      water: { enabled: true, params: { amplitude: 0.032, frequency: 14, speed: 1.15, caustics: 0.35, concentric: true } },
      blur: { enabled: true, params: { radius: 1.25, mode: 'gaussian', angle: 0 } },
      vignette: { enabled: true, params: { intensity: 0.3, radius: 0.78, softness: 0.5 } },
    },
  },
];

export const DEFAULT_PRESET_ID = 'bricks';

export function getPresetById(id) {
  return LOOK_PRESETS.find((preset) => preset.id === id) || LOOK_PRESETS[0];
}

export function createStateFromPreset(preset) {
  const baseEffects = createDefaultEffectsState();
  const enabledEntries = preset.effects || {};

  // Place enabled effects in order while keeping the full 16-item stack intact
  for (const [id, config] of Object.entries(enabledEntries)) {
    if (baseEffects.items[id] && EFFECT_MAP[id]) {
      baseEffects.items[id] = {
        enabled: Boolean(config.enabled),
        params: {
          ...EFFECT_MAP[id].defaults,
          ...(config.params || {}),
        },
      };
    }
  }

  return {
    activeLookId: preset.id,
    lookName: preset.name,
    colors: [...preset.colors],
    gradient: {
      type: 'marble',
      scale: 1.25,
      warp: 2.2,
      angle: 0,
      contrast: 1.15,
      brightness: 0,
      seed: 1.0,
      ...preset.gradient,
    },
    motion: {
      enabled: true,
      speed: 0.85,
      mode: 'flow',
      interactive: true,
      ...preset.motion,
    },
    effects: baseEffects,
  };
}

function hslToHex(h, s, l) {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const lig = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lig - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  const toHex = (n) => Math.round((n + m) * 255).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function shufflePaletteColors(currentColors) {
  const useCurated = Math.random() < 0.65;
  if (useCurated) {
    const candidates = CURATED_PALETTES.filter(
      (palette) => palette.join(',') !== (currentColors || []).join(',')
    );
    const chosen = candidates[Math.floor(Math.random() * candidates.length)] || CURATED_PALETTES[0];
    return [...chosen].sort(() => Math.random() - 0.5);
  }
  const baseHue = Math.random() * 360;
  const harmony = [0, 38, 128, 205, 290];
  return harmony.map((offset, idx) =>
    hslToHex(
      baseHue + offset + (Math.random() * 24 - 12),
      55 + Math.random() * 35,
      idx === 2 ? 78 + Math.random() * 14 : 32 + Math.random() * 44
    )
  );
}

export function randomizeGradientState(currentGradient = {}) {
  const types = GRADIENT_TYPES.map((t) => t.value);
  const nextType = types[Math.floor(Math.random() * types.length)];
  return {
    ...currentGradient,
    type: nextType,
    scale: Number((0.75 + Math.random() * 1.4).toFixed(2)),
    warp: Number((0.9 + Math.random() * 2.4).toFixed(2)),
    angle: Math.floor(Math.random() * 360),
    contrast: Number((0.9 + Math.random() * 0.6).toFixed(2)),
    brightness: Number((-0.08 + Math.random() * 0.16).toFixed(2)),
    seed: Number((Math.random() * 100).toFixed(2)),
  };
}

export function randomizeEntireLook() {
  const randomPreset = LOOK_PRESETS[Math.floor(Math.random() * LOOK_PRESETS.length)];
  const base = createStateFromPreset(randomPreset);
  return {
    ...base,
    activeLookId: randomPreset.id,
    lookName: `${randomPreset.name} Remix`,
    colors: shufflePaletteColors(base.colors),
    gradient: randomizeGradientState(base.gradient),
  };
}
