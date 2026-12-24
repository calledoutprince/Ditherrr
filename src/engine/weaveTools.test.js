import { describe, it, expect } from 'vitest';
import { BRUSH_TYPES, renderPaintStrokesToCanvas } from './PaintEngine';
import { MOCKUP_TEMPLATES, getMockupTemplate, renderMockupFrameCanvas } from './MockupRenderer';
import { createTextNode, createPaintNode, createMockupNode } from '../data/sceneModel';
import { FRAME_PRESET_GROUPS } from '../data/framePresets';

describe('v0.10.0 Weave tools, regular text, mockups & frame presets', () => {
  it('spawns clean regular vector text by default without forced glow', () => {
    const node = createTextNode({ content: 'Hello Figma' });
    expect(node.textStyle).toBe('clean');
    expect(node.fontFamily).toBe('Geist');
    expect(node.fontSize).toBe(32);
    expect(node.fontWeight).toBe(500);
    expect(node.fillVisible).toBe(true);
    expect(node.strokeEnabled).toBe(false);
    expect(node.verticalAlign).toBe('top');
  });

  it('defines all four Figma-style brush modes and creates paint nodes', () => {
    const ids = BRUSH_TYPES.map((b) => b.id);
    expect(ids).toEqual(['ink', 'spray', 'liquidFlow', 'chalk']);
    const paint = createPaintNode({
      brushMode: 'spray',
      strokes: [
        {
          id: 'st-1',
          mode: 'spray',
          size: 20,
          color: '#FF3B30',
          opacity: 0.9,
          scatter: 0.6,
          seed: 1.5,
          points: [{ x: 0.2, y: 0.2 }, { x: 0.6, y: 0.5 }],
        },
      ],
    });
    expect(paint.type).toBe('paint');
    expect(paint.strokes).toHaveLength(1);
    expect(typeof renderPaintStrokesToCanvas).toBe('function');
  });

  it('defines device & gallery mockup templates with valid normalized screenRects', () => {
    expect(MOCKUP_TEMPLATES.map((t) => t.id)).toEqual(['monitor', 'iphone', 'macbook', 'poster']);
    for (const tpl of MOCKUP_TEMPLATES) {
      expect(tpl.screenRect.x).toBeGreaterThan(0);
      expect(tpl.screenRect.y).toBeGreaterThan(0);
      expect(tpl.screenRect.x + tpl.screenRect.w).toBeLessThanOrEqual(1);
      expect(tpl.screenRect.y + tpl.screenRect.h).toBeLessThanOrEqual(1);
    }
    const mockup = createMockupNode({ device: 'iphone' });
    expect(mockup.type).toBe('mockup');
    expect(getMockupTemplate('iphone').id).toBe('iphone');
    expect(typeof renderMockupFrameCanvas).toBe('function');
  });

  it('exposes Figma frame dimension categories with Desktop expanded by default', () => {
    const labels = FRAME_PRESET_GROUPS.map((g) => g.label);
    expect(labels).toContain('Phone');
    expect(labels).toContain('Tablet');
    expect(labels).toContain('Desktop');
    expect(labels).toContain('Presentation');
    expect(labels).toContain('Watch');
    expect(labels).toContain('Paper');
    expect(labels).toContain('Social media');
    const desktop = FRAME_PRESET_GROUPS.find((g) => g.id === 'desktop');
    expect(desktop.defaultOpen).toBe(true);
    expect(desktop.presets.some((p) => p.name === 'MacBook Air' && p.width === 1280 && p.height === 832)).toBe(true);
  });
});
