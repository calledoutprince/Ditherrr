import React, { useState, useRef } from 'react';
import {
  Palette,
  Contrast,
  Sparkles,
  ChevronDown,
  GripVertical,
  Upload,
  Trash2,
} from 'lucide-react';
import { EFFECT_MAP } from '../data/effects';
import { CURATED_PALETTES, GRADIENT_TYPES } from '../data/presets';
import { extractDominantColors } from '../utils/colors';

function Switch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`ios-switch ${checked ? 'on' : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
    >
      <span className="ios-switch-thumb" />
    </button>
  );
}

function formatParamValue(control, value) {
  if (typeof value !== 'number') return String(value ?? '');
  if (control.displayScale) {
    return `${Math.round(value * control.displayScale)}${control.unit || ''}`;
  }
  const decimals = control.step < 0.01 ? 3 : control.step < 0.1 ? 2 : control.step < 1 ? 1 : 0;
  return `${value.toFixed(decimals)}${control.unit || ''}`;
}

export default function LeftSidebar({
  state,
  onShuffleColors,
  onSetPalette,
  onSetColorAtIndex,
  onRandomizeGradient,
  onUpdateGradient,
  onUpdateMotion,
  onToggleEffect,
  onUpdateEffectParam,
  onReorderEffects,
  onSetOverlayImage,
  onNotify,
}) {
  const [openBase, setOpenBase] = useState(null); // 'colors' | 'gradient' | 'motion' | null
  const [openEffects, setOpenEffects] = useState({});
  const [dragId, setDragId] = useState(null);
  const [dropTarget, setDropTarget] = useState({ id: null, position: 'before' });
  const fileInputRef = useRef(null);

  const toggleBaseSection = (id) => {
    setOpenBase((prev) => (prev === id ? null : id));
  };

  const toggleEffectDrawer = (id) => {
    setOpenEffects((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleImageFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file);
    onSetOverlayImage(url, file.name);
    onNotify?.(`Loaded ${file.name}`);
  };

  const handleExtractPalette = async () => {
    if (!state.overlayImageUrl) return;
    const extracted = await extractDominantColors(state.overlayImageUrl);
    onSetPalette([
      extracted.shadow,
      extracted.midtone,
      extracted.highlight,
      state.colors[3] || extracted.midtone,
      state.colors[4] || extracted.shadow,
    ]);
    onNotify?.('Extracted colors from image');
  };

  const handleDragStart = (e, id) => {
    setDragId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDragOver = (e, targetId) => {
    if (!dragId || dragId === targetId) return;
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const position = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
    setDropTarget({ id: targetId, position });
  };

  const handleDrop = (e, targetId) => {
    e.preventDefault();
    const sourceId = dragId || e.dataTransfer.getData('text/plain');
    if (sourceId && sourceId !== targetId) {
      onReorderEffects(sourceId, targetId);
    }
    setDragId(null);
    setDropTarget({ id: null, position: 'before' });
  };

  const handleDragEnd = () => {
    setDragId(null);
    setDropTarget({ id: null, position: 'before' });
  };

  return (
    <aside className="left-sidebar">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          handleImageFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* ── Top Card: Colors / Gradient / Motion ──────────────────────────── */}
      <div className="sidebar-card">
        {/* Colors */}
        <div className={`control-row-wrapper base-row ${openBase === 'colors' ? 'expanded' : ''}`}>
          <div className="control-row">
            <div className="control-row-left" onClick={() => toggleBaseSection('colors')}>
              <span className="control-row-icon"><Palette size={15} strokeWidth={1.7} /></span>
              <span className="control-row-label">Colors</span>
            </div>
            <div className="control-row-right">
              <button type="button" className="pill-action-btn" onClick={onShuffleColors}>
                Shuffle
              </button>
              <button
                type="button"
                className={`chevron-btn ${openBase === 'colors' ? 'open' : ''}`}
                aria-label="Toggle Colors controls"
                onClick={() => toggleBaseSection('colors')}
              >
                <ChevronDown size={14} />
              </button>
            </div>
          </div>

          {openBase === 'colors' && (
            <div className="row-drawer">
              <div className="swatch-row">
                {state.colors.map((hex, index) => (
                  <label
                    key={index}
                    className="swatch-chip"
                    style={{ backgroundColor: hex }}
                    title={`Color ${index + 1}: ${hex}`}
                  >
                    <input
                      type="color"
                      value={hex}
                      onChange={(e) => onSetColorAtIndex(index, e.target.value.toUpperCase())}
                    />
                  </label>
                ))}
              </div>
              <div className="quick-palettes">
                {CURATED_PALETTES.slice(0, 8).map((palette, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="quick-palette-btn"
                    title="Apply palette"
                    onClick={() => onSetPalette(palette)}
                  >
                    {palette.map((c, ci) => (
                      <span key={ci} style={{ backgroundColor: c }} />
                    ))}
                  </button>
                ))}
              </div>
              {state.overlayImageUrl && (
                <button type="button" className="drawer-inline-btn" onClick={handleExtractPalette}>
                  Extract from image
                </button>
              )}
            </div>
          )}
        </div>

        {/* Gradient */}
        <div className={`control-row-wrapper base-row ${openBase === 'gradient' ? 'expanded' : ''}`}>
          <div className="control-row">
            <div className="control-row-left" onClick={() => toggleBaseSection('gradient')}>
              <span className="control-row-icon"><Contrast size={15} strokeWidth={1.7} /></span>
              <span className="control-row-label">Gradient</span>
            </div>
            <div className="control-row-right">
              <button type="button" className="pill-action-btn" onClick={onRandomizeGradient}>
                Randomize
              </button>
              <button
                type="button"
                className={`chevron-btn ${openBase === 'gradient' ? 'open' : ''}`}
                aria-label="Toggle Gradient controls"
                onClick={() => toggleBaseSection('gradient')}
              >
                <ChevronDown size={14} />
              </button>
            </div>
          </div>

          {openBase === 'gradient' && (
            <div className="row-drawer">
              <div className="param-field">
                <div className="param-header">
                  <span className="param-label">Style</span>
                </div>
                <select
                  className="studio-select"
                  value={state.gradient.type}
                  onChange={(e) => onUpdateGradient({ type: e.target.value })}
                >
                  {GRADIENT_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
              {[
                { key: 'scale', label: 'Scale', min: 0.4, max: 3, step: 0.05 },
                { key: 'warp', label: 'Warp', min: 0, max: 4, step: 0.05 },
                { key: 'angle', label: 'Angle', min: 0, max: 360, step: 1, unit: '°' },
                { key: 'contrast', label: 'Contrast', min: 0.5, max: 2, step: 0.02 },
                { key: 'brightness', label: 'Brightness', min: -0.35, max: 0.35, step: 0.01 },
              ].map((ctrl) => (
                <div key={ctrl.key} className="param-field">
                  <div className="param-header">
                    <span className="param-label">{ctrl.label}</span>
                    <span className="param-value">
                      {formatParamValue(ctrl, state.gradient[ctrl.key])}
                    </span>
                  </div>
                  <input
                    type="range"
                    className="studio-slider"
                    min={ctrl.min}
                    max={ctrl.max}
                    step={ctrl.step}
                    value={state.gradient[ctrl.key]}
                    onChange={(e) =>
                      onUpdateGradient({ [ctrl.key]: Number(e.target.value) }, true)
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Motion */}
        <div className={`control-row-wrapper base-row ${openBase === 'motion' ? 'expanded' : ''}`}>
          <div className="control-row">
            <div className="control-row-left" onClick={() => toggleBaseSection('motion')}>
              <span className="control-row-icon"><Sparkles size={15} strokeWidth={1.7} /></span>
              <span className="control-row-label">Motion</span>
            </div>
            <div className="control-row-right">
              <Switch
                checked={state.motion.enabled}
                label="Toggle Motion"
                onChange={(val) => onUpdateMotion({ enabled: val })}
              />
              <button
                type="button"
                className={`chevron-btn ${openBase === 'motion' ? 'open' : ''}`}
                aria-label="Toggle Motion controls"
                onClick={() => toggleBaseSection('motion')}
              >
                <ChevronDown size={14} />
              </button>
            </div>
          </div>

          {openBase === 'motion' && (
            <div className="row-drawer">
              <div className="param-field">
                <div className="param-header">
                  <span className="param-label">Speed</span>
                  <span className="param-value">{state.motion.speed.toFixed(2)}×</span>
                </div>
                <input
                  type="range"
                  className="studio-slider"
                  min={0.1}
                  max={2.5}
                  step={0.05}
                  value={state.motion.speed}
                  onChange={(e) => onUpdateMotion({ speed: Number(e.target.value) }, true)}
                />
              </div>
              <div className="param-field">
                <span className="param-label">Flow mode</span>
                <div className="segmented-control">
                  {['flow', 'drift', 'swirl'].map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      className={`segmented-btn ${state.motion.mode === mode ? 'active' : ''}`}
                      onClick={() => onUpdateMotion({ mode })}
                    >
                      {mode.charAt(0).toUpperCase() + mode.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="param-toggle-row">
                <span className="param-label">Interactive pointer</span>
                <Switch
                  checked={state.motion.interactive}
                  label="Interactive pointer"
                  onChange={(val) => onUpdateMotion({ interactive: val })}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Bottom Card: Draggable Effect Stack ───────────────────────────── */}
      <div className="sidebar-card effects-card">
        <div className="effects-list studio-scroll">
          {state.effects.order.map((id) => {
            const def = EFFECT_MAP[id];
            const item = state.effects.items[id];
            if (!def || !item) return null;

            const isExpanded = Boolean(openEffects[id]);
            const isDragging = dragId === id;
            const isDropBefore = dropTarget.id === id && dropTarget.position === 'before';
            const isDropAfter = dropTarget.id === id && dropTarget.position === 'after';

            return (
              <div
                key={id}
                draggable
                onDragStart={(e) => handleDragStart(e, id)}
                onDragOver={(e) => handleDragOver(e, id)}
                onDrop={(e) => handleDrop(e, id)}
                onDragEnd={handleDragEnd}
                className={[
                  'control-row-wrapper',
                  item.enabled ? 'enabled' : '',
                  isExpanded ? 'expanded' : '',
                  isDragging ? 'dragging' : '',
                  isDropBefore ? 'drop-before' : '',
                  isDropAfter ? 'drop-after' : '',
                ].filter(Boolean).join(' ')}
              >
                <div className="control-row">
                  <div className="control-row-left" onClick={() => toggleEffectDrawer(id)}>
                    <span className="drag-handle" title="Drag to reorder">
                      <GripVertical size={13} />
                    </span>
                    <span className="control-row-label">{def.label}</span>
                  </div>
                  <div className="control-row-right">
                    <Switch
                      checked={item.enabled}
                      label={`Toggle ${def.label}`}
                      onChange={() => onToggleEffect(id)}
                    />
                    <button
                      type="button"
                      className={`chevron-btn ${isExpanded ? 'open' : ''}`}
                      aria-label={`Expand ${def.label} controls`}
                      onClick={() => toggleEffectDrawer(id)}
                    >
                      <ChevronDown size={14} />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="row-drawer">
                    {id === 'imageOverlay' && (
                      <div className="overlay-upload-box">
                        {state.overlayImageUrl ? (
                          <div className="overlay-preview-row">
                            <img src={state.overlayImageUrl} alt="Overlay preview" />
                            <span className="overlay-preview-name">{state.overlayImageName}</span>
                            <button
                              type="button"
                              className="chevron-btn"
                              title="Remove image"
                              onClick={() => onSetOverlayImage(null, null)}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        ) : null}
                        <button
                          type="button"
                          className="drawer-inline-btn"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <Upload size={13} />
                          {state.overlayImageUrl ? 'Replace image' : 'Upload image'}
                        </button>
                      </div>
                    )}

                    {def.controls.map((ctrl) => {
                      const val = item.params[ctrl.key];
                      if (ctrl.type === 'range') {
                        return (
                          <div key={ctrl.key} className="param-field">
                            <div className="param-header">
                              <span className="param-label">{ctrl.label}</span>
                              <span className="param-value">{formatParamValue(ctrl, val)}</span>
                            </div>
                            <input
                              type="range"
                              className="studio-slider"
                              min={ctrl.min}
                              max={ctrl.max}
                              step={ctrl.step}
                              value={val}
                              onChange={(e) =>
                                onUpdateEffectParam(id, ctrl.key, Number(e.target.value), true)
                              }
                            />
                          </div>
                        );
                      }

                      if (ctrl.type === 'toggle') {
                        return (
                          <div key={ctrl.key} className="param-toggle-row">
                            <span className="param-label">{ctrl.label}</span>
                            <Switch
                              checked={Boolean(val)}
                              label={ctrl.label}
                              onChange={(checked) => onUpdateEffectParam(id, ctrl.key, checked)}
                            />
                          </div>
                        );
                      }

                      if (ctrl.type === 'segmented') {
                        return (
                          <div key={ctrl.key} className="param-field">
                            <span className="param-label">{ctrl.label}</span>
                            <div className="segmented-control">
                              {ctrl.options.map((opt) => (
                                <button
                                  key={opt.value}
                                  type="button"
                                  className={`segmented-btn ${val === opt.value ? 'active' : ''}`}
                                  onClick={() => onUpdateEffectParam(id, ctrl.key, opt.value)}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      }

                      if (ctrl.type === 'select') {
                        return (
                          <div key={ctrl.key} className="param-field">
                            <span className="param-label">{ctrl.label}</span>
                            <select
                              className="studio-select"
                              value={val}
                              onChange={(e) => onUpdateEffectParam(id, ctrl.key, e.target.value)}
                            >
                              {ctrl.options.map((opt) => (
                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                              ))}
                            </select>
                          </div>
                        );
                      }

                      if (ctrl.type === 'color') {
                        return (
                          <div key={ctrl.key} className="color-input-row">
                            <span className="param-label">{ctrl.label}</span>
                            <label className="color-pill-trigger">
                              <span className="color-dot" style={{ backgroundColor: val }} />
                              <span>{val}</span>
                              <input
                                type="color"
                                value={val}
                                style={{ position: 'absolute', opacity: 0, pointerEvents: 'none' }}
                                onChange={(e) =>
                                  onUpdateEffectParam(id, ctrl.key, e.target.value.toUpperCase(), true)
                                }
                              />
                            </label>
                          </div>
                        );
                      }

                      return null;
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
