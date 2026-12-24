import React, { useState } from 'react';
import {
  Frame,
  Image as ImageIcon,
  Video,
  Type,
  Sparkles,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Trash2,
  Copy,
  Plus,
} from 'lucide-react';
import { LOOK_PRESETS } from '../data/presets';

function nodeIcon(type) {
  if (type === 'frame') return Frame;
  if (type === 'image') return ImageIcon;
  if (type === 'video') return Video;
  return Type;
}

export default function LeftPanel({
  nodes,
  selectedId,
  selectedRegionId,
  thumbnails,
  onSelectNode,
  onUpdateNode,
  onDeleteNode,
  onDuplicateNode,
  onReorderNodes,
  onAddFrame,
  onAddText,
  onTriggerImageUpload,
  onTriggerVideoUpload,
  onAddRegion,
  onDeleteRegion,
  onApplyPreset,
}) {
  const [tab, setTab] = useState('layers');
  const [dragId, setDragId] = useState(null);
  const [renamingId, setRenamingId] = useState(null);

  const rootNodes = nodes.filter((n) => !n.parentId);
  const childrenOf = (id) => nodes.filter((n) => n.parentId === id);

  const renderNodeRow = (node, depth = 0) => {
    const Icon = nodeIcon(node.type);
    const isSelected = selectedId === node.id && !selectedRegionId;
    const isRenaming = renamingId === node.id;

    return (
      <React.Fragment key={node.id}>
        <div
          draggable
          onDragStart={() => setDragId(node.id)}
          onDragOver={(e) => {
            if (dragId && dragId !== node.id) e.preventDefault();
          }}
          onDrop={() => {
            if (dragId && dragId !== node.id) onReorderNodes(dragId, node.id);
            setDragId(null);
          }}
          onDragEnd={() => setDragId(null)}
          className={`fg-layer-row ${isSelected ? 'selected' : ''} ${!node.visible ? 'dimmed' : ''}`}
          style={{ paddingLeft: 10 + depth * 14 }}
          onClick={() => onSelectNode(node.id, null)}
          onDoubleClick={() => setRenamingId(node.id)}
        >
          <Icon size={13} className="fg-layer-icon" />
          {isRenaming ? (
            <input
              type="text"
              className="fg-layer-rename"
              autoFocus
              defaultValue={node.name}
              onBlur={(e) => {
                const next = e.target.value.trim();
                if (next) onUpdateNode(node.id, { name: next });
                setRenamingId(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur();
                if (e.key === 'Escape') setRenamingId(null);
              }}
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <span className="fg-layer-name">{node.name}</span>
          )}

          <div className="fg-layer-actions">
            <button
              type="button"
              title="Duplicate"
              onClick={(e) => {
                e.stopPropagation();
                onDuplicateNode(node.id);
              }}
            >
              <Copy size={11} />
            </button>
            <button
              type="button"
              title={node.locked ? 'Unlock' : 'Lock'}
              onClick={(e) => {
                e.stopPropagation();
                onUpdateNode(node.id, { locked: !node.locked });
              }}
            >
              {node.locked ? <Lock size={11} /> : <Unlock size={11} />}
            </button>
            <button
              type="button"
              title={node.visible ? 'Hide' : 'Show'}
              onClick={(e) => {
                e.stopPropagation();
                onUpdateNode(node.id, { visible: !node.visible });
              }}
            >
              {node.visible ? <Eye size={11} /> : <EyeOff size={11} />}
            </button>
            <button
              type="button"
              title="Delete"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteNode(node.id);
              }}
            >
              <Trash2 size={11} />
            </button>
          </div>
        </div>

        {/* Nested Shader Regions on this layer */}
        {(node.regions || []).map((reg) => {
          const regSelected = selectedId === node.id && selectedRegionId === reg.id;
          return (
            <div
              key={reg.id}
              className={`fg-layer-row region-row ${regSelected ? 'selected-region' : ''}`}
              style={{ paddingLeft: 24 + depth * 14 }}
              onClick={() => onSelectNode(node.id, reg.id)}
            >
              <Sparkles size={12} className="fg-region-icon" />
              <span className="fg-layer-name">{reg.name}</span>
              <span className="fg-region-chip">{reg.shape}</span>
              <div className="fg-layer-actions">
                <button
                  type="button"
                  title="Delete region"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteRegion(node.id, reg.id);
                  }}
                >
                  <Trash2 size={11} />
                </button>
              </div>
            </div>
          );
        })}

        {/* Nested Child Layers (inside Frames) */}
        {childrenOf(node.id).map((child) => renderNodeRow(child, depth + 1))}
      </React.Fragment>
    );
  };

  return (
    <aside className="fg-left-panel">
      <div className="fg-panel-tabs">
        <button
          type="button"
          className={`fg-panel-tab ${tab === 'layers' ? 'active' : ''}`}
          onClick={() => setTab('layers')}
        >
          Layers
        </button>
        <button
          type="button"
          className={`fg-panel-tab ${tab === 'looks' ? 'active' : ''}`}
          onClick={() => setTab('looks')}
        >
          Looks
        </button>
      </div>

      {tab === 'layers' ? (
        <>
          <div className="fg-quick-add">
            <button type="button" onClick={onAddFrame} title="Add Frame">
              <Plus size={11} /> Frame
            </button>
            <button type="button" onClick={onTriggerImageUpload} title="Import Image">
              <Plus size={11} /> Img
            </button>
            <button type="button" onClick={onTriggerVideoUpload} title="Import Video">
              <Plus size={11} /> Vid
            </button>
            <button type="button" onClick={onAddText} title="Add Text">
              <Plus size={11} /> Text
            </button>
          </div>

          <div className="fg-layers-scroll fg-scroll">
            {rootNodes.length === 0 ? (
              <div className="fg-empty-hint">
                No layers yet. Add a Frame, Image, Video, or Text above — or drop media onto the canvas.
              </div>
            ) : (
              rootNodes.map((n) => renderNodeRow(n, 0))
            )}
          </div>

          {selectedId && (
            <div className="fg-left-footer">
              <button
                type="button"
                className="fg-add-region-btn"
                onClick={() => onAddRegion(selectedId)}
              >
                <Sparkles size={13} />
                <span>Add Shader Region Mask</span>
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="fg-looks-scroll fg-scroll">
          <p className="fg-looks-hint">
            Click any Look to apply its shaders & palette to the selected{' '}
            <strong>{selectedRegionId ? 'Shader Region' : 'Layer'}</strong>.
          </p>
          <div className="fg-looks-grid">
            {LOOK_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="fg-look-card"
                onClick={() => onApplyPreset(preset)}
              >
                {thumbnails[preset.id] ? (
                  <img src={thumbnails[preset.id]} alt={preset.name} />
                ) : (
                  <div
                    className="fg-look-fallback"
                    style={{
                      background: `linear-gradient(135deg, ${preset.colors[0]}, ${preset.colors[2]}, ${preset.colors[4]})`,
                    }}
                  />
                )}
                <div className="fg-look-scrim" />
                <span className="fg-look-label">{preset.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
