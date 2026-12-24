import { describe, it, expect } from 'vitest';
import {
  createFrameNode,
  createImageNode,
  createVideoNode,
  createTextNode,
  createShaderRegion,
  cloneNodeWithNewId,
} from './sceneModel';

describe('scene model factories', () => {
  it('creates frame, image, video, text, and shader region nodes with defaults', () => {
    const frame = createFrameNode({ name: 'Hero' });
    expect(frame.type).toBe('frame');
    expect(frame.name).toBe('Hero');
    expect(frame.effects.order).toHaveLength(20);

    const img = createImageNode({ src: 'data:image/png;base64,abc' });
    expect(img.type).toBe('image');
    expect(img.cutout.targetScope).toBe('all');
    expect(img.depthMap.source).toBe('auto');

    const vid = createVideoNode({ duration: 12 });
    expect(vid.type).toBe('video');
    expect(vid.trimEnd).toBe(12);

    const txt = createTextNode({ content: 'Morphosis' });
    expect(txt.type).toBe('text');
    expect(txt.textStyle).toBe('auraGlow');

    const reg = createShaderRegion({ shape: 'rect' });
    expect(reg.shape).toBe('rect');
    expect(reg.effects.order).toHaveLength(20);
  });

  it('clones nodes with new IDs and offset positions', () => {
    const orig = createFrameNode({ x: 100, y: 50, regions: [createShaderRegion()] });
    const copy = cloneNodeWithNewId(orig);
    expect(copy.id).not.toBe(orig.id);
    expect(copy.x).toBe(128);
    expect(copy.y).toBe(78);
    expect(copy.regions[0].id).not.toBe(orig.regions[0].id);
  });
});
