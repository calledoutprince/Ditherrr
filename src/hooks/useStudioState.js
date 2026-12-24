import { useState, useCallback, useRef, useEffect } from 'react';
import {
  DEFAULT_PRESET_ID,
  getPresetById,
  createStateFromPreset,
  shufflePaletteColors,
  randomizeGradientState,
  randomizeEntireLook,
} from '../data/presets';

const FAVORITES_KEY = 'ditherrr_favorites_v1';
const MAX_HISTORY = 50;

function loadFavorites() {
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    if (!raw) return { presetIds: ['bricks', 'aura'], customLooks: [] };
    const parsed = JSON.parse(raw);
    return {
      presetIds: Array.isArray(parsed.presetIds) ? parsed.presetIds : [],
      customLooks: Array.isArray(parsed.customLooks) ? parsed.customLooks : [],
    };
  } catch {
    return { presetIds: ['bricks', 'aura'], customLooks: [] };
  }
}

export function serializeStateToHash(state) {
  try {
    const payload = {
      activeLookId: state.activeLookId,
      lookName: state.lookName,
      colors: state.colors,
      gradient: state.gradient,
      motion: state.motion,
      effects: state.effects,
      aspectRatio: state.aspectRatio,
    };
    const json = JSON.stringify(payload);
    const encoded = btoa(unescape(encodeURIComponent(json)));
    return `#look=${encodeURIComponent(encoded)}`;
  } catch {
    return '';
  }
}

export function deserializeStateFromHash() {
  try {
    const hash = window.location.hash || '';
    const match = hash.match(/look=([^&]+)/);
    if (!match) return null;
    const json = decodeURIComponent(escape(atob(decodeURIComponent(match[1]))));
    const parsed = JSON.parse(json);
    if (!parsed?.colors || !parsed?.gradient || !parsed?.effects) return null;
    return parsed;
  } catch {
    return null;
  }
}

function buildInitialState() {
  const fromHash = deserializeStateFromHash();
  const base = createStateFromPreset(getPresetById(DEFAULT_PRESET_ID));
  if (fromHash) {
    return {
      ...base,
      ...fromHash,
      aspectRatio: fromHash.aspectRatio || '1:1',
      backdropMode: 'framed',
      overlayImageUrl: null,
      overlayImageName: null,
    };
  }
  return {
    ...base,
    aspectRatio: '1:1',
    backdropMode: 'framed',
    overlayImageUrl: null,
    overlayImageName: null,
  };
}

export function useStudioState() {
  const [state, setState] = useState(buildInitialState);
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);
  const [favorites, setFavorites] = useState(loadFavorites);
  const [isPlaying, setIsPlaying] = useState(true);

  const sliderSnapshotRef = useRef(null);
  const sliderCommitTimerRef = useRef(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore storage quota errors
    }
  }, [favorites]);

  const commitChange = useCallback((updater) => {
    setState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (next === prev) return prev;
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), prev]);
      setFuture([]);
      return next;
    });
  }, []);

  // Debounced change for continuous sliders so dragging produces a single undo step
  const updateContinuous = useCallback((updater) => {
    setState((prev) => {
      if (!sliderSnapshotRef.current) {
        sliderSnapshotRef.current = prev;
      }
      return typeof updater === 'function' ? updater(prev) : updater;
    });

    if (sliderCommitTimerRef.current) {
      clearTimeout(sliderCommitTimerRef.current);
    }
    sliderCommitTimerRef.current = setTimeout(() => {
      if (sliderSnapshotRef.current) {
        const snapshot = sliderSnapshotRef.current;
        sliderSnapshotRef.current = null;
        setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), snapshot]);
        setFuture([]);
      }
    }, 320);
  }, []);

  const undo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      setFuture((f) => [state, ...f.slice(0, MAX_HISTORY - 1)]);
      setState(previous);
      return prevPast.slice(0, -1);
    });
  }, [state]);

  const redo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), state]);
      setState(next);
      return prevFuture.slice(1);
    });
  }, [state]);

  const selectPreset = useCallback((preset) => {
    commitChange((prev) => ({
      ...createStateFromPreset(preset),
      aspectRatio: prev.aspectRatio,
      backdropMode: prev.backdropMode,
      overlayImageUrl: prev.overlayImageUrl,
      overlayImageName: prev.overlayImageName,
    }));
  }, [commitChange]);

  const applyCustomLook = useCallback((customLook) => {
    commitChange((prev) => ({
      ...prev,
      activeLookId: customLook.id,
      lookName: customLook.name,
      colors: [...customLook.state.colors],
      gradient: { ...customLook.state.gradient },
      motion: { ...customLook.state.motion },
      effects: JSON.parse(JSON.stringify(customLook.state.effects)),
    }));
  }, [commitChange]);

  const setLookName = useCallback((name) => {
    setState((prev) => ({ ...prev, lookName: name }));
  }, []);

  const shuffleColors = useCallback(() => {
    commitChange((prev) => ({
      ...prev,
      colors: shufflePaletteColors(prev.colors),
    }));
  }, [commitChange]);

  const setPalette = useCallback((colors) => {
    commitChange((prev) => ({ ...prev, colors: [...colors] }));
  }, [commitChange]);

  const setColorAtIndex = useCallback((index, hex) => {
    updateContinuous((prev) => {
      const nextColors = [...prev.colors];
      nextColors[index] = hex;
      return { ...prev, colors: nextColors };
    });
  }, [updateContinuous]);

  const randomizeGradient = useCallback(() => {
    commitChange((prev) => ({
      ...prev,
      gradient: randomizeGradientState(prev.gradient),
    }));
  }, [commitChange]);

  const updateGradient = useCallback((patch, continuous = false) => {
    const fn = continuous ? updateContinuous : commitChange;
    fn((prev) => ({
      ...prev,
      gradient: { ...prev.gradient, ...patch },
    }));
  }, [commitChange, updateContinuous]);

  const updateMotion = useCallback((patch, continuous = false) => {
    const fn = continuous ? updateContinuous : commitChange;
    fn((prev) => ({
      ...prev,
      motion: { ...prev.motion, ...patch },
    }));
  }, [commitChange, updateContinuous]);

  const toggleEffect = useCallback((id) => {
    commitChange((prev) => {
      const item = prev.effects.items[id];
      if (!item) return prev;
      return {
        ...prev,
        effects: {
          ...prev.effects,
          items: {
            ...prev.effects.items,
            [id]: { ...item, enabled: !item.enabled },
          },
        },
      };
    });
  }, [commitChange]);

  const updateEffectParam = useCallback((id, key, value, continuous = false) => {
    const fn = continuous ? updateContinuous : commitChange;
    fn((prev) => {
      const item = prev.effects.items[id];
      if (!item) return prev;
      return {
        ...prev,
        effects: {
          ...prev.effects,
          items: {
            ...prev.effects.items,
            [id]: {
              ...item,
              params: { ...item.params, [key]: value },
            },
          },
        },
      };
    });
  }, [commitChange, updateContinuous]);

  const reorderEffects = useCallback((fromId, toId) => {
    if (!fromId || !toId || fromId === toId) return;
    commitChange((prev) => {
      const order = [...prev.effects.order];
      const fromIndex = order.indexOf(fromId);
      const toIndex = order.indexOf(toId);
      if (fromIndex === -1 || toIndex === -1) return prev;
      const [moved] = order.splice(fromIndex, 1);
      order.splice(toIndex, 0, moved);
      return {
        ...prev,
        effects: {
          ...prev.effects,
          order,
        },
      };
    });
  }, [commitChange]);

  const setOverlayImage = useCallback((url, name) => {
    commitChange((prev) => ({
      ...prev,
      overlayImageUrl: url,
      overlayImageName: name || 'Overlay image',
      effects: {
        ...prev.effects,
        items: {
          ...prev.effects.items,
          imageOverlay: {
            ...prev.effects.items.imageOverlay,
            enabled: Boolean(url),
          },
        },
      },
    }));
  }, [commitChange]);

  const setAspectRatio = useCallback((aspectRatio) => {
    commitChange((prev) => ({ ...prev, aspectRatio }));
  }, [commitChange]);

  const setBackdropMode = useCallback((backdropMode) => {
    setState((prev) => ({ ...prev, backdropMode }));
  }, []);

  const surpriseMe = useCallback(() => {
    commitChange((prev) => ({
      ...randomizeEntireLook(),
      aspectRatio: prev.aspectRatio,
      backdropMode: prev.backdropMode,
      overlayImageUrl: prev.overlayImageUrl,
      overlayImageName: prev.overlayImageName,
    }));
  }, [commitChange]);

  const toggleFavoritePreset = useCallback((presetId) => {
    setFavorites((prev) => {
      const exists = prev.presetIds.includes(presetId);
      return {
        ...prev,
        presetIds: exists
          ? prev.presetIds.filter((id) => id !== presetId)
          : [presetId, ...prev.presetIds],
      };
    });
  }, []);

  const saveCustomFavorite = useCallback((thumbnailUrl) => {
    const id = `custom-${Date.now()}`;
    const entry = {
      id,
      name: state.lookName.trim() || 'Custom Look',
      thumbnail: thumbnailUrl || '',
      state: {
        colors: [...state.colors],
        gradient: { ...state.gradient },
        motion: { ...state.motion },
        effects: JSON.parse(JSON.stringify(state.effects)),
      },
    };
    setFavorites((prev) => ({
      ...prev,
      customLooks: [entry, ...prev.customLooks],
    }));
    setState((prev) => ({ ...prev, activeLookId: id }));
    return entry;
  }, [state]);

  const deleteCustomFavorite = useCallback((id) => {
    setFavorites((prev) => ({
      ...prev,
      customLooks: prev.customLooks.filter((item) => item.id !== id),
    }));
  }, []);

  const isCurrentFavorite = favorites.presetIds.includes(state.activeLookId) ||
    favorites.customLooks.some((item) => item.id === state.activeLookId);

  return {
    state,
    favorites,
    isCurrentFavorite,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    isPlaying,
    setIsPlaying,
    undo,
    redo,
    selectPreset,
    applyCustomLook,
    setLookName,
    shuffleColors,
    setPalette,
    setColorAtIndex,
    randomizeGradient,
    updateGradient,
    updateMotion,
    toggleEffect,
    updateEffectParam,
    reorderEffects,
    setOverlayImage,
    setAspectRatio,
    setBackdropMode,
    surpriseMe,
    toggleFavoritePreset,
    saveCustomFavorite,
    deleteCustomFavorite,
  };
}
