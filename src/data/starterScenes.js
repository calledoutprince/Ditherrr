import {
  createFrameNode,
  createImageNode,
  createTextNode,
  createShaderRegion,
  createStickerNode,
  createGridMeshNode,
  createMesh3DNode,
} from './sceneModel';
import { createDefaultTimeline } from './timeline';

const _artCache = {};

/**
 * Generates crisp, 100% offline-safe Canvas2D sample artwork as data URLs.
 */
function makeArtCanvas(width, height, painter, key) {
  if (typeof document === 'undefined') return '';
  if (_artCache[key]) return _artCache[key];
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  painter(ctx, width, height);
  const url = canvas.toDataURL('image/png');
  _artCache[key] = url;
  return url;
}

export function getButterflyArt() {
  return makeArtCanvas(720, 540, (ctx, w, h) => {
    ctx.fillStyle = '#050608';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h * 0.52;

    // Soft radial aura behind butterfly
    const glow = ctx.createRadialGradient(cx, cy, 30, cx, cy, w * 0.45);
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
    glow.addColorStop(0.6, 'rgba(249, 115, 22, 0.14)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    const drawWingPair = (dir) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(dir, 1);

      // Upper wing
      const gTop = ctx.createRadialGradient(110, -70, 12, 145, -70, 210);
      gTop.addColorStop(0, '#FFFFFF');
      gTop.addColorStop(0.35, '#93C5FD');
      gTop.addColorStop(0.7, '#F97316');
      gTop.addColorStop(1, '#312E81');
      ctx.fillStyle = gTop;
      ctx.beginPath();
      ctx.moveTo(8, -14);
      ctx.bezierCurveTo(60, -185, 265, -230, 315, -135);
      ctx.bezierCurveTo(335, -75, 240, 15, 20, 12);
      ctx.closePath();
      ctx.fill();

      // Lower wing
      const gBot = ctx.createRadialGradient(85, 95, 10, 100, 95, 155);
      gBot.addColorStop(0, '#FEF08A');
      gBot.addColorStop(0.45, '#38BDF8');
      gBot.addColorStop(1, '#7C2D12');
      ctx.fillStyle = gBot;
      ctx.beginPath();
      ctx.moveTo(8, 12);
      ctx.bezierCurveTo(190, 8, 225, 130, 150, 185);
      ctx.bezierCurveTo(85, 225, 16, 150, 8, 40);
      ctx.closePath();
      ctx.fill();

      // Luminous wing spots
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      [
        [155, -110, 34, 18, -0.35],
        [220, -112, 26, 13, -0.2],
        [195, -52, 28, 14, 0.1],
        [115, 92, 24, 16, 0.4],
      ].forEach(([sx, sy, rx, ry, rot]) => {
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, rot, 0, Math.PI * 2);
        ctx.fill();
      });

      // Antenna
      ctx.strokeStyle = '#93C5FD';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(4, -22);
      ctx.quadraticCurveTo(38, -110, 72, -168);
      ctx.stroke();
      ctx.restore();
    };

    drawWingPair(1);
    drawWingPair(-1);

    // Body
    ctx.fillStyle = '#0B1020';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 8, 16, 78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }, 'butterfly');
}

export function getLeopardArt() {
  return makeArtCanvas(600, 720, (ctx, w, h) => {
    // Crisp white studio background for instant smart background removal!
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    // Stylized resting leopard silhouette with sculptural internal tonal shading
    const grad = ctx.createLinearGradient(80, 180, 520, 560);
    grad.addColorStop(0, '#4C1D95');
    grad.addColorStop(0.5, '#7C3AED');
    grad.addColorStop(1, '#1E1B4B');
    ctx.fillStyle = grad;

    ctx.beginPath();
    // Tail
    ctx.moveTo(95, 420);
    ctx.bezierCurveTo(60, 520, 55, 625, 92, 650);
    ctx.bezierCurveTo(118, 665, 118, 565, 132, 465);
    // Hind leg
    ctx.bezierCurveTo(155, 520, 180, 585, 225, 595);
    ctx.bezierCurveTo(240, 560, 215, 495, 232, 455);
    // Belly
    ctx.quadraticCurveTo(320, 465, 495, 445);
    // Front paw
    ctx.bezierCurveTo(548, 438, 555, 405, 505, 392);
    // Chest & Shoulder
    ctx.bezierCurveTo(458, 372, 445, 315, 458, 250);
    // Head
    ctx.bezierCurveTo(482, 212, 462, 165, 412, 168);
    ctx.bezierCurveTo(372, 170, 355, 200, 368, 236);
    // Back slope
    ctx.bezierCurveTo(270, 265, 128, 305, 95, 420);
    ctx.closePath();
    ctx.fill();

    // Bright internal spots for ASCII density contrast
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    const spots = [
      [195, 355, 18], [245, 330, 14], [295, 352, 20], [340, 318, 15],
      [395, 295, 17], [412, 215, 13], [270, 390, 16], [160, 410, 15],
      [365, 385, 14], [435, 385, 12],
    ];
    for (const [x, y, r] of spots) {
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.72, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 'leopard');
}

export function getSculptureBustArt() {
  return makeArtCanvas(640, 640, (ctx, w, h) => {
    // Deep studio background for crisp depth estimation
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 40, w * 0.5, h * 0.5, w * 0.65);
    bg.addColorStop(0, '#312E81');
    bg.addColorStop(1, '#0B0F1A');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Shoulders
    const sh = ctx.createRadialGradient(w * 0.48, h * 0.78, 25, w * 0.5, h * 0.85, 250);
    sh.addColorStop(0, '#F8FAFC');
    sh.addColorStop(0.55, '#94A3B8');
    sh.addColorStop(1, '#1E293B');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.92, 240, 165, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(w * 0.9, h);
    ctx.lineTo(w * 0.1, h);
    ctx.closePath();
    ctx.fill();

    // Neck
    const nk = ctx.createLinearGradient(w * 0.4, 0, w * 0.62, 0);
    nk.addColorStop(0, '#475569');
    nk.addColorStop(0.45, '#E2E8F0');
    nk.addColorStop(1, '#334155');
    ctx.fillStyle = nk;
    ctx.fillRect(w * 0.42, h * 0.54, w * 0.16, h * 0.25);

    // Face oval with dramatic 3D spherical lighting
    const face = ctx.createRadialGradient(w * 0.46, h * 0.36, 15, w * 0.5, h * 0.4, 150);
    face.addColorStop(0, '#FFFFFF');
    face.addColorStop(0.42, '#E2E8F0');
    face.addColorStop(0.75, '#64748B');
    face.addColorStop(1, '#1E293B');
    ctx.fillStyle = face;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.4, 118, 152, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted hair crown curls
    const curls = [
      [225, 190, 48], [268, 138, 56], [332, 118, 60], [398, 140, 54],
      [438, 195, 48], [210, 250, 42], [442, 260, 40],
    ];
    for (const [cx, cy, r] of curls) {
      const cg = ctx.createRadialGradient(cx - 10, cy - 10, 6, cx, cy, r);
      cg.addColorStop(0, '#F1F5F9');
      cg.addColorStop(0.6, '#64748B');
      cg.addColorStop(1, '#0F172A');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle nose bridge highlight
    const nose = ctx.createLinearGradient(w * 0.48, h * 0.36, w * 0.52, h * 0.48);
    nose.addColorStop(0, '#FFFFFF');
    nose.addColorStop(1, '#CBD5E1');
    ctx.fillStyle = nose;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.43, 14, 42, -0.05, 0, Math.PI * 2);
    ctx.fill();

    // Eye shadows
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath();
    ctx.ellipse(w * 0.43, h * 0.37, 22, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(w * 0.57, h * 0.37, 22, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }, 'sculpture');
}

export const STARTER_TEMPLATES = [
  {
    id: 'blank-canvas',
    name: 'Blank Frame',
    description: 'Clean empty #FFFFFF frame ready for design, media, or shaders.',
    build() {
      const frame = createFrameNode({
        id: 'frame-blank',
        name: 'Frame',
        presetId: null,
        fillType: 'solid',
        backgroundColor: '#FFFFFF',
        cornerRadius: 0,
        x: -320,
        y: -190,
        width: 640,
        height: 380,
      });
      return {
        nodes: [frame],
        selectedId: frame.id,
        selectedRegionId: null,
        timeline: createDefaultTimeline({ duration: 8, isPlaying: false }),
      };
    },
  },
  {
    id: 'bricks-studio',
    name: 'Bricks & Glass',
    description: '3D LEGO bricks frame + draggable Liquid Glass region + Aura Glow headline.',
    build() {
      const region = createShaderRegion({
        id: 'reg-glass-lens',
        name: 'Glass Lens',
        shape: 'ellipse',
        x: 0.52,
        y: 0.5,
        w: 0.44,
        h: 0.44,
        feather: 0.08,
        effects: {
          items: {
            liquidGlass: {
              enabled: true,
              params: { pattern: 'tiles', scale: 12, refraction: 0.65, dispersion: 0.55, highlight: 0.8, hoverClear: true, clearRadius: 0.2 },
            },
            thermal: {
              enabled: true,
              params: { palette: 'morphosis', intensity: 0.6, shift: 0.12, contrast: 1.25, glow: 0.35 },
            },
          },
        },
      });

      const frame = createFrameNode({
        id: 'frame-bricks',
        name: 'Bricks Frame',
        presetId: 'bricks',
        x: -290,
        y: -290,
        width: 580,
        height: 580,
        cornerRadius: 18,
        regions: [region],
      });

      const headline = createTextNode({
        id: 'text-hero',
        name: 'Headline',
        parentId: frame.id,
        content: 'DITHERRR',
        fontFamily: 'Space Grotesk',
        fontSize: 64,
        fontWeight: 700,
        letterSpacing: -2,
        color: '#FFFFFF',
        textStyle: 'auraGlow',
        glowColor: '#38BDF8',
        glowRadius: 24,
        x: 90,
        y: 236,
        width: 400,
        height: 92,
      });

      const timeline = createDefaultTimeline({
        duration: 8,
        isPlaying: true,
        tracks: {
          [frame.id]: {
            [`region.${region.id}.x`]: [
              { id: 'kf-b1', time: 0, value: 0.34, easing: 'easeInOut' },
              { id: 'kf-b2', time: 4, value: 0.68, easing: 'easeInOut' },
              { id: 'kf-b3', time: 8, value: 0.34, easing: 'easeInOut' },
            ],
          },
        },
      });

      return { nodes: [frame, headline], selectedId: frame.id, selectedRegionId: null, timeline };
    },
  },
  {
    id: 'sticker-collage',
    name: 'Sticker Collage',
    description: 'Die-cut puff, starburst, tear-off, pill, stamp, and keycap stickers.',
    build() {
      const frame = createFrameNode({
        id: 'frame-stickers',
        name: 'Sticker Board',
        presetId: null,
        fillType: 'solid',
        backgroundColor: '#101012',
        x: -360,
        y: -270,
        width: 720,
        height: 540,
        cornerRadius: 20,
      });

      const puff = createStickerNode({
        id: 'st-allo',
        name: 'Allo Puff',
        parentId: frame.id,
        archetype: 'puff',
        primaryText: 'Allo.',
        fillColor: '#FF7EC3',
        borderColor: '#FF1F5A',
        extrudeColor: '#4A081D',
        borderWidth: 10,
        extrudeDepth: 16,
        x: 150,
        y: 155,
        width: 420,
        height: 220,
        rotation: -5,
      });

      const star = createStickerNode({
        id: 'st-star',
        name: 'Price Starburst',
        parentId: frame.id,
        archetype: 'starburst',
        primaryText: '¥0.00',
        secondaryText: 'FREE',
        fillColor: '#14A800',
        inkColor: '#FFFFFF',
        borderColor: '#FFFFFF',
        x: 36,
        y: 235,
        width: 170,
        height: 170,
        rotation: -14,
      });

      const ticket = createStickerNode({
        id: 'st-ticket',
        name: 'Weight Ticket',
        parentId: frame.id,
        archetype: 'ticket',
        primaryText: '100–900',
        secondaryText: 'WEIGHT',
        fillColor: '#D8CCFF',
        inkColor: '#23134F',
        borderColor: '#3B1E8C',
        x: 34,
        y: 52,
        width: 245,
        height: 135,
        rotation: -7,
      });

      const tearoff = createStickerNode({
        id: 'st-tearoff',
        name: 'Poster Tear-off',
        parentId: frame.id,
        archetype: 'tearoff',
        primaryText: 'POSTER',
        secondaryText: 'Make a',
        fillColor: '#FFE53B',
        inkColor: '#D91C1C',
        x: 350,
        y: 28,
        width: 175,
        height: 195,
        rotation: 8,
      });

      const keycap = createStickerNode({
        id: 'st-cmd',
        name: 'Command Key',
        parentId: frame.id,
        archetype: 'keycap',
        primaryText: '⌘K',
        fillColor: '#F5EFE0',
        inkColor: '#3A2D1F',
        borderColor: '#FFFFFF',
        extrudeColor: '#C2B295',
        x: 265,
        y: 92,
        width: 96,
        height: 88,
        rotation: -12,
      });

      const pill = createStickerNode({
        id: 'st-pill',
        name: 'E=mc2 Pill',
        parentId: frame.id,
        archetype: 'pill',
        primaryText: 'E=mc²',
        fillColor: '#60A5FA',
        inkColor: '#0F172A',
        borderColor: '#DBEAFE',
        x: 132,
        y: 382,
        width: 180,
        height: 86,
        rotation: 6,
      });

      const stamp = createStickerNode({
        id: 'st-stamp',
        name: 'OFL Stamp',
        parentId: frame.id,
        archetype: 'stamp',
        primaryText: 'OFL',
        secondaryText: 'OPEN SOURCE • FONT • ',
        fillColor: '#FB923C',
        inkColor: '#431407',
        borderColor: '#FFEDD5',
        x: 500,
        y: 260,
        width: 176,
        height: 176,
        rotation: 12,
      });

      return {
        nodes: [frame, ticket, star, tearoff, stamp, keycap, pill, puff],
        selectedId: puff.id,
        selectedRegionId: null,
        timeline: createDefaultTimeline({ duration: 8, isPlaying: false }),
      };
    },
  },
  {
    id: 'omega-grid',
    name: 'Omega Modular Grid',
    description: 'Vibrant Swiss modular symbol grid with dark center hero cutout.',
    build() {
      const grid = createGridMeshNode({
        id: 'grid-omega',
        name: 'Omega Grid',
        mode: 'modularGrid',
        x: -360,
        y: -230,
        width: 720,
        height: 460,
        columns: 18,
        rows: 11,
        symbolSet: 'omega',
        flow: 'organic',
        colors: ['#1F7A3E', '#FF6B1A', '#1E70EB', '#A855F7', '#F43F5E'],
        seed: 4.8,
        centerCutout: true,
        cutoutColor: '#050507',
        animate: true,
      });

      const title = createTextNode({
        id: 'text-omega',
        name: 'Hero Headline',
        parentId: grid.id,
        content: 'Deploy in minutes\nwith Ditherrr',
        fontFamily: 'Space Grotesk',
        fontSize: 38,
        fontWeight: 500,
        lineHeight: 1.15,
        align: 'left',
        color: '#FFFFFF',
        textStyle: 'clean',
        x: 186,
        y: 162,
        width: 360,
        height: 128,
      });

      return {
        nodes: [grid, title],
        selectedId: grid.id,
        selectedRegionId: null,
        timeline: createDefaultTimeline({ duration: 8, isPlaying: true }),
      };
    },
  },
  {
    id: 'blender-3d-stage',
    name: '3D & Blender Stage',
    description: 'Interactive WebGL 3D sculpture ready for Blender .glb/.obj imports.',
    build() {
      const frame = createFrameNode({
        id: 'frame-3d',
        name: '3D Stage',
        presetId: null,
        fillType: 'solid',
        backgroundColor: '#09090B',
        x: -290,
        y: -290,
        width: 580,
        height: 580,
        cornerRadius: 20,
      });

      const mesh = createMesh3DNode({
        id: 'mesh-hero',
        name: 'Torus Knot',
        parentId: frame.id,
        geometry: 'torusKnot',
        meshName: 'Torus Knot',
        material: 'iridescent',
        baseColor: '#4F46E5',
        accentColor: '#F472B6',
        autoSpin: true,
        scale: 1.05,
        x: 40,
        y: 40,
        width: 500,
        height: 500,
        effects: {
          items: {
            bloom: { enabled: true, params: { intensity: 0.45, threshold: 0.55, radius: 5 } },
          },
        },
      });

      return {
        nodes: [frame, mesh],
        selectedId: mesh.id,
        selectedRegionId: null,
        timeline: createDefaultTimeline({
          duration: 8,
          isPlaying: true,
          tracks: {
            [mesh.id]: {
              rotY: [
                { id: 'kf-3d-1', time: 0, value: 0, easing: 'linear' },
                { id: 'kf-3d-2', time: 8, value: 360, easing: 'linear' },
              ],
            },
          },
        }),
      };
    },
  },
  {
    id: 'interactive-mesh',
    name: 'Interactive Mesh',
    description: 'Paper.design-inspired mesh gradient with draggable color control pins.',
    build() {
      const mesh = createGridMeshNode({
        id: 'grid-mesh',
        name: 'Mesh Gradient',
        mode: 'interactiveMesh',
        x: -320,
        y: -240,
        width: 640,
        height: 480,
        cornerRadius: 20,
        backgroundColor: '#0F172A',
        meshSmoothness: 0.88,
        meshDrift: true,
        meshPoints: [
          { id: 'pt-1', x: 0.22, y: 0.24, color: '#38BDF8', radius: 0.72 },
          { id: 'pt-2', x: 0.78, y: 0.26, color: '#A855F7', radius: 0.7 },
          { id: 'pt-3', x: 0.28, y: 0.78, color: '#F472B6', radius: 0.68 },
          { id: 'pt-4', x: 0.76, y: 0.76, color: '#FBBF24', radius: 0.66 },
        ],
        effects: {
          items: {
            grain: { enabled: true, params: { intensity: 0.08, size: 1.3, monochrome: true, animated: true } },
          },
        },
      });
      return {
        nodes: [mesh],
        selectedId: mesh.id,
        selectedRegionId: null,
        timeline: createDefaultTimeline({ duration: 8, isPlaying: true }),
      };
    },
  },
  {
    id: 'thermal-morphosis',
    name: 'Thermal Morphosis',
    description: 'Butterfly artwork with Thermal Infrared shader & glowing typography.',
    build() {
      const frame = createFrameNode({
        id: 'frame-morph',
        name: 'Poster Frame',
        presetId: null,
        fillType: 'solid',
        backgroundColor: '#050608',
        x: -320,
        y: -240,
        width: 640,
        height: 480,
        cornerRadius: 16,
      });

      const butterfly = createImageNode({
        id: 'img-butterfly',
        name: 'Butterfly',
        parentId: frame.id,
        src: getButterflyArt(),
        x: 0,
        y: 0,
        width: 640,
        height: 480,
        cornerRadius: 0,
        effects: {
          items: {
            thermal: {
              enabled: true,
              params: { palette: 'morphosis', intensity: 0.92, shift: 0.08, contrast: 1.28, glow: 0.48 },
            },
            grain: {
              enabled: true,
              params: { intensity: 0.14, size: 1.3, monochrome: true, animated: true },
            },
            halftone: {
              enabled: true,
              params: { dotSize: 6, angle: 24, shape: 'circle', contrast: 1.1, darkBg: true, mix: 0.2 },
            },
          },
        },
      });

      const title = createTextNode({
        id: 'text-morph',
        name: 'Morphosis Title',
        parentId: frame.id,
        content: 'Morphosis',
        fontFamily: 'Space Grotesk',
        fontSize: 60,
        fontWeight: 700,
        color: '#FFFFFF',
        textStyle: 'auraGlow',
        glowColor: '#38BDF8',
        glowRadius: 22,
        x: 110,
        y: 192,
        width: 420,
        height: 92,
      });

      const timeline = createDefaultTimeline({
        duration: 8,
        isPlaying: true,
        tracks: {
          [butterfly.id]: {
            'effect.thermal.shift': [
              { id: 'kf-m1', time: 0, value: 0, easing: 'easeInOut' },
              { id: 'kf-m2', time: 4, value: 0.42, easing: 'easeInOut' },
              { id: 'kf-m3', time: 8, value: 0, easing: 'easeInOut' },
            ],
          },
        },
      });

      return { nodes: [frame, butterfly, title], selectedId: butterfly.id, selectedRegionId: null, timeline };
    },
  },
  {
    id: 'ascii-cutout',
    name: 'ASCII Cutout',
    description: 'Background-removed subject silhouette rendered in electric violet ASCII.',
    build() {
      const frame = createFrameNode({
        id: 'frame-ascii',
        name: 'Editorial Poster',
        presetId: null,
        fillType: 'shader',
        colors: ['#D6C7B2', '#B7A287', '#E6DCCD', '#A38B6E', '#C9B79E'],
        gradient: { type: 'aura', scale: 1.2, warp: 1.5, angle: 20, contrast: 1.0, brightness: 0.04, seed: 8.2 },
        x: -260,
        y: -310,
        width: 520,
        height: 620,
        cornerRadius: 14,
        effects: {
          items: {
            grain: { enabled: true, params: { intensity: 0.16, size: 1.5, monochrome: true, animated: false } },
          },
        },
      });

      const leopard = createImageNode({
        id: 'img-leopard',
        name: 'Leopard Cutout',
        parentId: frame.id,
        src: getLeopardArt(),
        x: 30,
        y: 30,
        width: 460,
        height: 550,
        cornerRadius: 0,
        cutout: {
          enabled: true,
          mode: 'light',
          keyColor: '#FFFFFF',
          threshold: 0.18,
          softness: 0.08,
          invert: false,
          targetScope: 'subject',
        },
        effects: {
          items: {
            ascii: {
              enabled: true,
              params: {
                cellSize: 10,
                contrast: 1.4,
                colorMode: 'tint',
                bgOpacity: 0.92,
                tintColor: '#FFFFFF',
                bgColor: '#6D28D9',
              },
            },
          },
        },
      });

      const headline = createTextNode({
        id: 'text-above',
        name: 'Serif Headline',
        parentId: frame.id,
        content: 'Above it all',
        fontFamily: 'Instrument Serif',
        fontSize: 82,
        fontWeight: 400,
        letterSpacing: -1,
        color: '#FFFFFF',
        textStyle: 'clean',
        x: 20,
        y: 492,
        width: 480,
        height: 110,
      });

      return {
        nodes: [frame, leopard, headline],
        selectedId: leopard.id,
        selectedRegionId: null,
        timeline: createDefaultTimeline({ duration: 8, isPlaying: false }),
      };
    },
  },
  {
    id: 'depth-sculpture',
    name: 'Depth Sculpture',
    description: 'Auto depth map estimation + 3D parallax & depth-sliced shader masking.',
    build() {
      const frame = createFrameNode({
        id: 'frame-depth',
        name: 'Depth Frame',
        presetId: null,
        fillType: 'solid',
        backgroundColor: '#0F172A',
        x: -290,
        y: -290,
        width: 580,
        height: 580,
        cornerRadius: 18,
      });

      const bust = createImageNode({
        id: 'img-bust',
        name: 'Sculpture Bust',
        parentId: frame.id,
        src: getSculptureBustArt(),
        x: 0,
        y: 0,
        width: 580,
        height: 580,
        cornerRadius: 0,
        depthMap: {
          enabled: true,
          source: 'auto',
          customSrc: null,
          previewMode: 'inferno',
          parallaxStrength: 0.045,
          focusDepth: 0.55,
          blurAmount: 0.25,
          filterByDepth: false,
          depthMin: 0.2,
          depthMax: 0.95,
        },
        effects: {
          items: {
            depthParallax: {
              enabled: true,
              params: { strength: 0.045, focus: 0.55, dofBlur: 0.28, visualize: 'inferno' },
            },
          },
        },
      });

      const timeline = createDefaultTimeline({
        duration: 8,
        isPlaying: true,
        tracks: {
          [bust.id]: {
            'depthMap.focusDepth': [
              { id: 'kf-d1', time: 0, value: 0.25, easing: 'easeInOut' },
              { id: 'kf-d2', time: 4, value: 0.8, easing: 'easeInOut' },
              { id: 'kf-d3', time: 8, value: 0.25, easing: 'easeInOut' },
            ],
          },
        },
      });

      return { nodes: [frame, bust], selectedId: bust.id, selectedRegionId: null, timeline };
    },
  },
];
