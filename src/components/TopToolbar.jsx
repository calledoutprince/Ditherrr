import React, { useState, useRef, useEffect } from 'react';
import {
  MousePointer2,
  Frame,
  Image as ImageIcon,
  Video,
  Type,
  Sparkles,
  Hand,
  Undo2,
  Redo2,
  Play,
  Pause,
  Sun,
  Moon,
  Compass,
  Download,
  ChevronDown,
  Maximize2,
} from 'lucide-react';
import { STARTER_TEMPLATES } from '../data/starterScenes';

const TOOLS = [
  { id: 'select', label: 'Select', key: 'V', icon: MousePointer2 },
  { id: 'frame', label: 'Frame', key: 'F', icon: Frame },
  { id: 'image', label: 'Image', key: 'I', icon: ImageIcon },
  { id: 'video', label: 'Video', key: 'M', icon: Video },
  { id: 'text', label: 'Text', key: 'T', icon: Type },
  { id: 'region', label: 'Shader Region', key: 'K', icon: Sparkles },
  { id: 'hand', label: 'Hand', key: 'H', icon: Hand },
];

export default function TopToolbar({
  tool,
  onSelectTool,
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
  isPlaying,
  onTogglePlay,
  onOpenGuide,
  onOpenExport,
  onTriggerImageUpload,
  onTriggerVideoUpload,
  onAddFrame,
  onAddText,
  onAddRegion,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const close = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menuOpen]);

  const activeTemplate = STARTER_TEMPLATES.find((t) => t.id === activeTemplateId) || STARTER_TEMPLATES[0];

  const handleToolClick = (tId) => {
    if (tId === 'image') {
      onTriggerImageUpload();
      return;
    }
    if (tId === 'video') {
      onTriggerVideoUpload();
      return;
    }
    if (tId === 'frame') {
      onAddFrame();
      onSelectTool('select');
      return;
    }
    if (tId === 'text') {
      onAddText();
      onSelectTool('select');
      return;
    }
    if (tId === 'region') {
      onAddRegion();
      onSelectTool('select');
      return;
    }
    onSelectTool(tId);
  };

  return (
    <header className="fg-topbar">
      {/* Left: Brand & Starter Scene switcher */}
      <div className="fg-topbar-left" ref={menuRef}>
        <div className="fg-brand">
          <span className="fg-brand-dot" />
          <span className="fg-brand-name">Ditherrr</span>
        </div>

        <button
          type="button"
          className="fg-template-btn"
          onClick={() => setMenuOpen((v) => !v)}
          title="Switch starter scene"
        >
          <span>{activeTemplate.name}</span>
          <ChevronDown size={13} />
        </button>

        {menuOpen && (
          <div className="fg-dropdown">
            <div className="fg-dropdown-header">Starter Scenes</div>
            {STARTER_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                className={`fg-dropdown-item ${tpl.id === activeTemplateId ? 'active' : ''}`}
                onClick={() => {
                  onLoadTemplate(tpl.id);
                  setMenuOpen(false);
                }}
              >
                <span className="fg-dropdown-title">{tpl.name}</span>
                <span className="fg-dropdown-desc">{tpl.description}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Center: Figma Tool Strip */}
      <div className="fg-toolstrip" role="toolbar" aria-label="Editor tools">
        {TOOLS.map((toolItem) => {
          const ToolIcon = toolItem.icon;
          return (
            <button
              key={toolItem.id}
              type="button"
              className={`fg-tool-btn ${tool === toolItem.id ? 'active' : ''}`}
              title={`${toolItem.label} (${toolItem.key})`}
              aria-label={toolItem.label}
              onClick={() => handleToolClick(toolItem.id)}
            >
              <ToolIcon size={15} strokeWidth={1.8} />
            </button>
          );
        })}
      </div>

      {/* Right: Actions */}
      <div className="fg-topbar-right">
        <button type="button" className="fg-icon-btn" title="Undo (Ctrl+Z)" disabled={!canUndo} onClick={onUndo}>
          <Undo2 size={14} />
        </button>
        <button type="button" className="fg-icon-btn" title="Redo (Ctrl+Shift+Z)" disabled={!canRedo} onClick={onRedo}>
          <Redo2 size={14} />
        </button>

        <span className="fg-divider-v" />

        <button
          type="button"
          className="fg-zoom-btn"
          title="Reset zoom to fit"
          onClick={onResetZoom}
        >
          <Maximize2 size={11} />
          <span>{Math.round(zoom * 100)}%</span>
        </button>

        <button
          type="button"
          className={`fg-icon-btn ${isPlaying ? 'active' : ''}`}
          title={isPlaying ? 'Pause Timeline (Space)' : 'Play Timeline (Space)'}
          onClick={onTogglePlay}
        >
          {isPlaying ? <Pause size={14} /> : <Play size={14} />}
        </button>

        <button
          type="button"
          className="fg-icon-btn"
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
          onClick={onToggleTheme}
        >
          {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
        </button>

        <button
          type="button"
          className="fg-guide-btn"
          title="Interactive Walkthrough Guide"
          onClick={onOpenGuide}
        >
          <Compass size={13} />
          <span>Guide</span>
        </button>

        <button type="button" className="fg-export-btn" onClick={onOpenExport}>
          <Download size={13} />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
}
