import { createFrameNode } from './sceneModel';

/**
 * Figma & Paper.design-inspired empty frame dimension presets.
 * All frames spawn as clean solid rectangles with zero unsolicited gradients.
 */
export const FRAME_PRESET_GROUPS = [
  {
    id: 'paper',
    label: 'Paper & Canvas',
    presets: [
      { id: 'paper-default', name: 'Paper Frame', width: 640, height: 380 },
      { id: 'square-600', name: 'Square 1:1', width: 600, height: 600 },
      { id: 'square-1080', name: 'HD Square', width: 1080, height: 1080 },
    ],
  },
  {
    id: 'social',
    label: 'Social',
    presets: [
      { id: 'portrait-4-5', name: 'Portrait 4:5', width: 540, height: 675 },
      { id: 'story-9-16', name: 'Story / Reel', width: 405, height: 720 },
      { id: 'og-card', name: 'OG Card', width: 640, height: 336 },
    ],
  },
  {
    id: 'devices',
    label: 'Devices',
    presets: [
      { id: 'iphone-16-pro', name: 'iPhone 16 Pro', width: 393, height: 852 },
      { id: 'macbook-pro', name: 'MacBook Pro', width: 960, height: 600 },
      { id: 'desktop-16-9', name: 'Desktop 16:9', width: 960, height: 540 },
    ],
  },
  {
    id: 'print',
    label: 'Print & Slides',
    presets: [
      { id: 'slide-16-9', name: 'Slide 16:9', width: 800, height: 450 },
      { id: 'slide-4-3', name: 'Slide 4:3', width: 720, height: 540 },
      { id: 'a4-poster', name: 'A4 Poster', width: 595, height: 842 },
    ],
  },
];

export function createEmptyFrame(width = 640, height = 380, name = 'Frame', backgroundColor = '#FFFFFF') {
  const safeW = Math.max(40, Math.round(Number(width) || 640));
  const safeH = Math.max(40, Math.round(Number(height) || 380));
  return createFrameNode({
    name,
    presetId: null,
    fillType: 'solid',
    backgroundColor,
    cornerRadius: 0,
    x: Math.round(-safeW / 2),
    y: Math.round(-safeH / 2),
    width: safeW,
    height: safeH,
  });
}
