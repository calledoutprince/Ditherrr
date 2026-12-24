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
} from './shaders';

const GRADIENT_TYPE_INDEX = {
  marble: 0,
  aura: 1,
  sunburst: 2,
  plasma: 3,
  linear: 4,
  radial: 5,
};

const MOTION_MODE_INDEX = {
  flow: 0,
  drift: 1,
  swirl: 2,
};

const BLEND_MODE_INDEX = {
  normal: 0,
  multiply: 1,
  screen: 2,
  overlay: 3,
  softLight: 4,
  difference: 5,
};

const DITHER_MODE_INDEX = {
  bayer4: 0,
  bayer8: 1,
  halftone: 2,
  bluenoise: 3,
};

const BLUR_MODE_INDEX = {
  gaussian: 0,
  radial: 1,
  directional: 2,
};

const ASCII_COLOR_INDEX = {
  mono: 0,
  tint: 1,
  original: 2,
};

const HALFTONE_SHAPE_INDEX = {
  circle: 0,
  diamond: 1,
  square: 2,
  led: 3,
};

const LIQUID_PATTERN_INDEX = {
  liquid: 0,
  fluted: 1,
  tiles: 2,
  web: 3,
};

const BRICK_STYLE_INDEX = {
  lego: 0,
  hexBeads: 1,
  tiles: 2,
};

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
  return {
    program,
    posLoc: gl.getAttribLocation(program, 'a_pos'),
    uniforms: {},
  };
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
  ctx.font = 'bold 52px "SF Mono", "Menlo", "Consolas", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < glyphs.length; i++) {
    ctx.fillText(glyphs[i], i * cellW + cellW / 2, cellH / 2 + 2);
  }
  return canvas;
}

export class WebGLPipeline {
  constructor(canvas) {
    this.canvas = canvas;
    const opts = { preserveDrawingBuffer: true, antialias: true, premultipliedAlpha: false };
    this.gl = canvas.getContext('webgl2', opts) || canvas.getContext('webgl', opts);
    if (!this.gl) {
      throw new Error('WebGL is not supported in this browser.');
    }

    const gl = this.gl;
    this.programs = {};
    this.fbos = [null, null];
    this.textures = [null, null];
    this.fboWidth = 0;
    this.fboHeight = 0;
    this.overlayTexture = null;
    this.overlaySize = [1, 1];
    this.hasOverlayImage = false;

    // Shared fullscreen quad
    this.quadBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    // Pre-compile all shader programs
    for (const [name, frag] of Object.entries(FRAGMENT_SHADERS)) {
      this.programs[name] = createProgram(gl, FULLSCREEN_VERT, frag, name);
    }

    // Build monospace ASCII glyph atlas texture
    this.glyphAtlas = gl.createTexture();
    const atlasCanvas = createGlyphAtlasCanvas();
    gl.bindTexture(gl.TEXTURE_2D, this.glyphAtlas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCanvas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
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
    if (this.fboWidth === width && this.fboHeight === height && this.fbos[0] && this.fbos[1]) {
      return;
    }
    const gl = this.gl;
    for (let i = 0; i < 2; i++) {
      if (this.fbos[i]) gl.deleteFramebuffer(this.fbos[i]);
      if (this.textures[i]) gl.deleteTexture(this.textures[i]);

      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);

      this.textures[i] = tex;
      this.fbos[i] = fbo;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.fboWidth = width;
    this.fboHeight = height;
  }

  setOverlayImage(imgElement) {
    const gl = this.gl;
    if (!imgElement) {
      this.clearOverlayImage();
      return;
    }
    if (!this.overlayTexture) {
      this.overlayTexture = gl.createTexture();
    }
    gl.bindTexture(gl.TEXTURE_2D, this.overlayTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imgElement);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.overlaySize = [imgElement.naturalWidth || imgElement.width || 1, imgElement.naturalHeight || imgElement.height || 1];
    this.hasOverlayImage = true;
  }

  clearOverlayImage() {
    if (this.overlayTexture) {
      this.gl.deleteTexture(this.overlayTexture);
      this.overlayTexture = null;
    }
    this.hasOverlayImage = false;
  }

  _drawQuad(entry) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    gl.enableVertexAttribArray(entry.posLoc);
    gl.vertexAttribPointer(entry.posLoc, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  _bindInputTexture(entry, readTex) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, readTex);
    gl.uniform1i(this._getUniform(entry, 'u_texture'), 0);
  }

  _applyEffectUniforms(id, entry, params, width, height, timeSeconds, pointerUV) {
    const gl = this.gl;
    const u = (name) => this._getUniform(entry, name);

    switch (id) {
      case 'imageOverlay':
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, this.overlayTexture);
        gl.uniform1i(u('u_overlay'), 1);
        gl.uniform2f(u('u_resolution'), width, height);
        gl.uniform2f(u('u_imageSize'), this.overlaySize[0], this.overlaySize[1]);
        gl.uniform1f(u('u_opacity'), params.opacity ?? 1);
        gl.uniform1i(u('u_blendMode'), BLEND_MODE_INDEX[params.blendMode] ?? 0);
        gl.uniform1i(u('u_fit'), params.fit === 'contain' ? 1 : 0);
        gl.uniform1f(u('u_scale'), params.scale ?? 1);
        break;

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
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, this.glyphAtlas);
        gl.uniform1i(u('u_glyphAtlas'), 1);
        gl.uniform2f(u('u_resolution'), width, height);
        gl.uniform1f(u('u_cellSize'), params.cellSize ?? 10);
        gl.uniform1f(u('u_contrast'), params.contrast ?? 1.35);
        gl.uniform1i(u('u_colorMode'), ASCII_COLOR_INDEX[params.colorMode] ?? 0);
        gl.uniform1f(u('u_bgOpacity'), params.bgOpacity ?? 0.96);
        const tint = hexToVec3(params.tintColor, [0.9, 0.92, 0.95]);
        gl.uniform3f(u('u_tintColor'), tint[0], tint[1], tint[2]);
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
        break;

      case 'bricks':
        gl.uniform2f(u('u_resolution'), width, height);
        gl.uniform1i(u('u_style'), BRICK_STYLE_INDEX[params.style] ?? 0);
        gl.uniform1f(u('u_columns'), params.columns ?? 28);
        gl.uniform1f(u('u_bevel'), params.bevel ?? 0.62);
        gl.uniform1f(u('u_studDepth'), params.studDepth ?? 0.85);
        gl.uniform1f(u('u_gloss'), params.gloss ?? 0.72);
        break;

      default:
        break;
    }
  }

  render(state, timeSeconds = 0, pointerUV = [0.5, 0.5]) {
    const gl = this.gl;
    const width = Math.max(1, this.canvas.width);
    const height = Math.max(1, this.canvas.height);
    gl.viewport(0, 0, width, height);

    const activeEffects = (state.effects?.order || []).filter((id) => {
      const item = state.effects?.items?.[id];
      if (!item?.enabled) return false;
      if (id === 'imageOverlay' && !this.hasOverlayImage) return false;
      return Boolean(this.programs[id]);
    });

    if (activeEffects.length > 0) {
      this._ensureFBOs(width, height);
    }

    // Pass 0: procedural gradient
    const gradEntry = this.programs.gradient;
    const isFinalPass0 = activeEffects.length === 0;
    gl.bindFramebuffer(gl.FRAMEBUFFER, isFinalPass0 ? null : this.fbos[0]);
    gl.useProgram(gradEntry.program);

    const g = state.gradient || {};
    const m = state.motion || {};
    const colors = state.colors || ['#1B82E6', '#A5E4F7', '#FDEBB8', '#F09235', '#449A40'];
    const c = (idx) => hexToVec3(colors[idx % colors.length]);

    gl.uniform2f(this._getUniform(gradEntry, 'u_resolution'), width, height);
    gl.uniform1f(this._getUniform(gradEntry, 'u_time'), timeSeconds * (m.speed ?? 0.85));
    gl.uniform2f(this._getUniform(gradEntry, 'u_pointer'), pointerUV[0], pointerUV[1]);
    gl.uniform1f(this._getUniform(gradEntry, 'u_interactive'), m.interactive ? 1 : 0);
    gl.uniform1i(this._getUniform(gradEntry, 'u_type'), GRADIENT_TYPE_INDEX[g.type] ?? 0);
    gl.uniform1i(this._getUniform(gradEntry, 'u_motionMode'), MOTION_MODE_INDEX[m.mode] ?? 0);
    gl.uniform1f(this._getUniform(gradEntry, 'u_scale'), g.scale ?? 1.25);
    gl.uniform1f(this._getUniform(gradEntry, 'u_warp'), g.warp ?? 2.2);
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

    // Ping-pong post-processing passes
    let readIdx = 0;
    for (let i = 0; i < activeEffects.length; i++) {
      const id = activeEffects[i];
      const entry = this.programs[id];
      const isLast = i === activeEffects.length - 1;
      const writeIdx = 1 - readIdx;

      gl.bindFramebuffer(gl.FRAMEBUFFER, isLast ? null : this.fbos[writeIdx]);
      gl.useProgram(entry.program);
      this._bindInputTexture(entry, this.textures[readIdx]);
      this._applyEffectUniforms(
        id,
        entry,
        state.effects.items[id].params || {},
        width,
        height,
        timeSeconds,
        pointerUV
      );
      this._drawQuad(entry);
      readIdx = writeIdx;
    }
  }

  renderToDataURL(state, timeSeconds, width, height, mimeType = 'image/png', quality = 0.94) {
    const prevW = this.canvas.width;
    const prevH = this.canvas.height;
    this.canvas.width = width;
    this.canvas.height = height;
    this.render(state, timeSeconds, [0.5, 0.5]);
    const url = this.canvas.toDataURL(mimeType, quality);
    this.canvas.width = prevW;
    this.canvas.height = prevH;
    this.render(state, timeSeconds, [0.5, 0.5]);
    return url;
  }

  destroy() {
    const gl = this.gl;
    if (!gl) return;
    for (const entry of Object.values(this.programs)) {
      if (entry?.program) gl.deleteProgram(entry.program);
    }
    for (let i = 0; i < 2; i++) {
      if (this.fbos[i]) gl.deleteFramebuffer(this.fbos[i]);
      if (this.textures[i]) gl.deleteTexture(this.textures[i]);
    }
    if (this.glyphAtlas) gl.deleteTexture(this.glyphAtlas);
    if (this.overlayTexture) gl.deleteTexture(this.overlayTexture);
    if (this.quadBuffer) gl.deleteBuffer(this.quadBuffer);
    this.programs = {};
  }
}

/**
 * Generates crisp WebGL-rendered thumbnail data URLs for all presets using a single
 * temporary offscreen canvas and context.
 */
export function generatePresetThumbnails(presets, stateFactory, width = 220, height = 146) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const thumbnails = {};
  let pipeline = null;

  try {
    pipeline = new WebGLPipeline(canvas);
    for (const preset of presets) {
      const presetState = stateFactory(preset);
      pipeline.render(presetState, 2.4, [0.5, 0.5]);
      thumbnails[preset.id] = canvas.toDataURL('image/jpeg', 0.86);
    }
  } catch (err) {
    console.error('Failed to generate preset thumbnails:', err);
  } finally {
    if (pipeline) pipeline.destroy();
  }

  return thumbnails;
}
