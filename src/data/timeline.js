/**
 * Keyframe timeline evaluator, easing curves, and 1-click animation presets.
 */

export const EASING_OPTIONS = [
  { value: 'linear', label: 'Linear' },
  { value: 'easeInOut', label: 'Ease In/Out' },
  { value: 'easeOut', label: 'Ease Out' },
  { value: 'easeIn', label: 'Ease In' },
  { value: 'spring', label: 'Spring' },
  { value: 'step', label: 'Step' },
];

export function applyEasing(t, easing = 'easeInOut') {
  const x = Math.max(0, Math.min(1, t));
  switch (easing) {
    case 'linear':
      return x;
    case 'easeIn':
      return x * x * x;
    case 'easeOut':
      return 1 - Math.pow(1 - x, 3);
    case 'spring': {
      const c4 = (2 * Math.PI) / 3;
      return x === 0
        ? 0
        : x === 1
          ? 1
          : Math.pow(2, -8 * x) * Math.sin((x * 8 - 0.75) * c4) + 1;
    }
    case 'step':
      return x < 1 ? 0 : 1;
    case 'easeInOut':
    default:
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }
}

export function createDefaultTimeline(overrides = {}) {
  return {
    duration: overrides.duration ?? 8,
    fps: overrides.fps ?? 30,
    currentTime: overrides.currentTime ?? 0,
    isPlaying: overrides.isPlaying ?? true,
    loop: overrides.loop ?? true,
    tracks: overrides.tracks || {},
  };
}

export function getAnimatedValue(keyframes, time, fallback) {
  if (!Array.isArray(keyframes) || keyframes.length === 0) return fallback;
  const sorted = [...keyframes].sort((a, b) => a.time - b.time);
  if (time <= sorted[0].time) return sorted[0].value;
  if (time >= sorted[sorted.length - 1].time) return sorted[sorted.length - 1].value;

  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (time >= a.time && time <= b.time) {
      const span = Math.max(0.0001, b.time - a.time);
      const rawT = (time - a.time) / span;
      const easedT = applyEasing(rawT, b.easing || a.easing || 'easeInOut');
      return a.value + (b.value - a.value) * easedT;
    }
  }
  return fallback;
}

function applyPropertyAtPath(nodeCopy, propPath, value) {
  if (
    propPath === 'x' || propPath === 'y' || propPath === 'width' || propPath === 'height' ||
    propPath === 'rotation' || propPath === 'opacity' ||
    propPath === 'rotX' || propPath === 'rotY' || propPath === 'rotZ' || propPath === 'scale'
  ) {
    nodeCopy[propPath] = value;
    return;
  }

  if (propPath.startsWith('depthMap.')) {
    const key = propPath.slice('depthMap.'.length);
    if (nodeCopy.depthMap) {
      nodeCopy.depthMap = { ...nodeCopy.depthMap, [key]: value };
    }
    return;
  }

  if (propPath.startsWith('effect.')) {
    const [, effectId, paramKey] = propPath.split('.');
    if (nodeCopy.effects?.items?.[effectId]) {
      nodeCopy.effects = {
        ...nodeCopy.effects,
        items: {
          ...nodeCopy.effects.items,
          [effectId]: {
            ...nodeCopy.effects.items[effectId],
            params: {
              ...nodeCopy.effects.items[effectId].params,
              [paramKey]: value,
            },
          },
        },
      };
    }
    return;
  }

  if (propPath.startsWith('region.')) {
    const [, regionId, field] = propPath.split('.');
    if (Array.isArray(nodeCopy.regions)) {
      nodeCopy.regions = nodeCopy.regions.map((region) => {
        if (region.id !== regionId) return region;
        return { ...region, [field]: value };
      });
    }
  }
}

export function evaluateNodesAtTime(nodes, timeline, time) {
  const tracks = timeline?.tracks || {};
  return nodes.map((node) => {
    const nodeTracks = tracks[node.id];
    if (!nodeTracks) return node;
    const copy = { ...node };
    for (const [propPath, keyframes] of Object.entries(nodeTracks)) {
      if (!Array.isArray(keyframes) || keyframes.length === 0) continue;
      const val = getAnimatedValue(keyframes, time, undefined);
      if (val !== undefined) {
        applyPropertyAtPath(copy, propPath, val);
      }
    }
    return copy;
  });
}

export function humanizeTrackLabel(propPath, node) {
  if (propPath === 'x') return 'Position X';
  if (propPath === 'y') return 'Position Y';
  if (propPath === 'width') return 'Width';
  if (propPath === 'height') return 'Height';
  if (propPath === 'rotation') return 'Rotation';
  if (propPath === 'opacity') return 'Opacity';
  if (propPath.startsWith('depthMap.')) return `Depth · ${propPath.slice(9)}`;
  if (propPath.startsWith('effect.')) {
    const [, effectId, key] = propPath.split('.');
    return `${effectId} · ${key}`;
  }
  if (propPath.startsWith('region.')) {
    const [, regionId, field] = propPath.split('.');
    const reg = node?.regions?.find((r) => r.id === regionId);
    return `${reg?.name || 'Region'} · ${field.toUpperCase()}`;
  }
  return propPath;
}

export const ANIMATION_PRESETS = [
  {
    id: 'sweepRegion',
    label: 'Sweep Shader Lens',
    description: 'Smoothly glides the first shader region across the layer.',
    buildTracks(node, duration = 8) {
      const reg = node?.regions?.[0];
      if (!reg) return null;
      return {
        [`region.${reg.id}.x`]: [
          { id: 'kf-sw-1', time: 0, value: 0.28, easing: 'easeInOut' },
          { id: 'kf-sw-2', time: duration * 0.5, value: 0.72, easing: 'easeInOut' },
          { id: 'kf-sw-3', time: duration, value: 0.28, easing: 'easeInOut' },
        ],
        [`region.${reg.id}.y`]: [
          { id: 'kf-sw-4', time: 0, value: 0.38, easing: 'easeInOut' },
          { id: 'kf-sw-5', time: duration * 0.5, value: 0.62, easing: 'easeInOut' },
          { id: 'kf-sw-6', time: duration, value: 0.38, easing: 'easeInOut' },
        ],
      };
    },
  },
  {
    id: 'pulseThermal',
    label: 'Pulse Thermal',
    description: 'Cycles thermal infrared phase shift smoothly over the loop.',
    buildTracks(_node, duration = 8) {
      return {
        'effect.thermal.shift': [
          { id: 'kf-th-1', time: 0, value: 0, easing: 'linear' },
          { id: 'kf-th-2', time: duration * 0.5, value: 0.65, easing: 'easeInOut' },
          { id: 'kf-th-3', time: duration, value: 0, easing: 'easeInOut' },
        ],
      };
    },
  },
  {
    id: 'depthOrbit',
    label: '3D Depth Orbit',
    description: 'Sweeps the depth focus plane & gentle tilt.',
    buildTracks(node, duration = 8) {
      return {
        'depthMap.focusDepth': [
          { id: 'kf-dp-1', time: 0, value: 0.25, easing: 'easeInOut' },
          { id: 'kf-dp-2', time: duration * 0.5, value: 0.78, easing: 'easeInOut' },
          { id: 'kf-dp-3', time: duration, value: 0.25, easing: 'easeInOut' },
        ],
        rotation: [
          { id: 'kf-dp-4', time: 0, value: (node.rotation || 0) - 2.5, easing: 'easeInOut' },
          { id: 'kf-dp-5', time: duration * 0.5, value: (node.rotation || 0) + 2.5, easing: 'easeInOut' },
          { id: 'kf-dp-6', time: duration, value: (node.rotation || 0) - 2.5, easing: 'easeInOut' },
        ],
      };
    },
  },
  {
    id: 'fadeSlideIn',
    label: 'Fade & Slide In',
    description: 'Smooth editorial entrance from below.',
    buildTracks(node) {
      return {
        opacity: [
          { id: 'kf-fs-1', time: 0, value: 0, easing: 'easeOut' },
          { id: 'kf-fs-2', time: 1.2, value: 1, easing: 'easeOut' },
        ],
        y: [
          { id: 'kf-fs-3', time: 0, value: (node.y || 0) + 46, easing: 'spring' },
          { id: 'kf-fs-4', time: 1.4, value: node.y || 0, easing: 'spring' },
        ],
      };
    },
  },
  {
    id: 'ditherGlitch',
    label: 'Dither & RGB Pulse',
    description: 'Rhythmic chromatic aberration burst.',
    buildTracks(_node, duration = 8) {
      return {
        'effect.rgbSplit.amount': [
          { id: 'kf-gl-1', time: 0, value: 0.004, easing: 'easeInOut' },
          { id: 'kf-gl-2', time: duration * 0.25, value: 0.032, easing: 'step' },
          { id: 'kf-gl-3', time: duration * 0.4, value: 0.006, easing: 'easeOut' },
          { id: 'kf-gl-4', time: duration * 0.75, value: 0.024, easing: 'easeInOut' },
          { id: 'kf-gl-5', time: duration, value: 0.004, easing: 'easeInOut' },
        ],
      };
    },
  },
];
