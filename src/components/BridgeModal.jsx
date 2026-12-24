import React, { useState, useRef } from 'react';
import { X, Upload, Download, Copy, Box, Code2, Layers } from 'lucide-react';
import { parseOBJ, parseGLB } from '../engine/Mesh3DRenderer';
import {
  generateBlenderAddonScript,
  generateFramerMotionComponent,
  generateReactShaderSnippet,
  downloadTextFile,
} from '../utils/bridges';

export default function BridgeModal({
  initialTab = 'blender',
  selectedNode,
  onImportMesh3D,
  onClose,
  onNotify,
}) {
  const [tab, setTab] = useState(initialTab);
  const fileRef = useRef(null);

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
        throw new Error('Please choose a Blender .glb or .obj file.');
      }
      onImportMesh3D(meshData, file.name.replace(/\.(glb|obj)$/i, ''));
      onNotify?.(`Imported 3D mesh "${file.name}"`);
      onClose();
    } catch (err) {
      onNotify?.(err?.message || 'Failed to parse 3D mesh.');
    }
  };

  const framerCode = generateFramerMotionComponent(selectedNode);
  const reactCode = generateReactShaderSnippet(selectedNode);

  return (
    <div className="fg-modal-backdrop" onClick={onClose}>
      <div className="fg-modal-card wide" onClick={(e) => e.stopPropagation()}>
        <div className="fg-modal-head">
          <h2>Connect & External Bridges</h2>
          <button type="button" className="fg-icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="fg-modal-body">
          <div className="fg-seg">
            {[
              { id: 'blender', label: 'Blender & 3D' },
              { id: 'framer', label: 'Framer' },
              { id: 'react', label: 'React / Code' },
            ].map((t) => (
              <button key={t.id} type="button" className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
                {t.label}
              </button>
            ))}
          </div>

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
                <strong>Import Blender Mesh (.glb or .obj)</strong>
                <span>Render live with Iridescent, Chrome, Thermal, Depth, ASCII, or Bricks shaders.</span>
              </button>

              <div className="pp-bridge-card">
                <div className="pp-bridge-card-head">
                  <Box size={15} />
                  <span>Blender 3.6+ Add-on (`ditherrr_blender_bridge.py`)</span>
                </div>
                <p>
                  Adds a <strong>Ditherrr</strong> sidebar tab inside Blender&apos;s 3D Viewport to export
                  selected meshes straight to GLB + camera metadata.
                </p>
                <button
                  type="button"
                  className="fg-modal-pri"
                  onClick={() => {
                    downloadTextFile(generateBlenderAddonScript(), 'ditherrr_blender_bridge.py', 'text/x-python');
                    onNotify?.('Downloaded ditherrr_blender_bridge.py');
                  }}
                >
                  <Download size={14} /> Download Blender Add-on
                </button>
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
                onClick={() => {
                  navigator.clipboard.writeText(framerCode).catch(() => {});
                  onNotify?.('Copied Framer component');
                }}
              >
                <Copy size={14} /> Copy Framer Code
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
                onClick={() => {
                  navigator.clipboard.writeText(reactCode).catch(() => {});
                  onNotify?.('Copied React snippet');
                }}
              >
                <Copy size={14} /> Copy React Snippet
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
