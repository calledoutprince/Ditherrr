/**
 * PaintEngine.js
 * Deterministic 2D canvas renderer for Ditherrr's Weave-inspired brush & texture tools:
 * - ink: Smooth crisp pressure-feel calligraphy stroke
 * - spray: Seeded aerosol particle scatter with soft falloff
 * - liquidFlow: Layered fluid ribbon with organic displacement wave
 * - chalk: Textured dry-media stippled stroke
 */

export const BRUSH_TYPES = [
  { id: 'ink', label: 'Ink Brush', desc: 'Smooth variable-width stroke' },
  { id: 'spray', label: 'Spray Texture', desc: 'Seeded aerosol grain & scatter' },
  { id: 'liquidFlow', label: 'Liquid Flow', desc: 'Fluid ribbon with wave drift' },
  { id: 'chalk', label: 'Dry Chalk', desc: 'Paper-tooth stipple texture' },
];

function seededRandom(seed) {
  let s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return () => {
    s = Math.sin(s * 91.3458 + 47.153) * 28461.4219;
    return s - Math.floor(s);
  };
}

function drawInkStroke(ctx, pts, size, color, opacity, width, height) {
  if (pts.length === 0) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.globalAlpha = opacity;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1, size);

  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(pts[0].x * width, pts[0].y * height, Math.max(0.5, size / 2), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(pts[0].x * width, pts[0].y * height);
  for (let i = 1; i < pts.length - 1; i++) {
    const xc = ((pts[i].x + pts[i + 1].x) * 0.5) * width;
    const yc = ((pts[i].y + pts[i + 1].y) * 0.5) * height;
    ctx.quadraticCurveTo(pts[i].x * width, pts[i].y * height, xc, yc);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last.x * width, last.y * height);
  ctx.stroke();
  ctx.restore();
}

function drawSprayStroke(ctx, pts, size, color, opacity, scatter, seed, width, height) {
  const rand = seededRandom(seed || 1.37);
  const radius = Math.max(4, size * (0.8 + scatter * 1.4));
  const density = Math.max(10, Math.min(48, Math.round(size * 1.2 + scatter * 18)));

  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < pts.length; i++) {
    const cx = pts[i].x * width;
    const cy = pts[i].y * height;
    for (let d = 0; d < density; d++) {
      const angle = rand() * Math.PI * 2;
      const dist = Math.pow(rand(), 0.65) * radius;
      const px = cx + Math.cos(angle) * dist;
      const py = cy + Math.sin(angle) * dist;
      const dotR = 0.6 + rand() * Math.max(1.2, size * 0.08);
      ctx.globalAlpha = opacity * (0.18 + (1 - dist / radius) * 0.65);
      ctx.beginPath();
      ctx.arc(px, py, dotR, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawLiquidFlowStroke(ctx, pts, size, color, opacity, scatter, seed, timeSeconds, width, height) {
  if (pts.length < 2) {
    drawInkStroke(ctx, pts, size * 1.4, color, opacity * 0.75, width, height);
    return;
  }
  const ribbons = 3;
  const phase = (timeSeconds || 0) * 1.6 + (seed || 0);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;

  for (let r = 0; r < ribbons; r++) {
    const offset = (r - 1) * Math.max(2, size * (0.28 + scatter * 0.2));
    ctx.globalAlpha = opacity * (r === 1 ? 0.85 : 0.42);
    ctx.lineWidth = Math.max(2, size * (r === 1 ? 1.15 : 0.68));
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const wave = Math.sin(i * 0.45 + phase + r * 1.2) * (size * 0.35 + scatter * 8);
      const px = pts[i].x * width + offset + wave * 0.35;
      const py = pts[i].y * height + offset * 0.6 + Math.cos(i * 0.35 + phase) * (size * 0.22);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawChalkStroke(ctx, pts, size, color, opacity, scatter, seed, width, height) {
  const rand = seededRandom((seed || 2.1) + 9.4);
  const spread = Math.max(3, size * (0.55 + scatter * 0.5));
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < pts.length; i++) {
    const cx = pts[i].x * width;
    const cy = pts[i].y * height;
    const count = Math.max(8, Math.round(size * 0.9));
    for (let d = 0; d < count; d++) {
      const ox = (rand() - 0.5) * spread * 2;
      const oy = (rand() - 0.5) * spread * 1.1;
      const rw = 1.1 + rand() * 2.4;
      const rh = 0.8 + rand() * 1.9;
      ctx.globalAlpha = opacity * (0.2 + rand() * 0.55);
      ctx.fillRect(cx + ox, cy + oy, rw, rh);
    }
  }
  ctx.restore();
}

/**
 * Renders a PaintNode's strokes into an offscreen 2D canvas.
 */
export function renderPaintStrokesToCanvas(node, width = 640, height = 420, timeSeconds = 0) {
  const w = Math.max(2, Math.round(width));
  const h = Math.max(2, Math.round(height));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const strokes = Array.isArray(node?.strokes) ? node.strokes : [];
  if (strokes.length === 0) {
    // Subtle empty hint only for brand-new untouched paint canvases
    return canvas;
  }

  for (let s = 0; s < strokes.length; s++) {
    const st = strokes[s];
    const pts = Array.isArray(st.points) ? st.points : [];
    if (pts.length === 0) continue;
    const mode = st.mode || node.brushMode || 'spray';
    const size = Number(st.size ?? node.brushSize ?? 22);
    const color = st.color || '#111114';
    const opacity = Number(st.opacity ?? 0.9);
    const scatter = Number(st.scatter ?? 0.65);
    const seed = Number(st.seed ?? s + 1.1);

    if (mode === 'spray') {
      drawSprayStroke(ctx, pts, size, color, opacity, scatter, seed, w, h);
    } else if (mode === 'liquidFlow') {
      drawLiquidFlowStroke(ctx, pts, size, color, opacity, scatter, seed, timeSeconds, w, h);
    } else if (mode === 'chalk') {
      drawChalkStroke(ctx, pts, size, color, opacity, scatter, seed, w, h);
    } else {
      drawInkStroke(ctx, pts, size, color, opacity, w, h);
    }
  }

  return canvas;
}
