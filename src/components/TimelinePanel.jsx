import React, { useState, useRef } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  Repeat,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { ANIMATION_PRESETS, EASING_OPTIONS, humanizeTrackLabel } from '../data/timeline';

export default function TimelinePanel({
  open,
  onToggleOpen,
  nodes,
  selectedNode,
  timeline,
  onSetTimeline,
  onUpdateKeyframe,
  onDeleteKeyframe,
  onApplyPreset,
}) {
  const [selectedKf, setSelectedKf] = useState(null); // { nodeId, propPath, kfId, easing }
  const rulerRef = useRef(null);

  const duration = Math.max(1, timeline.duration || 8);
  const currentTime = Math.max(0, Math.min(duration, timeline.currentTime || 0));

  const seekFromClientX = (clientX) => {
    const el = rulerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    onSetTimeline({ currentTime: Number((pct * duration).toFixed(2)) });
  };

  const handleRulerPointerDown = (e) => {
    seekFromClientX(e.clientX);
    const move = (mv) => seekFromClientX(mv.clientX);
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const handleKfDrag = (e, nodeId, propPath, kf) => {
    e.stopPropagation();
    setSelectedKf({ nodeId, propPath, kfId: kf.id, easing: kf.easing || 'easeInOut' });
    const el = rulerRef.current;
    if (!el) return;
    const move = (mv) => {
      const rect = el.getBoundingClientRect();
      const pct = Math.max(0, Math.min(1, (mv.clientX - rect.left) / Math.max(1, rect.width)));
      onUpdateKeyframe(nodeId, propPath, kf.id, { time: Number((pct * duration).toFixed(2)) });
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const trackEntries = [];
  for (const node of nodes) {
    const nodeTracks = timeline.tracks[node.id] || {};
    for (const [propPath, kfs] of Object.entries(nodeTracks)) {
      if (Array.isArray(kfs) && kfs.length > 0) {
        trackEntries.push({ node, propPath, kfs });
      }
    }
  }

  const ticks = Array.from({ length: Math.min(13, duration + 1) }, (_, i) => i);

  return (
    <section className={`fg-timeline ${open ? 'open' : 'collapsed'}`}>
      <div className="fg-tl-bar">
        <div className="fg-tl-controls">
          <button
            type="button"
            className="fg-icon-btn"
            title="Jump to start"
            onClick={() => onSetTimeline({ currentTime: 0 })}
          >
            <SkipBack size={13} />
          </button>
          <button
            type="button"
            className={`fg-icon-btn ${timeline.isPlaying ? 'active' : ''}`}
            title={timeline.isPlaying ? 'Pause' : 'Play'}
            onClick={() => onSetTimeline({ isPlaying: !timeline.isPlaying })}
          >
            {timeline.isPlaying ? <Pause size={13} /> : <Play size={13} />}
          </button>
          <button
            type="button"
            className={`fg-icon-btn ${timeline.loop ? 'active' : ''}`}
            title="Toggle loop"
            onClick={() => onSetTimeline({ loop: !timeline.loop })}
          >
            <Repeat size={13} />
          </button>

          <span className="fg-tl-time">
            {currentTime.toFixed(2)}s <span>/ {duration}s</span>
          </span>

          <select
            className="fg-tl-select"
            value={duration}
            onChange={(e) => onSetTimeline({ duration: Number(e.target.value) })}
            title="Timeline duration"
          >
            <option value={4}>4s</option>
            <option value={8}>8s</option>
            <option value={12}>12s</option>
          </select>
        </div>

        <div className="fg-tl-presets">
          {selectedNode && (
            <select
              className="fg-tl-preset-select"
              defaultValue=""
              onChange={(e) => {
                const preset = ANIMATION_PRESETS.find((p) => p.id === e.target.value);
                if (preset) onApplyPreset(preset, selectedNode);
                e.target.value = '';
              }}
            >
              <option value="" disabled>
                + Animate {selectedNode.name}…
              </option>
              {ANIMATION_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          )}

          {selectedKf && (
            <div className="fg-tl-kf-tools">
              <select
                className="fg-tl-select"
                value={selectedKf.easing}
                onChange={(e) => {
                  onUpdateKeyframe(selectedKf.nodeId, selectedKf.propPath, selectedKf.kfId, { easing: e.target.value });
                  setSelectedKf((prev) => ({ ...prev, easing: e.target.value }));
                }}
              >
                {EASING_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              <button
                type="button"
                className="fg-icon-btn"
                title="Delete selected keyframe"
                onClick={() => {
                  onDeleteKeyframe(selectedKf.nodeId, selectedKf.propPath, selectedKf.kfId);
                  setSelectedKf(null);
                }}
              >
                <Trash2 size={12} />
              </button>
            </div>
          )}

          <button type="button" className="fg-icon-btn" onClick={onToggleOpen} title="Toggle timeline">
            {open ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="fg-tl-body">
          <div className="fg-tl-ruler-row">
            <div className="fg-tl-label-col header">Tracks</div>
            <div className="fg-tl-ruler" ref={rulerRef} onPointerDown={handleRulerPointerDown}>
              {ticks.map((sec) => (
                <div
                  key={sec}
                  className="fg-tl-tick"
                  style={{ left: `${(sec / duration) * 100}%` }}
                >
                  <span>{sec}s</span>
                </div>
              ))}
              <div
                className="fg-tl-playhead-cap"
                style={{ left: `${(currentTime / duration) * 100}%` }}
              />
            </div>
          </div>

          <div className="fg-tl-tracks fg-scroll">
            {trackEntries.length === 0 ? (
              <div className="fg-tl-empty">
                <Sparkles size={13} />
                <span>
                  Click any diamond (◆) in the Inspector or pick an Animation Preset above to create keyframes.
                </span>
              </div>
            ) : (
              trackEntries.map(({ node, propPath, kfs }) => (
                <div key={`${node.id}-${propPath}`} className="fg-tl-track-row">
                  <div className="fg-tl-label-col" title={`${node.name} — ${humanizeTrackLabel(propPath, node)}`}>
                    <span className="fg-tl-node-tag">{node.name}</span>
                    <span className="fg-tl-prop-tag">{humanizeTrackLabel(propPath, node)}</span>
                  </div>
                  <div className="fg-tl-lane">
                    <div
                      className="fg-tl-playhead-line"
                      style={{ left: `${(currentTime / duration) * 100}%` }}
                    />
                    {kfs.map((kf) => {
                      const isSel = selectedKf?.kfId === kf.id;
                      return (
                        <button
                          key={kf.id}
                          type="button"
                          className={`fg-kf-diamond ${isSel ? 'selected' : ''}`}
                          style={{ left: `${Math.max(0, Math.min(100, (kf.time / duration) * 100))}%` }}
                          title={`${kf.time.toFixed(2)}s · ${Number(kf.value).toFixed(2)} (${kf.easing || 'easeInOut'})`}
                          onPointerDown={(e) => handleKfDrag(e, node.id, propPath, kf)}
                        />
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </section>
  );
}
