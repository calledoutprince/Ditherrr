import React, { useState, useRef, useEffect } from 'react';
import {
  Layers,
  Bot,
  Shapes,
  Sparkles,
  Frame,
  Image as ImageIcon,
  Video,
  Type,
  Sticker,
  LayoutGrid,
  Box,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Trash2,
  Copy,
  Plus,
  Check,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  Command,
  Plug,
  Sun,
  Moon,
  Compass,
  Download,
} from 'lucide-react';
import { LOOK_PRESETS } from '../data/presets';
import { STICKER_ARCHETYPES } from '../engine/StickerRenderer';
import { STARTER_TEMPLATES } from '../data/starterScenes';
import { generateMcpClientConfig, generateMcpServerScript } from '../utils/agentBridge';
import { downloadTextFile } from '../utils/bridges';
import BrandMark from './BrandMark';

const RAIL_ITEMS = [
  { id: 'layers', label: 'File', icon: Layers },
  { id: 'agents', label: 'Agents', icon: Bot },
  { id: 'engines', label: 'Assets', icon: Shapes },
  { id: 'looks', label: 'Looks', icon: Sparkles },
];

function nodeIcon(type) {
  if (type === 'frame') return Frame;
  if (type === 'image') return ImageIcon;
  if (type === 'video') return Video;
  if (type === 'sticker') return Sticker;
  if (type === 'gridMesh') return LayoutGrid;
  if (type === 'mesh3d') return Box;
  return Type;
}

export default function LeftPanel({
  open,
  onToggleOpen,
  theme,
  onToggleTheme,
  activeTemplateId,
  onLoadTemplate,
  pages = [],
  activePageId,
  onAddPage,
  onSelectPage,
  onRenamePage,
  nodes,
  selectedId,
  selectedRegionId,
  thumbnails,
  onSelectNode,
  onUpdateNode,
  onDeleteNode,
  onDuplicateNode,
  onReorderNodes,
  onAddSticker,
  onAddGridMesh,
  onAddMesh3D,
  onOpenBridge,
  onOpenCommand,
  onOpenAgentBar,
  onRunAgentPrompt,
  onOpenGuide,
  onDeleteRegion,
  onApplyPreset,
  onNotify,
}) {
  const [section, setSection] = useState('layers');
  const [menuOpen, setMenuOpen] = useState(false);
  const [dragId, setDragId] = useState(null);
  const [renamingId, setRenamingId] = useState(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [menuOpen]);

  const activeTemplate = STARTER_TEMPLATES.find((t) => t.id === activeTemplateId) || STARTER_TEMPLATES[0];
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
          className={`ui-layer-row ${isSelected ? 'selected' : ''} ${!node.visible ? 'dimmed' : ''}`}
          style={{ paddingLeft: 12 + depth * 14 }}
          onClick={() => onSelectNode(node.id, null)}
          onDoubleClick={() => setRenamingId(node.id)}
        >
          <Icon size={13} className="ui-layer-icon" strokeWidth={1.6} />
          {isRenaming ? (
            <input
              type="text"
              className="ui-layer-rename"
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
            <span className="ui-layer-name">{node.name}</span>
          )}

          <div className="ui-layer-actions">
            <button type="button" title="Duplicate" onClick={(e) => { e.stopPropagation(); onDuplicateNode(node.id); }}>
              <Copy size={11} />
            </button>
            <button type="button" title={node.locked ? 'Unlock' : 'Lock'} onClick={(e) => { e.stopPropagation(); onUpdateNode(node.id, { locked: !node.locked }); }}>
              {node.locked ? <Lock size={11} /> : <Unlock size={11} />}
            </button>
            <button type="button" title={node.visible ? 'Hide' : 'Show'} onClick={(e) => { e.stopPropagation(); onUpdateNode(node.id, { visible: !node.visible }); }}>
              {node.visible ? <Eye size={11} /> : <EyeOff size={11} />}
            </button>
            <button type="button" title="Delete" onClick={(e) => { e.stopPropagation(); onDeleteNode(node.id); }}>
              <Trash2 size={11} />
            </button>
          </div>
        </div>

        {(node.regions || []).map((reg) => {
          const regSelected = selectedId === node.id && selectedRegionId === reg.id;
          return (
            <div
              key={reg.id}
              className={`ui-layer-row region ${regSelected ? 'selected-region' : ''}`}
              style={{ paddingLeft: 26 + depth * 14 }}
              onClick={() => onSelectNode(node.id, reg.id)}
            >
              <Sparkles size={11} className="ui-region-icon" />
              <span className="ui-layer-name">{reg.name}</span>
              <div className="ui-layer-actions">
                <button type="button" title="Delete region" onClick={(e) => { e.stopPropagation(); onDeleteRegion(node.id, reg.id); }}>
                  <Trash2 size={11} />
                </button>
              </div>
            </div>
          );
        })}

        {childrenOf(node.id).map((child) => renderNodeRow(child, depth + 1))}
      </React.Fragment>
    );
  };

  return (
    <div className="ui-left-shell">
      {/* 44px Figma UI3 Icon Rail */}
      <nav className="ui-rail" aria-label="Workspace navigation">
        <div className="ui-rail-top">
          <button
            type="button"
            className="ui-rail-brand"
            title="Ditherrr Studio"
            onClick={onToggleOpen}
          >
            <BrandMark size={16} />
          </button>

          {RAIL_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = open && section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`ui-rail-btn ${active ? 'active' : ''}`}
                title={item.label}
                aria-label={item.label}
                onClick={() => {
                  if (open && section === item.id) onToggleOpen();
                  else {
                    setSection(item.id);
                    if (!open) onToggleOpen();
                  }
                }}
              >
                <Icon size={16} strokeWidth={1.6} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="ui-rail-bottom">
          <button type="button" className="ui-rail-util" title="Command Palette (⌘K)" onClick={onOpenCommand}>
            <Command size={15} />
          </button>
          <button type="button" className="ui-rail-util" title="Connect Agents & 3D Tools" onClick={() => onOpenBridge('agents')}>
            <Plug size={15} />
          </button>
          <button type="button" className="ui-rail-util" title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`} onClick={onToggleTheme}>
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button type="button" className="ui-rail-util" title="Studio Guide" onClick={onOpenGuide}>
            <Compass size={15} />
          </button>
        </div>
      </nav>

      {/* 224px Collapsible Edge-Docked Sidebar */}
      {open && (
        <aside className="ui-sidebar">
          <div className="ui-doc-head" ref={menuRef}>
            <button type="button" className="ui-doc-title-btn" onClick={() => setMenuOpen((v) => !v)} title="Switch starter scene">
              <span className="ui-doc-name">{activeTemplate.name}</span>
              <ChevronDown size={12} />
            </button>
            <button type="button" className="ui-icon-btn" onClick={onToggleOpen} title="Collapse panel (\)">
              <PanelLeftClose size={14} />
            </button>

            {menuOpen && (
              <div className="ui-menu">
                <div className="ui-menu-label">Templates & Scenes</div>
                {STARTER_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    className={`ui-menu-item ${tpl.id === activeTemplateId ? 'active' : ''}`}
                    onClick={() => {
                      onLoadTemplate(tpl.id);
                      setMenuOpen(false);
                    }}
                  >
                    <strong>{tpl.name}</strong>
                    <span>{tpl.description}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {section === 'layers' && (
            <div className="ui-sidebar-body ui-scroll">
              <div className="ui-side-sec">
                <div className="ui-sec-head">
                  <span>Pages</span>
                  <button type="button" className="ui-mini-icon" onClick={onAddPage} title="Add page">
                    <Plus size={12} />
                  </button>
                </div>
                <div className="ui-pages">
                  {pages.map((pg) => {
                    const active = pg.id === activePageId;
                    return (
                      <button
                        key={pg.id}
                        type="button"
                        className={`ui-page-row ${active ? 'active' : ''}`}
                        onClick={() => onSelectPage(pg.id)}
                        onDoubleClick={() => {
                          const next = window.prompt('Rename page', pg.name);
                          if (next) onRenamePage(pg.id, next);
                        }}
                      >
                        <span>{pg.name}</span>
                        {active && <Check size={12} />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="ui-side-sec layers">
                <div className="ui-sec-head">
                  <span>Layers</span>
                </div>
                {rootNodes.length === 0 ? (
                  <div className="ui-empty-note">Use the bottom dock to add a Frame, Image, Video, or Text layer.</div>
                ) : (
                  <div className="ui-layers-list">{rootNodes.map((n) => renderNodeRow(n, 0))}</div>
                )}
              </div>
            </div>
          )}

          {section === 'agents' && (
            <div className="ui-sidebar-body ui-scroll ui-pad">
              <div className="ui-agent-status-card">
                <div className="ui-sec-head">
                  <span>MCP Bridge</span>
                  <span className="ui-live-badge">Ready</span>
                </div>
                <p className="ui-note">
                  Connect Claude, Cursor, Antigravity, or Windsurf via <code>window.DITHERRR_AGENT</code> or the stdio MCP server.
                </p>
                <button type="button" className="ui-btn-primary" onClick={onOpenAgentBar}>
                  Open Agent Bar (A)
                </button>
                <div className="ui-btn-row">
                  <button
                    type="button"
                    className="ui-btn-sec"
                    onClick={() => {
                      navigator.clipboard.writeText(generateMcpClientConfig()).catch(() => {});
                      onNotify?.('Copied MCP JSON config');
                    }}
                  >
                    <Copy size={11} /> Config
                  </button>
                  <button
                    type="button"
                    className="ui-btn-sec"
                    onClick={() => {
                      downloadTextFile(generateMcpServerScript(), 'ditherrr-mcp-server.mjs', 'text/javascript');
                      onNotify?.('Downloaded MCP server');
                    }}
                  >
                    <Download size={11} /> Server
                  </button>
                </div>
              </div>

              <div className="ui-sec-head" style={{ marginTop: 14 }}>
                <span>Quick Actions</span>
              </div>
              <div className="ui-stack">
                {[
                  'Create 1080×1350 frame',
                  'Add puff sticker',
                  'Add omega grid',
                  'Add 3D torus knot',
                  'Apply thermal shader',
                ].map((cmd) => (
                  <button key={cmd} type="button" className="ui-list-btn" onClick={() => onRunAgentPrompt(cmd)}>
                    {cmd}
                  </button>
                ))}
              </div>
            </div>
          )}

          {section === 'engines' && (
            <div className="ui-sidebar-body ui-scroll ui-pad">
              <div className="ui-sec-head"><span>Stickers</span></div>
              <div className="ui-chip-grid">
                {STICKER_ARCHETYPES.map((arch) => (
                  <button key={arch.id} type="button" className="ui-chip-btn" onClick={() => onAddSticker(arch.id)}>
                    {arch.label}
                  </button>
                ))}
              </div>

              <div className="ui-sec-head" style={{ marginTop: 14 }}><span>Grid & Mesh</span></div>
              <div className="ui-stack">
                <button type="button" className="ui-card-btn" onClick={() => onAddGridMesh('modularGrid')}>
                  <LayoutGrid size={14} />
                  <div><strong>Modular Grid</strong><span>Symbol grid + center cutout</span></div>
                </button>
                <button type="button" className="ui-card-btn" onClick={() => onAddGridMesh('interactiveMesh')}>
                  <Sparkles size={14} />
                  <div><strong>Interactive Mesh</strong><span>Draggable color pins</span></div>
                </button>
              </div>

              <div className="ui-sec-head" style={{ marginTop: 14 }}><span>3D & Bridges</span></div>
              <div className="ui-stack">
                <button type="button" className="ui-card-btn" onClick={() => onAddMesh3D('torusKnot')}>
                  <Box size={14} />
                  <div><strong>Torus Knot 3D</strong><span>Live WebGL sculpture</span></div>
                </button>
                <button type="button" className="ui-card-btn" onClick={() => onOpenBridge('blender')}>
                  <Plus size={14} />
                  <div><strong>Import Blender / C4D</strong><span>.glb / .obj + add-ons</span></div>
                </button>
              </div>
            </div>
          )}

          {section === 'looks' && (
            <div className="ui-sidebar-body ui-scroll ui-pad">
              <p className="ui-note" style={{ marginBottom: 8 }}>
                Apply a preset to the selected {selectedRegionId ? 'Shader Region' : 'Layer'}.
              </p>
              <div className="ui-looks-grid">
                {LOOK_PRESETS.map((preset) => (
                  <button key={preset.id} type="button" className="ui-look-tile" onClick={() => onApplyPreset(preset)}>
                    {thumbnails[preset.id] ? (
                      <img src={thumbnails[preset.id]} alt={preset.name} />
                    ) : (
                      <div style={{ width: '100%', height: '100%', background: preset.colors[0] }} />
                    )}
                    <span>{preset.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>
      )}

      {!open && (
        <button type="button" className="ui-rail-expand-float" onClick={onToggleOpen} title="Open sidebar (\)">
          <PanelLeftOpen size={14} />
        </button>
      )}
    </div>
  );
}
