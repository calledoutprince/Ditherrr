/**
 * Lightweight self-contained WebGL 3D Renderer supporting:
 * - Built-in procedural geometry (torusKnot, sphere, icosahedron, cube, capsule)
 * - Real Blender .obj and .glb binary mesh parsers
 * - Real-time materials (iridescent, chrome, clay, thermal, depth, wireframe)
 * Renders on ONE shared offscreen WebGL canvas and blits to the 2D compositor.
 */

const VERT_3D = `
attribute vec3 a_position;
attribute vec3 a_normal;
uniform mat4 u_mvp;
uniform mat3 u_normalMat;
varying vec3 v_normal;
varying float v_depth;
void main() {
  vec4 pos = u_mvp * vec4(a_position, 1.0);
  gl_Position = pos;
  v_normal = normalize(u_normalMat * a_normal);
  v_depth = clamp(1.0 - (pos.z * 0.5 + 0.5), 0.0, 1.0);
}
`;

const FRAG_3D = `
precision highp float;
varying vec3 v_normal;
varying float v_depth;
uniform int u_material; // 0 iridescent, 1 chrome, 2 clay, 3 thermal, 4 depth, 5 wireframe
uniform vec3 u_baseColor;
uniform vec3 u_accentColor;

void main() {
  vec3 n = normalize(v_normal);
  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  vec3 lightDir = normalize(vec3(-0.5, 0.7, 0.85));
  vec3 lightDir2 = normalize(vec3(0.7, -0.35, 0.55));
  float diff = max(dot(n, lightDir), 0.0);
  float diff2 = max(dot(n, lightDir2), 0.0);
  float fresnel = pow(1.0 - max(dot(n, viewDir), 0.0), 2.8);
  vec3 halfVec = normalize(lightDir + viewDir);
  float spec = pow(max(dot(n, halfVec), 0.0), 36.0);

  if (u_material == 4) {
    // True linear Z-depth map output
    gl_FragColor = vec4(vec3(v_depth), 1.0);
    return;
  }

  if (u_material == 5) {
    // Stylized edge wireframe look
    float rim = smoothstep(0.25, 0.9, fresnel);
    vec3 col = mix(u_baseColor * 0.14, u_accentColor, rim);
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    return;
  }

  if (u_material == 3) {
    // Thermal heat-shaded normals
    float heat = clamp(diff * 0.65 + fresnel * 0.55, 0.0, 1.0);
    vec3 c = 0.5 + 0.5 * cos(6.28318 * (heat * 0.78 + vec3(0.0, 0.18, 0.36)));
    gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    return;
  }

  if (u_material == 2) {
    // Soft studio clay matte
    vec3 col = u_baseColor * (0.28 + diff * 0.68 + diff2 * 0.22) + u_accentColor * fresnel * 0.18;
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    return;
  }

  if (u_material == 1) {
    // Studio chrome reflection
    float band = sin(n.y * 5.0 + n.x * 2.0) * 0.5 + 0.5;
    vec3 env = mix(u_baseColor * 0.22, u_accentColor * 1.1, band * 0.7 + fresnel * 0.3);
    vec3 col = env + vec3(1.0) * spec * 0.95;
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    return;
  }

  // Iridescent Fresnel thin-film (default)
  vec3 irid = 0.5 + 0.5 * cos(6.28318 * (fresnel * 1.2 + dot(n, lightDir) * 0.35 + vec3(0.0, 0.33, 0.67)));
  vec3 col = mix(u_baseColor * (0.25 + diff * 0.75), irid, 0.68) + u_accentColor * spec * 0.85;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

const MATERIAL_INDEX = { iridescent: 0, chrome: 1, clay: 2, thermal: 3, depth: 4, wireframe: 5 };

function hexToVec3(hex, fallback = [0.6, 0.6, 0.9]) {
  if (!hex || typeof hex !== 'string') return fallback;
  const c = hex.replace('#', '');
  if (c.length !== 6) return fallback;
  return [
    parseInt(c.slice(0, 2), 16) / 255,
    parseInt(c.slice(2, 4), 16) / 255,
    parseInt(c.slice(4, 6), 16) / 255,
  ];
}

function normalizeMesh(positions, normals) {
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i], y = positions[i + 1], z = positions[i + 2];
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  const maxSpan = Math.max(maxX - minX, maxY - minY, maxZ - minZ, 0.001);
  const scale = 1.65 / maxSpan;
  const outPos = new Float32Array(positions.length);
  for (let i = 0; i < positions.length; i += 3) {
    outPos[i] = (positions[i] - cx) * scale;
    outPos[i + 1] = (positions[i + 1] - cy) * scale;
    outPos[i + 2] = (positions[i + 2] - cz) * scale;
  }
  return { positions: outPos, normals: new Float32Array(normals), vertexCount: outPos.length / 3 };
}

function computeFlatNormals(positions) {
  const normals = new Float32Array(positions.length);
  for (let i = 0; i < positions.length; i += 9) {
    const ax = positions[i], ay = positions[i + 1], az = positions[i + 2];
    const bx = positions[i + 3] - ax, by = positions[i + 4] - ay, bz = positions[i + 5] - az;
    const cx = positions[i + 6] - ax, cy = positions[i + 7] - ay, cz = positions[i + 8] - az;
    let nx = by * cz - bz * cy;
    let ny = bz * cx - bx * cz;
    let nz = bx * cy - by * cx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    for (let v = 0; v < 9; v += 3) {
      normals[i + v] = nx;
      normals[i + v + 1] = ny;
      normals[i + v + 2] = nz;
    }
  }
  return normals;
}

/**
 * Parses a Blender-exported Wavefront .obj file into normalized vertex buffers.
 */
export function parseOBJ(objText) {
  const verts = [];
  const norms = [];
  const posOut = [];
  const normOut = [];

  for (const rawLine of objText.split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const parts = line.split(/\s+/);
    if (parts[0] === 'v') {
      verts.push([Number(parts[1]), Number(parts[2]), Number(parts[3])]);
    } else if (parts[0] === 'vn') {
      norms.push([Number(parts[1]), Number(parts[2]), Number(parts[3])]);
    } else if (parts[0] === 'f' && parts.length >= 4) {
      const faceVerts = parts.slice(1).map((tok) => {
        const [vi, , ni] = tok.split('/');
        return {
          v: verts[parseInt(vi, 10) - 1] || [0, 0, 0],
          n: ni ? norms[parseInt(ni, 10) - 1] : null,
        };
      });
      for (let i = 1; i < faceVerts.length - 1; i++) {
        for (const fv of [faceVerts[0], faceVerts[i], faceVerts[i + 1]]) {
          posOut.push(fv.v[0], fv.v[1], fv.v[2]);
          if (fv.n) normOut.push(fv.n[0], fv.n[1], fv.n[2]);
        }
      }
    }
  }

  if (posOut.length === 0) {
    throw new Error('No 3D vertices found in OBJ file.');
  }
  const finalNormals = normOut.length === posOut.length ? normOut : computeFlatNormals(posOut);
  return normalizeMesh(posOut, finalNormals);
}

/**
 * Parses a binary Blender .glb (glTF 2.0) file's primary mesh primitive.
 */
export function parseGLB(arrayBuffer) {
  if (!arrayBuffer || arrayBuffer.byteLength < 20) {
    throw new Error('Invalid GLB binary file.');
  }
  const view = new DataView(arrayBuffer);
  const magic = view.getUint32(0, true);
  if (magic !== 0x46546c67) {
    throw new Error('File is not a valid binary GLB (glTF 2.0).');
  }
  const jsonLen = view.getUint32(12, true);
  const jsonBytes = new Uint8Array(arrayBuffer, 20, jsonLen);
  const gltf = JSON.parse(new TextDecoder().decode(jsonBytes));
  const binStart = 20 + jsonLen + 8;

  const prim = gltf.meshes?.[0]?.primitives?.[0];
  if (!prim || prim.attributes?.POSITION === undefined) {
    throw new Error('GLB does not contain a mesh POSITION attribute.');
  }

  const readAccessor = (accIdx) => {
    const acc = gltf.accessors[accIdx];
    const bv = gltf.bufferViews[acc.bufferView];
    const byteOffset = binStart + (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const numComp = acc.type === 'VEC3' ? 3 : acc.type === 'VEC2' ? 2 : 1;
    const count = acc.count * numComp;
    if (acc.componentType === 5126) return new Float32Array(arrayBuffer.slice(byteOffset, byteOffset + count * 4));
    if (acc.componentType === 5123) return new Uint16Array(arrayBuffer.slice(byteOffset, byteOffset + count * 2));
    if (acc.componentType === 5125) return new Uint32Array(arrayBuffer.slice(byteOffset, byteOffset + count * 4));
    return new Float32Array(count);
  };

  const rawPos = readAccessor(prim.attributes.POSITION);
  const rawNorm = prim.attributes.NORMAL !== undefined ? readAccessor(prim.attributes.NORMAL) : null;
  const indices = prim.indices !== undefined ? readAccessor(prim.indices) : null;

  const posOut = [];
  const normOut = [];
  if (indices) {
    for (let i = 0; i < indices.length; i++) {
      const idx = indices[i] * 3;
      posOut.push(rawPos[idx], rawPos[idx + 1], rawPos[idx + 2]);
      if (rawNorm) normOut.push(rawNorm[idx], rawNorm[idx + 1], rawNorm[idx + 2]);
    }
  } else {
    for (let i = 0; i < rawPos.length; i++) posOut.push(rawPos[i]);
    if (rawNorm) for (let i = 0; i < rawNorm.length; i++) normOut.push(rawNorm[i]);
  }

  const finalNormals = normOut.length === posOut.length ? normOut : computeFlatNormals(posOut);
  return normalizeMesh(posOut, finalNormals);
}

// Built-in procedural geometry generators
const _geomCache = {};
function getBuiltinGeometry(type = 'torusKnot') {
  if (_geomCache[type]) return _geomCache[type];
  const positions = [];

  if (type === 'cube') {
    const f = [
      [-1,-1, 1,  1,-1, 1,  1, 1, 1, -1, 1, 1],
      [ 1,-1,-1, -1,-1,-1, -1, 1,-1,  1, 1,-1],
      [-1, 1, 1,  1, 1, 1,  1, 1,-1, -1, 1,-1],
      [-1,-1,-1,  1,-1,-1,  1,-1, 1, -1,-1, 1],
      [ 1,-1, 1,  1,-1,-1,  1, 1,-1,  1, 1, 1],
      [-1,-1,-1, -1,-1, 1, -1, 1, 1, -1, 1,-1],
    ];
    for (const q of f) {
      positions.push(q[0], q[1], q[2], q[3], q[4], q[5], q[6], q[7], q[8]);
      positions.push(q[0], q[1], q[2], q[6], q[7], q[8], q[9], q[10], q[11]);
    }
    _geomCache[type] = normalizeMesh(positions, computeFlatNormals(positions));
    return _geomCache[type];
  }

  if (type === 'sphere' || type === 'icosahedron') {
    const stacks = type === 'icosahedron' ? 5 : 22;
    const slices = type === 'icosahedron' ? 8 : 28;
    const pt = (i, j) => {
      const phi = (i / stacks) * Math.PI;
      const theta = (j / slices) * Math.PI * 2;
      return [Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)];
    };
    for (let i = 0; i < stacks; i++) {
      for (let j = 0; j < slices; j++) {
        const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1);
        positions.push(...a, ...b, ...c, ...a, ...c, ...d);
      }
    }
    const normals = type === 'icosahedron' ? computeFlatNormals(positions) : positions;
    _geomCache[type] = normalizeMesh(positions, normals);
    return _geomCache[type];
  }

  // Torus knot (default hero 3D sculpture)
  const p = type === 'capsule' ? 1 : 2;
  const q = type === 'capsule' ? 2 : 3;
  const segs = 96;
  const tubeSegs = 18;
  const tubeR = type === 'capsule' ? 0.34 : 0.24;

  const knotPt = (u) => {
    const r = Math.cos(q * u) + 2;
    return [r * Math.cos(p * u) * 0.38, r * Math.sin(p * u) * 0.38, -Math.sin(q * u) * 0.42];
  };

  for (let i = 0; i < segs; i++) {
    const u0 = (i / segs) * Math.PI * 2;
    const u1 = ((i + 1) / segs) * Math.PI * 2;
    const c0 = knotPt(u0);
    const c1 = knotPt(u1);
    const t0 = [c1[0] - c0[0], c1[1] - c0[1], c1[2] - c0[2]];
    const tLen = Math.hypot(...t0) || 1;
    const T = [t0[0] / tLen, t0[1] / tLen, t0[2] / tLen];
    const up = Math.abs(T[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const bx = T[1] * up[2] - T[2] * up[1], by = T[2] * up[0] - T[0] * up[2], bz = T[0] * up[1] - T[1] * up[0];
    const bLen = Math.hypot(bx, by, bz) || 1;
    const B = [bx / bLen, by / bLen, bz / bLen];
    const N = [B[1] * T[2] - B[2] * T[1], B[2] * T[0] - B[0] * T[2], B[0] * T[1] - B[1] * T[0]];

    const ringPt = (center, v) => {
      const ca = Math.cos(v) * tubeR, sa = Math.sin(v) * tubeR;
      return [
        center[0] + N[0] * ca + B[0] * sa,
        center[1] + N[1] * ca + B[1] * sa,
        center[2] + N[2] * ca + B[2] * sa,
      ];
    };

    for (let j = 0; j < tubeSegs; j++) {
      const v0 = (j / tubeSegs) * Math.PI * 2;
      const v1 = ((j + 1) / tubeSegs) * Math.PI * 2;
      const a = ringPt(c0, v0), b = ringPt(c1, v0), c = ringPt(c1, v1), d = ringPt(c0, v1);
      positions.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
  }
  _geomCache[type] = normalizeMesh(positions, computeFlatNormals(positions));
  return _geomCache[type];
}

class SharedMesh3DEngine {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 512;
    this.canvas.height = 512;
    const opts = { alpha: true, preserveDrawingBuffer: true, antialias: true };
    this.gl = this.canvas.getContext('webgl2', opts) || this.canvas.getContext('webgl', opts);
    if (!this.gl) return;
    const gl = this.gl;

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT_3D));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG_3D));
    gl.linkProgram(prog);
    this.program = prog;
    this.posLoc = gl.getAttribLocation(prog, 'a_position');
    this.normLoc = gl.getAttribLocation(prog, 'a_normal');
    this.mvpLoc = gl.getUniformLocation(prog, 'u_mvp');
    this.nmatLoc = gl.getUniformLocation(prog, 'u_normalMat');
    this.matLoc = gl.getUniformLocation(prog, 'u_material');
    this.baseLoc = gl.getUniformLocation(prog, 'u_baseColor');
    this.accLoc = gl.getUniformLocation(prog, 'u_accentColor');
    this.posBuf = gl.createBuffer();
    this.normBuf = gl.createBuffer();
  }

  render(node, width, height, timeSeconds = 0, pointerUV = [0.5, 0.5]) {
    if (!this.gl || !this.program) return this.canvas;
    const gl = this.gl;
    const w = Math.max(2, Math.floor(width));
    const h = Math.max(2, Math.floor(height));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }

    const mesh = node.customMeshData || getBuiltinGeometry(node.geometry || 'torusKnot');
    gl.viewport(0, 0, w, h);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.program);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.positions, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(this.posLoc);
    gl.vertexAttribPointer(this.posLoc, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.normBuf);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.normals, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(this.normLoc);
    gl.vertexAttribPointer(this.normLoc, 3, gl.FLOAT, false, 0, 0);

    const spin = node.autoSpin ? timeSeconds * 0.55 : 0;
    const rx = ((node.rotX || 18) * Math.PI) / 180 + (pointerUV[1] - 0.5) * 0.45;
    const ry = ((node.rotY || 0) * Math.PI) / 180 + spin + (pointerUV[0] - 0.5) * 0.6;
    const rz = ((node.rotZ || 0) * Math.PI) / 180;
    const sc = (node.scale || 1.0) * 0.92;
    const aspect = w / Math.max(1, h);

    // Rotation matrix Rz * Ry * Rx
    const cx = Math.cos(rx), sx = Math.sin(rx);
    const cy = Math.cos(ry), sy = Math.sin(ry);
    const cz = Math.cos(rz), sz = Math.sin(rz);

    const r00 = cz * cy;
    const r01 = cz * sy * sx - sz * cx;
    const r02 = cz * sy * cx + sz * sx;
    const r10 = sz * cy;
    const r11 = sz * sy * sx + cz * cx;
    const r12 = sz * sy * cx - cz * sx;
    const r20 = -sy;
    const r21 = cy * sx;
    const r22 = cy * cx;

    const sxA = sc / Math.max(0.5, aspect);
    const syA = sc;
    const mvp = new Float32Array([
      r00 * sxA, r10 * syA, r20 * 0.6, 0,
      r01 * sxA, r11 * syA, r21 * 0.6, 0,
      r02 * sxA, r12 * syA, r22 * 0.6, 0,
      0, 0, 0, 1,
    ]);
    const nmat = new Float32Array([r00, r10, r20, r01, r11, r21, r02, r12, r22]);

    gl.uniformMatrix4fv(this.mvpLoc, false, mvp);
    gl.uniformMatrix3fv(this.nmatLoc, false, nmat);
    gl.uniform1i(this.matLoc, MATERIAL_INDEX[node.material] ?? 0);
    gl.uniform3f(this.baseLoc, ...hexToVec3(node.baseColor, [0.45, 0.35, 0.95]));
    gl.uniform3f(this.accLoc, ...hexToVec3(node.accentColor, [0.98, 0.72, 0.95]));

    gl.drawArrays(gl.TRIANGLES, 0, mesh.vertexCount);
    return this.canvas;
  }
}

let _mesh3d = null;
export function renderMesh3DToCanvas(node, width, height, timeSeconds = 0, pointerUV = [0.5, 0.5]) {
  if (!_mesh3d) _mesh3d = new SharedMesh3DEngine();
  return _mesh3d.render(node, width, height, timeSeconds, pointerUV);
}
