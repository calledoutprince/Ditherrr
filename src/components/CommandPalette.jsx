import React, { useState, useMemo, useEffect, useRef } from 'react';
// eslint-disable-next-line no-unused-vars
import { AnimatePresence, motion } from 'framer-motion';
import { Search } from 'lucide-react';
import { STARTER_TEMPLATES } from '../data/starterScenes';
import { LOOK_PRESETS } from '../data/presets';

export default function CommandPalette({ open, onClose, actions }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      queueMicrotask(() => setQuery(''));
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo(() => {
    const base = [
      { id: 'mode-design', group: 'Workspace', label: 'Switch to Design Mode', run: () => actions.setMode('design') },
      { id: 'mode-motion', group: 'Workspace', label: 'Switch to Motion / Timeline Mode', run: () => actions.setMode('motion') },
      { id: 'theme', group: 'Workspace', label: 'Toggle Light / Dark Theme', run: actions.toggleTheme },
      { id: 'bridge', group: 'Connect', label: 'Open Blender & 3D Bridge (.glb / .obj)', run: () => actions.openBridge('blender') },
      { id: 'export', group: 'Export', label: 'Export PNG / WebM / SVG', run: actions.openExport },
      { id: 'add-frame', group: 'Engines', label: 'New Frame Artboard', run: actions.addFrame },
      { id: 'add-sticker', group: 'Engines', label: 'Add Puff Sticker ("Allo.")', run: () => actions.addSticker('puff') },
      { id: 'add-starburst', group: 'Engines', label: 'Add Starburst Promo Seal', run: () => actions.addSticker('starburst') },
      { id: 'add-ticket', group: 'Engines', label: 'Add Swiss Specimen Ticket', run: () => actions.addSticker('ticket') },
      { id: 'add-tearoff', group: 'Engines', label: 'Add Poster Tear-off Flyer', run: () => actions.addSticker('tearoff') },
      { id: 'add-stamp', group: 'Engines', label: 'Add Circular Stamp', run: () => actions.addSticker('stamp') },
      { id: 'add-keycap', group: 'Engines', label: 'Add 3D Keycap Sticker', run: () => actions.addSticker('keycap') },
      { id: 'add-omega', group: 'Engines', label: 'Add Modular Symbol Grid (Omega)', run: () => actions.addGridMesh('modularGrid') },
      { id: 'add-mesh', group: 'Engines', label: 'Add Interactive Mesh Gradient', run: () => actions.addGridMesh('interactiveMesh') },
      { id: 'add-3d', group: 'Engines', label: 'Add 3D Iridescent Torus Knot', run: () => actions.addMesh3D('torusKnot') },
      { id: 'add-text', group: 'Engines', label: 'Add Text Layer', run: actions.addText },
      { id: 'add-region', group: 'Engines', label: 'Add Shader Region Mask', run: actions.addRegion },
      ...STARTER_TEMPLATES.map((t) => ({
        id: `tpl-${t.id}`,
        group: 'Scenes',
        label: `Load Scene: ${t.name}`,
        run: () => actions.loadTemplate(t.id),
      })),
      ...LOOK_PRESETS.map((p) => ({
        id: `look-${p.id}`,
        group: 'Looks',
        label: `Apply Look: ${p.name}`,
        run: () => actions.applyPreset(p),
      })),
    ];
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter((it) => it.label.toLowerCase().includes(q) || it.group.toLowerCase().includes(q));
  }, [query, actions]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fg-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
        >
          <motion.div
            className="pp-cmd-card"
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ type: 'spring', stiffness: 480, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pp-cmd-input-row">
              <Search size={15} />
              <input
                ref={inputRef}
                type="text"
                placeholder="Search engines, scenes, looks, Blender bridge…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') onClose();
                  if (e.key === 'Enter' && items[0]) {
                    items[0].run();
                    onClose();
                  }
                }}
              />
              <span className="pp-cmd-esc">ESC</span>
            </div>
            <div className="pp-cmd-list fg-scroll">
              {items.length === 0 ? (
                <div className="pp-cmd-empty">No matching actions.</div>
              ) : (
                items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="pp-cmd-item"
                    onClick={() => {
                      item.run();
                      onClose();
                    }}
                  >
                    <span>{item.label}</span>
                    <span className="pp-cmd-group">{item.group}</span>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
