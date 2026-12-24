import { createDefaultEffectsState, EFFECT_MAP } from './effects';
import { getPresetById, DEFAULT_PRESET_ID } from './presets';

let _uidCounter = 1;
export function makeId(prefix = 'node') {
  _uidCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${_uidCounter}`;
}

export function createDefaultCutout() {
  return {
    enabled: false,
    mode: 'smart', // 'smart' | 'light' | 'dark' | 'chroma'
    keyColor: '#FFFFFF',
    threshold: 0.28,
    softness: 0.12,
    invert: false,
    targetScope: 'all', // 'all' | 'subject' | 'background'
  };
}

export function createDefaultDepthMap() {
  return {
    enabled: false,
    source: 'auto', // 'auto' | 'radial' | 'vertical' | 'custom'
    customSrc: null,
    previewMode: 'off', // 'off' | 'inferno' | 'viridis' | 'gray'
    parallaxStrength: 0.035,
    focusDepth: 0.52,
    blurAmount: 0,
    filterByDepth: false,
    depthMin: 0,
    depthMax: 1,
  };
}

export function createShaderRegion(overrides = {}) {
  const baseEffects = createDefaultEffectsState();
  if (overrides.effects?.items) {
    for (const [id, cfg] of Object.entries(overrides.effects.items)) {
      if (baseEffects.items[id] && EFFECT_MAP[id]) {
        baseEffects.items[id] = {
          enabled: Boolean(cfg.enabled),
          params: { ...EFFECT_MAP[id].defaults, ...(cfg.params || {}) },
        };
      }
    }
    if (Array.isArray(overrides.effects.order)) {
      baseEffects.order = [...overrides.effects.order];
    }
  }

  return {
    id: overrides.id || makeId('region'),
    name: overrides.name || 'Shader Region',
    enabled: overrides.enabled ?? true,
    shape: overrides.shape || 'ellipse', // 'rect' | 'ellipse' | 'split'
    x: overrides.x ?? 0.5,
    y: overrides.y ?? 0.5,
    w: overrides.w ?? 0.48,
    h: overrides.h ?? 0.48,
    feather: overrides.feather ?? 0.08,
    invert: overrides.invert ?? false,
    effects: baseEffects,
  };
}

function buildEffectsFromPresetOrOverride(presetId, customEffects) {
  const effects = createDefaultEffectsState();
  const preset = presetId ? getPresetById(presetId) : null;
  if (preset?.effects) {
    for (const [id, cfg] of Object.entries(preset.effects)) {
      if (effects.items[id] && EFFECT_MAP[id]) {
        effects.items[id] = {
          enabled: Boolean(cfg.enabled),
          params: { ...EFFECT_MAP[id].defaults, ...(cfg.params || {}) },
        };
      }
    }
  }
  if (customEffects?.items) {
    for (const [id, cfg] of Object.entries(customEffects.items)) {
      if (effects.items[id] && EFFECT_MAP[id]) {
        effects.items[id] = {
          enabled: Boolean(cfg.enabled),
          params: { ...EFFECT_MAP[id].defaults, ...(cfg.params || {}) },
        };
      }
    }
  }
  if (Array.isArray(customEffects?.order)) {
    effects.order = [...customEffects.order];
  }
  return effects;
}

export function createFrameNode(overrides = {}) {
  const preset = getPresetById(overrides.presetId || DEFAULT_PRESET_ID);
  return {
    id: overrides.id || makeId('frame'),
    type: 'frame',
    name: overrides.name || 'Frame 1',
    visible: overrides.visible ?? true,
    locked: overrides.locked ?? false,
    parentId: overrides.parentId ?? null,
    x: overrides.x ?? 0,
    y: overrides.y ?? 0,
    width: overrides.width ?? 580,
    height: overrides.height ?? 580,
    rotation: overrides.rotation ?? 0,
    opacity: overrides.opacity ?? 1,
    blendMode: overrides.blendMode || 'normal',
    cornerRadius: overrides.cornerRadius ?? 16,
    clipContent: overrides.clipContent ?? true,
    fillType: overrides.fillType || 'shader', // 'shader' | 'solid' | 'transparent'
    backgroundColor: overrides.backgroundColor || '#111114',
    colors: overrides.colors ? [...overrides.colors] : [...preset.colors],
    gradient: {
      type: 'marble',
      scale: 1.18,
      warp: 2.05,
      angle: 24,
      contrast: 1.14,
      brightness: 0,
      seed: 3.4,
      ...(preset.gradient || {}),
      ...(overrides.gradient || {}),
    },
    motion: {
      enabled: true,
      speed: 0.85,
      mode: 'flow',
      interactive: true,
      ...(preset.motion || {}),
      ...(overrides.motion || {}),
    },
    cutout: { ...createDefaultCutout(), ...(overrides.cutout || {}) },
    depthMap: { ...createDefaultDepthMap(), ...(overrides.depthMap || {}) },
    effects: buildEffectsFromPresetOrOverride(
      overrides.presetId !== undefined ? overrides.presetId : DEFAULT_PRESET_ID,
      overrides.effects
    ),
    regions: Array.isArray(overrides.regions) ? overrides.regions : [],
  };
}

export function createImageNode(overrides = {}) {
  return {
    id: overrides.id || makeId('image'),
    type: 'image',
    name: overrides.name || 'Image',
    visible: overrides.visible ?? true,
    locked: overrides.locked ?? false,
    parentId: overrides.parentId ?? null,
    x: overrides.x ?? 0,
    y: overrides.y ?? 0,
    width: overrides.width ?? 420,
    height: overrides.height ?? 420,
    rotation: overrides.rotation ?? 0,
    opacity: overrides.opacity ?? 1,
    blendMode: overrides.blendMode || 'normal',
    cornerRadius: overrides.cornerRadius ?? 12,
    src: overrides.src || '',
    naturalWidth: overrides.naturalWidth || 800,
    naturalHeight: overrides.naturalHeight || 800,
    fit: overrides.fit || 'cover',
    cutout: { ...createDefaultCutout(), ...(overrides.cutout || {}) },
    depthMap: { ...createDefaultDepthMap(), ...(overrides.depthMap || {}) },
    effects: buildEffectsFromPresetOrOverride(overrides.presetId || null, overrides.effects),
    regions: Array.isArray(overrides.regions) ? overrides.regions : [],
  };
}

export function createVideoNode(overrides = {}) {
  return {
    id: overrides.id || makeId('video'),
    type: 'video',
    name: overrides.name || 'Video',
    visible: overrides.visible ?? true,
    locked: overrides.locked ?? false,
    parentId: overrides.parentId ?? null,
    x: overrides.x ?? 0,
    y: overrides.y ?? 0,
    width: overrides.width ?? 480,
    height: overrides.height ?? 320,
    rotation: overrides.rotation ?? 0,
    opacity: overrides.opacity ?? 1,
    blendMode: overrides.blendMode || 'normal',
    cornerRadius: overrides.cornerRadius ?? 12,
    src: overrides.src || '',
    duration: overrides.duration ?? 8,
    trimStart: overrides.trimStart ?? 0,
    trimEnd: overrides.trimEnd ?? overrides.duration ?? 8,
    playbackRate: overrides.playbackRate ?? 1,
    muted: overrides.muted ?? true,
    loop: overrides.loop ?? true,
    fit: overrides.fit || 'cover',
    cutout: { ...createDefaultCutout(), ...(overrides.cutout || {}) },
    depthMap: { ...createDefaultDepthMap(), ...(overrides.depthMap || {}) },
    effects: buildEffectsFromPresetOrOverride(overrides.presetId || null, overrides.effects),
    regions: Array.isArray(overrides.regions) ? overrides.regions : [],
  };
}

export function createTextNode(overrides = {}) {
  return {
    id: overrides.id || makeId('text'),
    type: 'text',
    name: overrides.name || 'Text',
    visible: overrides.visible ?? true,
    locked: overrides.locked ?? false,
    parentId: overrides.parentId ?? null,
    x: overrides.x ?? 0,
    y: overrides.y ?? 0,
    width: overrides.width ?? 420,
    height: overrides.height ?? 110,
    rotation: overrides.rotation ?? 0,
    opacity: overrides.opacity ?? 1,
    blendMode: overrides.blendMode || 'normal',
    cornerRadius: 0,
    content: overrides.content ?? 'DITHERRR',
    fontFamily: overrides.fontFamily || 'Space Grotesk',
    fontSize: overrides.fontSize ?? 72,
    fontWeight: overrides.fontWeight ?? 700,
    letterSpacing: overrides.letterSpacing ?? -2,
    lineHeight: overrides.lineHeight ?? 1.0,
    align: overrides.align || 'center',
    color: overrides.color || '#FFFFFF',
    uppercase: overrides.uppercase ?? false,
    textStyle: overrides.textStyle || 'auraGlow', // 'clean' | 'auraGlow' | 'contourNodes' | 'thermalEdge' | 'codeRibbon'
    glowColor: overrides.glowColor || '#60A5FA',
    glowRadius: overrides.glowRadius ?? 22,
    strokeWidth: overrides.strokeWidth ?? 1.5,
    strokeColor: overrides.strokeColor || '#FFFFFF',
    cutout: { ...createDefaultCutout(), ...(overrides.cutout || {}) },
    depthMap: { ...createDefaultDepthMap(), ...(overrides.depthMap || {}) },
    effects: buildEffectsFromPresetOrOverride(overrides.presetId || null, overrides.effects),
    regions: Array.isArray(overrides.regions) ? overrides.regions : [],
  };
}

export function cloneNodeWithNewId(node) {
  const cloned = JSON.parse(JSON.stringify(node));
  cloned.id = makeId(node.type);
  cloned.name = `${node.name} Copy`;
  cloned.x = (node.x || 0) + 28;
  cloned.y = (node.y || 0) + 28;
  if (Array.isArray(cloned.regions)) {
    cloned.regions = cloned.regions.map((r) => ({ ...r, id: makeId('region') }));
  }
  return cloned;
}
