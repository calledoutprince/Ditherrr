/**
 * GLSL ES 1.00 vertex & fragment shaders for the real-time Ditherrr WebGL pipeline.
 * All shaders compile cleanly on both WebGL2 and WebGL1 contexts.
 */

export const FULLSCREEN_VERT = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const NOISE_GLSL = `
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    value += amp * vnoise(p);
    p = rot * p * 2.02;
    amp *= 0.5;
  }
  return value;
}

vec3 samplePalette5(float t, vec3 c0, vec3 c1, vec3 c2, vec3 c3, vec3 c4) {
  t = clamp(t, 0.0, 1.0) * 4.0;
  if (t < 1.0) return mix(c0, c1, smoothstep(0.0, 1.0, t));
  if (t < 2.0) return mix(c1, c2, smoothstep(0.0, 1.0, t - 1.0));
  if (t < 3.0) return mix(c2, c3, smoothstep(0.0, 1.0, t - 2.0));
  return mix(c3, c4, smoothstep(0.0, 1.0, t - 3.0));
}

float luma(vec3 c) {
  return dot(c, vec3(0.299, 0.587, 0.114));
}

vec2 rot2d(vec2 p, float a) {
  float s = sin(a);
  float c = cos(a);
  return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}
`;

export const GRADIENT_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_pointer;
uniform float u_interactive;
uniform int u_type; // 0 marble, 1 aura, 2 sunburst, 3 plasma, 4 linear, 5 radial
uniform int u_motionMode; // 0 flow, 1 drift, 2 swirl
uniform float u_scale;
uniform float u_warp;
uniform float u_angle;
uniform float u_contrast;
uniform float u_brightness;
uniform float u_seed;
uniform vec3 u_c0;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_c3;
uniform vec3 u_c4;

${NOISE_GLSL}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 uv = v_uv - 0.5;
  uv.x *= aspect;

  vec2 ptr = u_pointer - 0.5;
  ptr.x *= aspect;
  if (u_interactive > 0.5) {
    float d = length(uv - ptr);
    uv += (uv - ptr) * 0.08 * exp(-d * 4.0);
  }

  vec2 p = rot2d(uv, radians(u_angle)) * u_scale;
  float t = u_time;
  if (u_motionMode == 1) {
    p += vec2(t * 0.14, -t * 0.09);
  } else if (u_motionMode == 2) {
    float dist = length(p);
    p = rot2d(p, t * 0.2 + dist * 0.35);
  }

  vec2 seedVec = vec2(u_seed * 1.37, u_seed * 2.13);
  float val = 0.5;

  if (u_type == 0) {
    // Organic domain-warped marble spanning the full [0, 1] palette range
    vec2 q = vec2(
      fbm(p + seedVec + vec2(0.0, t * 0.12)),
      fbm(p + seedVec + vec2(5.2, 1.3 - t * 0.09))
    );
    vec2 r = vec2(
      fbm(p + u_warp * q + vec2(1.7, 9.2) + t * 0.08),
      fbm(p + u_warp * q + vec2(8.3, 2.8) - t * 0.07)
    );
    float f = fbm(p + u_warp * r * 0.72);
    float wave = sin(p.x * 1.9 + p.y * 1.15 + (f - 0.46) * 7.8 + (q.x - r.y) * 4.2);
    val = clamp(0.5 + 0.5 * wave, 0.0, 1.0);
  } else if (u_type == 1) {
    // Soft radial mesh aura blobs
    vec2 b0 = vec2(sin(t * 0.35 + u_seed) * 0.48, cos(t * 0.27 + u_seed) * 0.38);
    vec2 b1 = vec2(cos(t * 0.31 + u_seed * 1.4) * 0.52, sin(t * 0.22 + u_seed) * 0.42);
    vec2 b2 = vec2(sin(t * 0.24 - u_seed) * 0.42, sin(t * 0.39 + u_seed * 0.7) * 0.48);
    vec2 b3 = vec2(cos(t * 0.29 + u_seed * 2.0) * 0.44, -cos(t * 0.33 + u_seed) * 0.38);
    vec2 b4 = vec2(sin(t * 0.19 + u_seed * 1.1) * 0.22, cos(t * 0.26 - u_seed) * 0.25);
    float w0 = exp(-dot(uv - b0, uv - b0) * 4.2);
    float w1 = exp(-dot(uv - b1, uv - b1) * 3.8);
    float w2 = exp(-dot(uv - b2, uv - b2) * 4.4);
    float w3 = exp(-dot(uv - b3, uv - b3) * 4.0);
    float w4 = exp(-dot(uv - b4, uv - b4) * 3.6);
    float wSum = max(w0 + w1 + w2 + w3 + w4, 0.001);
    vec3 mesh = (u_c0 * w0 + u_c1 * w1 + u_c2 * w2 + u_c3 * w3 + u_c4 * w4) / wSum;
    mesh = (mesh - 0.5) * u_contrast + 0.5 + u_brightness;
    gl_FragColor = vec4(clamp(mesh, 0.0, 1.0), 1.0);
    return;
  } else if (u_type == 2) {
    // Sunburst spiral rays
    float r = length(p);
    float a = atan(p.y, p.x);
    float twist = fbm(p * 1.1 + seedVec + t * 0.1) * u_warp * 1.1;
    val = 0.5 + 0.5 * sin(a * 6.0 + r * 3.5 + twist - t * 0.35);
  } else if (u_type == 3) {
    // Fluid plasma interference
    float v = sin(p.x * 2.6 + t * 0.4 + u_seed);
    v += sin(p.y * 2.8 - t * 0.3 + u_seed * 0.7);
    v += sin((p.x + p.y) * 2.1 + t * 0.25);
    v += sin(length(p * 3.0) - t * 0.5 + u_warp * fbm(p + t * 0.08));
    val = clamp(v / 8.0 + 0.5, 0.0, 1.0);
  } else if (u_type == 4) {
    // Smooth linear band gradient with subtle organic warp
    float w = (fbm(p * 1.3 + seedVec + t * 0.08) - 0.5) * u_warp * 0.28;
    val = clamp(p.x * 0.65 + 0.5 + w, 0.0, 1.0);
  } else {
    // Radial rings
    float r = length(p * 1.35);
    float w = (fbm(p * 1.6 + seedVec + t * 0.1) - 0.5) * u_warp * 0.2;
    val = clamp(0.5 + 0.5 * cos(r * 6.2 - t * 0.55 + w * 4.0), 0.0, 1.0);
  }

  vec3 col = samplePalette5(val, u_c0, u_c1, u_c2, u_c3, u_c4);
  col = (col - 0.5) * u_contrast + 0.5 + u_brightness;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const IMAGE_OVERLAY_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform sampler2D u_overlay;
uniform vec2 u_resolution;
uniform vec2 u_imageSize;
uniform float u_opacity;
uniform int u_blendMode; // 0 normal, 1 multiply, 2 screen, 3 overlay, 4 softLight, 5 difference
uniform int u_fit; // 0 cover, 1 contain
uniform float u_scale;

vec3 blendColor(vec3 base, vec3 top, int mode) {
  if (mode == 1) return base * top;
  if (mode == 2) return 1.0 - (1.0 - base) * (1.0 - top);
  if (mode == 3) {
    return vec3(
      base.r < 0.5 ? 2.0 * base.r * top.r : 1.0 - 2.0 * (1.0 - base.r) * (1.0 - top.r),
      base.g < 0.5 ? 2.0 * base.g * top.g : 1.0 - 2.0 * (1.0 - base.g) * (1.0 - top.g),
      base.b < 0.5 ? 2.0 * base.b * top.b : 1.0 - 2.0 * (1.0 - base.b) * (1.0 - top.b)
    );
  }
  if (mode == 4) {
    return (1.0 - 2.0 * top) * base * base + 2.0 * top * base;
  }
  if (mode == 5) return abs(base - top);
  return top;
}

void main() {
  vec3 base = texture2D(u_texture, v_uv).rgb;
  float canvasAspect = u_resolution.x / max(u_resolution.y, 1.0);
  float imageAspect = u_imageSize.x / max(u_imageSize.y, 1.0);

  vec2 uv = v_uv - 0.5;
  uv /= max(u_scale, 0.01);
  if (u_fit == 0) {
    if (canvasAspect > imageAspect) uv.y *= imageAspect / canvasAspect;
    else uv.x *= canvasAspect / imageAspect;
  } else {
    if (canvasAspect > imageAspect) uv.x *= canvasAspect / imageAspect;
    else uv.y *= imageAspect / canvasAspect;
  }
  uv += 0.5;

  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    gl_FragColor = vec4(base, 1.0);
    return;
  }

  vec4 ov = texture2D(u_overlay, vec2(uv.x, 1.0 - uv.y));
  vec3 blended = blendColor(base, ov.rgb, u_blendMode);
  vec3 outCol = mix(base, blended, ov.a * u_opacity);
  gl_FragColor = vec4(clamp(outCol, 0.0, 1.0), 1.0);
}
`;

export const VIGNETTE_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform float u_intensity;
uniform float u_radius;
uniform float u_softness;

void main() {
  vec3 col = texture2D(u_texture, v_uv).rgb;
  float dist = length((v_uv - 0.5) * 1.4142);
  float vig = smoothstep(u_radius, u_radius - max(u_softness, 0.02), dist);
  col *= mix(1.0, vig, u_intensity);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const GRAIN_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform vec2 u_resolution;
uniform float u_time;
uniform float u_intensity;
uniform float u_size;
uniform float u_monochrome;
uniform float u_animated;

${NOISE_GLSL}

void main() {
  vec3 col = texture2D(u_texture, v_uv).rgb;
  vec2 cell = floor(v_uv * u_resolution / max(u_size, 0.5));
  float t = u_animated > 0.5 ? floor(u_time * 24.0) * 0.73 : 0.0;
  float nR = hash21(cell + vec2(t, t * 0.41)) - 0.5;
  vec3 noise = u_monochrome > 0.5
    ? vec3(nR)
    : vec3(nR, hash21(cell + vec2(17.1 + t, 3.7)) - 0.5, hash21(cell + vec2(5.3, 29.4 + t)) - 0.5);
  gl_FragColor = vec4(clamp(col + noise * u_intensity, 0.0, 1.0), 1.0);
}
`;

export const DITHER_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform vec2 u_resolution;
uniform int u_mode; // 0 bayer4, 1 bayer8, 2 halftone, 3 bluenoise
uniform float u_scale;
uniform float u_levels;
uniform float u_monochrome;
uniform float u_contrast;

${NOISE_GLSL}

float bayer2(vec2 p) {
  p = mod(floor(p), 2.0);
  if (p.y < 0.5) return p.x < 0.5 ? 0.0 : 2.0;
  return p.x < 0.5 ? 3.0 : 1.0;
}

float bayer4(vec2 p) {
  return (4.0 * bayer2(p) + bayer2(p * 0.5)) / 16.0;
}

float bayer8(vec2 p) {
  return (4.0 * bayer4(p) * 16.0 + bayer2(p * 0.25)) / 64.0;
}

void main() {
  vec2 px = v_uv * u_resolution;
  vec2 cell = floor(px / max(u_scale, 1.0));
  vec2 sampleUv = (cell + 0.5) * max(u_scale, 1.0) / u_resolution;
  vec3 col = texture2D(u_texture, clamp(sampleUv, 0.0, 1.0)).rgb;
  col = clamp((col - 0.5) * u_contrast + 0.5, 0.0, 1.0);

  float threshold = 0.5;
  if (u_mode == 0) {
    threshold = bayer4(cell);
  } else if (u_mode == 1) {
    threshold = bayer8(cell);
  } else if (u_mode == 2) {
    vec2 f = fract(px / max(u_scale * 2.0, 1.0)) - 0.5;
    threshold = clamp(length(f) * 1.4142, 0.0, 1.0);
  } else {
    threshold = hash21(cell + vec2(3.17, 11.43));
  }

  float steps = max(u_levels - 1.0, 1.0);
  if (u_monochrome > 0.5) {
    float g = luma(col);
    float q = floor(g * steps + threshold) / steps;
    gl_FragColor = vec4(vec3(clamp(q, 0.0, 1.0)), 1.0);
  } else {
    vec3 q = floor(col * steps + threshold) / steps;
    gl_FragColor = vec4(clamp(q, 0.0, 1.0), 1.0);
  }
}
`;

export const RGB_SPLIT_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform float u_amount;
uniform float u_angle;
uniform float u_radial;

void main() {
  vec2 dir;
  if (u_radial > 0.5) {
    dir = v_uv - 0.5;
  } else {
    float a = radians(u_angle);
    dir = vec2(cos(a), sin(a));
  }
  vec2 offset = dir * u_amount;
  float r = texture2D(u_texture, clamp(v_uv + offset, 0.0, 1.0)).r;
  float g = texture2D(u_texture, v_uv).g;
  float b = texture2D(u_texture, clamp(v_uv - offset, 0.0, 1.0)).b;
  gl_FragColor = vec4(r, g, b, 1.0);
}
`;

export const THIN_FILM_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform float u_time;
uniform float u_intensity;
uniform float u_thickness;
uniform float u_shift;

${NOISE_GLSL}

void main() {
  vec3 base = texture2D(u_texture, v_uv).rgb;
  float lum = luma(base);
  float phase = lum * u_thickness * 3.14159 + u_shift + u_time * 0.45 + length(v_uv - 0.5) * 2.2;
  vec3 irid = 0.5 + 0.5 * cos(phase + vec3(0.0, 2.094, 4.188));
  vec3 outCol = mix(base, mix(base, irid, 0.65) + irid * 0.25, u_intensity);
  gl_FragColor = vec4(clamp(outCol, 0.0, 1.0), 1.0);
}
`;

export const LIGHT_RAYS_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform float u_intensity;
uniform float u_decay;
uniform float u_density;
uniform vec2 u_center;

${NOISE_GLSL}

void main() {
  vec2 delta = (v_uv - u_center) * (u_density / 16.0);
  vec2 uv = v_uv;
  float illum = 1.0;
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    uv -= delta;
    vec3 s = texture2D(u_texture, clamp(uv, 0.0, 1.0)).rgb;
    float bright = smoothstep(0.35, 1.0, luma(s));
    acc += s * bright * illum * 0.14;
    illum *= u_decay;
  }
  vec3 base = texture2D(u_texture, v_uv).rgb;
  gl_FragColor = vec4(clamp(base + acc * u_intensity, 0.0, 1.0), 1.0);
}
`;

export const BLOOM_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform vec2 u_resolution;
uniform float u_intensity;
uniform float u_threshold;
uniform float u_radius;

${NOISE_GLSL}

void main() {
  vec3 base = texture2D(u_texture, v_uv).rgb;
  vec2 texel = u_radius / max(u_resolution, vec2(1.0));
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int x = -2; x <= 2; x++) {
    for (int y = -2; y <= 2; y++) {
      vec2 off = vec2(float(x), float(y)) * texel;
      float w = exp(-dot(vec2(float(x), float(y)), vec2(float(x), float(y))) * 0.28);
      vec3 s = texture2D(u_texture, clamp(v_uv + off, 0.0, 1.0)).rgb;
      float mask = smoothstep(u_threshold, 1.0, luma(s));
      sum += s * mask * w;
      total += w;
    }
  }
  vec3 glow = sum / max(total, 0.001);
  gl_FragColor = vec4(clamp(base + glow * u_intensity * 0.42, 0.0, 1.0), 1.0);
}
`;

export const BLUR_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform vec2 u_resolution;
uniform float u_radius;
uniform int u_mode; // 0 gaussian, 1 radial, 2 directional
uniform float u_angle;

void main() {
  vec2 texel = 1.0 / max(u_resolution, vec2(1.0));
  vec3 acc = vec3(0.0);
  float total = 0.0;

  if (u_mode == 0) {
    vec2 stepUv = texel * u_radius * 0.75;
    for (int x = -2; x <= 2; x++) {
      for (int y = -2; y <= 2; y++) {
        float w = exp(-float(x * x + y * y) * 0.22);
        acc += texture2D(u_texture, clamp(v_uv + vec2(float(x), float(y)) * stepUv, 0.0, 1.0)).rgb * w;
        total += w;
      }
    }
  } else {
    vec2 dir = u_mode == 1
      ? normalize((v_uv - 0.5) + vec2(0.0001)) * (length(v_uv - 0.5) * u_radius * 0.008)
      : vec2(cos(radians(u_angle)), sin(radians(u_angle))) * texel * u_radius * 1.4;
    for (int i = -4; i <= 4; i++) {
      float w = exp(-float(i * i) * 0.14);
      acc += texture2D(u_texture, clamp(v_uv + dir * float(i), 0.0, 1.0)).rgb * w;
      total += w;
    }
  }
  gl_FragColor = vec4(clamp(acc / max(total, 0.001), 0.0, 1.0), 1.0);
}
`;

export const ANALOG_SCREEN_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform float u_time;
uniform float u_scanlines;
uniform float u_lineCount;
uniform float u_curvature;
uniform float u_glitchBlinds;
uniform float u_phosphor;

${NOISE_GLSL}

void main() {
  vec2 uv = v_uv * 2.0 - 1.0;
  uv *= 1.0 + u_curvature * dot(uv, uv) * 0.35;
  uv = uv * 0.5 + 0.5;

  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    gl_FragColor = vec4(0.02, 0.02, 0.03, 1.0);
    return;
  }

  // Glitch blinds horizontal band displacement
  if (u_glitchBlinds > 0.01) {
    float band = floor(uv.y * 28.0);
    float bandRand = hash21(vec2(band, floor(u_time * 4.0) * 0.17));
    float blindWave = sin(uv.y * 95.0 + u_time * 2.2) * 0.5 + 0.5;
    float shift = (bandRand - 0.5) * 0.06 * u_glitchBlinds * step(0.45, blindWave);
    uv.x = clamp(uv.x + shift, 0.0, 1.0);
  }

  vec3 col = texture2D(u_texture, uv).rgb;
  float scan = 0.5 + 0.5 * sin(uv.y * u_lineCount * 3.14159);
  col *= mix(1.0, 0.55 + 0.45 * scan, u_scanlines);

  if (u_glitchBlinds > 0.01) {
    float blindMask = smoothstep(0.35, 0.65, sin(uv.y * 42.0 - u_time * 1.1) * 0.5 + 0.5);
    col = mix(col, col * vec3(0.75, 1.08, 0.92), blindMask * u_glitchBlinds * 0.35);
  }

  if (u_phosphor > 0.01) {
    float sub = mod(floor(uv.x * 360.0), 3.0);
    vec3 mask = sub < 1.0 ? vec3(1.12, 0.88, 0.88) : (sub < 2.0 ? vec3(0.88, 1.12, 0.88) : vec3(0.88, 0.88, 1.12));
    col *= mix(vec3(1.0), mask, u_phosphor);
  }

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const ASCII_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform sampler2D u_glyphAtlas;
uniform vec2 u_resolution;
uniform float u_cellSize;
uniform float u_contrast;
uniform int u_colorMode; // 0 mono, 1 tint, 2 original
uniform float u_bgOpacity;
uniform vec3 u_tintColor;
uniform vec3 u_bgColor;

${NOISE_GLSL}

void main() {
  vec2 px = v_uv * u_resolution;
  float cs = max(u_cellSize, 4.0);
  vec2 cell = floor(px / cs);
  vec2 localUv = fract(px / cs);
  vec2 sampleUv = (cell + 0.5) * cs / max(u_resolution, vec2(1.0));
  vec4 srcSample = texture2D(u_texture, clamp(sampleUv, 0.0, 1.0));
  vec3 src = srcSample.rgb;

  float lum = clamp((luma(src) - 0.5) * u_contrast + 0.5, 0.0, 1.0);
  float glyphIndex = floor(lum * 15.99);
  vec2 atlasUv = vec2((glyphIndex + localUv.x) / 16.0, localUv.y);
  float glyph = texture2D(u_glyphAtlas, atlasUv).r;

  vec3 fg = vec3(1.0);
  if (u_colorMode == 1) fg = u_tintColor;
  else if (u_colorMode == 2) fg = clamp(src * 1.25, 0.0, 1.0);

  vec3 bg = mix(src * 0.15, u_bgColor, u_bgOpacity);
  vec3 outCol = mix(bg, fg, glyph * (0.3 + 0.7 * lum));
  gl_FragColor = vec4(clamp(outCol, 0.0, 1.0), srcSample.a);
}
`;

export const LINE_SCREEN_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform float u_density;
uniform float u_angle;
uniform float u_contrast;
uniform float u_crosshatch;
uniform float u_mix;

${NOISE_GLSL}

void main() {
  vec3 src = texture2D(u_texture, v_uv).rgb;
  float lum = clamp((luma(src) - 0.5) * u_contrast + 0.5, 0.0, 1.0);

  vec2 p1 = rot2d(v_uv - 0.5, radians(u_angle));
  float line1 = abs(sin(p1.x * u_density * 3.14159));
  float mask1 = smoothstep(lum * 0.92 - 0.06, lum * 0.92 + 0.06, line1);

  float ink = mask1;
  if (u_crosshatch > 0.5) {
    vec2 p2 = rot2d(v_uv - 0.5, radians(u_angle + 90.0));
    float line2 = abs(sin(p2.x * u_density * 3.14159));
    float mask2 = smoothstep(lum * 1.05 - 0.25, lum * 1.05 - 0.05, line2);
    ink = min(ink, mix(1.0, mask2, smoothstep(0.55, 0.1, lum)));
  }

  vec3 inkCol = src * 0.35;
  vec3 paperCol = mix(src * 1.18, vec3(0.92, 0.92, 0.95), 0.18);
  vec3 engraved = mix(inkCol, paperCol, ink);
  gl_FragColor = vec4(clamp(mix(src, engraved, u_mix), 0.0, 1.0), 1.0);
}
`;

export const HALFTONE_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform vec2 u_resolution;
uniform float u_dotSize;
uniform float u_angle;
uniform int u_shape; // 0 circle, 1 diamond, 2 square, 3 led
uniform float u_contrast;
uniform float u_darkBg;
uniform float u_mix;

${NOISE_GLSL}

void main() {
  vec2 px = v_uv * u_resolution;
  vec2 center = u_resolution * 0.5;
  float a = radians(u_angle);
  vec2 rp = rot2d(px - center, a);
  float ds = max(u_dotSize, 3.0);
  vec2 cell = floor(rp / ds);
  vec2 f = fract(rp / ds) - 0.5;

  vec2 samplePx = rot2d((cell + 0.5) * ds, -a) + center;
  vec3 src = texture2D(u_texture, clamp(samplePx / max(u_resolution, vec2(1.0)), 0.0, 1.0)).rgb;
  float lum = clamp((luma(src) - 0.5) * u_contrast + 0.5, 0.0, 1.0);

  float d = 0.0;
  if (u_shape == 0) {
    d = length(f);
  } else if (u_shape == 1) {
    d = abs(f.x) + abs(f.y);
  } else if (u_shape == 2) {
    d = max(abs(f.x), abs(f.y));
  } else {
    // LED matrix: crisp rounded glowing diode square
    vec2 q = abs(f) - vec2(0.24);
    d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) + 0.24;
  }

  float radius = mix(0.08, 0.52, lum);
  float edge = 0.06;
  float dotMask = 1.0 - smoothstep(radius - edge, radius + edge, d);

  if (u_shape == 3) {
    float ledMask = 1.0 - smoothstep(0.32, 0.42, max(abs(f.x), abs(f.y)));
    vec3 ledCol = src * (0.4 + 1.2 * lum) + vec3(0.15) * lum * smoothstep(0.3, 0.0, length(f));
    vec3 bg = vec3(0.015, 0.018, 0.024);
    vec3 outCol = mix(bg, ledCol, ledMask * smoothstep(0.08, 0.45, lum));
    gl_FragColor = vec4(clamp(mix(src, outCol, u_mix), 0.0, 1.0), 1.0);
    return;
  }

  vec3 bg = u_darkBg > 0.5 ? vec3(0.03, 0.03, 0.04) : vec3(0.96, 0.96, 0.94);
  vec3 fg = u_darkBg > 0.5 ? clamp(src * 1.22, 0.0, 1.0) : src;
  vec3 patterned = mix(bg, fg, dotMask);
  gl_FragColor = vec4(clamp(mix(src, patterned, u_mix), 0.0, 1.0), 1.0);
}
`;

export const WATER_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform float u_time;
uniform vec2 u_pointer;
uniform float u_amplitude;
uniform float u_frequency;
uniform float u_speed;
uniform float u_caustics;
uniform float u_concentric;

${NOISE_GLSL}

void main() {
  float t = u_time * u_speed;
  vec2 offset = vec2(0.0);
  float caustic = 0.0;

  if (u_concentric > 0.5) {
    vec2 p1 = v_uv - vec2(0.35, 0.48);
    vec2 p2 = v_uv - vec2(0.68, 0.55);
    vec2 p3 = v_uv - u_pointer;
    float d1 = length(p1) * u_frequency * 3.14;
    float d2 = length(p2) * u_frequency * 3.14;
    float d3 = length(p3) * u_frequency * 2.6;
    float wave = sin(d1 - t * 2.4) + sin(d2 - t * 2.0) + 0.55 * sin(d3 - t * 3.0);
    offset = vec2(
      cos(d1 - t * 2.4) * p1.x + cos(d2 - t * 2.0) * p2.x,
      cos(d1 - t * 2.4) * p1.y + cos(d2 - t * 2.0) * p2.y
    ) * u_amplitude * 1.8;
    caustic = pow(max(0.0, wave * 0.4 + 0.5), 4.0);
  } else {
    float n1 = fbm(v_uv * u_frequency * 0.5 + vec2(t * 0.35, -t * 0.25));
    float n2 = fbm(v_uv * u_frequency * 0.55 + vec2(-t * 0.28, t * 0.32) + vec2(4.2, 1.7));
    offset = vec2(n1 - 0.5, n2 - 0.5) * u_amplitude * 2.4;
    float ridge = abs(n1 - n2);
    caustic = pow(clamp(1.0 - ridge * 4.5, 0.0, 1.0), 3.0);
  }

  vec3 col = texture2D(u_texture, clamp(v_uv + offset, 0.0, 1.0)).rgb;
  col += vec3(0.95, 0.98, 1.0) * caustic * u_caustics * 0.6;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const LIQUID_GLASS_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform vec2 u_resolution;
uniform float u_time;
uniform int u_pattern; // 0 liquid, 1 fluted, 2 tiles, 3 web
uniform float u_scale;
uniform float u_refraction;
uniform float u_dispersion;
uniform float u_highlight;
uniform vec2 u_pointer;
uniform float u_hoverClear;
uniform float u_clearRadius;

${NOISE_GLSL}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 offset = vec2(0.0);
  float spec = 0.0;

  if (u_pattern == 0) {
    // Organic liquid glass lenses
    vec2 p = v_uv * vec2(aspect, 1.0) * u_scale * 0.5;
    float n = fbm(p + u_time * 0.12);
    float nx = fbm(p + vec2(0.08, 0.0) + u_time * 0.12) - n;
    float ny = fbm(p + vec2(0.0, 0.08) + u_time * 0.12) - n;
    offset = vec2(nx, ny) * u_refraction * 0.35;
    spec = smoothstep(0.02, 0.16, length(vec2(nx, ny)) * 2.2);
  } else if (u_pattern == 1) {
    // Fluted glass ribs with crisp specular edges
    vec2 cell = fract(v_uv * vec2(u_scale * 1.4, u_scale * 0.85)) - 0.5;
    offset = vec2(sin(cell.x * 6.28318), sin(cell.y * 6.28318) * 0.25) * u_refraction * 0.045;
    float edge = smoothstep(0.32, 0.49, abs(cell.x)) + smoothstep(0.38, 0.495, abs(cell.y)) * 0.55;
    spec = clamp(edge * 0.9 + pow(max(0.0, 1.0 - abs(cell.x + 0.15) * 4.0), 4.0) * 0.45, 0.0, 1.0);
  } else if (u_pattern == 2) {
    // Faceted glass tiles (Amethyst Tiles look)
    vec2 grid = v_uv * vec2(u_scale * aspect, u_scale);
    vec2 cell = fract(grid) - 0.5;
    vec2 id = floor(grid);
    float tilt = hash21(id) - 0.5;
    offset = (cell * 0.8 + vec2(tilt, -tilt) * 0.5) * u_refraction * 0.055;
    float bevel = smoothstep(0.36, 0.49, max(abs(cell.x), abs(cell.y)));
    float glint = pow(max(0.0, dot(normalize(vec2(-cell.x, cell.y) + 0.001), normalize(vec2(-0.7, 0.7)))), 5.0);
    spec = clamp(bevel * 0.55 + glint * 0.4, 0.0, 1.0);
  } else {
    // Voronoi-like cracked light web (Light Web look)
    vec2 grid = v_uv * vec2(aspect, 1.0) * u_scale * 0.75;
    vec2 n = floor(grid);
    vec2 f = fract(grid);
    float md = 8.0;
    float md2 = 8.0;
    vec2 bestOff = vec2(0.0);
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        vec2 o = vec2(hash21(n + g), hash21(n + g + vec2(19.1, 7.3)));
        o = 0.5 + 0.4 * sin(u_time * 0.4 + 6.2831 * o);
        vec2 r = g + o - f;
        float d = length(r);
        if (d < md) {
          md2 = md;
          md = d;
          bestOff = r;
        } else if (d < md2) {
          md2 = d;
        }
      }
    }
    float edge = 1.0 - smoothstep(0.0, 0.09, md2 - md);
    offset = bestOff * u_refraction * 0.06;
    spec = edge;
  }

  vec2 disp = offset * u_dispersion * 0.65;
  float r = texture2D(u_texture, clamp(v_uv + offset + disp, 0.0, 1.0)).r;
  float g = texture2D(u_texture, clamp(v_uv + offset, 0.0, 1.0)).g;
  float b = texture2D(u_texture, clamp(v_uv + offset - disp, 0.0, 1.0)).b;
  vec3 col = vec3(r, g, b);
  col += vec3(0.95, 0.94, 1.0) * spec * u_highlight * 0.48;
  if (u_hoverClear > 0.5) {
    vec4 orig = texture2D(u_texture, v_uv);
    float dPtr = length((v_uv - u_pointer) * vec2(aspect, 1.0));
    float clearMask = 1.0 - smoothstep(u_clearRadius * 0.45, max(u_clearRadius, 0.06), dPtr);
    col = mix(col, orig.rgb, clearMask);
  }
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), texture2D(u_texture, v_uv).a);
}
`;

export const BRICKS_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform vec2 u_resolution;
uniform int u_style; // 0 lego, 1 hexBeads, 2 tiles
uniform float u_columns;
uniform float u_bevel;
uniform float u_studDepth;
uniform float u_gloss;

${NOISE_GLSL}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  float cols = max(u_columns, 6.0);
  vec2 grid = vec2(cols, cols / max(aspect, 0.25));

  if (u_style == 0) {
    // 3D LEGO stud bricks — unmistakable tactile blocks matching the reference screenshot
    vec2 cell = floor(v_uv * grid);
    vec2 f = fract(v_uv * grid) - 0.5;
    vec2 sampleUv = (cell + 0.5) / grid;
    vec3 base = texture2D(u_texture, clamp(sampleUv, 0.0, 1.0)).rgb;

    // Slight per-brick micro-variation so adjacent same-colored bricks still feel physical
    float brickTone = (hash21(cell) - 0.5) * 0.025;
    base = clamp(base + brickTone, 0.0, 1.0);

    // Subtle top-left bevel lighting on the brick body
    float edgeDist = 0.5 - max(abs(f.x), abs(f.y));
    float seam = smoothstep(0.0, 0.055, edgeDist);
    float bevelLight = 0.0;
    float bevelWidth = 0.14 * u_bevel + 0.02;
    if (f.y > 0.5 - bevelWidth) bevelLight += 0.22 * u_bevel;
    if (f.x < -0.5 + bevelWidth) bevelLight += 0.18 * u_bevel;
    if (f.y < -0.5 + bevelWidth) bevelLight -= 0.24 * u_bevel;
    if (f.x > 0.5 - bevelWidth) bevelLight -= 0.20 * u_bevel;

    // Centered circular 3D stud
    float studR = 0.29;
    float dStud = length(f);
    vec2 shadowPos = f - vec2(0.06, -0.07);
    float dShadow = length(shadowPos);
    float studShadow = (1.0 - smoothstep(studR - 0.04, studR + 0.11, dShadow)) * smoothstep(studR - 0.02, studR + 0.03, dStud);

    vec3 col = base * (0.94 + bevelLight * 0.55);
    col *= mix(0.68, 1.0, seam);
    col *= 1.0 - studShadow * 0.26 * u_studDepth;

    // Raised stud cap & cylindrical side shading
    float studMask = 1.0 - smoothstep(studR - 0.025, studR + 0.015, dStud);
    if (studMask > 0.001) {
      vec2 n = f / max(studR, 0.001);
      float z = sqrt(max(0.0, 1.0 - clamp(dot(n, n), 0.0, 1.0)));
      vec3 normal = normalize(vec3(n.x * 0.72, n.y * 0.72, z + 0.35));
      vec3 lightDir = normalize(vec3(-0.55, 0.65, 0.72));
      float diff = max(dot(normal, lightDir), 0.0);
      float spec = pow(max(dot(reflect(-lightDir, normal), vec3(0.0, 0.0, 1.0)), 0.0), 18.0);
      float rim = smoothstep(0.76, 0.96, length(n));
      vec3 studCol = base * (0.78 + 0.34 * diff) + vec3(1.0) * (spec * 0.42 * u_gloss);
      studCol *= 1.0 - rim * 0.16 * u_studDepth;
      col = mix(col, studCol, studMask * (0.35 + 0.65 * u_studDepth));
    }

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    return;
  }

  if (u_style == 1) {
    // Hexagonal glossy beads (Hex Beads look)
    vec2 s = vec2(1.0, 1.7320508);
    vec2 p = v_uv * vec2(cols, cols / max(aspect, 0.25)) * 0.85;
    vec4 hC = floor(vec4(p, p - vec2(0.5, 1.0)) / s.xyxy) + 0.5;
    vec4 h = vec4(p - hC.xy * s, p - (hC.zw + 0.5) * s);
    vec2 local = dot(h.xy, h.xy) < dot(h.zw, h.zw) ? h.xy : h.zw;
    vec2 id = dot(h.xy, h.xy) < dot(h.zw, h.zw) ? hC.xy : hC.zw + 0.5;

    vec2 sampleUv = (id * s) / (vec2(cols, cols / max(aspect, 0.25)) * 0.85);
    vec3 base = texture2D(u_texture, clamp(sampleUv, 0.0, 1.0)).rgb;

    float d = length(local);
    float r = 0.44;
    float mask = 1.0 - smoothstep(r - 0.04, r + 0.02, d);
    vec2 n = local / max(r, 0.001);
    float z = sqrt(max(0.0, 1.0 - clamp(dot(n, n), 0.0, 1.0)));
    vec3 normal = normalize(vec3(n, z));
    vec3 lightDir = normalize(vec3(-0.5, 0.6, 0.8));
    float diff = max(dot(normal, lightDir), 0.0);
    float spec = pow(max(dot(reflect(-lightDir, normal), vec3(0.0, 0.0, 1.0)), 0.0), 16.0);
    float hole = 1.0 - smoothstep(0.09, 0.13, d);

    vec3 beadCol = base * (0.45 + 0.72 * diff) + vec3(1.0) * spec * 0.55 * u_gloss;
    beadCol *= 1.0 - hole * 0.7 * u_studDepth;
    vec3 grout = vec3(0.04, 0.04, 0.055);
    gl_FragColor = vec4(clamp(mix(grout, beadCol, mask), 0.0, 1.0), 1.0);
    return;
  }

  // Glossy beveled ceramic tiles
  vec2 cell = floor(v_uv * grid);
  vec2 f = fract(v_uv * grid) - 0.5;
  vec3 base = texture2D(u_texture, clamp((cell + 0.5) / grid, 0.0, 1.0)).rgb;
  float edge = 0.5 - max(abs(f.x), abs(f.y));
  float seam = smoothstep(0.0, 0.06, edge);
  float light = (-f.x * 0.5 + f.y * 0.5) * 0.4 * u_bevel;
  float spec = pow(max(0.0, 1.0 - length(f - vec2(-0.18, 0.18)) * 2.1), 4.0) * 0.35 * u_gloss;
  vec3 col = (base + light + spec) * mix(0.35, 1.0, seam);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const THERMAL_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform float u_intensity;
uniform float u_shift;
uniform float u_contrast;
uniform float u_glow;
uniform int u_palette; // 0 morphosis, 1 wild, 2 inferno, 3 viridis, 4 acid

${NOISE_GLSL}

vec3 thermalRamp(float t, int pal) {
  t = clamp(t, 0.0, 1.0);
  if (pal == 1) {
    // Wild Violet (Spontaneous Wild IPA look)
    return samplePalette5(t,
      vec3(0.08, 0.04, 0.16),
      vec3(0.52, 0.18, 0.92),
      vec3(0.98, 0.25, 0.62),
      vec3(1.0, 0.58, 0.26),
      vec3(0.99, 0.98, 0.96)
    );
  }
  if (pal == 2) {
    // Inferno
    return samplePalette5(t,
      vec3(0.02, 0.01, 0.12),
      vec3(0.36, 0.08, 0.44),
      vec3(0.84, 0.22, 0.34),
      vec3(0.99, 0.62, 0.2),
      vec3(0.99, 0.99, 0.72)
    );
  }
  if (pal == 3) {
    // Viridis
    return samplePalette5(t,
      vec3(0.24, 0.06, 0.38),
      vec3(0.18, 0.32, 0.62),
      vec3(0.12, 0.58, 0.54),
      vec3(0.45, 0.82, 0.34),
      vec3(0.98, 0.92, 0.24)
    );
  }
  if (pal == 4) {
    // Acid Green
    return samplePalette5(t,
      vec3(0.02, 0.06, 0.08),
      vec3(0.04, 0.48, 0.92),
      vec3(0.08, 0.92, 0.44),
      vec3(0.86, 0.98, 0.22),
      vec3(0.99, 1.0, 0.96)
    );
  }
  // Morphosis (vibrant infrared butterfly look)
  return samplePalette5(t,
    vec3(0.03, 0.06, 0.22),
    vec3(0.04, 0.56, 0.98),
    vec3(0.98, 0.88, 0.36),
    vec3(0.99, 0.36, 0.14),
    vec3(0.99, 0.96, 0.92)
  );
}

void main() {
  vec4 baseSample = texture2D(u_texture, v_uv);
  vec3 base = baseSample.rgb;
  float lum = clamp((luma(base) - 0.5) * u_contrast + 0.5, 0.0, 1.0);
  float t = fract(lum + u_shift);
  if (u_shift <= 0.001) t = lum;
  vec3 heat = thermalRamp(t, u_palette);
  float edgeGlow = smoothstep(0.3, 0.95, lum) * u_glow * 0.32;
  vec3 outCol = mix(base, heat + vec3(edgeGlow), u_intensity);
  gl_FragColor = vec4(clamp(outCol, 0.0, 1.0), baseSample.a);
}
`;

export const ROUNDED_MOSAIC_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform vec2 u_resolution;
uniform float u_columns;
uniform float u_radius;
uniform float u_gap;
uniform float u_softness;

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  float cols = max(u_columns, 6.0);
  vec2 grid = vec2(cols, cols / max(aspect, 0.25));
  vec2 cell = floor(v_uv * grid);
  vec2 f = fract(v_uv * grid) - 0.5;
  vec2 sampleUv = (cell + 0.5) / grid;
  vec4 src = texture2D(u_texture, clamp(sampleUv, 0.0, 1.0));

  float halfSize = max(0.05, 0.5 - u_gap);
  float r = min(u_radius, halfSize * 0.98);
  vec2 q = abs(f) - vec2(halfSize - r);
  float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  float mask = 1.0 - smoothstep(-u_softness - 0.01, u_softness + 0.01, dist);

  vec3 bg = vec3(0.96, 0.96, 0.95);
  gl_FragColor = vec4(mix(bg, src.rgb, mask), src.a * mix(0.25, 1.0, mask));
}
`;

export const STIPPLE_RISO_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform vec2 u_resolution;
uniform float u_density;
uniform float u_contrast;
uniform float u_bleed;
uniform float u_colorShift;

${NOISE_GLSL}

void main() {
  vec2 px = v_uv * u_resolution;
  vec2 shift = vec2(u_colorShift * 3.0, -u_colorShift * 2.0) / max(u_resolution, vec2(1.0));
  vec4 src = texture2D(u_texture, v_uv);
  float rCh = texture2D(u_texture, clamp(v_uv + shift, 0.0, 1.0)).r;
  float bCh = texture2D(u_texture, clamp(v_uv - shift, 0.0, 1.0)).b;
  vec3 shifted = vec3(rCh, src.g, bCh);
  shifted = clamp((shifted - 0.5) * u_contrast + 0.5, 0.0, 1.0);

  vec2 cell = floor(px / max(u_density * 0.65, 1.0));
  float nR = hash21(cell + vec2(1.7, 9.2));
  float nG = hash21(cell + vec2(13.4, 4.1));
  float nB = hash21(cell + vec2(27.8, 17.5));

  vec3 ink = vec3(
    step(nR, shifted.r + u_bleed * 0.18),
    step(nG, shifted.g + u_bleed * 0.18),
    step(nB, shifted.b + u_bleed * 0.18)
  );
  vec3 blended = mix(shifted, mix(shifted * 0.85, ink, 0.72), 0.75);
  gl_FragColor = vec4(clamp(blended, 0.0, 1.0), src.a);
}
`;

export const DEPTH_PARALLAX_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform sampler2D u_depthTex;
uniform vec2 u_resolution;
uniform vec2 u_pointer;
uniform float u_strength;
uniform float u_focus;
uniform float u_dofBlur;
uniform int u_visualize; // 0 off, 1 inferno, 2 viridis, 3 gray

${NOISE_GLSL}

vec3 depthColor(float d, int mode) {
  if (mode == 1) {
    return samplePalette5(d,
      vec3(0.18, 0.24, 0.68),
      vec3(0.32, 0.68, 0.86),
      vec3(0.95, 0.96, 0.65),
      vec3(0.98, 0.54, 0.28),
      vec3(0.68, 0.08, 0.26)
    );
  }
  if (mode == 2) {
    return samplePalette5(d,
      vec3(0.24, 0.06, 0.38),
      vec3(0.18, 0.32, 0.62),
      vec3(0.12, 0.58, 0.54),
      vec3(0.45, 0.82, 0.34),
      vec3(0.98, 0.92, 0.24)
    );
  }
  return vec3(d);
}

void main() {
  float dRaw = texture2D(u_depthTex, v_uv).r;
  vec2 offset = (u_pointer - 0.5) * (dRaw - 0.5) * u_strength * 2.2;
  vec2 uv = clamp(v_uv + offset, 0.0, 1.0);
  float d = texture2D(u_depthTex, uv).r;

  if (u_visualize > 0) {
    gl_FragColor = vec4(depthColor(d, u_visualize), 1.0);
    return;
  }

  vec4 center = texture2D(u_texture, uv);
  if (u_dofBlur <= 0.01) {
    gl_FragColor = center;
    return;
  }

  float coc = abs(d - u_focus) * u_dofBlur * 8.0;
  vec2 texel = coc / max(u_resolution, vec2(1.0));
  vec3 acc = center.rgb;
  float total = 1.0;
  for (int i = 0; i < 8; i++) {
    float ang = float(i) * 0.785398;
    vec2 sUv = clamp(uv + vec2(cos(ang), sin(ang)) * texel, 0.0, 1.0);
    acc += texture2D(u_texture, sUv).rgb;
    total += 1.0;
  }
  gl_FragColor = vec4(clamp(acc / total, 0.0, 1.0), center.a);
}
`;

export const CUTOUT_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform int u_mode; // 0 smart (corner avg), 1 light, 2 dark, 3 chroma
uniform vec3 u_keyColor;
uniform float u_threshold;
uniform float u_softness;
uniform float u_invert;

${NOISE_GLSL}

void main() {
  vec4 src = texture2D(u_texture, v_uv);
  float alpha = src.a;

  if (u_mode == 1) {
    // Remove light/white background
    float dist = length(src.rgb - vec3(1.0)) / 1.732;
    alpha *= smoothstep(u_threshold, u_threshold + max(u_softness, 0.02), dist);
  } else if (u_mode == 2) {
    // Remove dark/black background
    float lum = luma(src.rgb);
    alpha *= smoothstep(u_threshold, u_threshold + max(u_softness, 0.02), lum);
  } else if (u_mode == 3) {
    // Chroma key color distance
    float dist = length(src.rgb - u_keyColor) / 1.732;
    alpha *= smoothstep(u_threshold, u_threshold + max(u_softness, 0.02), dist);
  } else {
    // Smart auto-keying from sampled corner pixels
    vec3 c0 = texture2D(u_texture, vec2(0.02, 0.02)).rgb;
    vec3 c1 = texture2D(u_texture, vec2(0.98, 0.02)).rgb;
    vec3 c2 = texture2D(u_texture, vec2(0.02, 0.98)).rgb;
    vec3 c3 = texture2D(u_texture, vec2(0.98, 0.98)).rgb;
    vec3 bgAvg = (c0 + c1 + c2 + c3) * 0.25;
    float dist = length(src.rgb - bgAvg) / 1.732;
    alpha *= smoothstep(u_threshold, u_threshold + max(u_softness, 0.02), dist);
  }

  if (u_invert > 0.5) alpha = 1.0 - alpha;
  gl_FragColor = vec4(src.rgb, clamp(alpha, 0.0, 1.0));
}
`;

export const DEPTH_ESTIMATE_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform sampler2D u_customDepth;
uniform int u_source; // 0 auto, 1 radial, 2 vertical, 3 custom
uniform float u_hasCustom;

${NOISE_GLSL}

void main() {
  if (u_source == 3 && u_hasCustom > 0.5) {
    float cd = luma(texture2D(u_customDepth, vec2(v_uv.x, 1.0 - v_uv.y)).rgb);
    gl_FragColor = vec4(vec3(cd), 1.0);
    return;
  }

  if (u_source == 1) {
    float r = 1.0 - clamp(length((v_uv - 0.5) * 1.45), 0.0, 1.0);
    gl_FragColor = vec4(vec3(smoothstep(0.0, 1.0, r)), 1.0);
    return;
  }

  if (u_source == 2) {
    float v = clamp(1.0 - v_uv.y, 0.0, 1.0);
    gl_FragColor = vec4(vec3(smoothstep(0.0, 1.0, v)), 1.0);
    return;
  }

  // Smart auto depth estimation: combine luminance, radial subject prior, and alpha matte
  vec4 src = texture2D(u_texture, v_uv);
  float lum = luma(src.rgb);
  float centerPrior = 1.0 - clamp(length((v_uv - vec2(0.5, 0.54)) * vec2(1.4, 1.25)), 0.0, 1.0);
  float groundGrad = smoothstep(0.85, 0.15, v_uv.y) * 0.18;
  float depth = clamp(lum * 0.52 + centerPrior * 0.44 + groundGrad, 0.0, 1.0);
  depth *= smoothstep(0.05, 0.25, src.a);
  gl_FragColor = vec4(vec3(depth), 1.0);
}
`;

export const REGION_COMPOSITE_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_baseTex;
uniform sampler2D u_effectTex;
uniform sampler2D u_matteTex;
uniform sampler2D u_depthTex;
uniform vec2 u_resolution;
uniform int u_mode; // 0 shape region, 1 scope matte, 2 depth range
uniform int u_shape; // 0 ellipse, 1 rect, 2 split
uniform vec4 u_rect; // x, y (center 0..1), w, h (0..1)
uniform float u_feather;
uniform float u_invert;
uniform int u_scope; // 0 all, 1 subject, 2 background
uniform vec2 u_depthRange; // min, max

void main() {
  vec4 base = texture2D(u_baseTex, v_uv);
  vec4 fx = texture2D(u_effectTex, v_uv);
  float mask = 1.0;

  if (u_mode == 0) {
    vec2 p = (v_uv - u_rect.xy) / max(u_rect.zw * 0.5, vec2(0.01));
    if (u_shape == 0) {
      float d = length(p);
      mask = 1.0 - smoothstep(1.0 - max(u_feather, 0.01), 1.0 + max(u_feather, 0.01), d);
    } else if (u_shape == 1) {
      float d = max(abs(p.x), abs(p.y));
      mask = 1.0 - smoothstep(1.0 - max(u_feather, 0.01), 1.0 + max(u_feather, 0.01), d);
    } else {
      mask = smoothstep(u_rect.x - max(u_feather, 0.01), u_rect.x + max(u_feather, 0.01), v_uv.x);
    }
    if (u_invert > 0.5) mask = 1.0 - mask;
  } else if (u_mode == 1) {
    float matteA = texture2D(u_matteTex, v_uv).a;
    if (u_scope == 1) mask = matteA;
    else if (u_scope == 2) mask = 1.0 - matteA;
  } else {
    float d = texture2D(u_depthTex, v_uv).r;
    float lo = smoothstep(u_depthRange.x - 0.06, u_depthRange.x + 0.04, d);
    float hi = 1.0 - smoothstep(u_depthRange.y - 0.04, u_depthRange.y + 0.06, d);
    mask = lo * hi;
    if (u_invert > 0.5) mask = 1.0 - mask;
  }

  gl_FragColor = vec4(mix(base.rgb, fx.rgb, mask), mix(base.a, fx.a, mask));
}
`;

export const SOLID_COPY_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform vec2 u_resolution;
uniform vec2 u_imageSize;
uniform int u_fit; // 0 cover, 1 contain, 2 stretch

void main() {
  if (u_fit == 2) {
    gl_FragColor = texture2D(u_texture, v_uv);
    return;
  }
  float canvasAspect = u_resolution.x / max(u_resolution.y, 1.0);
  float imgAspect = u_imageSize.x / max(u_imageSize.y, 1.0);
  vec2 uv = v_uv - 0.5;
  if (u_fit == 0) {
    if (canvasAspect > imgAspect) uv.y *= imgAspect / canvasAspect;
    else uv.x *= canvasAspect / imgAspect;
  } else {
    if (canvasAspect > imgAspect) uv.x *= canvasAspect / imgAspect;
    else uv.y *= imgAspect / canvasAspect;
  }
  uv += 0.5;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    gl_FragColor = vec4(0.0);
    return;
  }
  gl_FragColor = texture2D(u_texture, uv);
}
`;
