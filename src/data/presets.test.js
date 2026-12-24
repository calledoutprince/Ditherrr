import { describe, it, expect } from 'vitest';
import {
  EFFECT_DEFINITIONS,
  EFFECT_MAP,
  DEFAULT_EFFECT_ORDER,
  createDefaultEffectsState,
} from './effects';
import {
  LOOK_PRESETS,
  GRADIENT_TYPES,
  DEFAULT_PRESET_ID,
  getPresetById,
  createStateFromPreset,
  shufflePaletteColors,
  randomizeGradientState,
  randomizeEntireLook,
} from './presets';

const VALID_GRADIENTS = new Set(GRADIENT_TYPES.map((t) => t.value));
const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

describe('effects registry', () => {
  it('defines 20 unique effects with defaults', () => {
    expect(EFFECT_DEFINITIONS).toHaveLength(20);
    expect(new Set(DEFAULT_EFFECT_ORDER).size).toBe(20);
    const state = createDefaultEffectsState();
    expect(state.order).toEqual(DEFAULT_EFFECT_ORDER);
    for (const def of EFFECT_DEFINITIONS) {
      expect(state.items[def.id].enabled).toBe(false);
      expect(state.items[def.id].params).toEqual(def.defaults);
    }
  });
});

describe('look presets', () => {
  it('contains all 16 presets with valid colors, gradients, and effects', () => {
    expect(LOOK_PRESETS).toHaveLength(16);
    for (const preset of LOOK_PRESETS) {
      expect(preset.id).toBeTruthy();
      expect(preset.name).toBeTruthy();
      expect(preset.colors).toHaveLength(5);
      for (const hex of preset.colors) {
        expect(HEX_COLOR_RE.test(hex)).toBe(true);
      }
      expect(VALID_GRADIENTS.has(preset.gradient.type)).toBe(true);
      for (const effectId of Object.keys(preset.effects || {})) {
        expect(EFFECT_MAP[effectId]).toBeDefined();
      }
    }
  });

  it('defaults to Bricks preset with bricks effect enabled', () => {
    const bricks = getPresetById(DEFAULT_PRESET_ID);
    expect(bricks.id).toBe('bricks');
    const state = createStateFromPreset(bricks);
    expect(state.effects.items.bricks.enabled).toBe(true);
    expect(state.effects.items.bricks.params.style).toBe('lego');
    expect(state.effects.order).toHaveLength(20);
  });

  it('shuffles colors and randomizes gradient without mutating inputs', () => {
    const orig = ['#111111', '#222222', '#333333', '#444444', '#555555'];
    const shuffled = shufflePaletteColors(orig);
    expect(shuffled).toHaveLength(5);
    for (const hex of shuffled) {
      expect(HEX_COLOR_RE.test(hex)).toBe(true);
    }
    expect(orig[0]).toBe('#111111');

    const grad = { type: 'marble', scale: 1.2, warp: 2.0, angle: 0, contrast: 1, brightness: 0, seed: 1 };
    const nextGrad = randomizeGradientState(grad);
    expect(VALID_GRADIENTS.has(nextGrad.type)).toBe(true);
    expect(grad.seed).toBe(1);

    const remix = randomizeEntireLook();
    expect(remix.colors).toHaveLength(5);
    expect(remix.effects.order).toHaveLength(20);
  });
});
