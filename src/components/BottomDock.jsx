import React, { useState } from 'react';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';
import {
  MousePointer2,
  Hand,
  Frame,
  Sticker,
  LayoutGrid,
  Box,
  Image as ImageIcon,
  Video,
  Type,
  Sparkles,
  Play,
  Bot,
} from 'lucide-react';
import FramePickerPopover from './FramePickerPopover';

const SPRING = { type: 'spring', stiffness: 460, damping: 34, mass: 0.7 };

const NAV_TOOLS = [
  { id: 'select', label: 'Select', key: 'V', icon: MousePointer2 },
  { id: 'hand', label: 'Hand', key: 'H', icon: Hand },
];

const ENGINE_TOOLS = [
  { id: 'frame', label: 'New Empty Frame', key: 'F', icon: Frame },
  { id: 'sticker', label: 'Sticker', key: 'S', icon: Sticker },
  { id: 'gridMesh', label: 'Mesh / Grid', key: 'G', icon: LayoutGrid },
  { id: 'mesh3d', label: '3D / Blender', key: 'B', icon: Box },
  { id: 'image', label: 'Image', key: 'I', icon: ImageIcon },
  { id: 'video', label: 'Video', key: 'M', icon: Video },
  { id: 'text', label: 'Text', key: 'T', icon: Type },
  { id: 'region', label: 'Shader Region', key: 'K', icon: Sparkles },
];

export default function BottomDock({
  tool,
  workspaceMode,
  agentBarOpen,
  onToggleAgentBar,
  onSetWorkspaceMode,
  onSelectTool,
  onCreateEmptyFrame,
  onAddSticker,
  onAddGridMesh,
  onOpenBridge,
  onTriggerImageUpload,
  onTriggerVideoUpload,
  onAddText,
  onAddRegion,
}) {
  const [framePickerOpen, setFramePickerOpen] = useState(false);

  const handleEngineClick = (id) => {
    if (id === 'frame') {
      setFramePickerOpen((v) => !v);
      return;
    }
    setFramePickerOpen(false);
    if (id === 'sticker') onAddSticker('puff');
    else if (id === 'gridMesh') onAddGridMesh('modularGrid');
    else if (id === 'mesh3d') onOpenBridge('blender');
    else if (id === 'image') onTriggerImageUpload();
    else if (id === 'video') onTriggerVideoUpload();
    else if (id === 'text') onAddText();
    else if (id === 'region') onAddRegion();
  };

  return (
    <motion.div
      className="pp-dock-anchor"
      animate={{ y: workspaceMode === 'motion' ? -182 : 0 }}
      transition={SPRING}
    >
      <div className="pp-dock-stack">
        {/* Figma UI3-style Motion Timeline trigger pill */}
        <button
          type="button"
          className="pp-motion-cue"
          onClick={() => onSetWorkspaceMode(workspaceMode === 'motion' ? 'design' : 'motion')}
        >
          <Play size={10} />
          <span>{workspaceMode === 'motion' ? 'Hide Motion timeline' : 'Open Motion timeline'}</span>
        </button>

        <FramePickerPopover
          open={framePickerOpen}
          onClose={() => setFramePickerOpen(false)}
          onCreateFrame={onCreateEmptyFrame}
        />

        <div className="pp-dock" role="toolbar" aria-label="Creation tools">
          {NAV_TOOLS.map((t) => {
            const Icon = t.icon;
            const active = tool === t.id;
            return (
              <button
                key={t.id}
                type="button"
                className={`pp-dock-btn ${active ? 'active' : ''}`}
                title={`${t.label} (${t.key})`}
                aria-label={t.label}
                onClick={() => {
                  setFramePickerOpen(false);
                  onSelectTool(t.id);
                }}
              >
                {active && <motion.span layoutId="dock-active-bg" className="pp-dock-active-bg" transition={SPRING} />}
                <Icon size={15} strokeWidth={1.75} style={{ position: 'relative', zIndex: 1 }} />
              </button>
            );
          })}

          <span className="pp-dock-sep" />

          {ENGINE_TOOLS.map((t) => {
            const Icon = t.icon;
            const isFrameActive = t.id === 'frame' && framePickerOpen;
            return (
              <button
                key={t.id}
                type="button"
                className={`pp-dock-btn ${isFrameActive ? 'active-subtle' : ''} ${t.id === 'region' ? 'region-accent' : ''}`}
                title={`${t.label} (${t.key})`}
                aria-label={t.label}
                onClick={() => handleEngineClick(t.id)}
              >
                <Icon size={15} strokeWidth={1.75} />
              </button>
            );
          })}

          <span className="pp-dock-sep" />

          <button
            type="button"
            className={`pp-dock-btn ${agentBarOpen ? 'active-subtle' : ''}`}
            title="AI Agent Bar (A)"
            aria-label="Toggle AI Agent Bar"
            onClick={() => {
              setFramePickerOpen(false);
              onToggleAgentBar();
            }}
          >
            <Bot size={15} strokeWidth={1.75} />
          </button>

          {/* Springy Design | Motion mode switcher */}
          <div className="pp-mode-switch" role="tablist" aria-label="Workspace mode">
            {['design', 'motion'].map((mode) => {
              const active = workspaceMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`pp-mode-btn ${active ? 'active' : ''}`}
                  onClick={() => onSetWorkspaceMode(mode)}
                >
                  {active && (
                    <motion.span
                      layoutId="workspace-mode-pill"
                      className="pp-mode-pill"
                      transition={SPRING}
                    />
                  )}
                  <span style={{ position: 'relative', zIndex: 1 }}>
                    {mode === 'design' ? 'Design' : 'Motion'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
