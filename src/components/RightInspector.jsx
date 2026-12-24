import React, { useState, useRef } from 'react';
import {
  GripVertical,
  ChevronDown,
  Sparkles,
  Diamond,
  Scissors,
  Layers,
  Upload,
  Shuffle,
  Trash2,
} from 'lucide-react';
import { EFFECT_MAP } from '../data/effects';
import { GRADIENT_TYPES, CURATED_PALETTES } from '../data/presets';
import { STICKER_ARCHETYPES } from '../engine/StickerRenderer';
import ScrubInput from './ScrubInput';

const FONT_FAMILIES = [
  'Space Grotesk',
  'Instrument Serif',
  'Syne',
  'Playfair Display',
  'JetBrains Mono',
  'Geist',
];

const TEXT_STYLES = [
  { value: 'clean', label: 'Clean' },
  { value: 'auraGlow', label: 'Aura Glow' },
  { value: 'thermalEdge', label: 'Thermal' },
  { value: 'contourNodes', label: 'Nodes' },
  { value: 'codeRibbon', label: 'Ribbon' },
];

function Switch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`fg-switch ${checked ? 'on' : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
    >
      <span className="fg-switch-thumb" />
    </button>
  );
}

function formatVal(ctrl, val) {
  if (typeof val !== 'number') return String(val ?? '');
  if (ctrl.displayScale) return `${Math.round(val * ctrl.displayScale)}${ctrl.unit || ''}`;
  const dec = ctrl.step < 0.01 ? 3 : ctrl.step < 0.1 ? 2 : ctrl.step < 1 ? 1 : 0;
  return `${val.toFixed(dec)}${ctrl.unit || ''}`;
}

function KfButton({ active, animated, onClick }) {
  return (
    <button
      type="button"
      className={`fg-kf-btn ${active ? 'active' : animated ? 'animated' : ''}`}
      title="Toggle keyframe at playhead"
      onClick={onClick}
    >
      <Diamond size={10} fill={active ? 'currentColor' : 'none'} />
    </button>
  );
}

export default function RightInspector({
  node,
  region,
  timeline,
  onSelectRegion,
  onUpdateNode,
  onUpdateNodeNested,
  onAddRegion,
  onUpdateRegion,
  onDeleteRegion,
  onToggleEffect,
  onUpdateEffectParam,
  onReorderEffects,
  onShuffleColors,
  onRandomizeGradient,
  onToggleKeyframe,
  onReplaceMedia,
  onUpdateMeshPoint,
  onOpenBridge,
}) {
  const [tab, setTab] = useState('design'); // design | shaders
  const [openEffects, setOpenEffects] = useState({});
  const [dragEffectId, setDragEffectId] = useState(null);
  const depthFileRef = useRef(null);
  const mediaFileRef = useRef(null);

  if (!node) {
    return (
      <aside className="fg-right-panel">
        <div className="fg-inspector-empty">
          Select a Frame, Image, Video, Text layer, or Shader Region to inspect properties and shaders.
        </div>
      </aside>
    );
  }

  const nodeTracks = timeline?.tracks?.[node.id] || {};
  const hasKfAtTime = (propPath) =>
    (nodeTracks[propPath] || []).some((kf) => Math.abs(kf.time - timeline.currentTime) < 0.08);
  const hasAnyKf = (propPath) => (nodeTracks[propPath] || []).length > 0;

  const activeEffects = region ? region.effects : node.effects;
  const renderKf = (propPath, value) => (
    <KfButton
      active={hasKfAtTime(propPath)}
      animated={hasAnyKf(propPath)}
      onClick={() => onToggleKeyframe(node.id, propPath, value)}
    />
  );

  return (
    <aside className="fg-right-panel">
      <input
        ref={depthFileRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            const url = URL.createObjectURL(f);
            onUpdateNodeNested(node.id, 'depthMap', { enabled: true, source: 'custom', customSrc: url });
          }
          e.target.value = '';
        }}
      />
      <input
        ref={mediaFileRef}
        type="file"
        accept={node.type === 'video' ? 'video/*' : 'image/*'}
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onReplaceMedia(node.id, f);
          e.target.value = '';
        }}
      />

      {/* Tabs */}
      <div className="fg-panel-tabs">
        <button
          type="button"
          className={`fg-panel-tab ${tab === 'design' ? 'active' : ''}`}
          onClick={() => setTab('design')}
        >
          Design
        </button>
        <button
          type="button"
          className={`fg-panel-tab ${tab === 'shaders' ? 'active' : ''}`}
          onClick={() => setTab('shaders')}
        >
          Shaders
        </button>
      </div>

      <div className="fg-inspector-scroll fg-scroll">
        {tab === 'design' ? (
          <>
            {/* Transform Section */}
            <div className="fg-section">
              <div className="fg-section-title">
                <span>Transform</span>
                <span className="fg-type-badge">{node.type}</span>
              </div>

              <div className="fg-grid-2">
                <div className="fg-scrub-row">
                  <ScrubInput label="X" value={Math.round(node.x)} onChange={(v) => onUpdateNode(node.id, { x: v }, true)} />
                  {renderKf('x', node.x)}
                </div>
                <div className="fg-scrub-row">
                  <ScrubInput label="Y" value={Math.round(node.y)} onChange={(v) => onUpdateNode(node.id, { y: v }, true)} />
                  {renderKf('y', node.y)}
                </div>
                <div className="fg-scrub-row">
                  <ScrubInput label="W" min={20} max={2400} value={Math.round(node.width)} onChange={(v) => onUpdateNode(node.id, { width: v }, true)} />
                </div>
                <div className="fg-scrub-row">
                  <ScrubInput label="H" min={20} max={2400} value={Math.round(node.height)} onChange={(v) => onUpdateNode(node.id, { height: v }, true)} />
                </div>
                <div className="fg-scrub-row">
                  <ScrubInput label="°" min={-360} max={360} value={Number((node.rotation || 0).toFixed(1))} onChange={(v) => onUpdateNode(node.id, { rotation: v }, true)} />
                  {renderKf('rotation', node.rotation || 0)}
                </div>
                <div className="fg-scrub-row">
                  <ScrubInput label="R" min={0} max={200} value={node.cornerRadius || 0} onChange={(v) => onUpdateNode(node.id, { cornerRadius: v }, true)} />
                </div>
              </div>

              <div className="fg-param-row">
                <div className="fg-param-head">
                  <span>Opacity</span>
                  <div className="fg-param-meta">
                    <span>{Math.round((node.opacity ?? 1) * 100)}%</span>
                    {renderKf('opacity', node.opacity ?? 1)}
                  </div>
                </div>
                <input
                  type="range"
                  className="fg-slider"
                  min={0}
                  max={1}
                  step={0.01}
                  value={node.opacity ?? 1}
                  onChange={(e) => onUpdateNode(node.id, { opacity: Number(e.target.value) }, true)}
                />
              </div>

              <div className="fg-inline-field">
                <span>Blend</span>
                <select
                  className="fg-select"
                  value={node.blendMode || 'normal'}
                  onChange={(e) => onUpdateNode(node.id, { blendMode: e.target.value })}
                >
                  {['normal', 'multiply', 'screen', 'overlay', 'soft-light', 'difference'].map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Frame Fill / Gradient / Colors */}
            {node.type === 'frame' && (
              <div className="fg-section">
                <div className="fg-section-title">
                  <span>Frame Fill</span>
                  <button type="button" className="fg-mini-btn" onClick={() => onShuffleColors(node.id)}>
                    <Shuffle size={11} /> Shuffle
                  </button>
                </div>

                <div className="fg-seg">
                  {['shader', 'solid', 'transparent'].map((ft) => (
                    <button
                      key={ft}
                      type="button"
                      className={node.fillType === ft ? 'active' : ''}
                      onClick={() => onUpdateNode(node.id, { fillType: ft })}
                    >
                      {ft === 'transparent' ? 'None' : ft.charAt(0).toUpperCase() + ft.slice(1)}
                    </button>
                  ))}
                </div>

                {node.fillType === 'solid' && (
                  <div className="fg-inline-field">
                    <span>Color</span>
                    <input
                      type="color"
                      className="fg-color-input"
                      value={node.backgroundColor || '#111114'}
                      onChange={(e) => onUpdateNode(node.id, { backgroundColor: e.target.value }, true)}
                    />
                  </div>
                )}

                {node.fillType === 'shader' && (
                  <>
                    <div className="fg-swatches">
                      {(node.colors || []).map((hex, i) => (
                        <input
                          key={i}
                          type="color"
                          className="fg-swatch"
                          value={hex}
                          onChange={(e) => {
                            const next = [...(node.colors || [])];
                            next[i] = e.target.value.toUpperCase();
                            onUpdateNode(node.id, { colors: next }, true);
                          }}
                        />
                      ))}
                    </div>
                    <div className="fg-mini-palettes">
                      {CURATED_PALETTES.slice(0, 4).map((pal, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => onUpdateNode(node.id, { colors: [...pal] })}
                        >
                          {pal.map((c, ci) => <span key={ci} style={{ background: c }} />)}
                        </button>
                      ))}
                    </div>

                    <div className="fg-inline-field">
                      <span>Gradient</span>
                      <div className="fg-row-gap">
                        <select
                          className="fg-select"
                          value={node.gradient?.type || 'marble'}
                          onChange={(e) => onUpdateNodeNested(node.id, 'gradient', { type: e.target.value })}
                        >
                          {GRADIENT_TYPES.map((g) => (
                            <option key={g.value} value={g.value}>{g.label}</option>
                          ))}
                        </select>
                        <button type="button" className="fg-mini-btn" onClick={() => onRandomizeGradient(node.id)}>
                          Rnd
                        </button>
                      </div>
                    </div>

                    <div className="fg-param-row">
                      <div className="fg-param-head">
                        <span>Motion</span>
                        <Switch
                          checked={Boolean(node.motion?.enabled)}
                          label="Toggle motion"
                          onChange={(v) => onUpdateNodeNested(node.id, 'motion', { enabled: v })}
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Text Specific Controls */}
            {node.type === 'text' && (
              <div className="fg-section">
                <div className="fg-section-title">Typography & Style</div>
                <textarea
                  className="fg-textarea"
                  rows={2}
                  value={node.content}
                  onChange={(e) => onUpdateNode(node.id, { content: e.target.value })}
                />
                <div className="fg-inline-field">
                  <span>Font</span>
                  <select
                    className="fg-select"
                    value={node.fontFamily}
                    onChange={(e) => onUpdateNode(node.id, { fontFamily: e.target.value })}
                  >
                    {FONT_FAMILIES.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>
                <div className="fg-grid-2">
                  <ScrubInput label="Sz" min={12} max={240} value={node.fontSize || 64} onChange={(v) => onUpdateNode(node.id, { fontSize: v }, true)} />
                  <input
                    type="color"
                    className="fg-color-input full"
                    value={node.color || '#FFFFFF'}
                    onChange={(e) => onUpdateNode(node.id, { color: e.target.value }, true)}
                  />
                </div>
                <div className="fg-seg wrap">
                  {TEXT_STYLES.map((st) => (
                    <button
                      key={st.value}
                      type="button"
                      className={node.textStyle === st.value ? 'active' : ''}
                      onClick={() => onUpdateNode(node.id, { textStyle: st.value })}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Sticker Specific Controls */}
            {node.type === 'sticker' && (
              <div className="fg-section">
                <div className="fg-section-title">Sticker Engine</div>
                <div className="fg-seg wrap">
                  {STICKER_ARCHETYPES.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      className={node.archetype === a.id ? 'active' : ''}
                      onClick={() => onUpdateNode(node.id, { archetype: a.id })}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
                <div className="fg-inline-field">
                  <span>Primary</span>
                  <input
                    type="text"
                    className="fg-select"
                    style={{ width: 130 }}
                    value={node.primaryText || ''}
                    onChange={(e) => onUpdateNode(node.id, { primaryText: e.target.value })}
                  />
                </div>
                <div className="fg-inline-field">
                  <span>Subtext</span>
                  <input
                    type="text"
                    className="fg-select"
                    style={{ width: 130 }}
                    value={node.secondaryText || ''}
                    onChange={(e) => onUpdateNode(node.id, { secondaryText: e.target.value })}
                  />
                </div>
                <div className="fg-swatches" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
                  <label className="pp-col-cap">
                    <span>Fill</span>
                    <input type="color" className="fg-swatch" value={node.fillColor} onChange={(e) => onUpdateNode(node.id, { fillColor: e.target.value }, true)} />
                  </label>
                  <label className="pp-col-cap">
                    <span>Ink</span>
                    <input type="color" className="fg-swatch" value={node.inkColor} onChange={(e) => onUpdateNode(node.id, { inkColor: e.target.value }, true)} />
                  </label>
                  <label className="pp-col-cap">
                    <span>Edge</span>
                    <input type="color" className="fg-swatch" value={node.borderColor} onChange={(e) => onUpdateNode(node.id, { borderColor: e.target.value }, true)} />
                  </label>
                  <label className="pp-col-cap">
                    <span>3D</span>
                    <input type="color" className="fg-swatch" value={node.extrudeColor} onChange={(e) => onUpdateNode(node.id, { extrudeColor: e.target.value }, true)} />
                  </label>
                </div>
              </div>
            )}

            {/* Modular Grid & Interactive Mesh Controls */}
            {node.type === 'gridMesh' && (
              <div className="fg-section">
                <div className="fg-section-title">
                  <span>Mesh / Grid Engine</span>
                  <button type="button" className="fg-mini-btn" onClick={() => onShuffleColors(node.id)}>
                    <Shuffle size={11} /> Shuffle
                  </button>
                </div>
                <div className="fg-seg">
                  <button type="button" className={node.mode === 'modularGrid' ? 'active' : ''} onClick={() => onUpdateNode(node.id, { mode: 'modularGrid' })}>
                    Modular Grid
                  </button>
                  <button type="button" className={node.mode === 'interactiveMesh' ? 'active' : ''} onClick={() => onUpdateNode(node.id, { mode: 'interactiveMesh' })}>
                    Mesh Pins
                  </button>
                </div>

                {node.mode === 'modularGrid' ? (
                  <>
                    <div className="fg-seg">
                      {['omega', 'bauhaus', 'truchet', 'dots'].map((sym) => (
                        <button key={sym} type="button" className={node.symbolSet === sym ? 'active' : ''} onClick={() => onUpdateNode(node.id, { symbolSet: sym })}>
                          {sym.charAt(0).toUpperCase() + sym.slice(1)}
                        </button>
                      ))}
                    </div>
                    <div className="fg-grid-2">
                      <ScrubInput label="Col" min={4} max={36} value={node.columns || 16} onChange={(v) => onUpdateNode(node.id, { columns: v }, true)} />
                      <ScrubInput label="Row" min={4} max={28} value={node.rows || 10} onChange={(v) => onUpdateNode(node.id, { rows: v }, true)} />
                    </div>
                    <div className="fg-inline-field">
                      <span>Center Cutout Window</span>
                      <Switch checked={Boolean(node.centerCutout)} label="Center cutout" onChange={(v) => onUpdateNode(node.id, { centerCutout: v })} />
                    </div>
                    <div className="fg-swatches">
                      {(node.colors || []).map((hex, i) => (
                        <input
                          key={i}
                          type="color"
                          className="fg-swatch"
                          value={hex}
                          onChange={(e) => {
                            const next = [...(node.colors || [])];
                            next[i] = e.target.value.toUpperCase();
                            onUpdateNode(node.id, { colors: next }, true);
                          }}
                        />
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    <p className="fg-sub-label">Drag the glowing pins directly on the canvas to sculpt the mesh.</p>
                    <div className="fg-swatches" style={{ gridTemplateColumns: `repeat(${Math.min(5, (node.meshPoints || []).length)}, 1fr)` }}>
                      {(node.meshPoints || []).map((pt) => (
                        <input
                          key={pt.id}
                          type="color"
                          className="fg-swatch"
                          value={pt.color}
                          onChange={(e) => onUpdateMeshPoint?.(node.id, pt.id, { color: e.target.value }, true)}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* 3D & Blender Mesh Controls */}
            {node.type === 'mesh3d' && (
              <div className="fg-section">
                <div className="fg-section-title">
                  <span>3D & Blender Mesh</span>
                  <button type="button" className="fg-mini-btn" onClick={() => onOpenBridge?.('blender')}>
                    <Upload size={11} /> Import
                  </button>
                </div>
                <div className="fg-seg wrap">
                  {['torusKnot', 'sphere', 'icosahedron', 'cube', 'capsule'].map((g) => (
                    <button key={g} type="button" className={node.geometry === g ? 'active' : ''} onClick={() => onUpdateNode(node.id, { geometry: g, customMeshData: null })}>
                      {g === 'torusKnot' ? 'Knot' : g === 'icosahedron' ? 'Crystal' : g.charAt(0).toUpperCase() + g.slice(1)}
                    </button>
                  ))}
                </div>
                <div className="fg-inline-field">
                  <span>Material</span>
                  <select className="fg-select" value={node.material} onChange={(e) => onUpdateNode(node.id, { material: e.target.value })}>
                    {['iridescent', 'chrome', 'clay', 'thermal', 'depth', 'wireframe'].map((m) => (
                      <option key={m} value={m}>{m.charAt(0).toUpperCase() + m.slice(1)}</option>
                    ))}
                  </select>
                </div>
                <div className="fg-grid-2">
                  <div className="fg-scrub-row">
                    <ScrubInput label="RX" min={-360} max={360} value={Math.round(node.rotX || 0)} onChange={(v) => onUpdateNode(node.id, { rotX: v }, true)} />
                    {renderKf('rotX', node.rotX || 0)}
                  </div>
                  <div className="fg-scrub-row">
                    <ScrubInput label="RY" min={-360} max={360} value={Math.round(node.rotY || 0)} onChange={(v) => onUpdateNode(node.id, { rotY: v }, true)} />
                    {renderKf('rotY', node.rotY || 0)}
                  </div>
                </div>
                <div className="fg-inline-field">
                  <span>Auto-Spin</span>
                  <Switch checked={Boolean(node.autoSpin)} label="Toggle auto spin" onChange={(v) => onUpdateNode(node.id, { autoSpin: v })} />
                </div>
                <div className="fg-swatches" style={{ gridTemplateColumns: '1fr 1fr' }}>
                  <input type="color" className="fg-swatch" value={node.baseColor} onChange={(e) => onUpdateNode(node.id, { baseColor: e.target.value }, true)} />
                  <input type="color" className="fg-swatch" value={node.accentColor} onChange={(e) => onUpdateNode(node.id, { accentColor: e.target.value }, true)} />
                </div>
              </div>
            )}

            {/* Image & Video Specific: Media, Background Removal & Depth Map */}
            {(node.type === 'image' || node.type === 'video') && (
              <>
                <div className="fg-section">
                  <div className="fg-section-title">
                    <span>Media</span>
                    <button type="button" className="fg-mini-btn" onClick={() => mediaFileRef.current?.click()}>
                      <Upload size={11} /> Replace
                    </button>
                  </div>
                  <div className="fg-seg">
                    {['cover', 'contain'].map((fit) => (
                      <button
                        key={fit}
                        type="button"
                        className={node.fit === fit ? 'active' : ''}
                        onClick={() => onUpdateNode(node.id, { fit })}
                      >
                        {fit === 'cover' ? 'Fill / Cover' : 'Fit / Contain'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Background Removal (Cutout) */}
                <div className="fg-section">
                  <div className="fg-section-title">
                    <span className="fg-row-gap"><Scissors size={12} /> Background Removal</span>
                    <Switch
                      checked={Boolean(node.cutout?.enabled)}
                      label="Toggle background removal"
                      onChange={(v) => onUpdateNodeNested(node.id, 'cutout', { enabled: v })}
                    />
                  </div>
                  {node.cutout?.enabled && (
                    <>
                      <div className="fg-seg">
                        {['smart', 'light', 'dark', 'chroma'].map((m) => (
                          <button
                            key={m}
                            type="button"
                            className={node.cutout.mode === m ? 'active' : ''}
                            onClick={() => onUpdateNodeNested(node.id, 'cutout', { mode: m })}
                          >
                            {m.charAt(0).toUpperCase() + m.slice(1)}
                          </button>
                        ))}
                      </div>
                      <div className="fg-param-row">
                        <div className="fg-param-head">
                          <span>Threshold</span>
                          <span>{Math.round((node.cutout.threshold ?? 0.28) * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          className="fg-slider"
                          min={0.02}
                          max={0.85}
                          step={0.01}
                          value={node.cutout.threshold ?? 0.28}
                          onChange={(e) => onUpdateNodeNested(node.id, 'cutout', { threshold: Number(e.target.value) }, true)}
                        />
                      </div>
                      <div className="fg-param-row">
                        <span className="fg-sub-label">Shader Target Scope</span>
                        <div className="fg-seg">
                          {[
                            { v: 'all', l: 'All' },
                            { v: 'subject', l: 'Subject' },
                            { v: 'background', l: 'BG' },
                          ].map((s) => (
                            <button
                              key={s.v}
                              type="button"
                              className={node.cutout.targetScope === s.v ? 'active' : ''}
                              onClick={() => onUpdateNodeNested(node.id, 'cutout', { targetScope: s.v })}
                            >
                              {s.l}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Depth Map & 3D Parallax */}
                <div className="fg-section">
                  <div className="fg-section-title">
                    <span className="fg-row-gap"><Layers size={12} /> Depth Map</span>
                    <Switch
                      checked={Boolean(node.depthMap?.enabled)}
                      label="Toggle depth map"
                      onChange={(v) => onUpdateNodeNested(node.id, 'depthMap', { enabled: v })}
                    />
                  </div>
                  {node.depthMap?.enabled && (
                    <>
                      <div className="fg-seg">
                        {['auto', 'radial', 'vertical', 'custom'].map((src) => (
                          <button
                            key={src}
                            type="button"
                            className={node.depthMap.source === src ? 'active' : ''}
                            onClick={() => {
                              if (src === 'custom') depthFileRef.current?.click();
                              else onUpdateNodeNested(node.id, 'depthMap', { source: src });
                            }}
                          >
                            {src.charAt(0).toUpperCase() + src.slice(1)}
                          </button>
                        ))}
                      </div>
                      <div className="fg-param-row">
                        <div className="fg-param-head">
                          <span>3D Parallax</span>
                          <span>{(node.depthMap.parallaxStrength ?? 0.035).toFixed(3)}</span>
                        </div>
                        <input
                          type="range"
                          className="fg-slider"
                          min={0}
                          max={0.08}
                          step={0.002}
                          value={node.depthMap.parallaxStrength ?? 0.035}
                          onChange={(e) => {
                            const v = Number(e.target.value);
                            onUpdateNodeNested(node.id, 'depthMap', { parallaxStrength: v }, true);
                            onUpdateEffectParam(node.id, null, 'depthParallax', 'strength', v, true);
                          }}
                        />
                      </div>
                      <div className="fg-param-row">
                        <span className="fg-sub-label">Depth Preview</span>
                        <div className="fg-seg">
                          {['off', 'inferno', 'viridis', 'gray'].map((pm) => (
                            <button
                              key={pm}
                              type="button"
                              className={node.depthMap.previewMode === pm ? 'active' : ''}
                              onClick={() => {
                                onUpdateNodeNested(node.id, 'depthMap', { previewMode: pm });
                                onUpdateEffectParam(node.id, null, 'depthParallax', 'visualize', pm);
                              }}
                            >
                              {pm === 'inferno' ? 'Heat' : pm.charAt(0).toUpperCase() + pm.slice(1)}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="fg-param-row">
                        <div className="fg-param-head">
                          <span>Slice Shaders by Depth</span>
                          <Switch
                            checked={Boolean(node.depthMap.filterByDepth)}
                            label="Filter by depth"
                            onChange={(v) => onUpdateNodeNested(node.id, 'depthMap', { filterByDepth: v })}
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </>
            )}
          </>
        ) : (
          /* ── Shaders Tab (Whole Layer OR Selected Region) ───────────────── */
          <>
            <div className="fg-section">
              <div className="fg-section-title">
                <span>Shader Target</span>
                <button type="button" className="fg-mini-btn" onClick={() => onAddRegion(node.id)}>
                  <Sparkles size={11} /> + Region
                </button>
              </div>
              <div className="fg-region-pills">
                <button
                  type="button"
                  className={!region ? 'active' : ''}
                  onClick={() => onSelectRegion(node.id, null)}
                >
                  Whole Layer
                </button>
                {(node.regions || []).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className={region?.id === r.id ? 'active region' : 'region'}
                    onClick={() => onSelectRegion(node.id, r.id)}
                  >
                    {r.name}
                  </button>
                ))}
              </div>

              {region && (
                <div className="fg-region-box">
                  <div className="fg-inline-field">
                    <span>Shape</span>
                    <div className="fg-row-gap">
                      <div className="fg-seg">
                        {['ellipse', 'rect', 'split'].map((sh) => (
                          <button
                            key={sh}
                            type="button"
                            className={region.shape === sh ? 'active' : ''}
                            onClick={() => onUpdateRegion(node.id, region.id, { shape: sh })}
                          >
                            {sh.charAt(0).toUpperCase() + sh.slice(1)}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        className="fg-icon-btn"
                        title="Delete Region"
                        onClick={() => onDeleteRegion(node.id, region.id)}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                  <div className="fg-param-row">
                    <div className="fg-param-head">
                      <span>Feather</span>
                      <span>{Math.round((region.feather ?? 0.08) * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      className="fg-slider"
                      min={0}
                      max={0.4}
                      step={0.01}
                      value={region.feather ?? 0.08}
                      onChange={(e) => onUpdateRegion(node.id, region.id, { feather: Number(e.target.value) }, true)}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* 20 Reorderable GPU Shaders */}
            <div className="fg-shader-stack">
              {activeEffects.order.map((effectId) => {
                const def = EFFECT_MAP[effectId];
                const item = activeEffects.items[effectId];
                if (!def || !item || effectId === 'imageOverlay') return null;
                const isOpen = Boolean(openEffects[effectId]);

                return (
                  <div
                    key={effectId}
                    draggable
                    onDragStart={() => setDragEffectId(effectId)}
                    onDragOver={(e) => {
                      if (dragEffectId && dragEffectId !== effectId) e.preventDefault();
                    }}
                    onDrop={() => {
                      if (dragEffectId && dragEffectId !== effectId) {
                        onReorderEffects(node.id, region?.id || null, dragEffectId, effectId);
                      }
                      setDragEffectId(null);
                    }}
                    onDragEnd={() => setDragEffectId(null)}
                    className={`fg-fx-row ${item.enabled ? 'enabled' : ''}`}
                  >
                    <div
                      className="fg-fx-head"
                      onClick={() => setOpenEffects((p) => ({ ...p, [effectId]: !p[effectId] }))}
                    >
                      <span className="fg-fx-left">
                        <GripVertical size={12} className="fg-grip" />
                        <span>{def.label}</span>
                      </span>
                      <span className="fg-fx-right">
                        <Switch
                          checked={item.enabled}
                          label={`Toggle ${def.label}`}
                          onChange={() => onToggleEffect(node.id, region?.id || null, effectId)}
                        />
                        <ChevronDown size={13} className={isOpen ? 'rot' : ''} />
                      </span>
                    </div>

                    {isOpen && (
                      <div className="fg-fx-body">
                        {def.controls.map((ctrl) => {
                          const val = item.params[ctrl.key];
                          const propPath = `effect.${effectId}.${ctrl.key}`;
                          if (ctrl.type === 'range') {
                            return (
                              <div key={ctrl.key} className="fg-param-row">
                                <div className="fg-param-head">
                                  <span>{ctrl.label}</span>
                                  <div className="fg-param-meta">
                                    <span>{formatVal(ctrl, val)}</span>
                                    {!region && renderKf(propPath, val)}
                                  </div>
                                </div>
                                <input
                                  type="range"
                                  className="fg-slider"
                                  min={ctrl.min}
                                  max={ctrl.max}
                                  step={ctrl.step}
                                  value={val}
                                  onChange={(e) =>
                                    onUpdateEffectParam(node.id, region?.id || null, effectId, ctrl.key, Number(e.target.value), true)
                                  }
                                />
                              </div>
                            );
                          }
                          if (ctrl.type === 'toggle') {
                            return (
                              <div key={ctrl.key} className="fg-inline-field">
                                <span>{ctrl.label}</span>
                                <Switch
                                  checked={Boolean(val)}
                                  label={ctrl.label}
                                  onChange={(v) => onUpdateEffectParam(node.id, region?.id || null, effectId, ctrl.key, v)}
                                />
                              </div>
                            );
                          }
                          if (ctrl.type === 'segmented') {
                            return (
                              <div key={ctrl.key} className="fg-param-row">
                                <span className="fg-sub-label">{ctrl.label}</span>
                                <div className="fg-seg">
                                  {ctrl.options.map((opt) => (
                                    <button
                                      key={opt.value}
                                      type="button"
                                      className={val === opt.value ? 'active' : ''}
                                      onClick={() => onUpdateEffectParam(node.id, region?.id || null, effectId, ctrl.key, opt.value)}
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
                              <div key={ctrl.key} className="fg-inline-field">
                                <span>{ctrl.label}</span>
                                <select
                                  className="fg-select"
                                  value={val}
                                  onChange={(e) => onUpdateEffectParam(node.id, region?.id || null, effectId, ctrl.key, e.target.value)}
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
                              <div key={ctrl.key} className="fg-inline-field">
                                <span>{ctrl.label}</span>
                                <input
                                  type="color"
                                  className="fg-color-input"
                                  value={val}
                                  onChange={(e) => onUpdateEffectParam(node.id, region?.id || null, effectId, ctrl.key, e.target.value.toUpperCase(), true)}
                                />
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
          </>
        )}
      </div>
    </aside>
  );
}
