import { describe, it, expect } from 'vitest';
import { parseOBJ, parseGLB } from './Mesh3DRenderer';
import {
  generateBlenderAddonScript,
  generateFramerMotionComponent,
  generateReactShaderSnippet,
} from '../utils/bridges';
import { createStickerNode, createGridMeshNode, createMesh3DNode } from '../data/sceneModel';

describe('3D parsers & external bridges', () => {
  it('parses a valid Blender Wavefront OBJ triangle', () => {
    const obj = `
      # Triangle
      v 0 0 0
      v 1 0 0
      v 0 1 0
      f 1 2 3
    `;
    const mesh = parseOBJ(obj);
    expect(mesh.vertexCount).toBe(3);
    expect(mesh.positions.length).toBe(9);
    expect(mesh.normals.length).toBe(9);
  });

  it('rejects invalid GLB buffers cleanly', () => {
    expect(() => parseGLB(new ArrayBuffer(8))).toThrow();
    const badMagic = new ArrayBuffer(24);
    expect(() => parseGLB(badMagic)).toThrow(/GLB/i);
  });

  it('generates Blender add-on, Framer component, and React snippet', () => {
    const py = generateBlenderAddonScript();
    expect(py).toContain('bl_info');
    expect(py).toContain('export_scene.gltf');

    const node = createGridMeshNode({ name: 'Omega Hero', colors: ['#111111', '#222222', '#333333'] });
    const framer = generateFramerMotionComponent(node);
    expect(framer).toContain('addPropertyControls');
    expect(framer).toContain('OmegaHero');

    const reactCode = generateReactShaderSnippet(node);
    expect(reactCode).toContain('DitherrrVisual');
  });

  it('creates sticker, gridMesh, and mesh3d nodes with defaults', () => {
    const sticker = createStickerNode({ archetype: 'starburst', primaryText: '¥0.00' });
    expect(sticker.type).toBe('sticker');
    expect(sticker.archetype).toBe('starburst');

    const grid = createGridMeshNode({ mode: 'interactiveMesh' });
    expect(grid.type).toBe('gridMesh');
    expect(grid.meshPoints.length).toBeGreaterThanOrEqual(4);

    const mesh3d = createMesh3DNode({ geometry: 'torusKnot', material: 'iridescent' });
    expect(mesh3d.type).toBe('mesh3d');
    expect(mesh3d.material).toBe('iridescent');
  });
});
