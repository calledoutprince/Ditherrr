import React from 'react';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';
import {
  MousePointer2,
  Hand,
  Frame,
  Brush,
  Type,
  Image as ImageIcon,
  Video,
  Sparkles,
  Play,
  Bot,
} from 'lucide-react';

const SPRING = { type: 'spring', stiffness: 460, damping: 34, mass: 0.7 };

const NAV_TOOLS = [
  { id: 'select', label: 'Select', key: 'V', icon: MousePointer2 },
  { id: 'hand', label: 'Hand', key: 'H', icon: Hand },
];

const CREATION_TOOLS = [
  { id: 'frame', label: 'Frame Dimensions', key: 'F', icon: Frame },
  { id: 'brush', label: 'Paint & Spray Brush', key: 'P', icon: Brush },
  { id: 'text', label: 'Text', key: 'T', icon: Type },
  { id: 'image', label: 'Image', key: 'I', icon: ImageIcon },
  { id: 'video', label: 'Video', key: 'M', icon: Video },
  { id: 'region', label: 'Shader Region', key: 'K', icon: Sparkles },
];

export default function BottomDock({
  tool,
  workspaceMode,
  agentBarOpen,
  onToggleAgentBar,
  onSetWorkspaceMode,
  onSelectTool,
  onTriggerImageUpload,
  onTriggerVideoUpload,
  onAddText,
  onAddRegion,
}) {
  const handleToolClick = (id) => {
    if (id === 'frame') {
      onSelectTool(tool === 'frame' ? 'select' : 'frame');
    } else if (id === 'brush') {
      onSelectTool(tool === 'brush' ? 'select' : 'brush');
    } else if (id === 'image') {
      onTriggerImageUpload();
    } else if (id === 'video') {
      onTriggerVideoUpload();
    } else if (id === 'text') {
      onAddText();
    } else if (id === 'region') {
      onAddRegion();
    }
  };

  return (
    <motion.div
      className="pp-dock-anchor"
      animate={{ y: workspaceMode === 'motion' ? -182 : 0 }}
      transition={SPRING}
    >
      <div className="pp-dock-stack">
        <button
          type="button"
          className="pp-motion-cue"
          onClick={() => onSetWorkspaceMode(workspaceMode === 'motion' ? 'design' : 'motion')}
        >
          <Play size={10} />
          <span>{workspaceMode === 'motion' ? 'Hide Motion timeline' : 'Open Motion timeline'}</span>
        </button>

        <div className="pp-dock" role="toolbar" aria-label="Canvas tools">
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
                onClick={() => onSelectTool(t.id)}
              >
                {active && <motion.span layoutId="dock-active-bg" className="pp-dock-active-bg" transition={SPRING} />}
                <Icon size={15} strokeWidth={1.75} style={{ position: 'relative', zIndex: 1 }} />
              </button>
            );
          })}

          <span className="pp-dock-sep" />

          {CREATION_TOOLS.map((t) => {
            const Icon = t.icon;
            const active = tool === t.id;
            return (
              <button
                key={t.id}
                type="button"
                className={`pp-dock-btn ${active ? 'active' : ''} ${t.id === 'region' ? 'region-accent' : ''}`}
                title={`${t.label} (${t.key})`}
                aria-label={t.label}
                onClick={() => handleToolClick(t.id)}
              >
                {active && <motion.span layoutId="dock-active-bg" className="pp-dock-active-bg" transition={SPRING} />}
                <Icon size={15} strokeWidth={1.75} style={{ position: 'relative', zIndex: 1 }} />
              </button>
            );
          })}

          <span className="pp-dock-sep" />

          <button
            type="button"
            className={`pp-dock-btn ${agentBarOpen ? 'active-subtle' : ''}`}
            title="AI Agent Bar (A)"
            aria-label="Toggle AI Agent Bar"
            onClick={onToggleAgentBar}
          >
            <Bot size={15} strokeWidth={1.75} />
          </button>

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
