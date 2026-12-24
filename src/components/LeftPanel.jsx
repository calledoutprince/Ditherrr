import React, { useState, useRef, useEffect } from 'react';
import {
  Frame,
  Image as ImageIcon,
  Video,
  Type,
  Sticker,
  LayoutGrid,
  Box,
  Brush,
  Monitor,
  Sparkles,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Trash2,
  Copy,
  Plus,
  Search,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  Command,
  Plug,
  Sun,
  Moon,
} from 'lucide-react';
import { STARTER_TEMPLATES } from '../data/starterScenes';
import BrandMark from './BrandMark';

function nodeIcon(type) {
  if (type === 'frame') return Frame;
  if (type === 'image') return ImageIcon;
  if (type === 'video') return Video;
  if (type === 'sticker') return Sticker;
  if (type === 'gridMesh') return LayoutGrid;
  if (type === 'mesh3d') return Box;
  if (type === 'paint') return Brush;
  if (type === 'mockup') return Monitor;
  return Type;
}

/**
 * Calm Figma-style Left Panel: pure Pages + Layers hierarchy.
 * All Frames, Objects, Weave tools, Effects & Settings live in the Right Inspector.
 */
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
  onSelectNode,
  onUpdateNode,
  onDeleteNode,
  onDuplicateNode,
  onReorderNodes,
  onOpenBridge,
  onOpenCommand,
  onDeleteRegion,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [pageSearchOpen, setPageSearchOpen] = useState(false);
  const [pageQuery, setPageQuery] = useState('');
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
  const filteredPages = pages.filter((pg) =>
    !pageQuery.trim() || pg.name.toLowerCase().includes(pageQuery.trim().toLowerCase())
  );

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

  if (!open) {
    return (
      <button type="button" className="ui-rail-expand-float" onClick={onToggleOpen} title="Open layers panel (\)">
        <PanelLeftOpen size={14} />
      </button>
    );
  }

  return (
    <aside className="ui-sidebar calm-left">
      <div className="ui-doc-head" ref={menuRef}>
        <button type="button" className="ui-doc-title-btn" onClick={() => setMenuOpen((v) => !v)} title="Switch scene">
          <BrandMark size={14} />
          <div className="ui-doc-meta">
            <span className="ui-doc-name">{activeTemplate.name}</span>
            <span className="ui-doc-sub">Ditherrr Studio</span>
          </div>
          <ChevronDown size={12} />
        </button>
        <button type="button" className="ui-icon-btn" onClick={onToggleOpen} title="Collapse panel (\)">
          <PanelLeftClose size={14} />
        </button>

        {menuOpen && (
          <div className="ui-menu">
            <div className="ui-menu-label">Starter Scenes</div>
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

      <div className="ui-sidebar-body ui-scroll">
        <div className="ui-side-sec">
          <div className="ui-sec-head">
            <span>Pages</span>
            <div className="ui-head-icons">
              <button
                type="button"
                className="ui-mini-icon"
                onClick={() => setPageSearchOpen((v) => !v)}
                title="Search pages"
              >
                <Search size={12} />
              </button>
              <button type="button" className="ui-mini-icon" onClick={onAddPage} title="Add page">
                <Plus size={12} />
              </button>
            </div>
          </div>

          {pageSearchOpen && (
            <div className="ui-search-box" style={{ marginBottom: 6 }}>
              <Search size={11} />
              <input
                type="text"
                autoFocus
                placeholder="Filter pages…"
                value={pageQuery}
                onChange={(e) => setPageQuery(e.target.value)}
              />
            </div>
          )}

          <div className="ui-pages">
            {filteredPages.map((pg) => {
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
                </button>
              );
            })}
          </div>
        </div>

        <div className="ui-side-sec layers">
          <div className="ui-sec-head">
            <span>Layers</span>
            <span className="ui-tag">{nodes.length}</span>
          </div>
          {rootNodes.length === 0 ? (
            <div className="ui-empty-note">Select Frame (F) or open Objects on the right panel to add layers.</div>
          ) : (
            <div className="ui-layers-list">{rootNodes.map((n) => renderNodeRow(n, 0))}</div>
          )}
        </div>
      </div>

      <footer className="ui-sidebar-foot">
        <button type="button" className="ui-foot-btn" title="Command Palette (⌘K)" onClick={onOpenCommand}>
          <Command size={13} />
          <span>⌘K</span>
        </button>
        <button type="button" className="ui-foot-btn" title="Connect Agents & 3D" onClick={() => onOpenBridge('agents')}>
          <Plug size={13} />
          <span>Connect</span>
        </button>
        <button
          type="button"
          className="ui-foot-btn icon-only"
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
          onClick={onToggleTheme}
        >
          {theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
        </button>
      </footer>
    </aside>
  );
}
