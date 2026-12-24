import React, { useState, useRef } from 'react';
import { X, Upload, Download, Copy, Box, Code2, Layers, Bot, Check } from 'lucide-react';
import { parseOBJ, parseGLB } from '../engine/Mesh3DRenderer';
import {
  THREED_CONNECTORS,
  generateBlenderAddonScript,
  generateC4DExportScript,
  generateFramerMotionComponent,
  generateReactShaderSnippet,
  downloadTextFile,
} from '../utils/bridges';
import {
  generateMcpClientConfig,
  generateMcpServerScript,
} from '../utils/agentBridge';

export default function BridgeModal({
  initialTab = 'agents',
  selectedNode,
  onImportMesh3D,
  onClose,
  onNotify,
}) {
  const [tab, setTab] = useState(initialTab);
  const [copiedId, setCopiedId] = useState(null);
  const fileRef = useRef(null);

  const copyText = (id, content, label) => {
    navigator.clipboard.writeText(content).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
    onNotify?.(`Copied ${label}`);
  };

  const handle3DFile = async (file) => {
    if (!file) return;
    try {
      const lower = file.name.toLowerCase();
      let meshData;
      if (lower.endsWith('.glb')) {
        const buf = await file.arrayBuffer();
        meshData = parseGLB(buf);
      } else if (lower.endsWith('.obj')) {
        const text = await file.text();
        meshData = parseOBJ(text);
      } else {
        throw new Error('Please choose a .glb or .obj file.');
      }
      onImportMesh3D(meshData, file.name.replace(/\.(glb|obj)$/i, ''));
      onNotify?.(`Imported 3D mesh "${file.name}"`);
      onClose();
    } catch (err) {
      onNotify?.(err?.message || 'Failed to parse 3D mesh.');
    }
  };

  const mcpConfig = generateMcpClientConfig();
  const framerCode = generateFramerMotionComponent(selectedNode);
  const reactCode = generateReactShaderSnippet(selectedNode);

  return (
    <div className="fg-modal-backdrop" onClick={onClose}>
      <div className="fg-modal-card wide" onClick={(e) => e.stopPropagation()}>
        <div className="fg-modal-head">
          <h2>Connect Agents & 3D Tools</h2>
          <button type="button" className="fg-icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="fg-modal-body">
          <div className="fg-seg">
            {[
              { id: 'agents', label: 'AI Agents (MCP)' },
              { id: 'blender', label: 'Blender & 3D' },
              { id: 'framer', label: 'Framer' },
              { id: 'react', label: 'React' },
            ].map((t) => (
              <button key={t.id} type="button" className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'agents' && (
            <div className="pp-bridge-pane">
              <div className="pp-bridge-card">
                <div className="pp-bridge-card-head">
                  <Bot size={15} />
                  <span>Live Canvas Agent Bridge</span>
                  <span className="pp-status-dot">Ready</span>
                </div>
                <p>
                  Connect <strong>Claude Desktop, Claude Code, Cursor, Antigravity, or Windsurf</strong> via
                  Model Context Protocol (MCP). External tools can also drive the open tab directly through{' '}
                  <code>window.DITHERRR_AGENT</code>.
                </p>
                <button
                  type="button"
                  className="fg-modal-pri"
                  onClick={() => {
                    downloadTextFile(generateMcpServerScript(), 'ditherrr-mcp-server.mjs', 'text/javascript');
                    onNotify?.('Downloaded ditherrr-mcp-server.mjs');
                  }}
                >
                  <Download size={14} /> Download MCP Server (.mjs)
                </button>
              </div>

              <div className="pp-code-head">
                <Code2 size={13} />
                <span>MCP Client Configuration</span>
              </div>
              <pre className="pp-code-box">{mcpConfig}</pre>
              <button
                type="button"
                className="fg-modal-sec"
                onClick={() => copyText('mcp', mcpConfig, 'MCP JSON config')}
              >
                {copiedId === 'mcp' ? <Check size={14} /> : <Copy size={14} />}
                {copiedId === 'mcp' ? 'Copied Config' : 'Copy MCP Config JSON'}
              </button>
            </div>
          )}

          {tab === 'blender' && (
            <div className="pp-bridge-pane">
              <input
                ref={fileRef}
                type="file"
                accept=".glb,.obj"
                style={{ display: 'none' }}
                onChange={(e) => {
                  handle3DFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />

              <button type="button" className="pp-bridge-drop" onClick={() => fileRef.current?.click()}>
                <Upload size={22} />
                <strong>Import 3D Mesh (.glb or .obj)</strong>
                <span>Drop files from Blender, Cinema 4D, Spline, Maya, or Houdini.</span>
              </button>

              <div className="pp-3d-grid">
                {THREED_CONNECTORS.map((c) => (
                  <div key={c.id} className="pp-3d-card">
                    <div className="pp-3d-card-head">
                      <Box size={13} />
                      <strong>{c.name}</strong>
                    </div>
                    <span>{c.desc}</span>
                    {c.id === 'blender' && (
                      <button
                        type="button"
                        className="fg-mini-btn"
                        onClick={() => {
                          downloadTextFile(generateBlenderAddonScript(), 'ditherrr_blender_bridge.py', 'text/x-python');
                          onNotify?.('Downloaded Blender add-on');
                        }}
                      >
                        <Download size={11} /> Blender .py
                      </button>
                    )}
                    {c.id === 'c4d' && (
                      <button
                        type="button"
                        className="fg-mini-btn"
                        onClick={() => {
                          downloadTextFile(generateC4DExportScript(), 'ditherrr_c4d_bridge.py', 'text/x-python');
                          onNotify?.('Downloaded Cinema 4D script');
                        }}
                      >
                        <Download size={11} /> C4D .py
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'framer' && (
            <div className="pp-bridge-pane">
              <div className="pp-code-head">
                <Layers size={13} />
                <span>Framer Code Component (`addPropertyControls`)</span>
              </div>
              <pre className="pp-code-box">{framerCode}</pre>
              <button
                type="button"
                className="fg-modal-pri"
                onClick={() => copyText('framer', framerCode, 'Framer component')}
              >
                {copiedId === 'framer' ? <Check size={14} /> : <Copy size={14} />}
                Copy Framer Code
              </button>
            </div>
          )}

          {tab === 'react' && (
            <div className="pp-bridge-pane">
              <div className="pp-code-head">
                <Code2 size={13} />
                <span>Embeddable React Snippet</span>
              </div>
              <pre className="pp-code-box">{reactCode}</pre>
              <button
                type="button"
                className="fg-modal-pri"
                onClick={() => copyText('react', reactCode, 'React snippet')}
              >
                {copiedId === 'react' ? <Check size={14} /> : <Copy size={14} />}
                Copy React Snippet
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
