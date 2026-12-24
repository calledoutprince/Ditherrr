/**
 * Data-driven registry for all 20 toggleable, drag-reorderable studio effects.
 * Every control definition drives both the RightInspector UI and default state creation.
 */

export const EFFECT_DEFINITIONS = [
  {
    id: 'imageOverlay',
    label: 'Image overlay',
    description: 'Composite an uploaded, pasted, or dropped image into the stack.',
    defaults: {
      opacity: 1,
      blendMode: 'normal',
      fit: 'cover',
      scale: 1,
    },
    controls: [
      { key: 'opacity', label: 'Opacity', type: 'range', min: 0, max: 1, step: 0.01, unit: '%', displayScale: 100 },
      {
        key: 'blendMode',
        label: 'Blend mode',
        type: 'select',
        options: [
          { value: 'normal', label: 'Normal' },
          { value: 'multiply', label: 'Multiply' },
          { value: 'screen', label: 'Screen' },
          { value: 'overlay', label: 'Overlay' },
          { value: 'softLight', label: 'Soft light' },
          { value: 'difference', label: 'Difference' },
        ],
      },
      {
        key: 'fit',
        label: 'Fit',
        type: 'segmented',
        options: [
          { value: 'cover', label: 'Cover' },
          { value: 'contain', label: 'Contain' },
        ],
      },
      { key: 'scale', label: 'Scale', type: 'range', min: 0.5, max: 2, step: 0.01, unit: '×' },
    ],
  },
  {
    id: 'vignette',
    label: 'Vignette',
    description: 'Soft optical darkening around the edges of the frame.',
    defaults: {
      intensity: 0.45,
      radius: 0.72,
      softness: 0.45,
    },
    controls: [
      { key: 'intensity', label: 'Intensity', type: 'range', min: 0, max: 1, step: 0.01, unit: '%', displayScale: 100 },
      { key: 'radius', label: 'Radius', type: 'range', min: 0.2, max: 1.2, step: 0.01 },
      { key: 'softness', label: 'Softness', type: 'range', min: 0.1, max: 1, step: 0.01 },
    ],
  },
  {
    id: 'grain',
    label: 'Grain',
    description: 'Analog film grain texture with optional monochrome mode.',
    defaults: {
      intensity: 0.14,
      size: 1.4,
      monochrome: true,
      animated: true,
    },
    controls: [
      { key: 'intensity', label: 'Intensity', type: 'range', min: 0, max: 0.6, step: 0.01, unit: '%', displayScale: 100 },
      { key: 'size', label: 'Size', type: 'range', min: 1, max: 4, step: 0.1, unit: 'px' },
      { key: 'monochrome', label: 'Monochrome', type: 'toggle' },
      { key: 'animated', label: 'Animated', type: 'toggle' },
    ],
  },
  {
    id: 'dither',
    label: 'Dither',
    description: 'Ordered Bayer, halftone, or blue-noise quantization.',
    defaults: {
      mode: 'bayer4',
      scale: 3,
      levels: 4,
      monochrome: false,
      contrast: 1.15,
    },
    controls: [
      {
        key: 'mode',
        label: 'Pattern',
        type: 'segmented',
        options: [
          { value: 'bayer4', label: '4×4' },
          { value: 'bayer8', label: '8×8' },
          { value: 'halftone', label: 'Dot' },
          { value: 'bluenoise', label: 'Noise' },
        ],
      },
      { key: 'scale', label: 'Pixel scale', type: 'range', min: 1, max: 12, step: 0.5, unit: 'px' },
      { key: 'levels', label: 'Levels', type: 'range', min: 2, max: 16, step: 1 },
      { key: 'contrast', label: 'Contrast', type: 'range', min: 0.5, max: 2.5, step: 0.05 },
      { key: 'monochrome', label: 'Monochrome', type: 'toggle' },
    ],
  },
  {
    id: 'rgbSplit',
    label: 'RGB split',
    description: 'Chromatic aberration separating red and blue channels.',
    defaults: {
      amount: 0.012,
      angle: 15,
      radial: true,
    },
    controls: [
      { key: 'amount', label: 'Amount', type: 'range', min: 0, max: 0.06, step: 0.001 },
      { key: 'angle', label: 'Angle', type: 'range', min: 0, max: 360, step: 1, unit: '°' },
      { key: 'radial', label: 'Radial', type: 'toggle' },
    ],
  },
  {
    id: 'thinFilm',
    label: 'Thin film',
    description: 'Iridescent soap-bubble interference shimmer.',
    defaults: {
      intensity: 0.55,
      thickness: 2.2,
      shift: 1.2,
    },
    controls: [
      { key: 'intensity', label: 'Intensity', type: 'range', min: 0, max: 1, step: 0.01, unit: '%', displayScale: 100 },
      { key: 'thickness', label: 'Thickness', type: 'range', min: 0.5, max: 5, step: 0.05 },
      { key: 'shift', label: 'Phase shift', type: 'range', min: 0, max: 6.28, step: 0.05 },
    ],
  },
  {
    id: 'lightRays',
    label: 'Light rays',
    description: 'Volumetric radial light shafts across bright areas.',
    defaults: {
      intensity: 0.7,
      decay: 0.94,
      density: 0.8,
      centerX: 0.5,
      centerY: 0.5,
    },
    controls: [
      { key: 'intensity', label: 'Intensity', type: 'range', min: 0, max: 1.5, step: 0.01 },
      { key: 'decay', label: 'Decay', type: 'range', min: 0.85, max: 0.99, step: 0.005 },
      { key: 'density', label: 'Density', type: 'range', min: 0.2, max: 1.5, step: 0.02 },
      { key: 'centerX', label: 'Origin X', type: 'range', min: 0, max: 1, step: 0.01 },
      { key: 'centerY', label: 'Origin Y', type: 'range', min: 0, max: 1, step: 0.01 },
    ],
  },
  {
    id: 'bloom',
    label: 'Bloom',
    description: 'Soft luminous halo around bright highlights.',
    defaults: {
      intensity: 0.65,
      threshold: 0.55,
      radius: 5.5,
    },
    controls: [
      { key: 'intensity', label: 'Intensity', type: 'range', min: 0, max: 2, step: 0.02 },
      { key: 'threshold', label: 'Threshold', type: 'range', min: 0.2, max: 0.95, step: 0.01 },
      { key: 'radius', label: 'Radius', type: 'range', min: 1, max: 12, step: 0.25, unit: 'px' },
    ],
  },
  {
    id: 'blur',
    label: 'Blur',
    description: 'Gaussian, radial, or directional optical blur.',
    defaults: {
      radius: 4,
      mode: 'gaussian',
      angle: 0,
    },
    controls: [
      {
        key: 'mode',
        label: 'Mode',
        type: 'segmented',
        options: [
          { value: 'gaussian', label: 'Soft' },
          { value: 'radial', label: 'Radial' },
          { value: 'directional', label: 'Motion' },
        ],
      },
      { key: 'radius', label: 'Radius', type: 'range', min: 0, max: 16, step: 0.25, unit: 'px' },
      { key: 'angle', label: 'Angle', type: 'range', min: 0, max: 360, step: 1, unit: '°' },
    ],
  },
  {
    id: 'analogScreen',
    label: 'Analog screen',
    description: 'CRT scanlines, curvature, phosphor glow, and glitch blinds.',
    defaults: {
      scanlines: 0.45,
      lineCount: 160,
      curvature: 0.12,
      glitchBlinds: 0,
      phosphor: 0.25,
    },
    controls: [
      { key: 'scanlines', label: 'Scanlines', type: 'range', min: 0, max: 1, step: 0.01, unit: '%', displayScale: 100 },
      { key: 'lineCount', label: 'Line count', type: 'range', min: 40, max: 400, step: 2 },
      { key: 'curvature', label: 'Curvature', type: 'range', min: 0, max: 0.5, step: 0.01 },
      { key: 'glitchBlinds', label: 'Glitch blinds', type: 'range', min: 0, max: 1, step: 0.01, unit: '%', displayScale: 100 },
      { key: 'phosphor', label: 'Phosphor', type: 'range', min: 0, max: 1, step: 0.01, unit: '%', displayScale: 100 },
    ],
  },
  {
    id: 'ascii',
    label: 'ASCII',
    description: 'Monospace glyph matrix sampled from luminance.',
    defaults: {
      cellSize: 10,
      contrast: 1.35,
      colorMode: 'mono',
      bgOpacity: 0.96,
      tintColor: '#e2e8f0',
      bgColor: '#050608',
    },
    controls: [
      { key: 'cellSize', label: 'Cell size', type: 'range', min: 6, max: 28, step: 1, unit: 'px' },
      { key: 'contrast', label: 'Contrast', type: 'range', min: 0.5, max: 2.5, step: 0.05 },
      {
        key: 'colorMode',
        label: 'Color mode',
        type: 'segmented',
        options: [
          { value: 'mono', label: 'Mono' },
          { value: 'tint', label: 'Tint' },
          { value: 'original', label: 'Color' },
        ],
      },
      { key: 'bgOpacity', label: 'Backdrop', type: 'range', min: 0, max: 1, step: 0.01, unit: '%', displayScale: 100 },
      { key: 'tintColor', label: 'Glyph color', type: 'color' },
      { key: 'bgColor', label: 'Background color', type: 'color' },
    ],
  },
  {
    id: 'lineScreen',
    label: 'Line screen',
    description: 'Engraved line screening with optional crosshatching.',
    defaults: {
      density: 84,
      angle: 32,
      contrast: 1.3,
      crosshatch: true,
      mix: 0.85,
    },
    controls: [
      { key: 'density', label: 'Density', type: 'range', min: 20, max: 180, step: 1 },
      { key: 'angle', label: 'Angle', type: 'range', min: 0, max: 180, step: 1, unit: '°' },
      { key: 'contrast', label: 'Contrast', type: 'range', min: 0.5, max: 2.5, step: 0.05 },
      { key: 'crosshatch', label: 'Crosshatch', type: 'toggle' },
      { key: 'mix', label: 'Mix', type: 'range', min: 0, max: 1, step: 0.01, unit: '%', displayScale: 100 },
    ],
  },
  {
    id: 'halftone',
    label: 'Halftone',
    description: 'Print-inspired dot, diamond, square, and LED matrices.',
    defaults: {
      dotSize: 12,
      angle: 22,
      shape: 'circle',
      contrast: 1.25,
      darkBg: true,
      mix: 0.95,
    },
    controls: [
      {
        key: 'shape',
        label: 'Shape',
        type: 'segmented',
        options: [
          { value: 'circle', label: 'Dot' },
          { value: 'diamond', label: 'Dia' },
          { value: 'square', label: 'Sq' },
          { value: 'led', label: 'LED' },
        ],
      },
      { key: 'dotSize', label: 'Dot size', type: 'range', min: 4, max: 32, step: 0.5, unit: 'px' },
      { key: 'angle', label: 'Angle', type: 'range', min: 0, max: 90, step: 1, unit: '°' },
      { key: 'contrast', label: 'Contrast', type: 'range', min: 0.5, max: 2.5, step: 0.05 },
      { key: 'darkBg', label: 'Dark backdrop', type: 'toggle' },
      { key: 'mix', label: 'Mix', type: 'range', min: 0, max: 1, step: 0.01, unit: '%', displayScale: 100 },
    ],
  },
  {
    id: 'water',
    label: 'Water',
    description: 'Liquid surface ripples, caustics, and concentric waves.',
    defaults: {
      amplitude: 0.028,
      frequency: 10,
      speed: 1.1,
      caustics: 0.55,
      concentric: false,
    },
    controls: [
      { key: 'amplitude', label: 'Amplitude', type: 'range', min: 0, max: 0.08, step: 0.001 },
      { key: 'frequency', label: 'Frequency', type: 'range', min: 2, max: 24, step: 0.25 },
      { key: 'speed', label: 'Speed', type: 'range', min: 0, max: 3, step: 0.05, unit: '×' },
      { key: 'caustics', label: 'Caustics', type: 'range', min: 0, max: 1, step: 0.01, unit: '%', displayScale: 100 },
      { key: 'concentric', label: 'Concentric ripples', type: 'toggle' },
    ],
  },
  {
    id: 'liquidGlass',
    label: 'Liquid glass',
    description: 'Refractive fluted glass, ceramic tiles, liquid lenses, and light webs.',
    defaults: {
      pattern: 'tiles',
      scale: 12,
      refraction: 0.55,
      dispersion: 0.45,
      highlight: 0.6,
      hoverClear: false,
      clearRadius: 0.22,
    },
    controls: [
      {
        key: 'pattern',
        label: 'Pattern',
        type: 'segmented',
        options: [
          { value: 'liquid', label: 'Lens' },
          { value: 'fluted', label: 'Fluted' },
          { value: 'tiles', label: 'Tiles' },
          { value: 'web', label: 'Web' },
        ],
      },
      { key: 'scale', label: 'Scale', type: 'range', min: 2, max: 32, step: 0.5 },
      { key: 'refraction', label: 'Refraction', type: 'range', min: 0, max: 1, step: 0.01, unit: '%', displayScale: 100 },
      { key: 'dispersion', label: 'Dispersion', type: 'range', min: 0, max: 1, step: 0.01, unit: '%', displayScale: 100 },
      { key: 'highlight', label: 'Highlight', type: 'range', min: 0, max: 1, step: 0.01, unit: '%', displayScale: 100 },
      { key: 'hoverClear', label: 'Hover to clear', type: 'toggle' },
      { key: 'clearRadius', label: 'Clear radius', type: 'range', min: 0.05, max: 0.45, step: 0.01 },
    ],
  },
  {
    id: 'bricks',
    label: 'Bricks',
    description: 'Tactile 3D LEGO studs, hexagonal beads, and glossy tiles.',
    defaults: {
      style: 'lego',
      columns: 28,
      bevel: 0.62,
      studDepth: 0.85,
      gloss: 0.72,
    },
    controls: [
      {
        key: 'style',
        label: 'Style',
        type: 'segmented',
        options: [
          { value: 'lego', label: 'Bricks' },
          { value: 'hexBeads', label: 'Hex' },
          { value: 'tiles', label: 'Tiles' },
        ],
      },
      { key: 'columns', label: 'Columns', type: 'range', min: 12, max: 64, step: 1 },
      { key: 'bevel', label: 'Bevel', type: 'range', min: 0.1, max: 1, step: 0.01, unit: '%', displayScale: 100 },
      { key: 'studDepth', label: 'Stud depth', type: 'range', min: 0, max: 1, step: 0.01, unit: '%', displayScale: 100 },
      { key: 'gloss', label: 'Gloss', type: 'range', min: 0, max: 1, step: 0.01, unit: '%', displayScale: 100 },
    ],
  },
  {
    id: 'thermal',
    label: 'Thermal / Infrared',
    description: 'Heat-map color ramp with radiant bloom and phase shift.',
    defaults: {
      palette: 'morphosis',
      intensity: 0.92,
      shift: 0,
      contrast: 1.25,
      glow: 0.4,
    },
    controls: [
      {
        key: 'palette',
        label: 'Palette',
        type: 'select',
        options: [
          { value: 'morphosis', label: 'Morphosis' },
          { value: 'wild', label: 'Wild Violet' },
          { value: 'inferno', label: 'Inferno' },
          { value: 'viridis', label: 'Viridis' },
          { value: 'acid', label: 'Acid Green' },
        ],
      },
      { key: 'intensity', label: 'Intensity', type: 'range', min: 0, max: 1, step: 0.01, unit: '%', displayScale: 100 },
      { key: 'shift', label: 'Shift', type: 'range', min: 0, max: 1, step: 0.01 },
      { key: 'contrast', label: 'Contrast', type: 'range', min: 0.5, max: 2.5, step: 0.05 },
      { key: 'glow', label: 'Glow', type: 'range', min: 0, max: 1, step: 0.01, unit: '%', displayScale: 100 },
    ],
  },
  {
    id: 'roundedMosaic',
    label: 'Rounded Mosaic',
    description: 'Editorial rounded-square pixel blocks with soft seams.',
    defaults: {
      columns: 24,
      radius: 0.34,
      gap: 0.04,
      softness: 0.03,
    },
    controls: [
      { key: 'columns', label: 'Columns', type: 'range', min: 10, max: 64, step: 1 },
      { key: 'radius', label: 'Corner radius', type: 'range', min: 0, max: 0.5, step: 0.01 },
      { key: 'gap', label: 'Gap', type: 'range', min: 0, max: 0.2, step: 0.005 },
      { key: 'softness', label: 'Softness', type: 'range', min: 0, max: 0.2, step: 0.005 },
    ],
  },
  {
    id: 'stippleRiso',
    label: 'Stipple / Riso',
    description: 'Organic risograph ink grain with stochastic color bleed.',
    defaults: {
      density: 2.8,
      contrast: 1.35,
      bleed: 0.42,
      colorShift: 0.35,
    },
    controls: [
      { key: 'density', label: 'Density', type: 'range', min: 1, max: 8, step: 0.1 },
      { key: 'contrast', label: 'Contrast', type: 'range', min: 0.5, max: 2.5, step: 0.05 },
      { key: 'bleed', label: 'Ink bleed', type: 'range', min: 0, max: 1, step: 0.01, unit: '%', displayScale: 100 },
      { key: 'colorShift', label: 'Color shift', type: 'range', min: 0, max: 1, step: 0.01, unit: '%', displayScale: 100 },
    ],
  },
  {
    id: 'depthParallax',
    label: 'Depth & 3D Parallax',
    description: 'Depth-map displacement, bokeh focus, and heatmap preview.',
    defaults: {
      strength: 0.035,
      focus: 0.55,
      dofBlur: 0.32,
      visualize: 'off',
    },
    controls: [
      { key: 'strength', label: 'Parallax', type: 'range', min: 0, max: 0.08, step: 0.002 },
      { key: 'focus', label: 'Focus plane', type: 'range', min: 0, max: 1, step: 0.01 },
      { key: 'dofBlur', label: 'Bokeh blur', type: 'range', min: 0, max: 1, step: 0.01, unit: '%', displayScale: 100 },
      {
        key: 'visualize',
        label: 'Depth preview',
        type: 'segmented',
        options: [
          { value: 'off', label: 'Off' },
          { value: 'inferno', label: 'Heat' },
          { value: 'viridis', label: 'Vir' },
          { value: 'gray', label: 'Gray' },
        ],
      },
    ],
  },
];

export const EFFECT_MAP = Object.fromEntries(EFFECT_DEFINITIONS.map((def) => [def.id, def]));

export const DEFAULT_EFFECT_ORDER = EFFECT_DEFINITIONS.map((def) => def.id);

export function createDefaultEffectsState() {
  const items = {};
  for (const def of EFFECT_DEFINITIONS) {
    items[def.id] = {
      enabled: false,
      params: { ...def.defaults },
    };
  }
  return {
    order: [...DEFAULT_EFFECT_ORDER],
    items,
  };
}
