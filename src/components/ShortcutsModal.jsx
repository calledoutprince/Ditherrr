import React from 'react';
import { X } from 'lucide-react';

const SHORTCUTS = [
  { label: 'Play / Pause motion', key: 'Space' },
  { label: 'Undo', key: 'Ctrl / ⌘ + Z' },
  { label: 'Redo', key: 'Ctrl / ⌘ + Shift + Z' },
  { label: 'Shuffle colors', key: 'S' },
  { label: 'Surprise me (Randomize look)', key: 'R' },
  { label: 'Open export dialog', key: 'E' },
  { label: 'Paste image as overlay', key: 'Ctrl / ⌘ + V' },
  { label: 'Show shortcuts', key: '?' },
  { label: 'Close modal', key: 'Esc' },
];

export default function ShortcutsModal({ onClose }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Keyboard shortcuts</h2>
          <button type="button" className="toolbar-icon-btn" aria-label="Close" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <div className="modal-body">
          <div className="shortcuts-list">
            {SHORTCUTS.map((item) => (
              <div key={item.label} className="shortcut-row">
                <span>{item.label}</span>
                <span className="shortcut-kbd">{item.key}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
