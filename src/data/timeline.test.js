import { describe, it, expect } from 'vitest';
import {
  applyEasing,
  createDefaultTimeline,
  getAnimatedValue,
  evaluateNodesAtTime,
  ANIMATION_PRESETS,
} from './timeline';
import { createFrameNode, createShaderRegion } from './sceneModel';

describe('timeline engine', () => {
  it('interpolates keyframes linearly and with easing', () => {
    const kfs = [
      { id: '1', time: 0, value: 0, easing: 'linear' },
      { id: '2', time: 4, value: 100, easing: 'linear' },
    ];
    expect(getAnimatedValue(kfs, 0, 10)).toBe(0);
    expect(getAnimatedValue(kfs, 2, 10)).toBeCloseTo(50, 2);
    expect(getAnimatedValue(kfs, 4, 10)).toBe(100);
    expect(applyEasing(0, 'easeInOut')).toBe(0);
    expect(applyEasing(1, 'easeInOut')).toBe(1);
    expect(applyEasing(0.5, 'step')).toBe(0);
  });

  it('evaluates transform and shader region tracks without mutating source nodes', () => {
    const reg = createShaderRegion({ id: 'reg-1', x: 0.2 });
    const frame = createFrameNode({ id: 'fr-1', x: 10, regions: [reg] });
    const timeline = createDefaultTimeline({
      tracks: {
        'fr-1': {
          x: [
            { id: 'k1', time: 0, value: 0, easing: 'linear' },
            { id: 'k2', time: 4, value: 200, easing: 'linear' },
          ],
          'region.reg-1.x': [
            { id: 'k3', time: 0, value: 0.2, easing: 'linear' },
            { id: 'k4', time: 4, value: 0.8, easing: 'linear' },
          ],
        },
      },
    });
    const out = evaluateNodesAtTime([frame], timeline, 2);
    expect(out[0].x).toBeCloseTo(100, 2);
    expect(out[0].regions[0].x).toBeCloseTo(0.5, 2);
    expect(frame.x).toBe(10);
    expect(frame.regions[0].x).toBe(0.2);
  });

  it('builds valid animation presets', () => {
    const reg = createShaderRegion({ id: 'r1' });
    const frame = createFrameNode({ id: 'f1', regions: [reg] });
    for (const preset of ANIMATION_PRESETS) {
      const tracks = preset.buildTracks(frame, 8);
      expect(tracks).toBeTruthy();
      expect(Object.keys(tracks).length).toBeGreaterThan(0);
    }
  });
});
