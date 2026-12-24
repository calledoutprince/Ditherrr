import React, { useEffect, useRef, useState, useCallback } from 'react';
import { LOOK_PRESETS, createStateFromPreset } from './data/presets';
import { generateLookThumbnails } from './engine/WebGLCompositor';
import { useEditorState } from './hooks/useEditorState';
import TopToolbar from './components/TopToolbar';
import LeftPanel from './components/LeftPanel';
import FigmaCanvas from './components/FigmaCanvas';
import RightInspector from './components/RightInspector';
import TimelinePanel from './components/TimelinePanel';
import OnboardingTour from './components/OnboardingTour';
import ExportModal from './components/ExportModal';
import './index.css';

export default function App() {
  const editor = useEditorState();
  const canvasRef = useRef(null);
  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const [thumbnails, setThumbnails] = useState({});
  const [exportOpen, setExportOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const toastRef = useRef(null);

  const notify = useCallback((msg) => {
    setToast(msg);
    if (toastRef.current) clearTimeout(toastRef.current);
    toastRef.current = setTimeout(() => setToast(null), 2200);
  }, []);

  // Generate Look thumbnails using the shared single WebGL context
  useEffect(() => {
    const t = setTimeout(() => {
      setThumbnails(generateLookThumbnails(LOOK_PRESETS, createStateFromPreset, 200, 134));
    }, 100);
    return () => clearTimeout(t);
  }, []);

  const handleFileImport = useCallback((file, replaceNodeId = null) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const cleanName = file.name.replace(/\.[^.]+$/, '') || 'Media';
    if (file.type.startsWith('video/')) {
      if (replaceNodeId) {
        editor.updateNode(replaceNodeId, { src: url, name: cleanName });
        notify(`Replaced video with ${cleanName}`);
      } else {
        editor.addVideo(url, cleanName, 8);
        notify(`Added video "${cleanName}"`);
      }
    } else if (file.type.startsWith('image/')) {
      if (replaceNodeId) {
        editor.updateNode(replaceNodeId, { src: url, name: cleanName });
        notify(`Replaced image with ${cleanName}`);
      } else {
        editor.addImage(url, cleanName);
        notify(`Added image "${cleanName}"`);
      }
    }
  }, [editor, notify]);

  // Global keyboard shortcuts + Ctrl+V paste
  useEffect(() => {
    const onKeyDown = (e) => {
      const isInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
      if (e.key === 'Escape') {
        setExportOpen(false);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !isInput) {
        e.preventDefault();
        if (e.shiftKey) editor.redo();
        else editor.undo();
        return;
      }
      if (isInput) return;

      const k = e.key.toLowerCase();
      if (e.code === 'Space') {
        e.preventDefault();
        editor.setTimeline({ isPlaying: !editor.doc.timeline.isPlaying });
      } else if (k === 'v') editor.setTool('select');
      else if (k === 'h') editor.setTool('hand');
      else if (k === 'f') editor.addFrame();
      else if (k === 't') editor.addText();
      else if (k === 'k') editor.addShaderRegion();
      else if (k === 'i') imageInputRef.current?.click();
      else if (k === 'm') videoInputRef.current?.click();
      else if ((k === 'delete' || k === 'backspace') && editor.doc.selectedId) {
        editor.deleteNode(editor.doc.selectedId);
      } else if (k === 'e') {
        setExportOpen(true);
      }
    };

    const onPaste = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      const items = e.clipboardData?.items || [];
      for (const item of items) {
        if (item.type.startsWith('image/') || item.type.startsWith('video/')) {
          const file = item.getAsFile();
          if (file) {
            handleFileImport(file);
            break;
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('paste', onPaste);
    };
  }, [editor, handleFileImport]);

  const handleOnboardingAction = (actionKey) => {
    if (actionKey === 'addRegion') {
      editor.addShaderRegion();
      notify('Added purple Shader Region mask — drag it across the layer!');
    } else if (actionKey === 'loadAscii') {
      editor.loadTemplate('ascii-cutout');
      notify('Loaded ASCII Cutout scene with Background Removal');
    } else if (actionKey === 'loadDepth') {
      editor.loadTemplate('depth-sculpture');
      notify('Loaded Depth Sculpture scene with 3D Parallax');
    } else if (actionKey === 'addText') {
      editor.addText();
      notify('Added Text layer — double-click to edit inline');
    }
  };

  return (
    <div className={`fg-app ${editor.doc.theme}`}>
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          handleFileImport(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          handleFileImport(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      <TopToolbar
        tool={editor.doc.tool}
        onSelectTool={editor.setTool}
        theme={editor.doc.theme}
        onToggleTheme={() => editor.setTheme(editor.doc.theme === 'dark' ? 'light' : 'dark')}
        activeTemplateId={editor.doc.activeTemplateId}
        onLoadTemplate={(id) => {
          editor.loadTemplate(id);
          notify('Loaded starter scene');
        }}
        zoom={editor.doc.camera.z}
        onResetZoom={() => editor.setCamera({ x: 0, y: 0, z: 0.92 })}
        canUndo={editor.canUndo}
        canRedo={editor.canRedo}
        onUndo={editor.undo}
        onRedo={editor.redo}
        isPlaying={editor.doc.timeline.isPlaying}
        onTogglePlay={() => editor.setTimeline({ isPlaying: !editor.doc.timeline.isPlaying })}
        onOpenGuide={() => editor.setOnboarding({ open: true, step: 0 })}
        onOpenExport={() => setExportOpen(true)}
        onTriggerImageUpload={() => imageInputRef.current?.click()}
        onTriggerVideoUpload={() => videoInputRef.current?.click()}
        onAddFrame={editor.addFrame}
        onAddText={editor.addText}
        onAddRegion={() => editor.addShaderRegion()}
      />

      <LeftPanel
        nodes={editor.doc.nodes}
        selectedId={editor.doc.selectedId}
        selectedRegionId={editor.doc.selectedRegionId}
        thumbnails={thumbnails}
        onSelectNode={editor.selectNode}
        onUpdateNode={editor.updateNode}
        onDeleteNode={editor.deleteNode}
        onDuplicateNode={editor.duplicateNode}
        onReorderNodes={editor.reorderNodes}
        onAddFrame={editor.addFrame}
        onAddText={editor.addText}
        onTriggerImageUpload={() => imageInputRef.current?.click()}
        onTriggerVideoUpload={() => videoInputRef.current?.click()}
        onAddRegion={editor.addShaderRegion}
        onDeleteRegion={editor.deleteShaderRegion}
        onApplyPreset={(preset) => {
          editor.applyPresetToSelected(preset);
          notify(`Applied "${preset.name}"`);
        }}
      />

      <FigmaCanvas
        ref={canvasRef}
        nodes={editor.doc.nodes}
        timeline={editor.doc.timeline}
        camera={editor.doc.camera}
        onSetCamera={editor.setCamera}
        tool={editor.doc.tool}
        selectedId={editor.doc.selectedId}
        selectedRegionId={editor.doc.selectedRegionId}
        onSelectNode={editor.selectNode}
        onUpdateNode={editor.updateNode}
        onUpdateRegion={editor.updateShaderRegion}
        onDropFile={(file) => handleFileImport(file)}
      />

      <RightInspector
        node={editor.selectedNode}
        region={editor.selectedRegion}
        timeline={editor.doc.timeline}
        onSelectRegion={editor.selectNode}
        onUpdateNode={editor.updateNode}
        onUpdateNodeNested={editor.updateNodeNested}
        onAddRegion={editor.addShaderRegion}
        onUpdateRegion={editor.updateShaderRegion}
        onDeleteRegion={editor.deleteShaderRegion}
        onToggleEffect={editor.toggleEffect}
        onUpdateEffectParam={editor.updateEffectParam}
        onReorderEffects={editor.reorderEffects}
        onShuffleColors={editor.shuffleNodeColors}
        onRandomizeGradient={editor.randomizeNodeGradient}
        onToggleKeyframe={editor.toggleKeyframe}
        onReplaceMedia={(nodeId, file) => handleFileImport(file, nodeId)}
      />

      <TimelinePanel
        open={editor.doc.timelineOpen}
        onToggleOpen={editor.toggleTimelineOpen}
        nodes={editor.doc.nodes}
        selectedNode={editor.selectedNode}
        timeline={editor.doc.timeline}
        onSetTimeline={editor.setTimeline}
        onUpdateKeyframe={editor.updateKeyframe}
        onDeleteKeyframe={editor.deleteKeyframe}
        onApplyPreset={(preset, node) => {
          editor.applyAnimationPreset(preset, node);
          notify(`Added "${preset.label}" animation`);
        }}
      />

      <OnboardingTour
        open={editor.doc.onboarding.open}
        step={editor.doc.onboarding.step}
        onStepChange={(step) => editor.setOnboarding({ step })}
        onClose={() => editor.setOnboarding({ open: false })}
        onAction={handleOnboardingAction}
      />

      {exportOpen && (
        <ExportModal
          doc={editor.doc}
          canvasRef={canvasRef}
          onClose={() => setExportOpen(false)}
          onNotify={notify}
        />
      )}

      {toast && <div className="fg-toast">{toast}</div>}
    </div>
  );
}
