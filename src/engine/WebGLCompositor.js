import {
  FULLSCREEN_VERT,
  GRADIENT_FRAG,
  IMAGE_OVERLAY_FRAG,
  VIGNETTE_FRAG,
  GRAIN_FRAG,
  DITHER_FRAG,
  RGB_SPLIT_FRAG,
  THIN_FILM_FRAG,
  LIGHT_RAYS_FRAG,
  BLOOM_FRAG,
  BLUR_FRAG,
  ANALOG_SCREEN_FRAG,
  ASCII_FRAG,
  LINE_SCREEN_FRAG,
  HALFTONE_FRAG,
  WATER_FRAG,
  LIQUID_GLASS_FRAG,
  BRICKS_FRAG,
  THERMAL_FRAG,
  ROUNDED_MOSAIC_FRAG,
  STIPPLE_RISO_FRAG,
  DEPTH_PARALLAX_FRAG,
  CUTOUT_FRAG,
  DEPTH_ESTIMATE_FRAG,
  REGION_COMPOSITE_FRAG,
  SOLID_COPY_FRAG,
} from './shaders';
import { renderStickerToCanvas } from './StickerRenderer';
import { renderGridMeshToCanvas } from './GridMeshRenderer';
import { renderMesh3DToCanvas } from './Mesh3DRenderer';
import { renderPaintStrokesToCanvas } from './PaintEngine';
import { renderMockupFrameCanvas } from './MockupRenderer';

const GRADIENT_TYPE_INDEX = { marble: 0, aura: 1, sunburst: 2, plasma: 3, linear: 4, radial: 5 };
const MOTION_MODE_INDEX = { flow: 0, drift: 1, swirl: 2 };
const BLEND_MODE_INDEX = { normal: 0, multiply: 1, screen: 2, overlay: 3, softLight: 4, difference: 5 };
const DITHER_MODE_INDEX = { bayer4: 0, bayer8: 1, halftone: 2, bluenoise: 3 };
const BLUR_MODE_INDEX = { gaussian: 0, radial: 1, directional: 2 };
const ASCII_COLOR_INDEX = { mono: 0, tint: 1, original: 2 };
const HALFTONE_SHAPE_INDEX = { circle: 0, diamond: 1, square: 2, led: 3 };
const LIQUID_PATTERN_INDEX = { liquid: 0, fluted: 1, tiles: 2, web: 3 };
const BRICK_STYLE_INDEX = { lego: 0, hexBeads: 1, tiles: 2 };
const THERMAL_PALETTE_INDEX = { morphosis: 0, wild: 1, inferno: 2, viridis: 3, acid: 4 };
const DEPTH_VIS_INDEX = { off: 0, inferno: 1, viridis: 2, gray: 3 };
const CUTOUT_MODE_INDEX = { smart: 0, light: 1, dark: 2, chroma: 3 };
const DEPTH_SOURCE_INDEX = { auto: 0, radial: 1, vertical: 2, custom: 3 };
const SCOPE_INDEX = { all: 0, subject: 1, background: 2 };
const REGION_SHAPE_INDEX = { ellipse: 0, rect: 1, split: 2 };

const FRAGMENT_SHADERS = {
  gradient: GRADIENT_FRAG,
  imageOverlay: IMAGE_OVERLAY_FRAG,
  vignette: VIGNETTE_FRAG,
  grain: GRAIN_FRAG,
  dither: DITHER_FRAG,
  rgbSplit: RGB_SPLIT_FRAG,
  thinFilm: THIN_FILM_FRAG,
  lightRays: LIGHT_RAYS_FRAG,
  bloom: BLOOM_FRAG,
  blur: BLUR_FRAG,
  analogScreen: ANALOG_SCREEN_FRAG,
  ascii: ASCII_FRAG,
  lineScreen: LINE_SCREEN_FRAG,
  halftone: HALFTONE_FRAG,
  water: WATER_FRAG,
  liquidGlass: LIQUID_GLASS_FRAG,
  bricks: BRICKS_FRAG,
  thermal: THERMAL_FRAG,
  roundedMosaic: ROUNDED_MOSAIC_FRAG,
  stippleRiso: STIPPLE_RISO_FRAG,
  depthParallax: DEPTH_PARALLAX_FRAG,
  cutout: CUTOUT_FRAG,
  depthEstimate: DEPTH_ESTIMATE_FRAG,
  regionComposite: REGION_COMPOSITE_FRAG,
  solidCopy: SOLID_COPY_FRAG,
};

function hexToVec3(hex, fallback = [0.5, 0.5, 0.5]) {
  if (!hex || typeof hex !== 'string') return fallback;
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) / 255,
      parseInt(clean[1] + clean[1], 16) / 255,
      parseInt(clean[2] + clean[2], 16) / 255,
    ];
  }
  if (clean.length !== 6) return fallback;
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

function compileShader(gl, type, source, name) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`Shader "${name}" failed to compile: ${info}`);
  }
  return shader;
}

function createProgram(gl, vertSource, fragSource, name) {
  const vert = compileShader(gl, gl.VERTEX_SHADER, vertSource, `${name}:vert`);
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, fragSource, `${name}:frag`);
  const program = gl.createProgram();
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  gl.deleteShader(vert);
  gl.deleteShader(frag);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(`Program "${name}" failed to link: ${info}`);
  }
  return { program, posLoc: gl.getAttribLocation(program, 'a_pos'), uniforms: {} };
}

function createGlyphAtlasCanvas() {
  const glyphs = ' .:-=+*#%@MW&B8Q';
  const cellW = 64;
  const cellH = 64;
  const canvas = document.createElement('canvas');
  canvas.width = cellW * glyphs.length;
  canvas.height = cellH;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px "JetBrains Mono", "SF Mono", "Consolas", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < glyphs.length; i++) {
    ctx.fillText(glyphs[i], i * cellW + cellW / 2, cellH / 2 + 2);
  }
  return canvas;
}

/**
 * Renders a TextNode into an offscreen 2D canvas supporting editorial styles:
 * clean, auraGlow, contourNodes, thermalEdge, codeRibbon.
 */
function renderTextBitmap(node, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, width, height);

  const text = node.uppercase ? (node.content || '').toUpperCase() : node.content || '';
  const scaleY = height / Math.max(node.height || 100, 1);
  const fontSize = Math.max(10, Math.round((node.fontSize || 32) * scaleY));
  const fontWeight = node.fontWeight || 500;
  const fontFamily = `"${node.fontFamily || 'Geist'}", "Space Grotesk", sans-serif`;
  ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = node.align || 'left';

  const lines = text.split('\n');
  const lineHeight = fontSize * (node.lineHeight || 1.25);
  const totalH = lines.length * lineHeight;
  let startY;
  if (node.verticalAlign === 'top') {
    startY = lineHeight / 2 + 4;
  } else if (node.verticalAlign === 'bottom') {
    startY = height - totalH + lineHeight / 2 - 4;
  } else {
    startY = height / 2 - ((lines.length - 1) * lineHeight) / 2;
  }
  const x = node.align === 'left' ? 4 : node.align === 'right' ? width - 4 : width / 2;

  if (node.textStyle === 'codeRibbon') {
    const ribbonColors = ['#7C3AED', '#2563EB', '#EC4899', '#F97316', '#10B981'];
    lines.forEach((line, idx) => {
      const y = startY + idx * lineHeight;
      const metrics = ctx.measureText(line);
      const padX = fontSize * 0.28;
      const boxW = metrics.width + padX * 2;
      const boxH = fontSize * 1.1;
      const boxX = node.align === 'left' ? x - padX : node.align === 'right' ? x - metrics.width - padX : x - boxW / 2;
      ctx.fillStyle = ribbonColors[idx % ribbonColors.length];
      ctx.fillRect(boxX, y - boxH / 2, boxW, boxH);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(line, x, y);
    });
    return canvas;
  }

  if (node.textStyle === 'auraGlow') {
    ctx.save();
    ctx.shadowColor = node.glowColor || '#38BDF8';
    ctx.shadowBlur = node.glowRadius || 24;
    ctx.fillStyle = node.color || '#FFFFFF';
    lines.forEach((line, idx) => ctx.fillText(line, x, startY + idx * lineHeight));
    ctx.shadowBlur = (node.glowRadius || 24) * 0.45;
    lines.forEach((line, idx) => ctx.fillText(line, x, startY + idx * lineHeight));
    ctx.restore();
    return canvas;
  }

  if (node.textStyle === 'thermalEdge') {
    ctx.save();
    ctx.strokeStyle = '#F97316';
    ctx.lineWidth = Math.max(4, fontSize * 0.12);
    ctx.shadowColor = '#EC4899';
    ctx.shadowBlur = 20;
    lines.forEach((line, idx) => ctx.strokeText(line, x, startY + idx * lineHeight));
    ctx.shadowBlur = 0;
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#38BDF8');
    grad.addColorStop(0.5, '#FDE047');
    grad.addColorStop(1, '#F97316');
    ctx.fillStyle = grad;
    lines.forEach((line, idx) => ctx.fillText(line, x, startY + idx * lineHeight));
    ctx.restore();
    return canvas;
  }

  if (node.textStyle === 'contourNodes') {
    ctx.save();
    ctx.strokeStyle = node.strokeColor || '#EAB308';
    ctx.lineWidth = Math.max(2, node.strokeWidth || 2);
    ctx.fillStyle = '#18181B';
    lines.forEach((line, idx) => {
      const y = startY + idx * lineHeight;
      ctx.fillText(line, x, y);
      ctx.strokeText(line, x, y);
      // Draw stylized vector anchor nodes along text baseline
      const w = ctx.measureText(line).width;
      const left = node.align === 'left' ? x : node.align === 'right' ? x - w : x - w / 2;
      const dots = Math.min(18, Math.max(6, Math.round(line.length * 2)));
      ctx.fillStyle = '#FFFFFF';
      for (let d = 0; d <= dots; d++) {
        const px = left + (w * d) / dots;
        const py = y + Math.sin(d * 1.9) * (fontSize * 0.34);
        ctx.beginPath();
        ctx.arc(px, py, Math.max(2.5, fontSize * 0.055), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#18181B';
    });
    ctx.restore();
    return canvas;
  }

  // Clean regular text style
  if (node.fillVisible !== false) {
    ctx.fillStyle = node.color || '#111114';
    lines.forEach((line, idx) => ctx.fillText(line, x, startY + idx * lineHeight));
  }
  if (node.strokeEnabled && (node.strokeWidth || 0) > 0) {
    ctx.strokeStyle = node.strokeColor || '#000000';
    ctx.lineWidth = Math.max(1, (node.strokeWidth || 1) * scaleY);
    lines.forEach((line, idx) => ctx.strokeText(line, x, startY + idx * lineHeight));
  }
  return canvas;
}

class SharedWebGLCompositor {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 512;
    this.canvas.height = 512;
    const opts = { preserveDrawingBuffer: true, antialias: true, premultipliedAlpha: false };
    this.gl = this.canvas.getContext('webgl2', opts) || this.canvas.getContext('webgl', opts);
    if (!this.gl) {
      throw new Error('WebGL is not supported in this browser.');
    }

    const gl = this.gl;
    this.programs = {};
    this.fboSize = [0, 0];
    this.slots = {}; // orig, ping, pong, matte, depth, region, composited
    this.textureCache = new Map();

    this.quadBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    for (const [name, frag] of Object.entries(FRAGMENT_SHADERS)) {
      this.programs[name] = createProgram(gl, FULLSCREEN_VERT, frag, name);
    }

    // Glyph atlas
    this.glyphAtlas = gl.createTexture();
    const atlasCanvas = createGlyphAtlasCanvas();
    gl.bindTexture(gl.TEXTURE_2D, this.glyphAtlas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCanvas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    this._setClampLinear(gl);

    // 1x1 white fallback texture
    this.whiteTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.whiteTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    this._setClampLinear(gl);
  }

  _setClampLinear(gl) {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  _getUniform(entry, name) {
    if (!(name in entry.uniforms)) {
      entry.uniforms[name] = this.gl.getUniformLocation(entry.program, name);
    }
    return entry.uniforms[name];
  }

  _ensureFBOs(width, height) {
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    if (this.fboSize[0] === width && this.fboSize[1] === height && this.slots.orig) {
      return;
    }
    const gl = this.gl;
    const names = ['orig', 'ping', 'pong', 'matte', 'depth', 'region', 'composited'];
    for (const name of names) {
      if (this.slots[name]) {
        gl.deleteFramebuffer(this.slots[name].fbo);
        gl.deleteTexture(this.slots[name].tex);
      }
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      this._setClampLinear(gl);
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      this.slots[name] = { fbo, tex };
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.fboSize = [width, height];
  }

  _drawQuad(entry) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    gl.enableVertexAttribArray(entry.posLoc);
    gl.vertexAttribPointer(entry.posLoc, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  _bindTex(entry, unit, uniformName, tex) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex || this.whiteTex);
    gl.uniform1i(this._getUniform(entry, uniformName), unit);
  }

  _getOrCreateTexture(key, source, isLive = false) {
    const gl = this.gl;
    let entry = this.textureCache.get(key);
    if (!entry) {
      const tex = gl.createTexture();
      entry = { tex, tag: null, width: 1, height: 1 };
      this.textureCache.set(key, entry);
    }
    if (isLive || entry.tag !== source) {
      gl.bindTexture(gl.TEXTURE_2D, entry.tex);
      try {
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        this._setClampLinear(gl);
        entry.tag = source;
        entry.width = source.videoWidth || source.naturalWidth || source.width || 1;
        entry.height = source.videoHeight || source.naturalHeight || source.height || 1;
      } catch {
        // Ignore transient video frame upload errors before readyState
      }
    }
    return entry;
  }

  _applyEffectUniforms(id, entry, params, width, height, timeSeconds, pointerUV, depthTex) {
    const gl = this.gl;
    const u = (name) => this._getUniform(entry, name);

    switch (id) {
      case 'vignette':
        gl.uniform1f(u('u_intensity'), params.intensity ?? 0.45);
        gl.uniform1f(u('u_radius'), params.radius ?? 0.72);
        gl.uniform1f(u('u_softness'), params.softness ?? 0.45);
        break;
      case 'grain':
        gl.uniform2f(u('u_resolution'), width, height);
        gl.uniform1f(u('u_time'), timeSeconds);
        gl.uniform1f(u('u_intensity'), params.intensity ?? 0.14);
        gl.uniform1f(u('u_size'), params.size ?? 1.4);
        gl.uniform1f(u('u_monochrome'), params.monochrome ? 1 : 0);
        gl.uniform1f(u('u_animated'), params.animated ? 1 : 0);
        break;
      case 'dither':
        gl.uniform2f(u('u_resolution'), width, height);
        gl.uniform1i(u('u_mode'), DITHER_MODE_INDEX[params.mode] ?? 0);
        gl.uniform1f(u('u_scale'), params.scale ?? 3);
        gl.uniform1f(u('u_levels'), params.levels ?? 4);
        gl.uniform1f(u('u_monochrome'), params.monochrome ? 1 : 0);
        gl.uniform1f(u('u_contrast'), params.contrast ?? 1.15);
        break;
      case 'rgbSplit':
        gl.uniform1f(u('u_amount'), params.amount ?? 0.012);
        gl.uniform1f(u('u_angle'), params.angle ?? 15);
        gl.uniform1f(u('u_radial'), params.radial ? 1 : 0);
        break;
      case 'thinFilm':
        gl.uniform1f(u('u_time'), timeSeconds);
        gl.uniform1f(u('u_intensity'), params.intensity ?? 0.55);
        gl.uniform1f(u('u_thickness'), params.thickness ?? 2.2);
        gl.uniform1f(u('u_shift'), params.shift ?? 1.2);
        break;
      case 'lightRays':
        gl.uniform1f(u('u_intensity'), params.intensity ?? 0.7);
        gl.uniform1f(u('u_decay'), params.decay ?? 0.94);
        gl.uniform1f(u('u_density'), params.density ?? 0.8);
        gl.uniform2f(u('u_center'), params.centerX ?? 0.5, params.centerY ?? 0.5);
        break;
      case 'bloom':
        gl.uniform2f(u('u_resolution'), width, height);
        gl.uniform1f(u('u_intensity'), params.intensity ?? 0.65);
        gl.uniform1f(u('u_threshold'), params.threshold ?? 0.55);
        gl.uniform1f(u('u_radius'), params.radius ?? 5.5);
        break;
      case 'blur':
        gl.uniform2f(u('u_resolution'), width, height);
        gl.uniform1f(u('u_radius'), params.radius ?? 4);
        gl.uniform1i(u('u_mode'), BLUR_MODE_INDEX[params.mode] ?? 0);
        gl.uniform1f(u('u_angle'), params.angle ?? 0);
        break;
      case 'analogScreen':
        gl.uniform1f(u('u_time'), timeSeconds);
        gl.uniform1f(u('u_scanlines'), params.scanlines ?? 0.45);
        gl.uniform1f(u('u_lineCount'), params.lineCount ?? 160);
        gl.uniform1f(u('u_curvature'), params.curvature ?? 0.12);
        gl.uniform1f(u('u_glitchBlinds'), params.glitchBlinds ?? 0);
        gl.uniform1f(u('u_phosphor'), params.phosphor ?? 0.25);
        break;
      case 'ascii': {
        this._bindTex(entry, 1, 'u_glyphAtlas', this.glyphAtlas);
        gl.uniform2f(u('u_resolution'), width, height);
        gl.uniform1f(u('u_cellSize'), params.cellSize ?? 10);
        gl.uniform1f(u('u_contrast'), params.contrast ?? 1.35);
        gl.uniform1i(u('u_colorMode'), ASCII_COLOR_INDEX[params.colorMode] ?? 0);
        gl.uniform1f(u('u_bgOpacity'), params.bgOpacity ?? 0.96);
        gl.uniform3f(u('u_tintColor'), ...hexToVec3(params.tintColor, [0.9, 0.92, 0.95]));
        gl.uniform3f(u('u_bgColor'), ...hexToVec3(params.bgColor, [0.02, 0.025, 0.03]));
        break;
      }
      case 'lineScreen':
        gl.uniform1f(u('u_density'), params.density ?? 84);
        gl.uniform1f(u('u_angle'), params.angle ?? 32);
        gl.uniform1f(u('u_contrast'), params.contrast ?? 1.3);
        gl.uniform1f(u('u_crosshatch'), params.crosshatch ? 1 : 0);
        gl.uniform1f(u('u_mix'), params.mix ?? 0.85);
        break;
      case 'halftone':
        gl.uniform2f(u('u_resolution'), width, height);
        gl.uniform1f(u('u_dotSize'), params.dotSize ?? 12);
        gl.uniform1f(u('u_angle'), params.angle ?? 22);
        gl.uniform1i(u('u_shape'), HALFTONE_SHAPE_INDEX[params.shape] ?? 0);
        gl.uniform1f(u('u_contrast'), params.contrast ?? 1.25);
        gl.uniform1f(u('u_darkBg'), params.darkBg ? 1 : 0);
        gl.uniform1f(u('u_mix'), params.mix ?? 0.95);
        break;
      case 'water':
        gl.uniform1f(u('u_time'), timeSeconds);
        gl.uniform2f(u('u_pointer'), pointerUV[0], pointerUV[1]);
        gl.uniform1f(u('u_amplitude'), params.amplitude ?? 0.028);
        gl.uniform1f(u('u_frequency'), params.frequency ?? 10);
        gl.uniform1f(u('u_speed'), params.speed ?? 1.1);
        gl.uniform1f(u('u_caustics'), params.caustics ?? 0.55);
        gl.uniform1f(u('u_concentric'), params.concentric ? 1 : 0);
        break;
      case 'liquidGlass':
        gl.uniform2f(u('u_resolution'), width, height);
        gl.uniform1f(u('u_time'), timeSeconds);
        gl.uniform1i(u('u_pattern'), LIQUID_PATTERN_INDEX[params.pattern] ?? 2);
        gl.uniform1f(u('u_scale'), params.scale ?? 12);
        gl.uniform1f(u('u_refraction'), params.refraction ?? 0.55);
        gl.uniform1f(u('u_dispersion'), params.dispersion ?? 0.45);
        gl.uniform1f(u('u_highlight'), params.highlight ?? 0.6);
        gl.uniform2f(u('u_pointer'), pointerUV[0], pointerUV[1]);
        gl.uniform1f(u('u_hoverClear'), params.hoverClear ? 1 : 0);
        gl.uniform1f(u('u_clearRadius'), params.clearRadius ?? 0.22);
        break;
      case 'bricks':
        gl.uniform2f(u('u_resolution'), width, height);
        gl.uniform1i(u('u_style'), BRICK_STYLE_INDEX[params.style] ?? 0);
        gl.uniform1f(u('u_columns'), params.columns ?? 28);
        gl.uniform1f(u('u_bevel'), params.bevel ?? 0.62);
        gl.uniform1f(u('u_studDepth'), params.studDepth ?? 0.85);
        gl.uniform1f(u('u_gloss'), params.gloss ?? 0.72);
        break;
      case 'thermal':
        gl.uniform1f(u('u_intensity'), params.intensity ?? 0.92);
        gl.uniform1f(u('u_shift'), params.shift ?? 0);
        gl.uniform1f(u('u_contrast'), params.contrast ?? 1.25);
        gl.uniform1f(u('u_glow'), params.glow ?? 0.4);
        gl.uniform1i(u('u_palette'), THERMAL_PALETTE_INDEX[params.palette] ?? 0);
        break;
      case 'roundedMosaic':
        gl.uniform2f(u('u_resolution'), width, height);
        gl.uniform1f(u('u_columns'), params.columns ?? 24);
        gl.uniform1f(u('u_radius'), params.radius ?? 0.34);
        gl.uniform1f(u('u_gap'), params.gap ?? 0.04);
        gl.uniform1f(u('u_softness'), params.softness ?? 0.03);
        break;
      case 'stippleRiso':
        gl.uniform2f(u('u_resolution'), width, height);
        gl.uniform1f(u('u_density'), params.density ?? 2.8);
        gl.uniform1f(u('u_contrast'), params.contrast ?? 1.35);
        gl.uniform1f(u('u_bleed'), params.bleed ?? 0.42);
        gl.uniform1f(u('u_colorShift'), params.colorShift ?? 0.35);
        break;
      case 'depthParallax':
        this._bindTex(entry, 1, 'u_depthTex', depthTex || this.slots.depth?.tex);
        gl.uniform2f(u('u_resolution'), width, height);
        gl.uniform2f(u('u_pointer'), pointerUV[0], pointerUV[1]);
        gl.uniform1f(u('u_strength'), params.strength ?? 0.035);
        gl.uniform1f(u('u_focus'), params.focus ?? 0.55);
        gl.uniform1f(u('u_dofBlur'), params.dofBlur ?? 0.32);
        gl.uniform1i(u('u_visualize'), DEPTH_VIS_INDEX[params.visualize] ?? 0);
        break;
      default:
        break;
    }
  }

  _runEffectChain(inputTex, effects, width, height, timeSeconds, pointerUV, depthTex) {
    const gl = this.gl;
    const active = (effects?.order || []).filter((id) => {
      const item = effects?.items?.[id];
      return item?.enabled && id !== 'imageOverlay' && this.programs[id];
    });
    if (active.length === 0) return inputTex;

    let readTex = inputTex;
    let writeSlot = this.slots.ping;

    for (let i = 0; i < active.length; i++) {
      const id = active[i];
      const entry = this.programs[id];
      gl.bindFramebuffer(gl.FRAMEBUFFER, writeSlot.fbo);
      gl.useProgram(entry.program);
      this._bindTex(entry, 0, 'u_texture', readTex);
      this._applyEffectUniforms(id, entry, effects.items[id].params || {}, width, height, timeSeconds, pointerUV, depthTex);
      this._drawQuad(entry);
      readTex = writeSlot.tex;
      writeSlot = writeSlot === this.slots.ping ? this.slots.pong : this.slots.ping;
    }
    return readTex;
  }

  _blitToScreen(tex) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const entry = this.programs.solidCopy;
    gl.useProgram(entry.program);
    this._bindTex(entry, 0, 'u_texture', tex);
    gl.uniform2f(this._getUniform(entry, 'u_resolution'), this.fboSize[0], this.fboSize[1]);
    gl.uniform2f(this._getUniform(entry, 'u_imageSize'), this.fboSize[0], this.fboSize[1]);
    gl.uniform1i(this._getUniform(entry, 'u_fit'), 2);
    this._drawQuad(entry);
  }

  /**
   * Renders any scene node (Frame, Image, Video, or Text) with cutout matte, depth map,
   * multi-shader stack, and independent feathered shader regions onto a 2D target canvas.
   */
  renderNodeToCanvas2D(node, targetCanvas, timeSeconds, pointerUV = [0.5, 0.5], media = null) {
    const width = Math.max(2, Math.min(1024, Math.floor(targetCanvas.width)));
    const height = Math.max(2, Math.min(1024, Math.floor(targetCanvas.height)));
    this._ensureFBOs(width, height);

    const gl = this.gl;
    gl.viewport(0, 0, width, height);

    // 1. Render base source into origFBO
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.slots.orig.fbo);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    if (node.type === 'frame' && node.fillType !== 'solid' && node.fillType !== 'transparent') {
      const gradEntry = this.programs.gradient;
      gl.useProgram(gradEntry.program);
      const g = node.gradient || {};
      const m = node.motion || {};
      const colors = node.colors || ['#1B82E6', '#A5E4F7', '#FDEBB8', '#F09235', '#449A40'];
      const c = (idx) => hexToVec3(colors[idx % colors.length]);
      gl.uniform2f(this._getUniform(gradEntry, 'u_resolution'), width, height);
      gl.uniform1f(this._getUniform(gradEntry, 'u_time'), m.enabled ? timeSeconds * (m.speed ?? 0.85) : 0);
      gl.uniform2f(this._getUniform(gradEntry, 'u_pointer'), pointerUV[0], pointerUV[1]);
      gl.uniform1f(this._getUniform(gradEntry, 'u_interactive'), m.interactive ? 1 : 0);
      gl.uniform1i(this._getUniform(gradEntry, 'u_type'), GRADIENT_TYPE_INDEX[g.type] ?? 0);
      gl.uniform1i(this._getUniform(gradEntry, 'u_motionMode'), MOTION_MODE_INDEX[m.mode] ?? 0);
      gl.uniform1f(this._getUniform(gradEntry, 'u_scale'), g.scale ?? 1.25);
      gl.uniform1f(this._getUniform(gradEntry, 'u_warp'), g.warp ?? 2.0);
      gl.uniform1f(this._getUniform(gradEntry, 'u_angle'), g.angle ?? 0);
      gl.uniform1f(this._getUniform(gradEntry, 'u_contrast'), g.contrast ?? 1.15);
      gl.uniform1f(this._getUniform(gradEntry, 'u_brightness'), g.brightness ?? 0);
      gl.uniform1f(this._getUniform(gradEntry, 'u_seed'), g.seed ?? 1.0);
      gl.uniform3f(this._getUniform(gradEntry, 'u_c0'), ...c(0));
      gl.uniform3f(this._getUniform(gradEntry, 'u_c1'), ...c(1));
      gl.uniform3f(this._getUniform(gradEntry, 'u_c2'), ...c(2));
      gl.uniform3f(this._getUniform(gradEntry, 'u_c3'), ...c(3));
      gl.uniform3f(this._getUniform(gradEntry, 'u_c4'), ...c(4));
      this._drawQuad(gradEntry);
    } else if (node.type === 'frame' && node.fillType === 'solid') {
      const [r, g, b] = hexToVec3(node.backgroundColor || '#111114');
      gl.clearColor(r, g, b, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    } else if (node.type === 'text') {
      const textBitmap = renderTextBitmap(node, width, height);
      const texInfo = this._getOrCreateTexture(`text-${node.id}`, textBitmap, true);
      const copyEntry = this.programs.solidCopy;
      gl.useProgram(copyEntry.program);
      this._bindTex(copyEntry, 0, 'u_texture', texInfo.tex);
      gl.uniform2f(this._getUniform(copyEntry, 'u_resolution'), width, height);
      gl.uniform2f(this._getUniform(copyEntry, 'u_imageSize'), width, height);
      gl.uniform1i(this._getUniform(copyEntry, 'u_fit'), 2);
      this._drawQuad(copyEntry);
    } else if (node.type === 'sticker') {
      const stickerBitmap = renderStickerToCanvas(node, width, height);
      const texInfo = this._getOrCreateTexture(`sticker-${node.id}`, stickerBitmap, true);
      const copyEntry = this.programs.solidCopy;
      gl.useProgram(copyEntry.program);
      this._bindTex(copyEntry, 0, 'u_texture', texInfo.tex);
      gl.uniform2f(this._getUniform(copyEntry, 'u_resolution'), width, height);
      gl.uniform2f(this._getUniform(copyEntry, 'u_imageSize'), width, height);
      gl.uniform1i(this._getUniform(copyEntry, 'u_fit'), 2);
      this._drawQuad(copyEntry);
    } else if (node.type === 'gridMesh') {
      const gridBitmap = renderGridMeshToCanvas(node, width, height, timeSeconds);
      const texInfo = this._getOrCreateTexture(`grid-${node.id}`, gridBitmap, true);
      const copyEntry = this.programs.solidCopy;
      gl.useProgram(copyEntry.program);
      this._bindTex(copyEntry, 0, 'u_texture', texInfo.tex);
      gl.uniform2f(this._getUniform(copyEntry, 'u_resolution'), width, height);
      gl.uniform2f(this._getUniform(copyEntry, 'u_imageSize'), width, height);
      gl.uniform1i(this._getUniform(copyEntry, 'u_fit'), 2);
      this._drawQuad(copyEntry);
    } else if (node.type === 'mesh3d') {
      const meshBitmap = renderMesh3DToCanvas(node, width, height, timeSeconds, pointerUV);
      const texInfo = this._getOrCreateTexture(`mesh3d-${node.id}`, meshBitmap, true);
      const copyEntry = this.programs.solidCopy;
      gl.useProgram(copyEntry.program);
      this._bindTex(copyEntry, 0, 'u_texture', texInfo.tex);
      gl.uniform2f(this._getUniform(copyEntry, 'u_resolution'), width, height);
      gl.uniform2f(this._getUniform(copyEntry, 'u_imageSize'), width, height);
      gl.uniform1i(this._getUniform(copyEntry, 'u_fit'), 2);
      this._drawQuad(copyEntry);
    } else if (node.type === 'paint') {
      const paintBitmap = renderPaintStrokesToCanvas(node, width, height, timeSeconds);
      const texInfo = this._getOrCreateTexture(`paint-${node.id}`, paintBitmap, true);
      const copyEntry = this.programs.solidCopy;
      gl.useProgram(copyEntry.program);
      this._bindTex(copyEntry, 0, 'u_texture', texInfo.tex);
      gl.uniform2f(this._getUniform(copyEntry, 'u_resolution'), width, height);
      gl.uniform2f(this._getUniform(copyEntry, 'u_imageSize'), width, height);
      gl.uniform1i(this._getUniform(copyEntry, 'u_fit'), 2);
      this._drawQuad(copyEntry);
    } else if (node.type === 'mockup') {
      const mockupBitmap = renderMockupFrameCanvas(node, width, height);
      const texInfo = this._getOrCreateTexture(`mockup-${node.id}`, mockupBitmap, true);
      const copyEntry = this.programs.solidCopy;
      gl.useProgram(copyEntry.program);
      this._bindTex(copyEntry, 0, 'u_texture', texInfo.tex);
      gl.uniform2f(this._getUniform(copyEntry, 'u_resolution'), width, height);
      gl.uniform2f(this._getUniform(copyEntry, 'u_imageSize'), width, height);
      gl.uniform1i(this._getUniform(copyEntry, 'u_fit'), 2);
      this._drawQuad(copyEntry);
    } else if ((node.type === 'image' || node.type === 'video') && media?.element) {
      const texInfo = this._getOrCreateTexture(
        `${node.type}-${node.id}`,
        media.element,
        node.type === 'video'
      );
      const copyEntry = this.programs.solidCopy;
      gl.useProgram(copyEntry.program);
      this._bindTex(copyEntry, 0, 'u_texture', texInfo.tex);
      gl.uniform2f(this._getUniform(copyEntry, 'u_resolution'), width, height);
      gl.uniform2f(this._getUniform(copyEntry, 'u_imageSize'), texInfo.width, texInfo.height);
      gl.uniform1i(this._getUniform(copyEntry, 'u_fit'), node.fit === 'contain' ? 1 : 0);
      this._drawQuad(copyEntry);
    }

    let baseTex = this.slots.orig.tex;

    // 2. Background Removal (Cutout) pass
    if (node.cutout?.enabled) {
      const entry = this.programs.cutout;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.slots.matte.fbo);
      gl.useProgram(entry.program);
      this._bindTex(entry, 0, 'u_texture', baseTex);
      gl.uniform1i(this._getUniform(entry, 'u_mode'), CUTOUT_MODE_INDEX[node.cutout.mode] ?? 0);
      gl.uniform3f(this._getUniform(entry, 'u_keyColor'), ...hexToVec3(node.cutout.keyColor || '#FFFFFF'));
      gl.uniform1f(this._getUniform(entry, 'u_threshold'), node.cutout.threshold ?? 0.28);
      gl.uniform1f(this._getUniform(entry, 'u_softness'), node.cutout.softness ?? 0.12);
      gl.uniform1f(this._getUniform(entry, 'u_invert'), node.cutout.invert ? 1 : 0);
      this._drawQuad(entry);
      baseTex = this.slots.matte.tex;
    }

    // 3. Depth Map estimation pass
    const needsDepth = Boolean(
      node.depthMap?.enabled ||
      node.effects?.items?.depthParallax?.enabled ||
      (node.regions || []).some((r) => r.enabled && r.effects?.items?.depthParallax?.enabled)
    );
    if (needsDepth) {
      const entry = this.programs.depthEstimate;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.slots.depth.fbo);
      gl.useProgram(entry.program);
      this._bindTex(entry, 0, 'u_texture', baseTex);
      const customDepthTex = media?.depthElement
        ? this._getOrCreateTexture(`depth-${node.id}`, media.depthElement, false).tex
        : this.whiteTex;
      this._bindTex(entry, 1, 'u_customDepth', customDepthTex);
      gl.uniform1i(this._getUniform(entry, 'u_source'), DEPTH_SOURCE_INDEX[node.depthMap?.source] ?? 0);
      gl.uniform1f(this._getUniform(entry, 'u_hasCustom'), media?.depthElement ? 1 : 0);
      this._drawQuad(entry);
    }

    // 4. Main layer multi-shader stack
    let currentTex = this._runEffectChain(
      baseTex,
      node.effects,
      width,
      height,
      timeSeconds,
      pointerUV,
      this.slots.depth.tex
    );

    // Scope or depth-range masking for the layer shader stack
    const scope = node.cutout?.enabled ? node.cutout.targetScope : 'all';
    if (currentTex !== baseTex && (scope === 'subject' || scope === 'background' || node.depthMap?.filterByDepth)) {
      const comp = this.programs.regionComposite;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.slots.composited.fbo);
      gl.useProgram(comp.program);
      this._bindTex(comp, 0, 'u_baseTex', baseTex);
      this._bindTex(comp, 1, 'u_effectTex', currentTex);
      this._bindTex(comp, 2, 'u_matteTex', this.slots.matte.tex);
      this._bindTex(comp, 3, 'u_depthTex', this.slots.depth.tex);
      gl.uniform2f(this._getUniform(comp, 'u_resolution'), width, height);
      gl.uniform1i(this._getUniform(comp, 'u_mode'), node.depthMap?.filterByDepth ? 2 : 1);
      gl.uniform1i(this._getUniform(comp, 'u_scope'), SCOPE_INDEX[scope] ?? 0);
      gl.uniform2f(
        this._getUniform(comp, 'u_depthRange'),
        node.depthMap?.depthMin ?? 0,
        node.depthMap?.depthMax ?? 1
      );
      gl.uniform1f(this._getUniform(comp, 'u_invert'), 0);
      this._drawQuad(comp);
      currentTex = this.slots.composited.tex;
    }

    // 5. Independent Shader Regions
    const enabledRegions = (node.regions || []).filter((r) => r.enabled);
    for (const region of enabledRegions) {
      const regionFxTex = this._runEffectChain(
        currentTex,
        region.effects,
        width,
        height,
        timeSeconds,
        pointerUV,
        this.slots.depth.tex
      );
      if (regionFxTex === currentTex) continue;

      const comp = this.programs.regionComposite;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.slots.region.fbo);
      gl.useProgram(comp.program);
      this._bindTex(comp, 0, 'u_baseTex', currentTex);
      this._bindTex(comp, 1, 'u_effectTex', regionFxTex);
      this._bindTex(comp, 2, 'u_matteTex', this.slots.matte.tex);
      this._bindTex(comp, 3, 'u_depthTex', this.slots.depth.tex);
      gl.uniform2f(this._getUniform(comp, 'u_resolution'), width, height);
      gl.uniform1i(this._getUniform(comp, 'u_mode'), 0);
      gl.uniform1i(this._getUniform(comp, 'u_shape'), REGION_SHAPE_INDEX[region.shape] ?? 0);
      gl.uniform4f(
        this._getUniform(comp, 'u_rect'),
        region.x ?? 0.5,
        1 - (region.y ?? 0.5),
        region.w ?? 0.45,
        region.h ?? 0.45
      );
      gl.uniform1f(this._getUniform(comp, 'u_feather'), region.feather ?? 0.08);
      gl.uniform1f(this._getUniform(comp, 'u_invert'), region.invert ? 1 : 0);
      this._drawQuad(comp);

      // Copy into orig so ping/pong remain free for subsequent regions
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.slots.orig.fbo);
      const copy = this.programs.solidCopy;
      gl.useProgram(copy.program);
      this._bindTex(copy, 0, 'u_texture', this.slots.region.tex);
      gl.uniform2f(this._getUniform(copy, 'u_resolution'), width, height);
      gl.uniform2f(this._getUniform(copy, 'u_imageSize'), width, height);
      gl.uniform1i(this._getUniform(copy, 'u_fit'), 2);
      this._drawQuad(copy);
      currentTex = this.slots.orig.tex;
    }

    // 6. Blit final result to shared WebGL canvas & draw into target 2D canvas
    this._blitToScreen(currentTex);
    const ctx2d = targetCanvas.getContext('2d');
    if (ctx2d) {
      ctx2d.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
      ctx2d.drawImage(this.canvas, 0, 0, targetCanvas.width, targetCanvas.height);
    }
  }
}

let _sharedInstance = null;
export function getSharedCompositor() {
  if (!_sharedInstance) {
    _sharedInstance = new SharedWebGLCompositor();
  }
  return _sharedInstance;
}

/**
 * Generates crisp WebGL thumbnail data URLs for all curated Look presets using the
 * shared compositor (zero extra WebGL contexts!).
 */
export function generateLookThumbnails(presets, stateFactory, width = 220, height = 146) {
  const target = document.createElement('canvas');
  target.width = width;
  target.height = height;
  const map = {};
  try {
    const compositor = getSharedCompositor();
    for (const preset of presets) {
      const s = stateFactory(preset);
      const fakeFrame = {
        id: `thumb-${preset.id}`,
        type: 'frame',
        fillType: 'shader',
        colors: s.colors,
        gradient: s.gradient,
        motion: s.motion,
        effects: s.effects,
        regions: [],
      };
      compositor.renderNodeToCanvas2D(fakeFrame, target, 2.4, [0.5, 0.5], null);
      map[preset.id] = target.toDataURL('image/jpeg', 0.85);
    }
  } catch (err) {
    console.error('Thumbnail generation failed:', err);
  }
  return map;
}
