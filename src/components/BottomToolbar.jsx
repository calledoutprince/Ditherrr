import React, { useState, useRef, useEffect } from 'react';
import {
  Bookmark,
  LayoutGrid,
  Undo2,
  Redo2,
  Play,
  Pause,
  HelpCircle,
  Shuffle,
} from 'lucide-react';
import { ASPECT_RATIOS } from '../data/presets';

export default function BottomToolbar({
  lookName,
  onLookNameChange,
  isFavorite,
  onToggleFavorite,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  isPlaying,
  onTogglePlay,
  aspectRatio,
  onAspectRatioChange,
  backdropMode,
  onBackdropModeChange,
  onSurpriseMe,
  onOpenShortcuts,
  onOpenExport,
}) {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const popoverRef = useRef(null);

  useEffect(() => {
    if (!popoverOpen) return;
    const handleClick = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [popoverOpen]);

  return (
    <div className="bottom-toolbar-wrap" ref={popoverRef}>
      {popoverOpen && (
        <div className="toolbar-popover">
          <div>
            <div className="popover-section-title">Aspect ratio</div>
            <div className="segmented-control">
              {ASPECT_RATIOS.map((ratio) => (
                <button
                  key={ratio.id}
                  type="button"
                  className={`segmented-btn ${aspectRatio === ratio.id ? 'active' : ''}`}
                  onClick={() => onAspectRatioChange(ratio.id)}
                >
                  {ratio.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="popover-section-title">Studio backdrop</div>
            <div className="segmented-control">
              <button
                type="button"
                className={`segmented-btn ${backdropMode === 'framed' ? 'active' : ''}`}
                onClick={() => onBackdropModeChange('framed')}
              >
                Framed
              </button>
              <button
                type="button"
                className={`segmented-btn ${backdropMode === 'clean' ? 'active' : ''}`}
                onClick={() => onBackdropModeChange('clean')}
              >
                Clean
              </button>
            </div>
          </div>

          <button
            type="button"
            className="surprise-btn"
            onClick={() => {
              onSurpriseMe();
              setPopoverOpen(false);
            }}
          >
            <Shuffle size={14} />
            Surprise me
          </button>
        </div>
      )}

      <div className="bottom-toolbar">
        <input
          type="text"
          className="look-name-input"
          value={lookName}
          aria-label="Look name"
          onChange={(e) => onLookNameChange(e.target.value)}
        />

        <button
          type="button"
          className={`toolbar-icon-btn ${isFavorite ? 'active' : ''}`}
          title={isFavorite ? 'Remove from Favorites' : 'Save to Favorites'}
          aria-label="Toggle favorite"
          onClick={onToggleFavorite}
        >
          <Bookmark size={16} fill={isFavorite ? 'currentColor' : 'none'} />
        </button>

        <button
          type="button"
          className={`toolbar-icon-btn ${popoverOpen ? 'active' : ''}`}
          title="Canvas ratio, backdrop & randomize"
          aria-label="Canvas options"
          onClick={() => setPopoverOpen((v) => !v)}
        >
          <LayoutGrid size={16} />
        </button>

        <span className="toolbar-divider" />

        <button
          type="button"
          className="toolbar-icon-btn"
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
          disabled={!canUndo}
          onClick={onUndo}
        >
          <Undo2 size={16} />
        </button>

        <button
          type="button"
          className="toolbar-icon-btn"
          title="Redo (Ctrl+Shift+Z)"
          aria-label="Redo"
          disabled={!canRedo}
          onClick={onRedo}
        >
          <Redo2 size={16} />
        </button>

        <button
          type="button"
          className="toolbar-icon-btn"
          title={isPlaying ? 'Pause motion (Space)' : 'Play motion (Space)'}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          onClick={onTogglePlay}
        >
          {isPlaying ? <Pause size={16} /> : <Play size={16} />}
        </button>

        <button
          type="button"
          className="toolbar-icon-btn"
          title="Keyboard shortcuts (?)"
          aria-label="Keyboard shortcuts"
          onClick={onOpenShortcuts}
        >
          <HelpCircle size={16} />
        </button>

        <button type="button" className="toolbar-export-btn" onClick={onOpenExport}>
          Export
        </button>
      </div>
    </div>
  );
}
