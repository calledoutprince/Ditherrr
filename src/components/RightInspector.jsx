import React, { useState, useRef } from 'react';
import {
  Undo2,
  Redo2,
  Download,
  Plug,
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignCenterHorizontal,
  AlignEndHorizontal,
  Plus,
  Minus,
  Trash2,
  GripVertical,
  ChevronDown,
  Diamond,
  Search,
  Shuffle,
  Upload,
} from 'lucide-react';
import { EFFECT_DEFINITIONS, EFFECT_MAP } from '../data/effects';
import { GRADIENT_TYPES } from '../data/presets';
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
  { value: 'auraGlow', label: 'Glow' },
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
      className={`ui-switch ${checked ? 'on' : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
    >
      <span className="ui-switch-thumb" />
    </button>
  );
}

function KfDot({ active, animated, onClick }) {
  return (
    <button
      type="button"
      className={`ui-kf-dot ${active ? 'active' : animated ? 'animated' : ''}`}
      title="Toggle keyframe at playhead"
      onClick={onClick}
    >
      <Diamond size={9} fill={active ? 'currentColor' : 'none'} />
    </button>
  );
}

function formatVal(ctrl, val) {
  if (typeof val !== 'number') return String(val ?? '');
  if (ctrl.displayScale) return `${Math.round(val * ctrl.displayScale)}${ctrl.unit || ''}`;
  const dec = ctrl.step < 0.01 ? 3 : ctrl.step < 0.1 ? 2 : ctrl.step < 1 ? 1 : 0;
  return `${val.toFixed(dec)}${ctrl.unit || ''}`;
}

export default function RightInspector({
  zoom,
  onResetZoom,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onOpenBridge,
  onOpenExport,
  node,
  region,
  timeline,
  onSelectRegion,
  onAlignNode,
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
}) {
  const [tab, setTab] = useState('design');
  const [openEffects, setOpenEffects] = useState({});
  const [shaderQuery, setShaderQuery] = useState('');
  const [dragEffectId, setDragEffectId] = useState(null);
  const depthFileRef = useRef(null);
  const mediaFileRef = useRef(null);

  const Header = (
    <div className="ui-insp-top">
      <div className="ui-insp-top-left">
        <button type="button" className="ui-icon-btn" title="Undo (⌘Z)" disabled={!canUndo} onClick={onUndo}>
          <Undo2 size={13} />
        </button>
        <button type="button" className="ui-icon-btn" title="Redo (⌘⇧Z)" disabled={!canRedo} onClick={onRedo}>
          <Redo2 size={13} />
        </button>
        <button type="button" className="ui-zoom-btn" title="Reset zoom" onClick={onResetZoom}>
          {Math.round((zoom || 1) * 100)}%
        </button>
      </div>
      <div className="ui-insp-top-right">
        <button type="button" className="ui-icon-btn" title="Connect Agents & 3D" onClick={() => onOpenBridge('agents')}>
          <Plug size={13} />
        </button>
        <button type="button" className="ui-export-btn" onClick={onOpenExport}>
          <Download size={12} />
          <span>Export</span>
        </button>
      </div>
    </div>
  );

  if (!node) {
    return (
      <aside className="ui-inspector">
        {Header}
        <div className="ui-empty-note" style={{ marginTop: 40 }}>
          Select a layer to inspect layout, fill, and shaders.
        </div>
      </aside>
    );
  }

  const nodeTracks = timeline?.tracks?.[node.id] || {};
  const hasKfAtTime = (propPath) =>
    (nodeTracks[propPath] || []).some((kf) => Math.abs(kf.time - timeline.currentTime) < 0.08);
  const hasAnyKf = (propPath) => (nodeTracks[propPath] || []).length > 0;
  const renderKf = (propPath, value) => (
    <KfDot
      active={hasKfAtTime(propPath)}
      animated={hasAnyKf(propPath)}
      onClick={() => onToggleKeyframe(node.id, propPath, value)}
    />
  );

  const activeStack = region ? region.effects : node.effects;
  const enabledShaderIds = activeStack.order.filter(
    (id) => id !== 'imageOverlay' && activeStack.items[id]?.enabled && EFFECT_MAP[id]
  );
  const availableShaders = EFFECT_DEFINITIONS.filter((def) => {
    if (def.id === 'imageOverlay') return false;
    if (activeStack.items[def.id]?.enabled) return false;
    const q = shaderQuery.trim().toLowerCase();
    return !q || def.label.toLowerCase().includes(q);
  });

  return (
    <aside className="ui-inspector">
      {Header}

      <input
        ref={depthFileRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            onUpdateNodeNested(node.id, 'depthMap', { enabled: true, source: 'custom', customSrc: URL.createObjectURL(f) });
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

      <div className="ui-insp-tabs">
        <button type="button" className={tab === 'design' ? 'active' : ''} onClick={() => setTab('design')}>
          Design
        </button>
        <button type="button" className={tab === 'shaders' ? 'active' : ''} onClick={() => setTab('shaders')}>
          Shaders{enabledShaderIds.length > 0 ? ` (${enabledShaderIds.length})` : ''}
        </button>
      </div>

      <div className="ui-insp-body ui-scroll">
        {tab === 'design' ? (
          <>
            {/* Layout (Figma Alignment + Scrubbable Grid) */}
            <div className="ui-sec">
              <div className="ui-sec-head">
                <span>Layout</span>
                <span className="ui-tag">{node.type}</span>
              </div>

              <div className="ui-align-strip" role="group" aria-label="Align layer">
                {[
                  { id: 'left', icon: AlignStartVertical, title: 'Align left' },
                  { id: 'centerH', icon: AlignCenterVertical, title: 'Align horizontal center' },
                  { id: 'right', icon: AlignEndVertical, title: 'Align right' },
                  { id: 'top', icon: AlignStartHorizontal, title: 'Align top' },
                  { id: 'centerV', icon: AlignCenterHorizontal, title: 'Align vertical center' },
                  { id: 'bottom', icon: AlignEndHorizontal, title: 'Align bottom' },
                ].map((a) => {
                  const Icon = a.icon;
                  return (
                    <button key={a.id} type="button" title={a.title} onClick={() => onAlignNode?.(a.id)}>
                      <Icon size={13} />
                    </button>
                  );
                })}
              </div>

              <div className="ui-grid-2">
                <div className="ui-scrub-wrap">
                  <ScrubInput label="X" value={Math.round(node.x)} onChange={(v) => onUpdateNode(node.id, { x: v }, true)} />
                  {renderKf('x', node.x)}
                </div>
                <div className="ui-scrub-wrap">
                  <ScrubInput label="Y" value={Math.round(node.y)} onChange={(v) => onUpdateNode(node.id, { y: v }, true)} />
                  {renderKf('y', node.y)}
                </div>
                <ScrubInput label="W" min={20} max={3840} value={Math.round(node.width)} onChange={(v) => onUpdateNode(node.id, { width: v }, true)} />
                <ScrubInput label="H" min={20} max={3840} value={Math.round(node.height)} onChange={(v) => onUpdateNode(node.id, { height: v }, true)} />
                <div className="ui-scrub-wrap">
                  <ScrubInput label="°" min={-360} max={360} value={Number((node.rotation || 0).toFixed(1))} onChange={(v) => onUpdateNode(node.id, { rotation: v }, true)} />
                  {renderKf('rotation', node.rotation || 0)}
                </div>
                <ScrubInput label="R" min={0} max={240} value={node.cornerRadius || 0} onChange={(v) => onUpdateNode(node.id, { cornerRadius: v }, true)} />
              </div>

              {node.type === 'frame' && (
                <label className="ui-check-row">
                  <input
                    type="checkbox"
                    checked={node.clipContent !== false}
                    onChange={(e) => onUpdateNode(node.id, { clipContent: e.target.checked })}
                  />
                  <span>Clip content</span>
                </label>
              )}
            </div>

            {/* Blending (Compact single-row Paper.design pattern) */}
            <div className="ui-sec">
              <div className="ui-sec-head">
                <span>Blending</span>
                {renderKf('opacity', node.opacity ?? 1)}
              </div>
              <div className="ui-grid-2">
                <ScrubInput
                  label="%"
                  min={0}
                  max={100}
                  value={Math.round((node.opacity ?? 1) * 100)}
                  onChange={(v) => onUpdateNode(node.id, { opacity: v / 100 }, true)}
                />
                <select
                  className="ui-select"
                  value={node.blendMode || 'normal'}
                  onChange={(e) => onUpdateNode(node.id, { blendMode: e.target.value })}
                >
                  {['normal', 'multiply', 'screen', 'overlay', 'soft-light', 'difference'].map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Frame Fill */}
            {node.type === 'frame' && (
              <div className="ui-sec">
                <div className="ui-sec-head">
                  <span>Fill</span>
                  {node.fillType === 'shader' && (
                    <button type="button" className="ui-text-btn" onClick={() => onShuffleColors(node.id)}>
                      <Shuffle size={11} /> Shuffle
                    </button>
                  )}
                </div>
                <div className="ui-seg">
                  {['solid', 'shader', 'transparent'].map((ft) => (
                    <button key={ft} type="button" className={node.fillType === ft ? 'active' : ''} onClick={() => onUpdateNode(node.id, { fillType: ft })}>
                      {ft === 'transparent' ? 'None' : ft.charAt(0).toUpperCase() + ft.slice(1)}
                    </button>
                  ))}
                </div>
                {node.fillType === 'solid' && (
                  <div className="ui-fill-row">
                    <input
                      type="color"
                      className="ui-color-chip"
                      value={node.backgroundColor || '#FFFFFF'}
                      onChange={(e) => onUpdateNode(node.id, { backgroundColor: e.target.value.toUpperCase() }, true)}
                    />
                    <span className="ui-hex-readout">{(node.backgroundColor || '#FFFFFF').toUpperCase()}</span>
                  </div>
                )}
                {node.fillType === 'shader' && (
                  <>
                    <div className="ui-swatches">
                      {(node.colors || []).map((hex, i) => (
                        <input
                          key={i}
                          type="color"
                          className="ui-color-chip full"
                          value={hex}
                          onChange={(e) => {
                            const next = [...(node.colors || [])];
                            next[i] = e.target.value.toUpperCase();
                            onUpdateNode(node.id, { colors: next }, true);
                          }}
                        />
                      ))}
                    </div>
                    <div className="ui-inline">
                      <select
                        className="ui-select"
                        style={{ flex: 1 }}
                        value={node.gradient?.type || 'marble'}
                        onChange={(e) => onUpdateNodeNested(node.id, 'gradient', { type: e.target.value })}
                      >
                        {GRADIENT_TYPES.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
                      </select>
                      <button type="button" className="ui-mini-btn" onClick={() => onRandomizeGradient(node.id)}>Rnd</button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Text Properties */}
            {node.type === 'text' && (
              <div className="ui-sec">
                <div className="ui-sec-head"><span>Typography</span></div>
                <textarea className="ui-textarea" rows={2} value={node.content} onChange={(e) => onUpdateNode(node.id, { content: e.target.value })} />
                <select className="ui-select" value={node.fontFamily} onChange={(e) => onUpdateNode(node.id, { fontFamily: e.target.value })}>
                  {FONT_FAMILIES.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
                <div className="ui-grid-2">
                  <ScrubInput label="Sz" min={12} max={240} value={node.fontSize || 64} onChange={(v) => onUpdateNode(node.id, { fontSize: v }, true)} />
                  <input type="color" className="ui-color-chip full" value={node.color || '#FFFFFF'} onChange={(e) => onUpdateNode(node.id, { color: e.target.value }, true)} />
                </div>
                <div className="ui-seg wrap">
                  {TEXT_STYLES.map((st) => (
                    <button key={st.value} type="button" className={node.textStyle === st.value ? 'active' : ''} onClick={() => onUpdateNode(node.id, { textStyle: st.value })}>
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Sticker Properties */}
            {node.type === 'sticker' && (
              <div className="ui-sec">
                <div className="ui-sec-head"><span>Sticker</span></div>
                <div className="ui-seg wrap">
                  {STICKER_ARCHETYPES.map((a) => (
                    <button key={a.id} type="button" className={node.archetype === a.id ? 'active' : ''} onClick={() => onUpdateNode(node.id, { archetype: a.id })}>
                      {a.label}
                    </button>
                  ))}
                </div>
                <input type="text" className="ui-input" placeholder="Primary text" value={node.primaryText || ''} onChange={(e) => onUpdateNode(node.id, { primaryText: e.target.value })} />
                <input type="text" className="ui-input" placeholder="Subtext" value={node.secondaryText || ''} onChange={(e) => onUpdateNode(node.id, { secondaryText: e.target.value })} />
                <div className="ui-grid-4">
                  <input type="color" className="ui-color-chip full" title="Fill" value={node.fillColor} onChange={(e) => onUpdateNode(node.id, { fillColor: e.target.value }, true)} />
                  <input type="color" className="ui-color-chip full" title="Ink" value={node.inkColor} onChange={(e) => onUpdateNode(node.id, { inkColor: e.target.value }, true)} />
                  <input type="color" className="ui-color-chip full" title="Edge" value={node.borderColor} onChange={(e) => onUpdateNode(node.id, { borderColor: e.target.value }, true)} />
                  <input type="color" className="ui-color-chip full" title="Extrude" value={node.extrudeColor} onChange={(e) => onUpdateNode(node.id, { extrudeColor: e.target.value }, true)} />
                </div>
              </div>
            )}

            {/* Grid / Mesh Properties */}
            {node.type === 'gridMesh' && (
              <div className="ui-sec">
                <div className="ui-sec-head">
                  <span>Grid & Mesh</span>
                  <button type="button" className="ui-text-btn" onClick={() => onShuffleColors(node.id)}><Shuffle size={11} /> Shuffle</button>
                </div>
                <div className="ui-seg">
                  <button type="button" className={node.mode === 'modularGrid' ? 'active' : ''} onClick={() => onUpdateNode(node.id, { mode: 'modularGrid' })}>Grid</button>
                  <button type="button" className={node.mode === 'interactiveMesh' ? 'active' : ''} onClick={() => onUpdateNode(node.id, { mode: 'interactiveMesh' })}>Mesh Pins</button>
                </div>
                {node.mode === 'modularGrid' ? (
                  <>
                    <div className="ui-seg">
                      {['omega', 'bauhaus', 'truchet', 'dots'].map((sym) => (
                        <button key={sym} type="button" className={node.symbolSet === sym ? 'active' : ''} onClick={() => onUpdateNode(node.id, { symbolSet: sym })}>
                          {sym.charAt(0).toUpperCase() + sym.slice(1)}
                        </button>
                      ))}
                    </div>
                    <div className="ui-grid-2">
                      <ScrubInput label="Col" min={4} max={36} value={node.columns || 16} onChange={(v) => onUpdateNode(node.id, { columns: v }, true)} />
                      <ScrubInput label="Row" min={4} max={28} value={node.rows || 10} onChange={(v) => onUpdateNode(node.id, { rows: v }, true)} />
                    </div>
                    <label className="ui-check-row">
                      <input type="checkbox" checked={Boolean(node.centerCutout)} onChange={(e) => onUpdateNode(node.id, { centerCutout: e.target.checked })} />
                      <span>Center cutout window</span>
                    </label>
                    <div className="ui-swatches">
                      {(node.colors || []).map((hex, i) => (
                        <input key={i} type="color" className="ui-color-chip full" value={hex} onChange={(e) => {
                          const next = [...(node.colors || [])]; next[i] = e.target.value.toUpperCase(); onUpdateNode(node.id, { colors: next }, true);
                        }} />
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="ui-swatches">
                    {(node.meshPoints || []).map((pt) => (
                      <input key={pt.id} type="color" className="ui-color-chip full" value={pt.color} onChange={(e) => onUpdateMeshPoint?.(node.id, pt.id, { color: e.target.value }, true)} />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 3D Mesh Properties */}
            {node.type === 'mesh3d' && (
              <div className="ui-sec">
                <div className="ui-sec-head">
                  <span>3D & Blender</span>
                  <button type="button" className="ui-text-btn" onClick={() => onOpenBridge?.('blender')}><Upload size={11} /> Import</button>
                </div>
                <div className="ui-seg wrap">
                  {['torusKnot', 'sphere', 'icosahedron', 'cube', 'capsule'].map((g) => (
                    <button key={g} type="button" className={node.geometry === g ? 'active' : ''} onClick={() => onUpdateNode(node.id, { geometry: g, customMeshData: null })}>
                      {g === 'torusKnot' ? 'Knot' : g === 'icosahedron' ? 'Crystal' : g.charAt(0).toUpperCase() + g.slice(1)}
                    </button>
                  ))}
                </div>
                <select className="ui-select" value={node.material} onChange={(e) => onUpdateNode(node.id, { material: e.target.value })}>
                  {['iridescent', 'chrome', 'clay', 'thermal', 'depth', 'wireframe'].map((m) => (
                    <option key={m} value={m}>{m.charAt(0).toUpperCase() + m.slice(1)}</option>
                  ))}
                </select>
                <div className="ui-grid-2">
                  <div className="ui-scrub-wrap">
                    <ScrubInput label="RX" min={-360} max={360} value={Math.round(node.rotX || 0)} onChange={(v) => onUpdateNode(node.id, { rotX: v }, true)} />
                    {renderKf('rotX', node.rotX || 0)}
                  </div>
                  <div className="ui-scrub-wrap">
                    <ScrubInput label="RY" min={-360} max={360} value={Math.round(node.rotY || 0)} onChange={(v) => onUpdateNode(node.id, { rotY: v }, true)} />
                    {renderKf('rotY', node.rotY || 0)}
                  </div>
                </div>
                <label className="ui-check-row">
                  <input type="checkbox" checked={Boolean(node.autoSpin)} onChange={(e) => onUpdateNode(node.id, { autoSpin: e.target.checked })} />
                  <span>Auto-spin</span>
                </label>
              </div>
            )}

            {/* Media Replace row */}
            {(node.type === 'image' || node.type === 'video') && (
              <div className="ui-sec">
                <div className="ui-sec-head">
                  <span>Media</span>
                  <button type="button" className="ui-text-btn" onClick={() => mediaFileRef.current?.click()}><Upload size={11} /> Replace</button>
                </div>
                <div className="ui-seg">
                  <button type="button" className={node.fit !== 'contain' ? 'active' : ''} onClick={() => onUpdateNode(node.id, { fit: 'cover' })}>Cover</button>
                  <button type="button" className={node.fit === 'contain' ? 'active' : ''} onClick={() => onUpdateNode(node.id, { fit: 'contain' })}>Contain</button>
                </div>
              </div>
            )}

            {/* Paper.design Collapsible + Rows */}
            <div className="ui-sec ui-acc-row">
              <div className="ui-sec-head">
                <span>Shader Regions</span>
                <button type="button" className="ui-mini-icon" title="Add shader region" onClick={() => onAddRegion(node.id)}>
                  <Plus size={13} />
                </button>
              </div>
              {(node.regions || []).map((r) => (
                <div key={r.id} className="ui-inline" style={{ marginTop: 4 }}>
                  <button type="button" className="ui-link-btn" onClick={() => { onSelectRegion(node.id, r.id); setTab('shaders'); }}>
                    {r.name} ({r.shape})
                  </button>
                  <button type="button" className="ui-mini-icon" onClick={() => onDeleteRegion(node.id, r.id)}>
                    <Trash2 size={11} />
                  </button>
                </div>
              ))}
            </div>

            {(node.type === 'image' || node.type === 'video') && (
              <>
                <div className="ui-sec ui-acc-row">
                  <div className="ui-sec-head">
                    <span>Background Removal</span>
                    <button
                      type="button"
                      className="ui-mini-icon"
                      onClick={() => onUpdateNodeNested(node.id, 'cutout', { enabled: !node.cutout?.enabled })}
                    >
                      {node.cutout?.enabled ? <Minus size={13} /> : <Plus size={13} />}
                    </button>
                  </div>
                  {node.cutout?.enabled && (
                    <div className="ui-stack" style={{ marginTop: 6 }}>
                      <div className="ui-seg">
                        {['smart', 'light', 'dark', 'chroma'].map((m) => (
                          <button key={m} type="button" className={node.cutout.mode === m ? 'active' : ''} onClick={() => onUpdateNodeNested(node.id, 'cutout', { mode: m })}>
                            {m.charAt(0).toUpperCase() + m.slice(1)}
                          </button>
                        ))}
                      </div>
                      <input type="range" className="ui-slider" min={0.02} max={0.85} step={0.01} value={node.cutout.threshold ?? 0.28} onChange={(e) => onUpdateNodeNested(node.id, 'cutout', { threshold: Number(e.target.value) }, true)} />
                      <div className="ui-seg">
                        {[{ v: 'all', l: 'All' }, { v: 'subject', l: 'Subject' }, { v: 'background', l: 'BG' }].map((s) => (
                          <button key={s.v} type="button" className={node.cutout.targetScope === s.v ? 'active' : ''} onClick={() => onUpdateNodeNested(node.id, 'cutout', { targetScope: s.v })}>
                            {s.l}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="ui-sec ui-acc-row">
                  <div className="ui-sec-head">
                    <span>Depth Map</span>
                    <button
                      type="button"
                      className="ui-mini-icon"
                      onClick={() => onUpdateNodeNested(node.id, 'depthMap', { enabled: !node.depthMap?.enabled })}
                    >
                      {node.depthMap?.enabled ? <Minus size={13} /> : <Plus size={13} />}
                    </button>
                  </div>
                  {node.depthMap?.enabled && (
                    <div className="ui-stack" style={{ marginTop: 6 }}>
                      <div className="ui-seg">
                        {['auto', 'radial', 'vertical', 'custom'].map((src) => (
                          <button key={src} type="button" className={node.depthMap.source === src ? 'active' : ''} onClick={() => src === 'custom' ? depthFileRef.current?.click() : onUpdateNodeNested(node.id, 'depthMap', { source: src })}>
                            {src.charAt(0).toUpperCase() + src.slice(1)}
                          </button>
                        ))}
                      </div>
                      <div className="ui-seg">
                        {['off', 'inferno', 'viridis', 'gray'].map((pm) => (
                          <button key={pm} type="button" className={node.depthMap.previewMode === pm ? 'active' : ''} onClick={() => {
                            onUpdateNodeNested(node.id, 'depthMap', { previewMode: pm });
                            onUpdateEffectParam(node.id, null, 'depthParallax', 'visualize', pm);
                          }}>
                            {pm === 'inferno' ? 'Heat' : pm.charAt(0).toUpperCase() + pm.slice(1)}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </>
        ) : (
          /* ── Upgraded Shaders Tab: Active pinned at top + Searchable Add list ── */
          <>
            <div className="ui-sec">
              <div className="ui-sec-head">
                <span>Target</span>
                <button type="button" className="ui-text-btn" onClick={() => onAddRegion(node.id)}>
                  <Plus size={11} /> Region
                </button>
              </div>
              <div className="ui-pill-wrap">
                <button type="button" className={!region ? 'active' : ''} onClick={() => onSelectRegion(node.id, null)}>Whole Layer</button>
                {(node.regions || []).map((r) => (
                  <button key={r.id} type="button" className={region?.id === r.id ? 'active region' : ''} onClick={() => onSelectRegion(node.id, r.id)}>
                    {r.name}
                  </button>
                ))}
              </div>
              {region && (
                <div className="ui-seg" style={{ marginTop: 4 }}>
                  {['ellipse', 'rect', 'split'].map((sh) => (
                    <button key={sh} type="button" className={region.shape === sh ? 'active' : ''} onClick={() => onUpdateRegion(node.id, region.id, { shape: sh })}>
                      {sh.charAt(0).toUpperCase() + sh.slice(1)}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="ui-sec">
              <div className="ui-sec-head">
                <span>Active Shaders</span>
                <span className="ui-tag">{enabledShaderIds.length}</span>
              </div>

              {enabledShaderIds.length === 0 ? (
                <div className="ui-empty-note" style={{ padding: '8px 0' }}>
                  No active shaders on this target. Add one below.
                </div>
              ) : (
                <div className="ui-stack">
                  {enabledShaderIds.map((effectId) => {
                    const def = EFFECT_MAP[effectId];
                    const item = activeStack.items[effectId];
                    const isOpen = openEffects[effectId] !== false;
                    return (
                      <div
                        key={effectId}
                        draggable
                        onDragStart={() => setDragEffectId(effectId)}
                        onDragOver={(e) => { if (dragEffectId && dragEffectId !== effectId) e.preventDefault(); }}
                        onDrop={() => {
                          if (dragEffectId && dragEffectId !== effectId) onReorderEffects(node.id, region?.id || null, dragEffectId, effectId);
                          setDragEffectId(null);
                        }}
                        onDragEnd={() => setDragEffectId(null)}
                        className="ui-fx-card"
                      >
                        <div className="ui-fx-head" onClick={() => setOpenEffects((p) => ({ ...p, [effectId]: !isOpen }))}>
                          <span className="ui-fx-title">
                            <GripVertical size={12} className="ui-grip" />
                            {def.label}
                          </span>
                          <span className="ui-fx-actions">
                            <button type="button" className="ui-mini-icon" title="Remove shader" onClick={(e) => { e.stopPropagation(); onToggleEffect(node.id, region?.id || null, effectId); }}>
                              <Trash2 size={11} />
                            </button>
                            <ChevronDown size={12} className={isOpen ? 'rot' : ''} />
                          </span>
                        </div>
                        {isOpen && (
                          <div className="ui-fx-body">
                            {def.controls.map((ctrl) => {
                              const val = item.params[ctrl.key];
                              const propPath = `effect.${effectId}.${ctrl.key}`;
                              if (ctrl.type === 'range') {
                                return (
                                  <div key={ctrl.key} className="ui-param">
                                    <div className="ui-param-head">
                                      <span>{ctrl.label}</span>
                                      <span className="ui-param-val">
                                        {formatVal(ctrl, val)}
                                        {!region && renderKf(propPath, val)}
                                      </span>
                                    </div>
                                    <input
                                      type="range"
                                      className="ui-slider"
                                      min={ctrl.min}
                                      max={ctrl.max}
                                      step={ctrl.step}
                                      value={val}
                                      onChange={(e) => onUpdateEffectParam(node.id, region?.id || null, effectId, ctrl.key, Number(e.target.value), true)}
                                    />
                                  </div>
                                );
                              }
                              if (ctrl.type === 'toggle') {
                                return (
                                  <div key={ctrl.key} className="ui-inline">
                                    <span>{ctrl.label}</span>
                                    <Switch checked={Boolean(val)} label={ctrl.label} onChange={(v) => onUpdateEffectParam(node.id, region?.id || null, effectId, ctrl.key, v)} />
                                  </div>
                                );
                              }
                              if (ctrl.type === 'segmented') {
                                return (
                                  <div key={ctrl.key} className="ui-param">
                                    <span className="ui-sub">{ctrl.label}</span>
                                    <div className="ui-seg">
                                      {ctrl.options.map((opt) => (
                                        <button key={opt.value} type="button" className={val === opt.value ? 'active' : ''} onClick={() => onUpdateEffectParam(node.id, region?.id || null, effectId, ctrl.key, opt.value)}>
                                          {opt.label}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                );
                              }
                              if (ctrl.type === 'select') {
                                return (
                                  <div key={ctrl.key} className="ui-inline">
                                    <span>{ctrl.label}</span>
                                    <select className="ui-select" value={val} onChange={(e) => onUpdateEffectParam(node.id, region?.id || null, effectId, ctrl.key, e.target.value)}>
                                      {ctrl.options.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                                    </select>
                                  </div>
                                );
                              }
                              if (ctrl.type === 'color') {
                                return (
                                  <div key={ctrl.key} className="ui-inline">
                                    <span>{ctrl.label}</span>
                                    <input type="color" className="ui-color-chip" value={val} onChange={(e) => onUpdateEffectParam(node.id, region?.id || null, effectId, ctrl.key, e.target.value.toUpperCase(), true)} />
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
              )}
            </div>

            <div className="ui-sec">
              <div className="ui-sec-head"><span>Add Shader</span></div>
              <div className="ui-search-box">
                <Search size={12} />
                <input
                  type="text"
                  placeholder="Search shaders…"
                  value={shaderQuery}
                  onChange={(e) => setShaderQuery(e.target.value)}
                />
              </div>
              <div className="ui-add-list">
                {availableShaders.map((def) => (
                  <button
                    key={def.id}
                    type="button"
                    className="ui-add-row"
                    onClick={() => {
                      onToggleEffect(node.id, region?.id || null, def.id);
                      setOpenEffects((p) => ({ ...p, [def.id]: true }));
                    }}
                  >
                    <span>{def.label}</span>
                    <Plus size={12} />
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
