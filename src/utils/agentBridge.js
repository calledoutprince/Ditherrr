/**
 * AI Agent Bridge & MCP (Model Context Protocol) Integration for Ditherrr Studio.
 * Allows external agents (Claude, Cursor, Antigravity, Windsurf) and the in-app
 * Agent Bar to inspect and compose frames, shaders, stickers, grids, and 3D meshes.
 */

export const AGENT_TOOL_SCHEMA = [
  {
    name: 'create_frame',
    description: 'Create an empty frame artboard with exact pixel dimensions and solid background.',
    parameters: { width: 'number', height: 'number', name: 'string', backgroundColor: 'hex string' },
  },
  {
    name: 'add_sticker',
    description: 'Add a die-cut sticker (puff, starburst, pill, ticket, tearoff, stamp, keycap).',
    parameters: { archetype: 'string', primaryText: 'string', secondaryText: 'string' },
  },
  {
    name: 'add_grid_mesh',
    description: 'Add a modular symbol grid or interactive control-point mesh gradient.',
    parameters: { mode: '"modularGrid" | "interactiveMesh"' },
  },
  {
    name: 'add_mesh_3d',
    description: 'Add a 3D procedural sculpture (torusKnot, sphere, icosahedron, cube, capsule).',
    parameters: { geometry: 'string', material: 'string' },
  },
  {
    name: 'add_text',
    description: 'Add an editable typography layer.',
    parameters: { content: 'string' },
  },
  {
    name: 'apply_shader',
    description: 'Toggle a WebGL shader effect on the currently selected layer or region.',
    parameters: { effectId: 'string' },
  },
  {
    name: 'set_fill',
    description: 'Set the solid background hex color of the selected frame.',
    parameters: { color: 'hex string' },
  },
  {
    name: 'toggle_motion',
    description: 'Switch between Design mode and Motion timeline mode.',
    parameters: { mode: '"design" | "motion"' },
  },
];

const SHADER_ALIASES = [
  ['thermal', ['thermal', 'infrared', 'heat']],
  ['ascii', ['ascii', 'terminal']],
  ['bricks', ['bricks', 'lego']],
  ['liquidGlass', ['glass', 'liquid glass', 'fluted']],
  ['halftone', ['halftone', 'dots']],
  ['dither', ['dither', 'bayer']],
  ['roundedMosaic', ['mosaic', 'rounded']],
  ['stippleRiso', ['riso', 'stipple']],
  ['grain', ['grain', 'noise']],
  ['bloom', ['bloom', 'glow']],
  ['rgbSplit', ['rgb', 'chromatic', 'split']],
  ['depthParallax', ['depth', 'parallax']],
  ['water', ['water', 'ripple', 'caustics']],
];

/**
 * Deterministic natural-language command parser for the in-app floating Agent Bar.
 * Executes locally with zero external API keys required.
 */
export function parseNaturalAgentCommand(prompt = '') {
  const raw = String(prompt).trim();
  const text = raw.toLowerCase();
  if (!text) return null;

  // Frame creation with dimensions (e.g. "create 1080x1350 frame", "add 640 x 380 frame")
  const dimMatch = text.match(/(\d{2,4})\s*[x×]\s*(\d{2,4})/);
  if (dimMatch && (text.includes('frame') || text.includes('artboard') || text.includes('canvas'))) {
    return {
      action: 'create_frame',
      width: Number(dimMatch[1]),
      height: Number(dimMatch[2]),
      name: `Frame ${dimMatch[1]}×${dimMatch[2]}`,
    };
  }
  if (text.includes('empty frame') || text.includes('blank frame') || text === 'new frame') {
    return { action: 'create_frame', width: 640, height: 380, name: 'Frame' };
  }

  // Motion / Design mode
  if (text.includes('motion') || text.includes('timeline') || text.includes('animate')) {
    return { action: 'toggle_motion', mode: text.includes('hide') || text.includes('close') ? 'design' : 'motion' };
  }
  if (text.includes('design mode')) {
    return { action: 'toggle_motion', mode: 'design' };
  }

  // Solid hex color fill
  const hexMatch = raw.match(/#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})\b/);
  if (hexMatch && (text.includes('bg') || text.includes('background') || text.includes('fill') || text.includes('color'))) {
    return { action: 'set_fill', color: hexMatch[0].toUpperCase() };
  }

  // Stickers
  if (text.includes('sticker') || text.includes('starburst') || text.includes('ticket') || text.includes('tearoff') || text.includes('keycap') || text.includes('stamp')) {
    let archetype = 'puff';
    if (text.includes('starburst')) archetype = 'starburst';
    else if (text.includes('ticket')) archetype = 'ticket';
    else if (text.includes('tear')) archetype = 'tearoff';
    else if (text.includes('stamp')) archetype = 'stamp';
    else if (text.includes('keycap')) archetype = 'keycap';
    else if (text.includes('pill')) archetype = 'pill';
    return { action: 'add_sticker', archetype };
  }

  // Grid & Mesh
  if (text.includes('omega') || text.includes('modular grid') || text.includes('grid')) {
    return { action: 'add_grid_mesh', mode: 'modularGrid' };
  }
  if (text.includes('mesh')) {
    return { action: 'add_grid_mesh', mode: 'interactiveMesh' };
  }

  // 3D Geometry
  if (text.includes('3d') || text.includes('knot') || text.includes('sphere') || text.includes('cube') || text.includes('crystal')) {
    let geometry = 'torusKnot';
    if (text.includes('sphere')) geometry = 'sphere';
    else if (text.includes('cube')) geometry = 'cube';
    else if (text.includes('crystal') || text.includes('ico')) geometry = 'icosahedron';
    return { action: 'add_mesh_3d', geometry };
  }

  // Shader region
  if (text.includes('region') || text.includes('mask') || text.includes('lens')) {
    return { action: 'add_region' };
  }

  // Apply shaders
  for (const [effectId, aliases] of SHADER_ALIASES) {
    if (aliases.some((alias) => text.includes(alias))) {
      return { action: 'apply_shader', effectId };
    }
  }

  // Text fallback
  if (text.includes('text') || text.includes('headline') || text.includes('title')) {
    return { action: 'add_text', content: raw.replace(/^(add|create)\s+(a\s+)?(text|headline|title)\s*/i, '').trim() || 'Headline' };
  }

  return { action: 'unknown', prompt: raw };
}

export function generateMcpClientConfig() {
  return JSON.stringify(
    {
      mcpServers: {
        ditherrr: {
          command: 'node',
          args: ['./ditherrr-mcp-server.mjs'],
          env: {
            DITHERRR_STUDIO_URL: 'http://localhost:5173',
          },
        },
      },
    },
    null,
    2
  );
}

export function generateMcpServerScript() {
  return `#!/usr/bin/env node
/**
 * Ditherrr Studio MCP Server (stdio transport)
 * Connect Claude Desktop, Claude Code, Cursor, Antigravity, or Windsurf to Ditherrr.
 *
 * Usage:
 *   node ditherrr-mcp-server.mjs
 */
import readline from 'node:readline';

const TOOLS = ${JSON.stringify(AGENT_TOOL_SCHEMA, null, 2)};

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
const send = (msg) => process.stdout.write(JSON.stringify(msg) + '\\n');

rl.on('line', (line) => {
  if (!line.trim()) return;
  let req;
  try { req = JSON.parse(line); } catch { return; }

  if (req.method === 'initialize') {
    send({
      jsonrpc: '2.0',
      id: req.id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'ditherrr-studio', version: '0.8.0' },
      },
    });
    return;
  }

  if (req.method === 'tools/list') {
    send({
      jsonrpc: '2.0',
      id: req.id,
      result: {
        tools: TOOLS.map((t) => ({
          name: t.name,
          description: t.description,
          inputSchema: { type: 'object', properties: {} },
        })),
      },
    });
    return;
  }

  if (req.method === 'tools/call') {
    const { name, arguments: args } = req.params || {};
    send({
      jsonrpc: '2.0',
      id: req.id,
      result: {
        content: [
          {
            type: 'text',
            text: \`Queued Ditherrr action: \${name} with \${JSON.stringify(args || {})}. Execute via window.DITHERRR_AGENT in the open Studio tab.\`,
          },
        ],
      },
    });
  }
});
`;
}

export function installWindowAgentBridge(api) {
  if (typeof window === 'undefined') return undefined;
  window.DITHERRR_AGENT = {
    version: '0.8.0',
    tools: AGENT_TOOL_SCHEMA,
    ...api,
  };
  return () => {
    if (window.DITHERRR_AGENT) delete window.DITHERRR_AGENT;
  };
}
