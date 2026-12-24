import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  Undo2,
  Redo2,
  Command,
  Box,
  Sun,
  Moon,
  Compass,
  Download,
  PanelLeft,
  PanelRight,
  Maximize2,
} from 'lucide-react';
import { STARTER_TEMPLATES } from '../data/starterScenes';
import BrandMark from './BrandMark';

export default function TopBar({
  theme,
  onToggleTheme,
  activeTemplateId,
  onLoadTemplate,
  zoom,
  onResetZoom,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  leftOpen,
  rightOpen,
  onToggleLeft,
  onToggleRight,
  onOpenCommand,
  onOpenBridge,
  onOpenGuide,
  onOpenExport,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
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

  return (
    <div className="pp-topbar-layer">
      {/* Floating Top-Left Pill */}
      <div className="pp-corner-pill" ref={menuRef}>
        <button
          type="button"
          className={`pp-pill-icon ${leftOpen ? 'active' : ''}`}
          title="Toggle Layers Panel (\\)"
          onClick={onToggleLeft}
        >
          <PanelLeft size={14} />
        </button>

        <div className="pp-brand">
          <BrandMark size={15} />
          <span>Ditherrr</span>
        </div>

        <button
          type="button"
          className="pp-scene-trigger"
          title="Switch starter scene"
          onClick={() => setMenuOpen((v) => !v)}
        >
          <span>{activeTemplate.name}</span>
          <ChevronDown size={12} />
        </button>

        {menuOpen && (
          <div className="pp-dropdown">
            <div className="pp-dropdown-label">Studio Scenes</div>
            {STARTER_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                className={`pp-dropdown-item ${tpl.id === activeTemplateId ? 'active' : ''}`}
                onClick={() => {
                  onLoadTemplate(tpl.id);
                  setMenuOpen(false);
                }}
              >
                <span className="pp-dropdown-title">{tpl.name}</span>
                <span className="pp-dropdown-desc">{tpl.description}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Floating Top-Right Pill */}
      <div className="pp-corner-pill">
        <button type="button" className="pp-pill-icon" title="Undo (Ctrl+Z)" disabled={!canUndo} onClick={onUndo}>
          <Undo2 size={13} />
        </button>
        <button type="button" className="pp-pill-icon" title="Redo (Ctrl+Shift+Z)" disabled={!canRedo} onClick={onRedo}>
          <Redo2 size={13} />
        </button>

        <span className="pp-pill-sep" />

        <button type="button" className="pp-zoom-pill" title="Fit to view" onClick={onResetZoom}>
          <Maximize2 size={11} />
          <span>{Math.round(zoom * 100)}%</span>
        </button>

        <button type="button" className="pp-cmd-pill" title="Command Palette (⌘K)" onClick={onOpenCommand}>
          <Command size={11} />
          <span>K</span>
        </button>

        <button type="button" className="pp-connect-pill" title="Connect Blender, Figma & Framer" onClick={() => onOpenBridge('blender')}>
          <Box size={12} />
          <span>Connect</span>
        </button>

        <button type="button" className="pp-pill-icon" title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} theme`} onClick={onToggleTheme}>
          {theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
        </button>

        <button type="button" className="pp-pill-icon" title="Interactive Guide" onClick={onOpenGuide}>
          <Compass size={13} />
        </button>

        <button type="button" className="pp-export-pill" onClick={onOpenExport}>
          <Download size={12} />
          <span>Export</span>
        </button>

        <button
          type="button"
          className={`pp-pill-icon ${rightOpen ? 'active' : ''}`}
          title="Toggle Inspector Panel"
          onClick={onToggleRight}
        >
          <PanelRight size={14} />
        </button>
      </div>
    </div>
  );
}
