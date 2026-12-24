import { useState, useCallback, useRef, useEffect } from 'react';
import {
  createImageNode,
  createVideoNode,
  createTextNode,
  createPaintNode,
  createMockupNode,
  createShaderRegion,
  createStickerNode,
  createGridMeshNode,
  createMesh3DNode,
  cloneNodeWithNewId,
} from '../data/sceneModel';
import { getMockupTemplate } from '../engine/MockupRenderer';
import { STARTER_TEMPLATES } from '../data/starterScenes';
import { createEmptyFrame } from '../data/framePresets';
import { parseNaturalAgentCommand, installWindowAgentBridge } from '../utils/agentBridge';
import { shufflePaletteColors, randomizeGradientState, createStateFromPreset } from '../data/presets';
import { EFFECT_MAP } from '../data/effects';

const MAX_HISTORY = 50;

function isHexLight(hex) {
  if (!hex || typeof hex !== 'string') return false;
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 140;
}

function loadInitialDocument() {
  const starter = STARTER_TEMPLATES[0].build();
  const initialPageId = 'page-1';
  return {
    theme: 'dark',
    workspaceMode: 'design', // 'design' | 'motion'
    leftPanelOpen: true,
    rightPanelOpen: true,
    activeTemplateId: STARTER_TEMPLATES[0].id,
    activePageId: initialPageId,
    pages: [{ id: initialPageId, name: 'Page 1', nodes: starter.nodes, timeline: starter.timeline }],
    tool: 'select', // select | hand | frame | brush | text | image | video | region
    brush: {
      mode: 'spray', // 'ink' | 'spray' | 'liquidFlow' | 'chalk'
      size: 24,
      color: '#111114',
      opacity: 0.9,
      scatter: 0.65,
    },
    nodes: starter.nodes,
    selectedId: starter.selectedId,
    selectedRegionId: starter.selectedRegionId,
    timeline: starter.timeline,
    timelineOpen: false,
    camera: { x: 0, y: 0, z: 1.0 },
  };
}

export function useEditorState() {
  const [doc, setDoc] = useState(loadInitialDocument);
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);
  const continuousSnapshotRef = useRef(null);
  const continuousTimerRef = useRef(null);

  const commitNodes = useCallback((updater) => {
    setDoc((prev) => {
      const nextNodes = typeof updater === 'function' ? updater(prev.nodes, prev) : updater;
      if (nextNodes === prev.nodes) return prev;
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), { nodes: prev.nodes, timeline: prev.timeline }]);
      setFuture([]);
      return { ...prev, nodes: nextNodes };
    });
  }, []);

  const updateNodesContinuous = useCallback((updater) => {
    setDoc((prev) => {
      if (!continuousSnapshotRef.current) {
        continuousSnapshotRef.current = { nodes: prev.nodes, timeline: prev.timeline };
      }
      const nextNodes = typeof updater === 'function' ? updater(prev.nodes, prev) : updater;
      return { ...prev, nodes: nextNodes };
    });
    if (continuousTimerRef.current) clearTimeout(continuousTimerRef.current);
    continuousTimerRef.current = setTimeout(() => {
      if (continuousSnapshotRef.current) {
        const snap = continuousSnapshotRef.current;
        continuousSnapshotRef.current = null;
        setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), snap]);
        setFuture([]);
      }
    }, 300);
  }, []);

  const undo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      setDoc((curr) => {
        setFuture((f) => [{ nodes: curr.nodes, timeline: curr.timeline }, ...f.slice(0, MAX_HISTORY - 1)]);
        return { ...curr, nodes: previous.nodes, timeline: previous.timeline };
      });
      return prevPast.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      setDoc((curr) => {
        setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), { nodes: curr.nodes, timeline: curr.timeline }]);
        return { ...curr, nodes: next.nodes, timeline: next.timeline };
      });
      return prevFuture.slice(1);
    });
  }, []);

  // Playback RAF loop
  useEffect(() => {
    if (!doc.timeline.isPlaying) return undefined;
    let rafId = 0;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setDoc((prev) => {
        if (!prev.timeline.isPlaying) return prev;
        let nextTime = prev.timeline.currentTime + dt;
        if (nextTime > prev.timeline.duration) {
          if (prev.timeline.loop) {
            nextTime %= prev.timeline.duration;
          } else {
            return { ...prev, timeline: { ...prev.timeline, currentTime: prev.timeline.duration, isPlaying: false } };
          }
        }
        return { ...prev, timeline: { ...prev.timeline, currentTime: nextTime } };
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [doc.timeline.isPlaying]);

  const setTool = useCallback((tool) => setDoc((p) => ({ ...p, tool })), []);
  const setTheme = useCallback((theme) => setDoc((p) => ({ ...p, theme })), []);
  const setWorkspaceMode = useCallback((workspaceMode) => {
    setDoc((p) => ({
      ...p,
      workspaceMode,
      timelineOpen: workspaceMode === 'motion',
    }));
  }, []);
  const toggleLeftPanel = useCallback(() => setDoc((p) => ({ ...p, leftPanelOpen: !p.leftPanelOpen })), []);
  const toggleRightPanel = useCallback(() => setDoc((p) => ({ ...p, rightPanelOpen: !p.rightPanelOpen })), []);
  const toggleTimelineOpen = useCallback(() => setDoc((p) => ({ ...p, timelineOpen: !p.timelineOpen })), []);
  const setCamera = useCallback((updater) => {
    setDoc((p) => ({
      ...p,
      camera: typeof updater === 'function' ? updater(p.camera) : updater,
    }));
  }, []);

  const selectNode = useCallback((selectedId, selectedRegionId = null) => {
    setDoc((p) => ({ ...p, selectedId, selectedRegionId }));
  }, []);

  const alignSelectedNode = useCallback((alignment) => {
    commitNodes((nodes) => {
      const target = nodes.find((n) => n.id === doc.selectedId);
      if (!target) return nodes;
      const parent = target.parentId ? nodes.find((n) => n.id === target.parentId) : null;
      const boundsX = parent ? 0 : -target.width / 2;
      const boundsY = parent ? 0 : -target.height / 2;
      const boundsW = parent ? parent.width : target.width;
      const boundsH = parent ? parent.height : target.height;

      const patch = {};
      if (alignment === 'left') patch.x = parent ? 0 : -320;
      else if (alignment === 'centerH') patch.x = Math.round(boundsX + (boundsW - target.width) / 2);
      else if (alignment === 'right') patch.x = parent ? Math.round(boundsW - target.width) : 320 - target.width;
      else if (alignment === 'top') patch.y = parent ? 0 : -190;
      else if (alignment === 'centerV') patch.y = Math.round(boundsY + (boundsH - target.height) / 2);
      else if (alignment === 'bottom') patch.y = parent ? Math.round(boundsH - target.height) : 190 - target.height;

      return nodes.map((n) => (n.id === target.id ? { ...n, ...patch } : n));
    });
  }, [commitNodes, doc.selectedId]);

  const loadTemplate = useCallback((templateId) => {
    const tpl = STARTER_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    const built = tpl.build();
    setDoc((prev) => ({
      ...prev,
      activeTemplateId: tpl.id,
      nodes: built.nodes,
      selectedId: built.selectedId,
      selectedRegionId: built.selectedRegionId,
      timeline: built.timeline,
      camera: { x: 0, y: 0, z: 0.92 },
    }));
    setPast([]);
    setFuture([]);
  }, []);

  const updateNode = useCallback((id, patch, continuous = false) => {
    const fn = continuous ? updateNodesContinuous : commitNodes;
    fn((nodes) => nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)));
  }, [commitNodes, updateNodesContinuous]);

  const updateNodeNested = useCallback((id, key, patch, continuous = false) => {
    const fn = continuous ? updateNodesContinuous : commitNodes;
    fn((nodes) => nodes.map((n) => (n.id === id ? { ...n, [key]: { ...(n[key] || {}), ...patch } } : n)));
  }, [commitNodes, updateNodesContinuous]);

  const addFrame = useCallback(() => {
    const node = createEmptyFrame(640, 380, `Frame ${doc.nodes.length + 1}`, '#FFFFFF');
    commitNodes((nodes) => [...nodes, node]);
    selectNode(node.id, null);
  }, [commitNodes, doc.nodes.length, selectNode]);

  const addEmptyFrame = useCallback((width = 640, height = 380, name = 'Frame', backgroundColor = '#FFFFFF') => {
    const offset = (doc.nodes.filter((n) => n.type === 'frame').length % 4) * 28;
    const node = createEmptyFrame(width, height, name, backgroundColor);
    node.x += offset;
    node.y += offset;
    commitNodes((nodes) => [...nodes, node]);
    selectNode(node.id, null);
    return node;
  }, [commitNodes, doc.nodes, selectNode]);

  // Multi-page management (Figma & Paper.design)
  const addPage = useCallback(() => {
    setDoc((prev) => {
      const nextNum = (prev.pages?.length || 1) + 1;
      const newPageId = `page-${Date.now().toString(36)}`;
      const freshFrame = createEmptyFrame(640, 380, 'Frame', '#FFFFFF');
      const syncedPages = (prev.pages || []).map((pg) =>
        pg.id === prev.activePageId ? { ...pg, nodes: prev.nodes, timeline: prev.timeline } : pg
      );
      const newPage = { id: newPageId, name: `Page ${nextNum}`, nodes: [freshFrame], timeline: prev.timeline };
      return {
        ...prev,
        pages: [...syncedPages, newPage],
        activePageId: newPageId,
        nodes: newPage.nodes,
        selectedId: freshFrame.id,
        selectedRegionId: null,
      };
    });
  }, []);

  const selectPage = useCallback((pageId) => {
    setDoc((prev) => {
      if (pageId === prev.activePageId) return prev;
      const syncedPages = (prev.pages || []).map((pg) =>
        pg.id === prev.activePageId ? { ...pg, nodes: prev.nodes, timeline: prev.timeline } : pg
      );
      const target = syncedPages.find((pg) => pg.id === pageId);
      if (!target) return prev;
      return {
        ...prev,
        pages: syncedPages,
        activePageId: target.id,
        nodes: target.nodes,
        timeline: target.timeline,
        selectedId: target.nodes[0]?.id || null,
        selectedRegionId: null,
      };
    });
  }, []);

  const renamePage = useCallback((pageId, name) => {
    const clean = String(name || '').trim();
    if (!clean) return;
    setDoc((prev) => ({
      ...prev,
      pages: (prev.pages || []).map((pg) => (pg.id === pageId ? { ...pg, name: clean } : pg)),
    }));
  }, []);

  const addImage = useCallback((src, name = 'Image', dims = {}) => {
    const parentFrame = doc.nodes.find((n) => n.id === doc.selectedId && n.type === 'frame')
      || doc.nodes.find((n) => n.type === 'frame');
    const node = createImageNode({
      src,
      name,
      parentId: parentFrame?.id || null,
      x: parentFrame ? 40 : -200,
      y: parentFrame ? 40 : -200,
      width: dims.width || (parentFrame ? Math.min(460, parentFrame.width - 80) : 420),
      height: dims.height || (parentFrame ? Math.min(460, parentFrame.height - 80) : 420),
      naturalWidth: dims.naturalWidth || 800,
      naturalHeight: dims.naturalHeight || 800,
    });
    commitNodes((nodes) => [...nodes, node]);
    selectNode(node.id, null);
    return node;
  }, [commitNodes, doc.nodes, doc.selectedId, selectNode]);

  const addVideo = useCallback((src, name = 'Video', duration = 8) => {
    const parentFrame = doc.nodes.find((n) => n.id === doc.selectedId && n.type === 'frame')
      || doc.nodes.find((n) => n.type === 'frame');
    const node = createVideoNode({
      src,
      name,
      duration,
      trimEnd: duration,
      parentId: parentFrame?.id || null,
      x: parentFrame ? 30 : -240,
      y: parentFrame ? 60 : -160,
      width: parentFrame ? Math.min(520, parentFrame.width - 60) : 480,
      height: 320,
    });
    commitNodes((nodes) => [...nodes, node]);
    selectNode(node.id, null);
    return node;
  }, [commitNodes, doc.nodes, doc.selectedId, selectNode]);

  const addText = useCallback(() => {
    const parentFrame = doc.nodes.find((n) => n.id === doc.selectedId && n.type === 'frame')
      || doc.nodes.find((n) => n.type === 'frame');
    const lightBg = parentFrame?.fillType === 'solid' && isHexLight(parentFrame?.backgroundColor);
    const node = createTextNode({
      name: 'Text',
      content: 'Text',
      fontFamily: 'Geist',
      fontSize: 32,
      fontWeight: 500,
      lineHeight: 1.25,
      letterSpacing: 0,
      align: 'left',
      verticalAlign: 'top',
      color: parentFrame ? (lightBg ? '#111114' : '#FFFFFF') : '#FFFFFF',
      textStyle: 'clean',
      parentId: parentFrame?.id || null,
      x: parentFrame ? Math.round((parentFrame.width - 220) / 2) : -110,
      y: parentFrame ? Math.round((parentFrame.height - 48) / 2) : -24,
      width: 220,
      height: 48,
    });
    commitNodes((nodes) => [...nodes, node]);
    selectNode(node.id, null);
    return node;
  }, [commitNodes, doc.nodes, doc.selectedId, selectNode]);

  const setBrush = useCallback((patch) => {
    setDoc((p) => ({ ...p, brush: { ...p.brush, ...patch } }));
  }, []);

  const addPaintLayer = useCallback((modeOverride = null, overrides = {}) => {
    const parentFrame = doc.nodes.find((n) => n.id === doc.selectedId && (n.type === 'frame' || n.type === 'mockup'));
    const brushMode = modeOverride || doc.brush.mode || 'spray';
    const labelMap = { ink: 'Paint Brush', spray: 'Spray Texture', liquidFlow: 'Liquid Flow', chalk: 'Dry Chalk' };
    const node = createPaintNode({
      name: overrides.name || labelMap[brushMode] || 'Paint Layer',
      brushMode,
      brushSize: doc.brush.size,
      brushColor: doc.brush.color,
      parentId: parentFrame?.id || null,
      x: parentFrame ? 0 : -320,
      y: parentFrame ? 0 : -210,
      width: parentFrame ? parentFrame.width : 640,
      height: parentFrame ? parentFrame.height : 420,
      strokes: overrides.strokes || [],
      ...overrides,
    });
    commitNodes((nodes) => [...nodes, node]);
    selectNode(node.id, null);
    return node;
  }, [commitNodes, doc.nodes, doc.selectedId, doc.brush, selectNode]);

  const addPaintStroke = useCallback((nodeId, stroke, continuous = false) => {
    const fn = continuous ? updateNodesContinuous : commitNodes;
    fn((nodes) =>
      nodes.map((n) => {
        if (n.id !== nodeId || n.type !== 'paint') return n;
        const existing = Array.isArray(n.strokes) ? n.strokes : [];
        const idx = existing.findIndex((s) => s.id === stroke.id);
        const nextStrokes = idx >= 0
          ? existing.map((s, i) => (i === idx ? stroke : s))
          : [...existing, stroke];
        return { ...n, strokes: nextStrokes };
      })
    );
  }, [commitNodes, updateNodesContinuous]);

  const clearPaintStrokes = useCallback((nodeId) => {
    commitNodes((nodes) =>
      nodes.map((n) => (n.id === nodeId && n.type === 'paint' ? { ...n, strokes: [] } : n))
    );
  }, [commitNodes]);

  const addMockup = useCallback((deviceId = 'monitor', overrides = {}) => {
    const tpl = getMockupTemplate(deviceId);
    const w = overrides.width || tpl.defaultWidth;
    const h = overrides.height || tpl.defaultHeight;
    const node = createMockupNode({
      device: tpl.id,
      name: tpl.label,
      x: Math.round(-w / 2),
      y: Math.round(-h / 2),
      width: w,
      height: h,
      ...overrides,
    });
    commitNodes((nodes) => [...nodes, node]);
    selectNode(node.id, null);
    return node;
  }, [commitNodes, selectNode]);

  const addSticker = useCallback((archetype = 'puff', overrides = {}) => {
    const parentFrame = doc.nodes.find((n) => n.id === doc.selectedId && n.type === 'frame');
    const presets = {
      puff: { primaryText: 'Allo.', fillColor: '#FF7EC3', borderColor: '#FF1F5A', extrudeColor: '#4A081D', width: 260, height: 140 },
      starburst: { primaryText: '¥0.00', secondaryText: 'FREE', fillColor: '#14A800', inkColor: '#FFFFFF', borderColor: '#FFFFFF', width: 156, height: 156 },
      pill: { primaryText: 'E=mc²', fillColor: '#60A5FA', inkColor: '#0F172A', borderColor: '#DBEAFE', width: 170, height: 80 },
      ticket: { primaryText: '100–900', secondaryText: 'WEIGHT', fillColor: '#D8CCFF', inkColor: '#23134F', borderColor: '#3B1E8C', width: 220, height: 120 },
      tearoff: { primaryText: 'POSTER', secondaryText: 'Make a', fillColor: '#FFE53B', inkColor: '#D91C1C', width: 160, height: 184 },
      stamp: { primaryText: 'OFL', secondaryText: 'OPEN SOURCE • ', fillColor: '#FB923C', inkColor: '#431407', width: 160, height: 160 },
      keycap: { primaryText: '⌘K', fillColor: '#F5EFE0', inkColor: '#3A2D1F', extrudeColor: '#C2B295', width: 94, height: 88 },
    };
    const node = createStickerNode({
      archetype,
      name: `${archetype.charAt(0).toUpperCase() + archetype.slice(1)} Sticker`,
      parentId: parentFrame?.id || null,
      x: parentFrame ? Math.round(parentFrame.width / 2 - 110 + (Math.random() * 60 - 30)) : -110,
      y: parentFrame ? Math.round(parentFrame.height / 2 - 70 + (Math.random() * 60 - 30)) : -70,
      rotation: Math.round(Math.random() * 18 - 9),
      ...(presets[archetype] || {}),
      ...overrides,
    });
    commitNodes((nodes) => [...nodes, node]);
    selectNode(node.id, null);
    return node;
  }, [commitNodes, doc.nodes, doc.selectedId, selectNode]);

  const addGridMesh = useCallback((mode = 'modularGrid') => {
    const node = createGridMeshNode({
      mode,
      x: -320,
      y: -220,
      width: 640,
      height: 440,
      centerCutout: mode === 'modularGrid',
    });
    commitNodes((nodes) => [...nodes, node]);
    selectNode(node.id, null);
    return node;
  }, [commitNodes, selectNode]);

  const addMesh3D = useCallback((geometry = 'torusKnot', customMeshData = null, meshName = null) => {
    const node = createMesh3DNode({
      geometry: customMeshData ? 'custom' : geometry,
      customMeshData,
      meshName: meshName || (geometry === 'torusKnot' ? 'Torus Knot' : geometry),
      name: meshName || `3D ${geometry}`,
      x: -240,
      y: -240,
      width: 480,
      height: 480,
    });
    commitNodes((nodes) => [...nodes, node]);
    selectNode(node.id, null);
    return node;
  }, [commitNodes, selectNode]);

  const updateMeshPoint = useCallback((nodeId, pointId, patch, continuous = false) => {
    const fn = continuous ? updateNodesContinuous : commitNodes;
    fn((nodes) =>
      nodes.map((n) =>
        n.id === nodeId
          ? {
              ...n,
              meshPoints: (n.meshPoints || []).map((pt) => (pt.id === pointId ? { ...pt, ...patch } : pt)),
            }
          : n
      )
    );
  }, [commitNodes, updateNodesContinuous]);

  const addShaderRegion = useCallback((nodeId, overrides = {}) => {
    const targetId = nodeId || doc.selectedId;
    if (!targetId) return null;
    const region = createShaderRegion({
      name: overrides.name || 'Shader Region',
      shape: overrides.shape || 'ellipse',
      effects: overrides.effects || {
        items: {
          thermal: { enabled: true, params: { palette: 'morphosis', intensity: 0.85, shift: 0.1, contrast: 1.25, glow: 0.4 } },
        },
      },
      ...overrides,
    });
    commitNodes((nodes) =>
      nodes.map((n) => (n.id === targetId ? { ...n, regions: [...(n.regions || []), region] } : n))
    );
    selectNode(targetId, region.id);
    return region;
  }, [commitNodes, doc.selectedId, selectNode]);

  const updateShaderRegion = useCallback((nodeId, regionId, patch, continuous = false) => {
    const fn = continuous ? updateNodesContinuous : commitNodes;
    fn((nodes) =>
      nodes.map((n) =>
        n.id === nodeId
          ? { ...n, regions: (n.regions || []).map((r) => (r.id === regionId ? { ...r, ...patch } : r)) }
          : n
      )
    );
  }, [commitNodes, updateNodesContinuous]);

  const deleteShaderRegion = useCallback((nodeId, regionId) => {
    commitNodes((nodes) =>
      nodes.map((n) =>
        n.id === nodeId
          ? { ...n, regions: (n.regions || []).filter((r) => r.id !== regionId) }
          : n
      )
    );
    setDoc((p) => (p.selectedRegionId === regionId ? { ...p, selectedRegionId: null } : p));
  }, [commitNodes]);

  const deleteNode = useCallback((id) => {
    commitNodes((nodes) => nodes.filter((n) => n.id !== id && n.parentId !== id));
    setDoc((p) => ({
      ...p,
      selectedId: p.selectedId === id ? null : p.selectedId,
      selectedRegionId: p.selectedId === id ? null : p.selectedRegionId,
    }));
  }, [commitNodes]);

  const duplicateNode = useCallback((id) => {
    const target = doc.nodes.find((n) => n.id === id);
    if (!target) return;
    const copy = cloneNodeWithNewId(target);
    commitNodes((nodes) => [...nodes, copy]);
    selectNode(copy.id, null);
  }, [commitNodes, doc.nodes, selectNode]);

  const reorderNodes = useCallback((fromId, toId) => {
    if (!fromId || !toId || fromId === toId) return;
    commitNodes((nodes) => {
      const next = [...nodes];
      const fromIdx = next.findIndex((n) => n.id === fromId);
      const toIdx = next.findIndex((n) => n.id === toId);
      if (fromIdx === -1 || toIdx === -1) return nodes;
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  }, [commitNodes]);

  const toggleEffect = useCallback((nodeId, regionId, effectId) => {
    commitNodes((nodes) =>
      nodes.map((n) => {
        if (n.id !== nodeId) return n;
        if (regionId) {
          return {
            ...n,
            regions: (n.regions || []).map((r) => {
              if (r.id !== regionId) return r;
              const item = r.effects.items[effectId];
              return {
                ...r,
                effects: {
                  ...r.effects,
                  items: { ...r.effects.items, [effectId]: { ...item, enabled: !item.enabled } },
                },
              };
            }),
          };
        }
        const item = n.effects.items[effectId];
        return {
          ...n,
          effects: {
            ...n.effects,
            items: { ...n.effects.items, [effectId]: { ...item, enabled: !item.enabled } },
          },
        };
      })
    );
  }, [commitNodes]);

  const updateEffectParam = useCallback((nodeId, regionId, effectId, key, value, continuous = false) => {
    const fn = continuous ? updateNodesContinuous : commitNodes;
    fn((nodes) =>
      nodes.map((n) => {
        if (n.id !== nodeId) return n;
        const patchStack = (stack) => {
          const item = stack.items[effectId];
          if (!item) return stack;
          return {
            ...stack,
            items: {
              ...stack.items,
              [effectId]: { ...item, params: { ...item.params, [key]: value } },
            },
          };
        };
        if (regionId) {
          return {
            ...n,
            regions: (n.regions || []).map((r) =>
              r.id === regionId ? { ...r, effects: patchStack(r.effects) } : r
            ),
          };
        }
        return { ...n, effects: patchStack(n.effects) };
      })
    );
  }, [commitNodes, updateNodesContinuous]);

  const reorderEffects = useCallback((nodeId, regionId, fromId, toId) => {
    if (!fromId || !toId || fromId === toId) return;
    commitNodes((nodes) =>
      nodes.map((n) => {
        if (n.id !== nodeId) return n;
        const reorder = (stack) => {
          const order = [...stack.order];
          const f = order.indexOf(fromId);
          const t = order.indexOf(toId);
          if (f === -1 || t === -1) return stack;
          const [moved] = order.splice(f, 1);
          order.splice(t, 0, moved);
          return { ...stack, order };
        };
        if (regionId) {
          return {
            ...n,
            regions: (n.regions || []).map((r) =>
              r.id === regionId ? { ...r, effects: reorder(r.effects) } : r
            ),
          };
        }
        return { ...n, effects: reorder(n.effects) };
      })
    );
  }, [commitNodes]);

  const applyPresetToSelected = useCallback((preset) => {
    const presetState = createStateFromPreset(preset);
    const targetId = doc.selectedId || doc.nodes[0]?.id;
    if (!targetId) return;
    commitNodes((nodes) =>
      nodes.map((n) => {
        if (n.id !== targetId) return n;
        if (doc.selectedRegionId) {
          return {
            ...n,
            regions: (n.regions || []).map((r) =>
              r.id === doc.selectedRegionId ? { ...r, effects: presetState.effects } : r
            ),
          };
        }
        const mergedEffects = {
          order: [...presetState.effects.order],
          items: { ...presetState.effects.items },
        };
        for (const id of Object.keys(EFFECT_MAP)) {
          if (!mergedEffects.items[id]) {
            mergedEffects.items[id] = { enabled: false, params: { ...EFFECT_MAP[id].defaults } };
          }
        }
        if (n.type === 'frame') {
          return {
            ...n,
            fillType: 'shader',
            colors: [...presetState.colors],
            gradient: { ...presetState.gradient },
            motion: { ...presetState.motion },
            effects: mergedEffects,
          };
        }
        return { ...n, effects: mergedEffects };
      })
    );
  }, [commitNodes, doc.nodes, doc.selectedId, doc.selectedRegionId]);

  const shuffleNodeColors = useCallback((nodeId) => {
    commitNodes((nodes) =>
      nodes.map((n) => (n.id === nodeId ? { ...n, colors: shufflePaletteColors(n.colors) } : n))
    );
  }, [commitNodes]);

  const randomizeNodeGradient = useCallback((nodeId) => {
    commitNodes((nodes) =>
      nodes.map((n) => (n.id === nodeId ? { ...n, gradient: randomizeGradientState(n.gradient) } : n))
    );
  }, [commitNodes]);

  // Timeline Controls & Keyframes
  const setTimeline = useCallback((patch) => {
    setDoc((prev) => ({ ...prev, timeline: { ...prev.timeline, ...patch } }));
  }, []);

  const toggleKeyframe = useCallback((nodeId, propPath, value, easing = 'easeInOut') => {
    setDoc((prev) => {
      const t = Number(prev.timeline.currentTime.toFixed(2));
      const nodeTracks = { ...(prev.timeline.tracks[nodeId] || {}) };
      const existing = [...(nodeTracks[propPath] || [])];
      const matchIdx = existing.findIndex((kf) => Math.abs(kf.time - t) < 0.08);
      if (matchIdx !== -1) {
        existing.splice(matchIdx, 1);
      } else {
        existing.push({ id: `kf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, time: t, value, easing });
        existing.sort((a, b) => a.time - b.time);
      }
      if (existing.length === 0) delete nodeTracks[propPath];
      else nodeTracks[propPath] = existing;
      return {
        ...prev,
        timeline: {
          ...prev.timeline,
          tracks: { ...prev.timeline.tracks, [nodeId]: nodeTracks },
        },
      };
    });
  }, []);

  const updateKeyframe = useCallback((nodeId, propPath, kfId, patch) => {
    setDoc((prev) => {
      const nodeTracks = { ...(prev.timeline.tracks[nodeId] || {}) };
      const list = (nodeTracks[propPath] || [])
        .map((kf) => (kf.id === kfId ? { ...kf, ...patch } : kf))
        .sort((a, b) => a.time - b.time);
      nodeTracks[propPath] = list;
      return {
        ...prev,
        timeline: { ...prev.timeline, tracks: { ...prev.timeline.tracks, [nodeId]: nodeTracks } },
      };
    });
  }, []);

  const deleteKeyframe = useCallback((nodeId, propPath, kfId) => {
    setDoc((prev) => {
      const nodeTracks = { ...(prev.timeline.tracks[nodeId] || {}) };
      const list = (nodeTracks[propPath] || []).filter((kf) => kf.id !== kfId);
      if (list.length === 0) delete nodeTracks[propPath];
      else nodeTracks[propPath] = list;
      return {
        ...prev,
        timeline: { ...prev.timeline, tracks: { ...prev.timeline.tracks, [nodeId]: nodeTracks } },
      };
    });
  }, []);

  const applyAnimationPreset = useCallback((presetObj, node) => {
    if (!presetObj || !node) return;
    const newTracks = presetObj.buildTracks(node, doc.timeline.duration);
    if (!newTracks) return;
    setDoc((prev) => ({
      ...prev,
      timelineOpen: true,
      timeline: {
        ...prev.timeline,
        isPlaying: true,
        tracks: {
          ...prev.timeline.tracks,
          [node.id]: {
            ...(prev.timeline.tracks[node.id] || {}),
            ...newTracks,
          },
        },
      },
    }));
  }, [doc.timeline.duration]);

  const selectedNode = doc.nodes.find((n) => n.id === doc.selectedId) || null;
  const selectedRegion = selectedNode?.regions?.find((r) => r.id === doc.selectedRegionId) || null;

  const runAgentCommand = useCallback((prompt) => {
    const intent = parseNaturalAgentCommand(prompt);
    if (!intent) return 'Enter a command';
    switch (intent.action) {
      case 'create_frame':
        addEmptyFrame(intent.width, intent.height, intent.name, '#FFFFFF');
        return `Created ${intent.width}×${intent.height} frame`;
      case 'toggle_motion':
        setWorkspaceMode(intent.mode);
        return intent.mode === 'motion' ? 'Opened Motion timeline' : 'Switched to Design mode';
      case 'set_fill': {
        const targetId = doc.selectedId || doc.nodes[0]?.id;
        if (targetId) updateNode(targetId, { fillType: 'solid', backgroundColor: intent.color });
        return `Set fill to ${intent.color}`;
      }
      case 'add_sticker':
        addSticker(intent.archetype);
        return `Added ${intent.archetype} sticker`;
      case 'add_grid_mesh':
        addGridMesh(intent.mode);
        return intent.mode === 'interactiveMesh' ? 'Added Interactive Mesh' : 'Added Modular Grid';
      case 'add_mesh_3d':
        addMesh3D(intent.geometry);
        return `Added 3D ${intent.geometry}`;
      case 'add_region':
        addShaderRegion();
        return 'Added Shader Region mask';
      case 'apply_shader': {
        const targetId = doc.selectedId || doc.nodes[0]?.id;
        if (targetId) toggleEffect(targetId, doc.selectedRegionId, intent.effectId);
        return `Toggled ${intent.effectId} shader`;
      }
      case 'add_text':
        addText();
        return 'Added text layer';
      default:
        return 'Try: "create 1080×1350 frame" or "apply thermal"';
    }
  }, [addEmptyFrame, setWorkspaceMode, doc.selectedId, doc.selectedRegionId, doc.nodes, updateNode, addSticker, addGridMesh, addMesh3D, addShaderRegion, toggleEffect, addText]);

  // Register live browser Agent bridge (window.DITHERRR_AGENT)
  useEffect(() => {
    return installWindowAgentBridge({
      listNodes: () => doc.nodes.map((n) => ({ id: n.id, type: n.type, name: n.name, width: n.width, height: n.height })),
      getSceneJSON: () => ({ pages: doc.pages, activePageId: doc.activePageId, nodes: doc.nodes, timeline: doc.timeline }),
      runCommand: runAgentCommand,
      createEmptyFrame: addEmptyFrame,
      addSticker,
      addGridMesh,
      addMesh3D,
      addText,
      setWorkspaceMode,
      toggleEffect,
    });
  }, [doc.nodes, doc.pages, doc.activePageId, doc.timeline, runAgentCommand, addEmptyFrame, addSticker, addGridMesh, addMesh3D, addText, setWorkspaceMode, toggleEffect]);

  return {
    doc,
    selectedNode,
    selectedRegion,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    undo,
    redo,
    setTool,
    setTheme,
    setWorkspaceMode,
    toggleLeftPanel,
    toggleRightPanel,
    toggleTimelineOpen,
    setCamera,
    selectNode,
    alignSelectedNode,
    loadTemplate,
    updateNode,
    updateNodeNested,
    addFrame,
    addEmptyFrame,
    addPage,
    selectPage,
    renamePage,
    addImage,
    addVideo,
    addText,
    setBrush,
    addPaintLayer,
    addPaintStroke,
    clearPaintStrokes,
    addMockup,
    addSticker,
    addGridMesh,
    addMesh3D,
    updateMeshPoint,
    addShaderRegion,
    updateShaderRegion,
    deleteShaderRegion,
    deleteNode,
    duplicateNode,
    reorderNodes,
    toggleEffect,
    updateEffectParam,
    reorderEffects,
    applyPresetToSelected,
    shuffleNodeColors,
    randomizeNodeGradient,
    setTimeline,
    toggleKeyframe,
    updateKeyframe,
    deleteKeyframe,
    applyAnimationPreset,
    runAgentCommand,
  };
}
