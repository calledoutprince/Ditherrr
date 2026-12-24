import { useState, useCallback, useRef, useEffect } from 'react';
import {
  createFrameNode,
  createImageNode,
  createVideoNode,
  createTextNode,
  createShaderRegion,
  cloneNodeWithNewId,
} from '../data/sceneModel';
import { STARTER_TEMPLATES } from '../data/starterScenes';
import { shufflePaletteColors, randomizeGradientState, createStateFromPreset } from '../data/presets';
import { EFFECT_MAP } from '../data/effects';

const MAX_HISTORY = 50;
const ONBOARDING_KEY = 'ditherrr_onboarding_done_v2';

function loadInitialDocument() {
  const starter = STARTER_TEMPLATES[0].build();
  let showOnboarding = true;
  try {
    if (window.localStorage.getItem(ONBOARDING_KEY) === '1') {
      showOnboarding = false;
    }
  } catch {
    // ignore storage errors
  }

  return {
    theme: 'dark',
    activeTemplateId: STARTER_TEMPLATES[0].id,
    tool: 'select', // select | frame | image | video | text | region | hand
    nodes: starter.nodes,
    selectedId: starter.selectedId,
    selectedRegionId: starter.selectedRegionId,
    timeline: starter.timeline,
    timelineOpen: true,
    camera: { x: 0, y: 0, z: 0.92 },
    onboarding: { open: showOnboarding, step: 0 },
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
    const node = createFrameNode({ x: -240 + Math.random() * 60, y: -240 + Math.random() * 60, name: `Frame ${doc.nodes.length + 1}` });
    commitNodes((nodes) => [...nodes, node]);
    selectNode(node.id, null);
  }, [commitNodes, doc.nodes.length, selectNode]);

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
    const node = createTextNode({
      name: 'Text Layer',
      content: 'SHADERS',
      parentId: parentFrame?.id || null,
      x: parentFrame ? (parentFrame.width - 360) / 2 : -180,
      y: parentFrame ? (parentFrame.height - 96) / 2 : -48,
      width: 360,
      height: 96,
    });
    commitNodes((nodes) => [...nodes, node]);
    selectNode(node.id, null);
    return node;
  }, [commitNodes, doc.nodes, doc.selectedId, selectNode]);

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

  // Onboarding
  const setOnboarding = useCallback((patch) => {
    setDoc((prev) => {
      const next = { ...prev.onboarding, ...patch };
      if (!next.open) {
        try {
          window.localStorage.setItem(ONBOARDING_KEY, '1');
        } catch {
          // ignore
        }
      }
      return { ...prev, onboarding: next };
    });
  }, []);

  const selectedNode = doc.nodes.find((n) => n.id === doc.selectedId) || null;
  const selectedRegion = selectedNode?.regions?.find((r) => r.id === doc.selectedRegionId) || null;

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
    toggleTimelineOpen,
    setCamera,
    selectNode,
    loadTemplate,
    updateNode,
    updateNodeNested,
    addFrame,
    addImage,
    addVideo,
    addText,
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
    setOnboarding,
  };
}
