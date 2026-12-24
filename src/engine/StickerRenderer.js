/**
 * Die-cut Sticker & Editorial Badge Engine (Canvas2D retina renderer).
 * Renders crisp transparent sticker bitmaps that feed directly into our WebGL shader pipeline.
 */

export const STICKER_ARCHETYPES = [
  { id: 'puff', label: 'Puff' },
  { id: 'starburst', label: 'Starburst' },
  { id: 'pill', label: 'Pill' },
  { id: 'ticket', label: 'Ticket' },
  { id: 'tearoff', label: 'Tear-off' },
  { id: 'stamp', label: 'Stamp' },
  { id: 'keycap', label: 'Keycap' },
];

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function renderStickerToCanvas(node, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(2, Math.floor(width));
  canvas.height = Math.max(2, Math.floor(height));
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const w = canvas.width;
  const h = canvas.height;
  const minDim = Math.min(w, h);
  const arch = node.archetype || 'puff';
  const primary = node.primaryText ?? 'Allo.';
  const secondary = node.secondaryText ?? '';
  const fill = node.fillColor || '#FF78B9';
  const ink = node.inkColor || '#18181B';
  const border = node.borderColor || '#FFFFFF';
  const extrude = node.extrudeColor || '#581228';
  const borderW = (node.borderWidth ?? 10) * (minDim / 260);
  const extrudeD = (node.extrudeDepth ?? 14) * (minDim / 260);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (arch === 'puff') {
    const fontSize = Math.round(minDim * 0.42);
    ctx.font = `800 ${fontSize}px "Syne", "Space Grotesk", sans-serif`;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Deep 3D extruded shadow
    for (let i = Math.max(1, Math.round(extrudeD)); i >= 1; i--) {
      ctx.strokeStyle = extrude;
      ctx.lineWidth = borderW * 2.2;
      ctx.strokeText(primary, w / 2 + i * 0.6, h / 2 + i * 0.72);
    }
    // Outer die-cut contour
    ctx.strokeStyle = border;
    ctx.lineWidth = borderW * 1.9;
    ctx.strokeText(primary, w / 2, h / 2);

    // Main puff fill
    ctx.fillStyle = fill;
    ctx.fillText(primary, w / 2, h / 2);
    ctx.restore();
    return canvas;
  }

  if (arch === 'starburst') {
    const cx = w / 2;
    const cy = h / 2;
    const spikes = 18;
    const outerR = minDim * 0.44;
    const innerR = outerR * 0.84;

    const traceStar = () => {
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (i * Math.PI) / spikes - Math.PI / 2;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    };

    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = minDim * 0.06;
    ctx.shadowOffsetY = minDim * 0.02;
    traceStar();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = Math.max(3, borderW * 0.55);
    ctx.strokeStyle = border;
    ctx.stroke();

    ctx.fillStyle = ink;
    if (secondary) {
      ctx.font = `700 ${Math.round(minDim * 0.09)}px "Space Grotesk", sans-serif`;
      ctx.fillText(secondary.toUpperCase(), cx, cy - minDim * 0.14);
    }
    ctx.font = `800 ${Math.round(minDim * 0.18)}px "Space Grotesk", sans-serif`;
    ctx.fillText(primary, cx, cy + (secondary ? minDim * 0.05 : 0));
    ctx.restore();
    return canvas;
  }

  if (arch === 'pill') {
    const pad = Math.max(10, borderW * 0.9);
    const pw = w - pad * 2;
    const ph = h - pad * 2;
    ctx.shadowColor = 'rgba(0,0,0,0.24)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    roundRect(ctx, pad, pad, pw, ph, ph / 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = Math.max(3, borderW * 0.5);
    ctx.strokeStyle = border;
    ctx.stroke();

    ctx.fillStyle = ink;
    ctx.font = `700 ${Math.round(Math.min(ph * 0.44, pw * 0.24))}px "Space Grotesk", sans-serif`;
    ctx.fillText(primary, w / 2, h / 2);
    ctx.restore();
    return canvas;
  }

  if (arch === 'ticket') {
    const pad = Math.max(10, borderW * 0.7);
    const tw = w - pad * 2;
    const th = h - pad * 2;
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 5;
    roundRect(ctx, pad, pad, tw, th, minDim * 0.08);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = Math.max(2, borderW * 0.35);
    ctx.strokeStyle = border;
    ctx.stroke();

    // Inner dashed specimen divider
    ctx.strokeStyle = ink;
    ctx.globalAlpha = 0.22;
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pad + 16, pad + th * 0.34);
    ctx.lineTo(pad + tw - 16, pad + th * 0.34);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.font = `700 ${Math.round(th * 0.13)}px "JetBrains Mono", monospace`;
    ctx.fillText((secondary || 'SPECIMEN').toUpperCase(), pad + tw * 0.08, pad + th * 0.19);
    ctx.textAlign = 'center';
    ctx.font = `800 ${Math.round(Math.min(th * 0.34, tw * 0.18))}px "Space Grotesk", sans-serif`;
    ctx.fillText(primary, w / 2, pad + th * 0.67);
    ctx.restore();
    return canvas;
  }

  if (arch === 'tearoff') {
    const pad = Math.max(10, minDim * 0.05);
    const fw = w - pad * 2;
    const fh = h - pad * 2;
    const bodyH = fh * 0.68;

    ctx.shadowColor = 'rgba(0,0,0,0.25)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    roundRect(ctx, pad, pad, fw, bodyH, 8);
    ctx.fillStyle = fill;
    ctx.fill();

    // 4 tear-off tabs
    const tabs = 4;
    const gap = fw * 0.03;
    const tabW = (fw - gap * (tabs - 1)) / tabs;
    const tabH = fh - bodyH - 4;
    for (let i = 0; i < tabs; i++) {
      roundRect(ctx, pad + i * (tabW + gap), pad + bodyH + 4, tabW, tabH, 4);
      ctx.fill();
    }
    ctx.shadowColor = 'transparent';

    ctx.fillStyle = ink;
    if (secondary) {
      ctx.font = `600 ${Math.round(fw * 0.11)}px "Space Grotesk", sans-serif`;
      ctx.fillText(secondary, w / 2, pad + bodyH * 0.22);
    }
    ctx.font = `800 ${Math.round(fw * 0.21)}px "Syne", sans-serif`;
    ctx.fillText(primary, w / 2, pad + bodyH * 0.46);
    ctx.fillText(primary, w / 2, pad + bodyH * 0.68);
    ctx.fillText(primary, w / 2, pad + bodyH * 0.88);
    ctx.restore();
    return canvas;
  }

  if (arch === 'stamp') {
    const cx = w / 2;
    const cy = h / 2;
    const r = minDim * 0.44;
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = Math.max(3, borderW * 0.4);
    ctx.strokeStyle = border;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.66, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(2, minDim * 0.015);
    ctx.strokeStyle = ink;
    ctx.stroke();

    // Circular ring text
    const ring = (secondary || 'OPEN SOURCE • STUDIO • ').toUpperCase();
    ctx.fillStyle = ink;
    ctx.font = `700 ${Math.round(r * 0.14)}px "JetBrains Mono", monospace`;
    const step = (Math.PI * 2) / ring.length;
    for (let i = 0; i < ring.length; i++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(i * step - Math.PI / 2);
      ctx.fillText(ring[i], 0, -r * 0.82);
      ctx.restore();
    }

    ctx.font = `800 ${Math.round(r * 0.48)}px "Space Grotesk", sans-serif`;
    ctx.fillText(primary, cx, cy);
    ctx.restore();
    return canvas;
  }

  // keycap (3D beveled mechanical keycap)
  const pad = Math.max(10, minDim * 0.07);
  const kw = w - pad * 2;
  const kh = h - pad * 2;
  const r = minDim * 0.18;
  roundRect(ctx, pad, pad + extrudeD * 0.6, kw, kh - extrudeD * 0.4, r);
  ctx.fillStyle = extrude;
  ctx.fill();

  roundRect(ctx, pad, pad, kw, kh - extrudeD * 0.6, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = Math.max(2, borderW * 0.25);
  ctx.strokeStyle = border;
  ctx.stroke();

  ctx.fillStyle = ink;
  ctx.font = `700 ${Math.round(Math.min(kh * 0.42, kw * 0.36))}px "Space Grotesk", sans-serif`;
  ctx.fillText(primary, w / 2, pad + (kh - extrudeD * 0.6) / 2);
  ctx.restore();
  return canvas;
}
