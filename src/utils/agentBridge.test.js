import { describe, it, expect } from 'vitest';
import {
  parseNaturalAgentCommand,
  generateMcpServerScript,
  generateMcpClientConfig,
  AGENT_TOOL_SCHEMA,
} from './agentBridge';
import { generateC4DExportScript, THREED_CONNECTORS } from './bridges';
import { FRAME_PRESET_GROUPS, createEmptyFrame } from '../data/framePresets';

describe('empty frame presets', () => {
  it('creates clean solid white empty frames with exact dimensions', () => {
    expect(FRAME_PRESET_GROUPS.length).toBeGreaterThanOrEqual(4);
    const frame = createEmptyFrame(1080, 1350, 'Instagram Portrait', '#FFFFFF');
    expect(frame.type).toBe('frame');
    expect(frame.width).toBe(1080);
    expect(frame.height).toBe(1350);
    expect(frame.fillType).toBe('solid');
    expect(frame.backgroundColor).toBe('#FFFFFF');
    const anyShaderEnabled = Object.values(frame.effects.items).some((fx) => fx.enabled);
    expect(anyShaderEnabled).toBe(false);
  });
});

describe('AI agent bridge & MCP', () => {
  it('parses natural-language canvas commands accurately', () => {
    expect(parseNaturalAgentCommand('create 1080x1350 frame')).toMatchObject({
      action: 'create_frame',
      width: 1080,
      height: 1350,
    });
    expect(parseNaturalAgentCommand('add puff sticker')).toMatchObject({
      action: 'add_sticker',
      archetype: 'puff',
    });
    expect(parseNaturalAgentCommand('apply thermal shader')).toMatchObject({
      action: 'apply_shader',
      effectId: 'thermal',
    });
    expect(parseNaturalAgentCommand('open motion timeline')).toMatchObject({
      action: 'toggle_motion',
      mode: 'motion',
    });
    expect(parseNaturalAgentCommand('set background #111114')).toMatchObject({
      action: 'set_fill',
      color: '#111114',
    });
  });

  it('generates MCP server script, client config, and C4D script', () => {
    expect(AGENT_TOOL_SCHEMA.length).toBeGreaterThanOrEqual(6);
    const mcp = generateMcpServerScript();
    expect(mcp).toContain('tools/list');
    expect(mcp).toContain('ditherrr-studio');

    const cfg = JSON.parse(generateMcpClientConfig());
    expect(cfg.mcpServers.ditherrr).toBeDefined();

    const c4d = generateC4DExportScript();
    expect(c4d).toContain('FORMAT_OBJ2EXPORT');
    expect(THREED_CONNECTORS.length).toBeGreaterThanOrEqual(4);
  });
});
