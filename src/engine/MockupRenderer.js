/**
 * MockupRenderer.js
 * Clean architectural device & editorial mockup frames with normalized screenRect
 * so child images, videos, shaders, and text clip cleanly inside the viewport.
 */

export const MOCKUP_TEMPLATES = [
  {
    id: 'monitor',
    label: 'Studio Display',
    defaultWidth: 680,
    defaultHeight: 480,
    screenRect: { x: 0.08, y: 0.08, w: 0.84, h: 0.68, radius: 4 },
  },
  {
    id: 'iphone',
    label: 'iPhone 16 Pro',
    defaultWidth: 320,
    defaultHeight: 620,
    screenRect: { x: 0.075, y: 0.04, w: 0.85, h: 0.92, radius: 34 },
  },
  {
    id: 'macbook',
    label: 'MacBook Pro',
    defaultWidth: 720,
    defaultHeight: 460,
    screenRect: { x: 0.11, y: 0.09, w: 0.78, h: 0.69, radius: 6 },
  },
  {
    id: 'poster',
    label: 'Gallery Poster',
    defaultWidth: 460,
    defaultHeight: 600,
    screenRect: { x: 0.1, y: 0.08, w: 0.8, h: 0.84, radius: 0 },
  },
];

export function getMockupTemplate(deviceId = 'monitor') {
  return MOCKUP_TEMPLATES.find((t) => t.id === deviceId) || MOCKUP_TEMPLATES[0];
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function renderMockupFrameCanvas(node, width = 680, height = 480) {
  const w = Math.max(40, Math.round(width));
  const h = Math.max(40, Math.round(height));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const tpl = getMockupTemplate(node?.device);
  const sr = tpl.screenRect;
  const sx = sr.x * w;
  const sy = sr.y * h;
  const sw = sr.w * w;
  const sh = sr.h * h;
  const bezelColor = node?.bezelColor || '#1C1C21';
  const screenColor = node?.screenColor || '#111114';

  if (tpl.id === 'monitor') {
    // Stand neck + foot
    ctx.fillStyle = '#B8BAC2';
    const neckW = w * 0.16;
    const neckH = h * 0.13;
    ctx.fillRect((w - neckW) / 2, sy + sh + h * 0.03, neckW, neckH);
    roundRectPath(ctx, (w - w * 0.28) / 2, sy + sh + h * 0.14, w * 0.28, h * 0.028, 6);
    ctx.fillStyle = '#9DA0A8';
    ctx.fill();

    // Aluminum body + bezel
    if (node?.ambientShadow !== false) {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.35)';
      ctx.shadowBlur = Math.max(12, w * 0.035);
      ctx.shadowOffsetY = h * 0.025;
      roundRectPath(ctx, w * 0.05, h * 0.05, w * 0.9, h * 0.75, 16);
      ctx.fillStyle = bezelColor;
      ctx.fill();
      ctx.restore();
    } else {
      roundRectPath(ctx, w * 0.05, h * 0.05, w * 0.9, h * 0.75, 16);
      ctx.fillStyle = bezelColor;
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Screen area
    roundRectPath(ctx, sx, sy, sw, sh, sr.radius);
    ctx.fillStyle = screenColor;
    ctx.fill();

    // Subtle webcam dot
    ctx.fillStyle = '#2F3138';
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.065, 3, 0, Math.PI * 2);
    ctx.fill();
    return canvas;
  }

  if (tpl.id === 'iphone') {
    if (node?.ambientShadow !== false) {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.4)';
      ctx.shadowBlur = 26;
      ctx.shadowOffsetY = 14;
      roundRectPath(ctx, w * 0.03, h * 0.02, w * 0.94, h * 0.96, 44);
      ctx.fillStyle = bezelColor;
      ctx.fill();
      ctx.restore();
    } else {
      roundRectPath(ctx, w * 0.03, h * 0.02, w * 0.94, h * 0.96, 44);
      ctx.fillStyle = bezelColor;
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    roundRectPath(ctx, sx, sy, sw, sh, sr.radius);
    ctx.fillStyle = screenColor;
    ctx.fill();

    // Dynamic Island
    const diW = w * 0.28;
    const diH = h * 0.034;
    roundRectPath(ctx, (w - diW) / 2, sy + h * 0.018, diW, diH, diH / 2);
    ctx.fillStyle = '#070709';
    ctx.fill();
    return canvas;
  }

  if (tpl.id === 'macbook') {
    // Lid
    roundRectPath(ctx, w * 0.09, h * 0.06, w * 0.82, h * 0.75, 16);
    ctx.fillStyle = bezelColor;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.stroke();

    roundRectPath(ctx, sx, sy, sw, sh, sr.radius);
    ctx.fillStyle = screenColor;
    ctx.fill();

    // Notch
    roundRectPath(ctx, w * 0.44, sy, w * 0.12, h * 0.024, 4);
    ctx.fillStyle = '#09090B';
    ctx.fill();

    // Base chassis
    roundRectPath(ctx, w * 0.02, h * 0.81, w * 0.96, h * 0.055, 8);
    ctx.fillStyle = '#9EA2AB';
    ctx.fill();
    roundRectPath(ctx, w * 0.42, h * 0.81, w * 0.16, h * 0.018, 4);
    ctx.fillStyle = '#757982';
    ctx.fill();
    return canvas;
  }

  // Gallery Poster
  if (node?.ambientShadow !== false) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = '#F7F7F5';
    ctx.fillRect(w * 0.02, h * 0.02, w * 0.96, h * 0.96);
    ctx.restore();
  } else {
    ctx.fillStyle = '#F7F7F5';
    ctx.fillRect(w * 0.02, h * 0.02, w * 0.96, h * 0.96);
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(w * 0.02, h * 0.02, w * 0.96, h * 0.96);

  ctx.fillStyle = screenColor;
  ctx.fillRect(sx, sy, sw, sh);
  return canvas;
}
