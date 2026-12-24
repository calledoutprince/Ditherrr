import { createDefaultEffectsState, EFFECT_MAP } from './effects';
import { getPresetById } from './presets';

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
  const hasExplicitPreset = Boolean(overrides.presetId);
  const preset = hasExplicitPreset ? getPresetById(overrides.presetId) : null;
  return {
    id: overrides.id || makeId('frame'),
    type: 'frame',
    name: overrides.name || 'Frame',
    visible: overrides.visible ?? true,
    locked: overrides.locked ?? false,
    parentId: overrides.parentId ?? null,
    x: overrides.x ?? -320,
    y: overrides.y ?? -190,
    width: overrides.width ?? 640,
    height: overrides.height ?? 380,
    rotation: overrides.rotation ?? 0,
    opacity: overrides.opacity ?? 1,
    blendMode: overrides.blendMode || 'normal',
    cornerRadius: overrides.cornerRadius ?? 0,
    clipContent: overrides.clipContent ?? true,
    fillType: overrides.fillType || (hasExplicitPreset ? 'shader' : 'solid'), // 'solid' | 'shader' | 'transparent'
    backgroundColor: overrides.backgroundColor || '#FFFFFF',
    colors: overrides.colors ? [...overrides.colors] : (preset ? [...preset.colors] : ['#FFFFFF', '#E5E7EB', '#9CA3AF', '#4B5563', '#111827']),
    gradient: {
      type: 'marble',
      scale: 1.18,
      warp: 2.05,
      angle: 24,
      contrast: 1.14,
      brightness: 0,
      seed: 3.4,
      ...(preset?.gradient || {}),
      ...(overrides.gradient || {}),
    },
    motion: {
      enabled: true,
      speed: 0.85,
      mode: 'flow',
      interactive: true,
      ...(preset?.motion || {}),
      ...(overrides.motion || {}),
    },
    cutout: { ...createDefaultCutout(), ...(overrides.cutout || {}) },
    depthMap: { ...createDefaultDepthMap(), ...(overrides.depthMap || {}) },
    effects: buildEffectsFromPresetOrOverride(
      hasExplicitPreset ? overrides.presetId : null,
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
    width: overrides.width ?? 220,
    height: overrides.height ?? 48,
    rotation: overrides.rotation ?? 0,
    opacity: overrides.opacity ?? 1,
    blendMode: overrides.blendMode || 'normal',
    cornerRadius: 0,
    content: overrides.content ?? 'Text',
    fontFamily: overrides.fontFamily || 'Geist',
    fontSize: overrides.fontSize ?? 32,
    fontWeight: overrides.fontWeight ?? 500,
    letterSpacing: overrides.letterSpacing ?? 0,
    lineHeight: overrides.lineHeight ?? 1.25,
    align: overrides.align || 'left',
    verticalAlign: overrides.verticalAlign || 'top',
    color: overrides.color || '#111114',
    fillVisible: overrides.fillVisible ?? true,
    strokeEnabled: overrides.strokeEnabled ?? false,
    strokeWidth: overrides.strokeWidth ?? 1,
    strokeColor: overrides.strokeColor || '#000000',
    uppercase: overrides.uppercase ?? false,
    textStyle: overrides.textStyle || 'clean', // 'clean' | 'auraGlow' | 'contourNodes' | 'thermalEdge' | 'codeRibbon'
    glowColor: overrides.glowColor || '#60A5FA',
    glowRadius: overrides.glowRadius ?? 22,
    cutout: { ...createDefaultCutout(), ...(overrides.cutout || {}) },
    depthMap: { ...createDefaultDepthMap(), ...(overrides.depthMap || {}) },
    effects: buildEffectsFromPresetOrOverride(overrides.presetId || null, overrides.effects),
    regions: Array.isArray(overrides.regions) ? overrides.regions : [],
  };
}

export function createPaintNode(overrides = {}) {
  return {
    id: overrides.id || makeId('paint'),
    type: 'paint',
    name: overrides.name || 'Paint Layer',
    visible: overrides.visible ?? true,
    locked: overrides.locked ?? false,
    parentId: overrides.parentId ?? null,
    x: overrides.x ?? 0,
    y: overrides.y ?? 0,
    width: overrides.width ?? 640,
    height: overrides.height ?? 420,
    rotation: overrides.rotation ?? 0,
    opacity: overrides.opacity ?? 1,
    blendMode: overrides.blendMode || 'normal',
    cornerRadius: overrides.cornerRadius ?? 0,
    brushMode: overrides.brushMode || 'spray', // 'ink' | 'spray' | 'liquidFlow' | 'chalk'
    brushSize: overrides.brushSize ?? 22,
    brushColor: overrides.brushColor || '#111114',
    strokes: Array.isArray(overrides.strokes) ? overrides.strokes : [],
    cutout: { ...createDefaultCutout(), ...(overrides.cutout || {}) },
    depthMap: { ...createDefaultDepthMap(), ...(overrides.depthMap || {}) },
    effects: buildEffectsFromPresetOrOverride(overrides.presetId || null, overrides.effects),
    regions: Array.isArray(overrides.regions) ? overrides.regions : [],
  };
}

export function createMockupNode(overrides = {}) {
  return {
    id: overrides.id || makeId('mockup'),
    type: 'mockup',
    name: overrides.name || 'Mockup',
    visible: overrides.visible ?? true,
    locked: overrides.locked ?? false,
    parentId: overrides.parentId ?? null,
    x: overrides.x ?? -340,
    y: overrides.y ?? -240,
    width: overrides.width ?? 680,
    height: overrides.height ?? 480,
    rotation: overrides.rotation ?? 0,
    opacity: overrides.opacity ?? 1,
    blendMode: overrides.blendMode || 'normal',
    cornerRadius: overrides.cornerRadius ?? 0,
    clipContent: overrides.clipContent ?? true,
    device: overrides.device || 'monitor', // 'monitor' | 'iphone' | 'macbook' | 'poster'
    screenColor: overrides.screenColor || '#141418',
    bezelColor: overrides.bezelColor || '#1C1C21',
    ambientShadow: overrides.ambientShadow ?? true,
    cutout: { ...createDefaultCutout(), ...(overrides.cutout || {}) },
    depthMap: { ...createDefaultDepthMap(), ...(overrides.depthMap || {}) },
    effects: buildEffectsFromPresetOrOverride(overrides.presetId || null, overrides.effects),
    regions: Array.isArray(overrides.regions) ? overrides.regions : [],
  };
}

export function createStickerNode(overrides = {}) {
  return {
    id: overrides.id || makeId('sticker'),
    type: 'sticker',
    name: overrides.name || 'Sticker',
    visible: overrides.visible ?? true,
    locked: overrides.locked ?? false,
    parentId: overrides.parentId ?? null,
    x: overrides.x ?? 100,
    y: overrides.y ?? 100,
    width: overrides.width ?? 240,
    height: overrides.height ?? 160,
    rotation: overrides.rotation ?? -4,
    opacity: overrides.opacity ?? 1,
    blendMode: overrides.blendMode || 'normal',
    cornerRadius: 0,
    archetype: overrides.archetype || 'puff', // puff | starburst | pill | ticket | tearoff | stamp | keycap
    primaryText: overrides.primaryText ?? 'Allo.',
    secondaryText: overrides.secondaryText ?? '',
    fillColor: overrides.fillColor || '#FF78B9',
    inkColor: overrides.inkColor || '#18181B',
    borderColor: overrides.borderColor || '#FFFFFF',
    extrudeColor: overrides.extrudeColor || '#581228',
    borderWidth: overrides.borderWidth ?? 10,
    extrudeDepth: overrides.extrudeDepth ?? 14,
    cutout: { ...createDefaultCutout(), ...(overrides.cutout || {}) },
    depthMap: { ...createDefaultDepthMap(), ...(overrides.depthMap || {}) },
    effects: buildEffectsFromPresetOrOverride(overrides.presetId || null, overrides.effects),
    regions: Array.isArray(overrides.regions) ? overrides.regions : [],
  };
}

export function createGridMeshNode(overrides = {}) {
  return {
    id: overrides.id || makeId('grid'),
    type: 'gridMesh',
    name: overrides.name || (overrides.mode === 'interactiveMesh' ? 'Interactive Mesh' : 'Modular Grid'),
    visible: overrides.visible ?? true,
    locked: overrides.locked ?? false,
    parentId: overrides.parentId ?? null,
    x: overrides.x ?? 0,
    y: overrides.y ?? 0,
    width: overrides.width ?? 640,
    height: overrides.height ?? 420,
    rotation: overrides.rotation ?? 0,
    opacity: overrides.opacity ?? 1,
    blendMode: overrides.blendMode || 'normal',
    cornerRadius: overrides.cornerRadius ?? 14,
    mode: overrides.mode || 'modularGrid', // 'modularGrid' | 'interactiveMesh'
    columns: overrides.columns ?? 16,
    rows: overrides.rows ?? 10,
    symbolSet: overrides.symbolSet || 'omega', // omega | bauhaus | truchet | dots
    flow: overrides.flow || 'organic', // organic | diagonal | radial
    colors: overrides.colors ? [...overrides.colors] : ['#1F7A3E', '#FF6B1A', '#1E70EB', '#A855F7', '#F43F5E'],
    seed: overrides.seed ?? 3.2,
    animate: overrides.animate ?? true,
    centerCutout: overrides.centerCutout ?? true,
    cutoutColor: overrides.cutoutColor || '#050507',
    backgroundColor: overrides.backgroundColor || '#0F172A',
    meshSmoothness: overrides.meshSmoothness ?? 0.85,
    meshDrift: overrides.meshDrift ?? true,
    meshPoints: overrides.meshPoints || [
      { id: 'pt-1', x: 0.2, y: 0.24, color: '#3B82F6', radius: 0.7 },
      { id: 'pt-2', x: 0.8, y: 0.28, color: '#EC4899', radius: 0.68 },
      { id: 'pt-3', x: 0.25, y: 0.8, color: '#10B981', radius: 0.68 },
      { id: 'pt-4', x: 0.76, y: 0.76, color: '#F59E0B', radius: 0.65 },
    ],
    cutout: { ...createDefaultCutout(), ...(overrides.cutout || {}) },
    depthMap: { ...createDefaultDepthMap(), ...(overrides.depthMap || {}) },
    effects: buildEffectsFromPresetOrOverride(overrides.presetId || null, overrides.effects),
    regions: Array.isArray(overrides.regions) ? overrides.regions : [],
  };
}

export function createMesh3DNode(overrides = {}) {
  return {
    id: overrides.id || makeId('mesh3d'),
    type: 'mesh3d',
    name: overrides.name || '3D Sculpture',
    visible: overrides.visible ?? true,
    locked: overrides.locked ?? false,
    parentId: overrides.parentId ?? null,
    x: overrides.x ?? 40,
    y: overrides.y ?? 40,
    width: overrides.width ?? 480,
    height: overrides.height ?? 480,
    rotation: overrides.rotation ?? 0,
    opacity: overrides.opacity ?? 1,
    blendMode: overrides.blendMode || 'normal',
    cornerRadius: overrides.cornerRadius ?? 0,
    geometry: overrides.geometry || 'torusKnot', // torusKnot | sphere | icosahedron | cube | capsule | custom
    customMeshData: overrides.customMeshData || null,
    meshName: overrides.meshName || 'Torus Knot',
    material: overrides.material || 'iridescent', // iridescent | chrome | clay | thermal | depth | wireframe
    baseColor: overrides.baseColor || '#6366F1',
    accentColor: overrides.accentColor || '#F472B6',
    rotX: overrides.rotX ?? 18,
    rotY: overrides.rotY ?? 0,
    rotZ: overrides.rotZ ?? 0,
    autoSpin: overrides.autoSpin ?? true,
    scale: overrides.scale ?? 1.0,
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
