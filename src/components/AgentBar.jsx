import React, { useState } from 'react';
// eslint-disable-next-line no-unused-vars
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles, Send, X, Plug } from 'lucide-react';

const QUICK_PROMPTS = [
  'Create 1080×1350 frame',
  'Add puff sticker',
  'Add omega grid',
  'Add 3D torus knot',
  'Apply thermal shader',
  'Open motion timeline',
];

export default function AgentBar({ open, onClose, onRunPrompt, onOpenMcp }) {
  const [prompt, setPrompt] = useState('');
  const [status, setStatus] = useState('');

  const submit = (text) => {
    const clean = (text ?? prompt).trim();
    if (!clean) return;
    const result = onRunPrompt(clean);
    setStatus(result || 'Done');
    setPrompt('');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="pp-agent-wrap"
          initial={{ opacity: 0, y: 14, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 460, damping: 34 }}
        >
          <div className="pp-agent-chips">
            {QUICK_PROMPTS.map((chip) => (
              <button key={chip} type="button" onClick={() => submit(chip)}>
                {chip}
              </button>
            ))}
            <button type="button" className="mcp" onClick={onOpenMcp}>
              <Plug size={11} /> Connect MCP
            </button>
          </div>

          <form
            className="pp-agent-bar"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <Sparkles size={14} className="pp-agent-icon" />
            <input
              type="text"
              placeholder="How can I help you design today?"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
            {status && <span className="pp-agent-status">{status}</span>}
            <button type="submit" className="pp-agent-send" aria-label="Run agent prompt">
              <Send size={13} />
            </button>
            <button type="button" className="pp-pill-icon" onClick={onClose} aria-label="Close agent bar">
              <X size={13} />
            </button>
          </form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
