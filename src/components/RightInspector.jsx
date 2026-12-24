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
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignVerticalJustifyStart,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  Plus,
  Minus,
  Trash2,
  GripVertical,
  ChevronDown,
  ChevronRight,
  Diamond,
  Search,
  Shuffle,
  Upload,
  Eye,
  EyeOff,
  Brush,
  Monitor,
  Frame,
  Sticker,
  LayoutGrid,
  Box,
  Image as ImageIcon,
  Video,
  Type,
  Terminal,
  Waves,
  Sparkles,
} from 'lucide-react';
import { EFFECT_DEFINITIONS, EFFECT_MAP } from '../data/effects';
import { GRADIENT_TYPES, LOOK_PRESETS } from '../data/presets';
import { FRAME_PRESET_GROUPS } from '../data/framePresets';
import { STICKER_ARCHETYPES } from '../engine/StickerRenderer';
import { BRUSH_TYPES } from '../engine/PaintEngine';
import { MOCKUP_TEMPLATES } from '../engine/MockupRenderer';
import ScrubInput from './ScrubInput';

const FONT_FAMILIES = [
  'Geist',
  'Space Grotesk',
  'Instrument Serif',
  'Syne',
  'Playfair Display',
  'JetBrains Mono',
];

const FONT_WEIGHTS = [
  { value: 400, label: 'Regular' },
  { value: 500, label: 'Medium' },
  { value: 600, label: 'Semibold' },
  { value: 700, label: 'Bold' },
  { value: 800, label: 'Extrabold' },
];

const TEXT_STYLES = [
  { value: 'clean', label: 'Regular' },
  { value: 'auraGlow', label: 'Glow' },
  { value: 'thermalEdge', label: 'Thermal' },
  { value: 'contourNodes', label: 'Nodes' },
  { value: 'codeRibbon', label: 'Ribbon' },
];

const BRUSH_SWATCHES = ['#111114', '#FFFFFF', '#FF3B30', '#FF9500', '#34C759', '#007AFF', '#AF52DE', '#FF2D55'];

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
  tool,
  onSelectTool,
  brush,
  onSetBrush,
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
  thumbnails = {},
  onSelectRegion,
  onAlignNode,
  onUpdateNode,
  onUpdateNodeNested,
  onCreateEmptyFrame,
  onAddPaintLayer,
  onClearPaintStrokes,
  onAddMockup,
  onAddSticker,
  onAddGridMesh,
  onAddMesh3D,
  onAddText,
  onTriggerImageUpload,
  onTriggerVideoUpload,
  onAddRegion,
  onUpdateRegion,
  onDeleteRegion,
  onToggleEffect,
  onUpdateEffectParam,
  onReorderEffects,
  onApplyPreset,
  onShuffleColors,
  onRandomizeGradient,
  onToggleKeyframe,
  onReplaceMedia,
  onUpdateMeshPoint,
  onNotify,
}) {
  const [tab, setTab] = useState('design');
  const [openEffects, setOpenEffects] = useState({});
  const [shaderQuery, setShaderQuery] = useState('');
  const [dragEffectId, setDragEffectId] = useState(null);
  const [expandedGroups, setExpandedGroups] = useState(() =>
    Object.fromEntries(FRAME_PRESET_GROUPS.map((g) => [g.id, Boolean(g.defaultOpen)]))
  );
  const [customW, setCustomW] = useState(1440);
  const [customH, setCustomH] = useState(1024);
  const [frameFill, setFrameFill] = useState('#FFFFFF');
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

  // ── Contextual Frame Dimensions Panel (Figma Right Panel) ──
  if (tool === 'frame') {
    return (
      <aside className="ui-inspector">
        {Header}
        <div className="ui-context-head">
          <span>Frame</span>
          <button type="button" className="ui-text-btn" onClick={() => onSelectTool?.('select')}>Done</button>
        </div>
        <div className="ui-insp-body ui-scroll">
          <div className="ui-sec">
            <div className="ui-sec-head"><span>Custom Size</span></div>
            <div className="ui-grid-2">
              <ScrubInput label="W" min={40} max={4096} value={customW} onChange={setCustomW} />
              <ScrubInput label="H" min={40} max={4096} value={customH} onChange={setCustomH} />
            </div>
            <div className="ui-seg" style={{ marginTop: 4 }}>
              <button type="button" className={frameFill === '#FFFFFF' ? 'active' : ''} onClick={() => setFrameFill('#FFFFFF')}>White</button>
              <button type="button" className={frameFill === '#111114' ? 'active' : ''} onClick={() => setFrameFill('#111114')}>Dark</button>
            </div>
            <button
              type="button"
              className="ui-btn-primary"
              style={{ marginTop: 6 }}
              onClick={() => {
                onCreateEmptyFrame?.(customW, customH, `Frame ${customW}×${customH}`, frameFill);
                onSelectTool?.('select');
              }}
            >
              Create {customW} × {customH}
            </button>
          </div>

          {FRAME_PRESET_GROUPS.map((group) => {
            const isOpen = Boolean(expandedGroups[group.id]);
            return (
              <div key={group.id} className="ui-frame-acc">
                <button
                  type="button"
                  className="ui-frame-acc-head"
                  onClick={() => setExpandedGroups((p) => ({ ...p, [group.id]: !isOpen }))}
                >
                  {isOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                  <span>{group.label}</span>
                </button>
                {isOpen && (
                  <div className="ui-frame-acc-list">
                    {group.presets.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        className="ui-frame-preset-row"
                        onClick={() => {
                          onCreateEmptyFrame?.(preset.width, preset.height, preset.name, frameFill);
                          onSelectTool?.('select');
                        }}
                      >
                        <span className="ui-fp-name">{preset.name}</span>
                        <span className="ui-fp-size">{preset.width} × {preset.height}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </aside>
    );
  }

  // ── Contextual Brush / Spray / Liquid Flow Panel ──
  if (tool === 'brush') {
    return (
      <aside className="ui-inspector">
        {Header}
        <div className="ui-context-head">
          <span>Paint & Texture</span>
          <button type="button" className="ui-text-btn" onClick={() => onSelectTool?.('select')}>Done</button>
        </div>
        <div className="ui-insp-body ui-scroll">
          <div className="ui-sec">
            <div className="ui-sec-head"><span>Brush Type</span></div>
            <div className="ui-stack">
              {BRUSH_TYPES.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className={`ui-brush-row ${brush?.mode === b.id ? 'active' : ''}`}
                  onClick={() => onSetBrush?.({ mode: b.id })}
                >
                  <Brush size={13} />
                  <div>
                    <strong>{b.label}</strong>
                    <span>{b.desc}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="ui-sec">
            <div className="ui-sec-head"><span>Settings</span></div>
            <div className="ui-param">
              <div className="ui-param-head"><span>Size</span><span className="ui-param-val">{brush?.size ?? 24}px</span></div>
              <input type="range" className="ui-slider" min={2} max={120} step={1} value={brush?.size ?? 24} onChange={(e) => onSetBrush?.({ size: Number(e.target.value) })} />
            </div>
            <div className="ui-param">
              <div className="ui-param-head"><span>Opacity</span><span className="ui-param-val">{Math.round((brush?.opacity ?? 0.9) * 100)}%</span></div>
              <input type="range" className="ui-slider" min={0.05} max={1} step={0.01} value={brush?.opacity ?? 0.9} onChange={(e) => onSetBrush?.({ opacity: Number(e.target.value) })} />
            </div>
            <div className="ui-param">
              <div className="ui-param-head"><span>Scatter / Flow</span><span className="ui-param-val">{Math.round((brush?.scatter ?? 0.65) * 100)}%</span></div>
              <input type="range" className="ui-slider" min={0} max={1} step={0.01} value={brush?.scatter ?? 0.65} onChange={(e) => onSetBrush?.({ scatter: Number(e.target.value) })} />
            </div>
          </div>

          <div className="ui-sec">
            <div className="ui-sec-head"><span>Color</span></div>
            <div className="ui-swatch-row">
              {BRUSH_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  className={`ui-swatch-dot ${brush?.color?.toUpperCase() === hex ? 'active' : ''}`}
                  style={{ background: hex }}
                  onClick={() => onSetBrush?.({ color: hex })}
                  aria-label={`Color ${hex}`}
                />
              ))}
            </div>
            <div className="ui-fill-row" style={{ marginTop: 6 }}>
              <input
                type="color"
                className="ui-color-chip"
                value={brush?.color || '#111114'}
                onChange={(e) => onSetBrush?.({ color: e.target.value.toUpperCase() })}
              />
              <span className="ui-hex-readout">{(brush?.color || '#111114').toUpperCase()}</span>
            </div>
          </div>

          <div className="ui-sec">
            <p className="ui-note">Paint directly on the canvas. Strokes automatically create or update a shader-ready Paint Layer.</p>
            <div className="ui-btn-row" style={{ marginTop: 4 }}>
              <button type="button" className="ui-btn-sec" onClick={() => onAddPaintLayer?.(brush?.mode)}>
                <Plus size={11} /> New Layer
              </button>
              {node?.type === 'paint' && (
                <button type="button" className="ui-btn-sec" onClick={() => onClearPaintStrokes?.(node.id)}>
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      </aside>
    );
  }

  const nodeTracks = node ? (timeline?.tracks?.[node.id] || {}) : {};
  const hasKfAtTime = (propPath) =>
    (nodeTracks[propPath] || []).some((kf) => Math.abs(kf.time - timeline.currentTime) < 0.08);
  const hasAnyKf = (propPath) => (nodeTracks[propPath] || []).length > 0;
  const renderKf = (propPath, value) => (
    <KfDot
      active={hasKfAtTime(propPath)}
      animated={hasAnyKf(propPath)}
      onClick={() => node && onToggleKeyframe(node.id, propPath, value)}
    />
  );

  const activeStack = node ? (region ? region.effects : node.effects) : null;
  const enabledShaderIds = activeStack
    ? activeStack.order.filter((id) => id !== 'imageOverlay' && activeStack.items[id]?.enabled && EFFECT_MAP[id])
    : [];
  const availableShaders = activeStack
    ? EFFECT_DEFINITIONS.filter((def) => {
        if (def.id === 'imageOverlay') return false;
        if (activeStack.items[def.id]?.enabled) return false;
        const q = shaderQuery.trim().toLowerCase();
        return !q || def.label.toLowerCase().includes(q);
      })
    : [];

  return (
    <aside className="ui-inspector">
      {Header}

      {node && (
        <>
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
        </>
      )}

      <div className="ui-insp-tabs three">
        <button type="button" className={tab === 'design' ? 'active' : ''} onClick={() => setTab('design')}>
          Design
        </button>
        <button type="button" className={tab === 'objects' ? 'active' : ''} onClick={() => setTab('objects')}>
          Objects
        </button>
        <button type="button" className={tab === 'effects' ? 'active' : ''} onClick={() => setTab('effects')}>
          Effects{enabledShaderIds.length > 0 ? ` ${enabledShaderIds.length}` : ''}
        </button>
      </div>

      <div className="ui-insp-body ui-scroll">
        {/* ── OBJECTS TAB (Weave Tools, Mockups, Frames, Engines) ── */}
        {tab === 'objects' && (
          <>
            <div className="ui-sec">
              <div className="ui-sec-head"><span>Weave & Texture Tools</span></div>
              <div className="ui-stack">
                <button
                  type="button"
                  className="ui-card-btn"
                  onClick={() => {
                    if (node) {
                      onToggleEffect(node.id, region?.id || null, 'ascii');
                      setTab('effects');
                      onNotify?.('Applied ASCII Art Generator');
                    } else {
                      onAddText?.();
                    }
                  }}
                >
                  <Terminal size={14} />
                  <div><strong>ASCII Art Generator</strong><span>Glyph matrix shader</span></div>
                </button>
                <button
                  type="button"
                  className="ui-card-btn"
                  onClick={() => {
                    onSetBrush?.({ mode: 'liquidFlow' });
                    onAddPaintLayer?.('liquidFlow');
                    onSelectTool?.('brush');
                  }}
                >
                  <Waves size={14} />
                  <div><strong>Liquid Flow</strong><span>Animated fluid brush</span></div>
                </button>
                <button
                  type="button"
                  className="ui-card-btn"
                  onClick={() => {
                    onSetBrush?.({ mode: 'spray' });
                    onAddPaintLayer?.('spray');
                    onSelectTool?.('brush');
                  }}
                >
                  <Sparkles size={14} />
                  <div><strong>Spray Texture</strong><span>Seeded aerosol grain</span></div>
                </button>
                <button
                  type="button"
                  className="ui-card-btn"
                  onClick={() => {
                    onSetBrush?.({ mode: 'ink' });
                    onAddPaintLayer?.('ink');
                    onSelectTool?.('brush');
                  }}
                >
                  <Brush size={14} />
                  <div><strong>Paint Brush</strong><span>Smooth ink & chalk strokes</span></div>
                </button>
              </div>
            </div>

            <div className="ui-sec">
              <div className="ui-sec-head"><span>Mockups</span></div>
              <div className="ui-chip-grid">
                {MOCKUP_TEMPLATES.map((tpl) => (
                  <button key={tpl.id} type="button" className="ui-chip-btn" onClick={() => onAddMockup?.(tpl.id)}>
                    <Monitor size={11} style={{ marginRight: 4, verticalAlign: '-1px' }} />
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="ui-sec">
              <div className="ui-sec-head"><span>Frames & Media</span></div>
              <div className="ui-chip-grid">
                <button type="button" className="ui-chip-btn" onClick={() => onSelectTool?.('frame')}>
                  <Frame size={11} style={{ marginRight: 4, verticalAlign: '-1px' }} /> Presets
                </button>
                <button type="button" className="ui-chip-btn" onClick={onAddText}>
                  <Type size={11} style={{ marginRight: 4, verticalAlign: '-1px' }} /> Text
                </button>
                <button type="button" className="ui-chip-btn" onClick={onTriggerImageUpload}>
                  <ImageIcon size={11} style={{ marginRight: 4, verticalAlign: '-1px' }} /> Image
                </button>
                <button type="button" className="ui-chip-btn" onClick={onTriggerVideoUpload}>
                  <Video size={11} style={{ marginRight: 4, verticalAlign: '-1px' }} /> Video
                </button>
              </div>
            </div>

            <div className="ui-sec">
              <div className="ui-sec-head"><span>Grid, Mesh & 3D</span></div>
              <div className="ui-stack">
                <button type="button" className="ui-card-btn" onClick={() => onAddGridMesh?.('modularGrid')}>
                  <LayoutGrid size={14} />
                  <div><strong>Modular Grid</strong><span>Omega, Bauhaus, Truchet</span></div>
                </button>
                <button type="button" className="ui-card-btn" onClick={() => onAddGridMesh?.('interactiveMesh')}>
                  <Sparkles size={14} />
                  <div><strong>Interactive Mesh</strong><span>Draggable color pins</span></div>
                </button>
                <button type="button" className="ui-card-btn" onClick={() => onAddMesh3D?.('torusKnot')}>
                  <Box size={14} />
                  <div><strong>3D Sculpture</strong><span>Live procedural mesh</span></div>
                </button>
                <button type="button" className="ui-card-btn" onClick={() => onOpenBridge?.('blender')}>
                  <Upload size={14} />
                  <div><strong>Import Blender / C4D</strong><span>.glb / .obj + add-ons</span></div>
                </button>
              </div>
            </div>

            <div className="ui-sec">
              <div className="ui-sec-head"><span>Stickers</span></div>
              <div className="ui-chip-grid">
                {STICKER_ARCHETYPES.map((arch) => (
                  <button key={arch.id} type="button" className="ui-chip-btn" onClick={() => onAddSticker?.(arch.id)}>
                    <Sticker size={10} style={{ marginRight: 4, verticalAlign: '-1px' }} />
                    {arch.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ── DESIGN TAB (Figma-faithful Typography + Position + Appearance) ── */}
        {tab === 'design' && !node && (
          <div className="ui-empty-note" style={{ marginTop: 28 }}>
            Select a layer to edit typography, layout, and appearance — or switch to <strong>Objects</strong> to add frames, mockups, and brush tools.
          </div>
        )}

        {tab === 'design' && node && (
          <>
            <div className="ui-sec">
              <div className="ui-sec-head">
                <span>Position</span>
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

            {/* Appearance */}
            <div className="ui-sec">
              <div className="ui-sec-head">
                <span>Appearance</span>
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

            {/* Full Figma Typography Panel */}
            {node.type === 'text' && (
              <>
                <div className="ui-sec">
                  <div className="ui-sec-head"><span>Typography</span></div>
                  <select className="ui-select" value={node.fontFamily || 'Geist'} onChange={(e) => onUpdateNode(node.id, { fontFamily: e.target.value })}>
                    {FONT_FAMILIES.map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                  <div className="ui-grid-2">
                    <select className="ui-select" value={node.fontWeight || 500} onChange={(e) => onUpdateNode(node.id, { fontWeight: Number(e.target.value) })}>
                      {FONT_WEIGHTS.map((w) => <option key={w.value} value={w.value}>{w.label}</option>)}
                    </select>
                    <ScrubInput label="Sz" min={8} max={320} value={node.fontSize || 32} onChange={(v) => onUpdateNode(node.id, { fontSize: v }, true)} />
                  </div>
                  <div className="ui-grid-2">
                    <ScrubInput
                      label="LH"
                      min={0.6}
                      max={3}
                      step={0.05}
                      value={Number((node.lineHeight ?? 1.25).toFixed(2))}
                      onChange={(v) => onUpdateNode(node.id, { lineHeight: v }, true)}
                    />
                    <ScrubInput
                      label="LS"
                      min={-10}
                      max={40}
                      step={0.5}
                      value={node.letterSpacing ?? 0}
                      onChange={(v) => onUpdateNode(node.id, { letterSpacing: v }, true)}
                    />
                  </div>
                  <div className="ui-grid-2">
                    <div className="ui-align-strip compact" role="group" aria-label="Text horizontal alignment">
                      {[
                        { id: 'left', icon: AlignLeft, title: 'Left' },
                        { id: 'center', icon: AlignCenter, title: 'Center' },
                        { id: 'right', icon: AlignRight, title: 'Right' },
                      ].map((a) => {
                        const Icon = a.icon;
                        return (
                          <button
                            key={a.id}
                            type="button"
                            className={(node.align || 'left') === a.id ? 'active' : ''}
                            title={a.title}
                            onClick={() => onUpdateNode(node.id, { align: a.id })}
                          >
                            <Icon size={12} />
                          </button>
                        );
                      })}
                    </div>
                    <div className="ui-align-strip compact" role="group" aria-label="Text vertical alignment">
                      {[
                        { id: 'top', icon: AlignVerticalJustifyStart, title: 'Top' },
                        { id: 'middle', icon: AlignVerticalJustifyCenter, title: 'Middle' },
                        { id: 'bottom', icon: AlignVerticalJustifyEnd, title: 'Bottom' },
                      ].map((a) => {
                        const Icon = a.icon;
                        return (
                          <button
                            key={a.id}
                            type="button"
                            className={(node.verticalAlign || 'top') === a.id ? 'active' : ''}
                            title={a.title}
                            onClick={() => onUpdateNode(node.id, { verticalAlign: a.id })}
                          >
                            <Icon size={12} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="ui-seg wrap">
                    {TEXT_STYLES.map((st) => (
                      <button key={st.value} type="button" className={(node.textStyle || 'clean') === st.value ? 'active' : ''} onClick={() => onUpdateNode(node.id, { textStyle: st.value })}>
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Fill Row with eye toggle */}
                <div className="ui-sec">
                  <div className="ui-sec-head">
                    <span>Fill</span>
                    <button
                      type="button"
                      className="ui-mini-icon"
                      title={node.fillVisible === false ? 'Show fill' : 'Hide fill'}
                      onClick={() => onUpdateNode(node.id, { fillVisible: node.fillVisible === false })}
                    >
                      {node.fillVisible === false ? <EyeOff size={12} /> : <Eye size={12} />}
                    </button>
                  </div>
                  <div className="ui-fill-row">
                    <input
                      type="color"
                      className="ui-color-chip"
                      value={node.color || '#111114'}
                      onChange={(e) => onUpdateNode(node.id, { color: e.target.value.toUpperCase() }, true)}
                    />
                    <span className="ui-hex-readout">{(node.color || '#111114').toUpperCase()}</span>
                  </div>
                </div>

                {/* Stroke + Row */}
                <div className="ui-sec ui-acc-row">
                  <div className="ui-sec-head">
                    <span>Stroke</span>
                    <button
                      type="button"
                      className="ui-mini-icon"
                      onClick={() => onUpdateNode(node.id, { strokeEnabled: !node.strokeEnabled })}
                    >
                      {node.strokeEnabled ? <Minus size={12} /> : <Plus size={12} />}
                    </button>
                  </div>
                  {node.strokeEnabled && (
                    <div className="ui-grid-2" style={{ marginTop: 6 }}>
                      <div className="ui-fill-row">
                        <input
                          type="color"
                          className="ui-color-chip"
                          value={node.strokeColor || '#000000'}
                          onChange={(e) => onUpdateNode(node.id, { strokeColor: e.target.value.toUpperCase() }, true)}
                        />
                        <span className="ui-hex-readout">{(node.strokeColor || '#000000').toUpperCase()}</span>
                      </div>
                      <ScrubInput label="W" min={0.5} max={24} step={0.5} value={node.strokeWidth ?? 1} onChange={(v) => onUpdateNode(node.id, { strokeWidth: v }, true)} />
                    </div>
                  )}
                </div>

                {/* Quick Effects jump row */}
                <div className="ui-sec ui-acc-row">
                  <div className="ui-sec-head">
                    <span>Effects</span>
                    <button type="button" className="ui-mini-icon" title="Add shader or effect" onClick={() => setTab('effects')}>
                      <Plus size={12} />
                    </button>
                  </div>
                </div>
              </>
            )}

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

            {/* Paint Layer Properties */}
            {node.type === 'paint' && (
              <div className="ui-sec">
                <div className="ui-sec-head">
                  <span>Paint Layer</span>
                  <button type="button" className="ui-text-btn" onClick={() => onSelectTool?.('brush')}>
                    <Brush size={11} /> Draw
                  </button>
                </div>
                <div className="ui-seg wrap">
                  {BRUSH_TYPES.map((b) => (
                    <button key={b.id} type="button" className={node.brushMode === b.id ? 'active' : ''} onClick={() => {
                      onUpdateNode(node.id, { brushMode: b.id });
                      onSetBrush?.({ mode: b.id });
                    }}>
                      {b.label.split(' ')[0]}
                    </button>
                  ))}
                </div>
                <div className="ui-inline">
                  <span className="ui-note">{(node.strokes || []).length} stroke(s)</span>
                  <button type="button" className="ui-mini-btn" onClick={() => onClearPaintStrokes?.(node.id)}>Clear</button>
                </div>
              </div>
            )}

            {/* Mockup Properties */}
            {node.type === 'mockup' && (
              <div className="ui-sec">
                <div className="ui-sec-head"><span>Device Mockup</span></div>
                <div className="ui-seg wrap">
                  {MOCKUP_TEMPLATES.map((tpl) => (
                    <button key={tpl.id} type="button" className={node.device === tpl.id ? 'active' : ''} onClick={() => onUpdateNode(node.id, { device: tpl.id, width: tpl.defaultWidth, height: tpl.defaultHeight })}>
                      {tpl.label.split(' ')[0]}
                    </button>
                  ))}
                </div>
                <div className="ui-grid-2">
                  <div className="ui-fill-row">
                    <input type="color" className="ui-color-chip" title="Bezel color" value={node.bezelColor || '#1C1C21'} onChange={(e) => onUpdateNode(node.id, { bezelColor: e.target.value.toUpperCase() }, true)} />
                    <span className="ui-hex-readout">Bezel</span>
                  </div>
                  <div className="ui-fill-row">
                    <input type="color" className="ui-color-chip" title="Screen color" value={node.screenColor || '#141418'} onChange={(e) => onUpdateNode(node.id, { screenColor: e.target.value.toUpperCase() }, true)} />
                    <span className="ui-hex-readout">Screen</span>
                  </div>
                </div>
                <label className="ui-check-row">
                  <input type="checkbox" checked={node.ambientShadow !== false} onChange={(e) => onUpdateNode(node.id, { ambientShadow: e.target.checked })} />
                  <span>Ambient shadow</span>
                </label>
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

            {/* Shader Regions */}
            <div className="ui-sec ui-acc-row">
              <div className="ui-sec-head">
                <span>Shader Regions</span>
                <button type="button" className="ui-mini-icon" title="Add shader region" onClick={() => onAddRegion(node.id)}>
                  <Plus size={13} />
                </button>
              </div>
              {(node.regions || []).map((r) => (
                <div key={r.id} className="ui-inline" style={{ marginTop: 4 }}>
                  <button type="button" className="ui-link-btn" onClick={() => { onSelectRegion(node.id, r.id); setTab('effects'); }}>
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
        )}

        {/* ── EFFECTS TAB (Shaders + Looks + Target Switcher) ── */}
        {tab === 'effects' && !node && (
          <div className="ui-empty-note" style={{ marginTop: 28 }}>
            Select a layer to apply shaders, effects, or looks.
          </div>
        )}

        {tab === 'effects' && node && activeStack && (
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
                <span>Active Effects</span>
                <span className="ui-tag">{enabledShaderIds.length}</span>
              </div>

              {enabledShaderIds.length === 0 ? (
                <div className="ui-empty-note" style={{ padding: '6px 0' }}>
                  None active. Add a shader or pick a look below.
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
                            <button type="button" className="ui-mini-icon" title="Remove effect" onClick={(e) => { e.stopPropagation(); onToggleEffect(node.id, region?.id || null, effectId); }}>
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
              <div className="ui-sec-head"><span>Add Effect</span></div>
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

            <div className="ui-sec">
              <div className="ui-sec-head"><span>Looks</span></div>
              <div className="ui-looks-grid">
                {LOOK_PRESETS.map((preset) => (
                  <button key={preset.id} type="button" className="ui-look-tile" onClick={() => onApplyPreset?.(preset)}>
                    {thumbnails[preset.id] ? (
                      <img src={thumbnails[preset.id]} alt={preset.name} />
                    ) : (
                      <div style={{ width: '100%', height: '100%', background: preset.colors[0] }} />
                    )}
                    <span>{preset.name}</span>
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
