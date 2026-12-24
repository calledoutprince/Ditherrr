/**
 * Modular Swiss Grid (Omega style) & Interactive Mesh Gradient Engine.
 */

function seededRand(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function drawGlyphSymbol(ctx, x, y, size, symbolIdx, ink, symbolSet) {
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  const cx = x + size / 2;
  const cy = y + size / 2;
  const r = size * 0.28;

  if (symbolSet === 'dots') {
    const count = (symbolIdx % 3) + 1;
    for (let i = 0; i < count; i++) {
      ctx.beginPath();
      ctx.arc(cx + (i - (count - 1) / 2) * r * 1.15, cy, r * 0.48, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (symbolSet === 'bauhaus') {
    const t = symbolIdx % 4;
    if (t === 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    } else if (t === 1) {
      ctx.beginPath();
      ctx.arc(x + size, y + size, size * 0.65, Math.PI, Math.PI * 1.5);
      ctx.lineTo(x + size, y + size);
      ctx.closePath();
      ctx.fill();
    } else if (t === 2) {
      ctx.beginPath();
      ctx.moveTo(x + size * 0.2, y + size * 0.8);
      ctx.lineTo(x + size * 0.5, y + size * 0.2);
      ctx.lineTo(x + size * 0.8, y + size * 0.8);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(cx - r * 0.8, cy - r * 0.8, r * 1.6, r * 1.6);
    }
    return;
  }

  if (symbolSet === 'truchet') {
    ctx.lineWidth = Math.max(2, size * 0.16);
    ctx.lineCap = 'round';
    if (symbolIdx % 2 === 0) {
      ctx.beginPath();
      ctx.arc(x, y, size * 0.5, 0, Math.PI * 0.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + size, y + size, size * 0.5, Math.PI, Math.PI * 1.5);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(x + size, y, size * 0.5, Math.PI * 0.5, Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y + size, size * 0.5, Math.PI * 1.5, Math.PI * 2);
      ctx.stroke();
    }
    return;
  }

  // 'omega' (default — inspired by the bold geometric poster grid reference)
  const variant = symbolIdx % 4;
  if (variant === 0) {
    // 3-dot cluster
    const dr = size * 0.115;
    ctx.beginPath();
    ctx.arc(cx, cy - dr * 1.35, dr, 0, Math.PI * 2);
    ctx.arc(cx - dr * 1.3, cy + dr * 0.9, dr, 0, Math.PI * 2);
    ctx.arc(cx + dr * 1.3, cy + dr * 0.9, dr, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 1) {
    // Solid circle
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 2) {
    // Diagonal S-dots
    const dr = size * 0.12;
    ctx.beginPath();
    ctx.arc(cx - dr * 1.0, cy - dr * 1.0, dr, 0, Math.PI * 2);
    ctx.arc(cx + dr * 1.0, cy + dr * 1.0, dr, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = dr * 1.05;
    ctx.beginPath();
    ctx.moveTo(cx - dr, cy - dr);
    ctx.lineTo(cx + dr, cy + dr);
    ctx.stroke();
  } else {
    // Half moon / quarter arc
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.25, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.closePath();
    ctx.fill();
  }
}

export function renderGridMeshToCanvas(node, width, height, timeSeconds = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(2, Math.floor(width));
  canvas.height = Math.max(2, Math.floor(height));
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  if (node.mode === 'interactiveMesh') {
    const pts = node.meshPoints || [
      { id: 'p1', x: 0.18, y: 0.22, color: '#3B82F6', radius: 0.65 },
      { id: 'p2', x: 0.82, y: 0.28, color: '#EC4899', radius: 0.65 },
      { id: 'p3', x: 0.24, y: 0.82, color: '#10B981', radius: 0.65 },
      { id: 'p4', x: 0.78, y: 0.78, color: '#F59E0B', radius: 0.65 },
    ];
    ctx.fillStyle = node.backgroundColor || pts[0]?.color || '#0F172A';
    ctx.fillRect(0, 0, w, h);

    const maxDim = Math.max(w, h);
    for (const pt of pts) {
      const px = pt.x * w + Math.sin(timeSeconds * 0.55 + pt.y * 5) * (node.meshDrift ? 18 : 0);
      const py = pt.y * h + Math.cos(timeSeconds * 0.45 + pt.x * 5) * (node.meshDrift ? 18 : 0);
      const rad = Math.max(60, (pt.radius || 0.68) * maxDim * (node.meshSmoothness || 0.85));
      const grad = ctx.createRadialGradient(px, py, 0, px, py, rad);
      grad.addColorStop(0, pt.color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
    return canvas;
  }

  // Modular Swiss Symbol Grid ('modularGrid')
  const cols = Math.max(4, Math.min(36, Math.round(node.columns || 16)));
  const rows = Math.max(4, Math.min(28, Math.round(node.rows || 10)));
  const cellW = w / cols;
  const cellH = h / rows;
  const palette = node.colors && node.colors.length >= 3
    ? node.colors
    : ['#1F7A3E', '#FF6B1A', '#1E70EB', '#A855F7', '#F43F5E'];
  const seed = node.seed ?? 3.2;
  const flow = node.flow || 'organic';
  const symbolSet = node.symbolSet || 'omega';
  const t = (node.animate ? timeSeconds : 0) * 0.65;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const nx = c / cols;
      const ny = r / rows;
      let field = 0;
      if (flow === 'diagonal') {
        field = Math.sin((nx + ny) * 6.5 + seed + t) * 0.5 + 0.5;
      } else if (flow === 'radial') {
        const d = Math.hypot(nx - 0.5, ny - 0.5);
        field = Math.sin(d * 10 - t + seed) * 0.5 + 0.5;
      } else {
        field =
          Math.sin(nx * 5.2 + seed + t * 0.7) * 0.32 +
          Math.cos(ny * 4.7 - seed * 0.8 + t * 0.5) * 0.32 +
          seededRand(r * 31 + c * 17 + seed) * 0.36;
      }
      const idx = Math.floor(Math.max(0, Math.min(0.999, field)) * palette.length);
      const cellColor = palette[idx];
      ctx.fillStyle = cellColor;
      ctx.fillRect(Math.floor(c * cellW), Math.floor(r * cellH), Math.ceil(cellW), Math.ceil(cellH));

      const symSeed = Math.floor(seededRand(r * 13 + c * 29 + seed * 3) * 16);
      drawGlyphSymbol(ctx, c * cellW, r * cellH, Math.min(cellW, cellH), symSeed, '#0A0A0D', symbolSet);
    }
  }

  // Optional center cutout hero window (like the Omega editorial screenshot)
  if (node.centerCutout) {
    const cw = w * 0.56;
    const ch = h * 0.44;
    const cx = (w - cw) / 2;
    const cy = (h - ch) / 2;
    ctx.fillStyle = node.cutoutColor || '#050507';
    ctx.fillRect(cx, cy, cw, ch);
  }

  return canvas;
}
