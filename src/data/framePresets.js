import { createFrameNode } from './sceneModel';

/**
 * Figma-faithful empty frame dimension preset categories.
 * All frames spawn as clean solid rectangles with zero unsolicited gradients.
 */
export const FRAME_PRESET_GROUPS = [
  {
    id: 'phone',
    label: 'Phone',
    defaultOpen: false,
    presets: [
      { id: 'iphone-16-pro', name: 'iPhone 16 Pro', width: 393, height: 852 },
      { id: 'iphone-16-pro-max', name: 'iPhone 16 Pro Max', width: 440, height: 956 },
      { id: 'android-compact', name: 'Android Compact', width: 412, height: 917 },
    ],
  },
  {
    id: 'tablet',
    label: 'Tablet',
    defaultOpen: false,
    presets: [
      { id: 'ipad-mini', name: 'iPad mini', width: 744, height: 1133 },
      { id: 'ipad-pro-11', name: 'iPad Pro 11"', width: 834, height: 1194 },
      { id: 'ipad-pro-13', name: 'iPad Pro 13"', width: 1024, height: 1366 },
    ],
  },
  {
    id: 'desktop',
    label: 'Desktop',
    defaultOpen: true,
    presets: [
      { id: 'macbook-air', name: 'MacBook Air', width: 1280, height: 832 },
      { id: 'macbook-pro-14', name: 'MacBook Pro 14"', width: 1512, height: 982 },
      { id: 'macbook-pro-16', name: 'MacBook Pro 16"', width: 1728, height: 1117 },
      { id: 'desktop', name: 'Desktop', width: 1440, height: 1024 },
      { id: 'wireframes', name: 'Wireframes', width: 1440, height: 1024 },
      { id: 'tv', name: 'TV', width: 1280, height: 720 },
    ],
  },
  {
    id: 'presentation',
    label: 'Presentation',
    defaultOpen: false,
    presets: [
      { id: 'slide-16-9', name: 'Slide 16:9', width: 1920, height: 1080 },
      { id: 'slide-4-3', name: 'Slide 4:3', width: 1024, height: 768 },
    ],
  },
  {
    id: 'watch',
    label: 'Watch',
    defaultOpen: false,
    presets: [
      { id: 'apple-watch-45', name: 'Apple Watch 45mm', width: 198, height: 242 },
    ],
  },
  {
    id: 'paper',
    label: 'Paper',
    defaultOpen: false,
    presets: [
      { id: 'paper-card', name: 'Paper Card', width: 640, height: 380 },
      { id: 'a4', name: 'A4', width: 595, height: 842 },
      { id: 'a5', name: 'A5', width: 420, height: 595 },
      { id: 'letter', name: 'Letter', width: 612, height: 792 },
    ],
  },
  {
    id: 'social',
    label: 'Social media',
    defaultOpen: false,
    presets: [
      { id: 'square-1-1', name: 'Square 1:1', width: 1080, height: 1080 },
      { id: 'portrait-4-5', name: 'Portrait 4:5', width: 1080, height: 1350 },
      { id: 'story-9-16', name: 'Story / Reel 9:16', width: 1080, height: 1920 },
      { id: 'og-card', name: 'OG Card', width: 1200, height: 630 },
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
