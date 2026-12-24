import React, { useState } from 'react';
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus } from 'lucide-react';
import { FRAME_PRESET_GROUPS } from '../data/framePresets';

export default function FramePickerPopover({ open, onClose, onCreateFrame }) {
  const [customW, setCustomW] = useState(640);
  const [customH, setCustomH] = useState(380);
  const [fill, setFill] = useState('#FFFFFF');

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="pp-frame-picker"
          initial={{ opacity: 0, y: 10, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 460, damping: 34 }}
        >
          <div className="pp-fp-head">
            <span>New Empty Frame</span>
            <div className="fg-row-gap">
              <div className="fg-seg" style={{ height: 24 }}>
                <button type="button" className={fill === '#FFFFFF' ? 'active' : ''} onClick={() => setFill('#FFFFFF')}>White</button>
                <button type="button" className={fill === '#111114' ? 'active' : ''} onClick={() => setFill('#111114')}>Dark</button>
              </div>
              <button type="button" className="pp-pill-icon" onClick={onClose} aria-label="Close frame picker">
                <X size={13} />
              </button>
            </div>
          </div>

          <div className="pp-fp-groups fg-scroll">
            {FRAME_PRESET_GROUPS.map((group) => (
              <div key={group.id} className="pp-fp-group">
                <div className="pp-fp-group-label">{group.label}</div>
                <div className="pp-fp-list">
                  {group.presets.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className="pp-fp-item"
                      onClick={() => {
                        onCreateFrame(preset.width, preset.height, preset.name, fill);
                        onClose();
                      }}
                    >
                      <span className="pp-fp-name">{preset.name}</span>
                      <span className="pp-fp-dim">{preset.width} × {preset.height}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="pp-fp-custom">
            <input
              type="number"
              min={40}
              max={3840}
              value={customW}
              aria-label="Custom frame width"
              onChange={(e) => setCustomW(Number(e.target.value))}
            />
            <span className="pp-fp-x">×</span>
            <input
              type="number"
              min={40}
              max={3840}
              value={customH}
              aria-label="Custom frame height"
              onChange={(e) => setCustomH(Number(e.target.value))}
            />
            <button
              type="button"
              className="pp-fp-create"
              onClick={() => {
                onCreateFrame(customW, customH, `Frame ${customW}×${customH}`, fill);
                onClose();
              }}
            >
              <Plus size={12} /> Create
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
