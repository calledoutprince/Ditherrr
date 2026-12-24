import React, { useEffect, useRef, useState, useCallback } from 'react';
// eslint-disable-next-line no-unused-vars
import { AnimatePresence, motion } from 'framer-motion';
import { LOOK_PRESETS, createStateFromPreset } from './data/presets';
import { generateLookThumbnails } from './engine/WebGLCompositor';
import { parseOBJ, parseGLB } from './engine/Mesh3DRenderer';
import { useEditorState } from './hooks/useEditorState';
import TopBar from './components/TopBar';
import LeftPanel from './components/LeftPanel';
import FigmaCanvas from './components/FigmaCanvas';
import RightInspector from './components/RightInspector';
import BottomDock from './components/BottomDock';
import TimelinePanel from './components/TimelinePanel';
import OnboardingTour from './components/OnboardingTour';
import ExportModal from './components/ExportModal';
import CommandPalette from './components/CommandPalette';
import BridgeModal from './components/BridgeModal';
import AgentBar from './components/AgentBar';
import './index.css';

const PANEL_SPRING = { type: 'spring', stiffness: 420, damping: 36, mass: 0.8 };

export default function App() {
  const editor = useEditorState();
  const canvasRef = useRef(null);
  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const [thumbnails, setThumbnails] = useState({});
  const [exportOpen, setExportOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [bridgeTab, setBridgeTab] = useState(null);
  const [agentBarOpen, setAgentBarOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const toastRef = useRef(null);

  const notify = useCallback((msg) => {
    setToast(msg);
    if (toastRef.current) clearTimeout(toastRef.current);
    toastRef.current = setTimeout(() => setToast(null), 2200);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setThumbnails(generateLookThumbnails(LOOK_PRESETS, createStateFromPreset, 200, 134));
    }, 120);
    return () => clearTimeout(t);
  }, []);

  const handleFileImport = useCallback(async (file, replaceNodeId = null) => {
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.glb') || lower.endsWith('.obj')) {
      try {
        const meshData = lower.endsWith('.glb')
          ? parseGLB(await file.arrayBuffer())
          : parseOBJ(await file.text());
        const name = file.name.replace(/\.(glb|obj)$/i, '');
        editor.addMesh3D('custom', meshData, name);
        notify(`Imported Blender mesh "${name}"`);
      } catch (err) {
        notify(err?.message || 'Failed to parse 3D mesh');
      }
      return;
    }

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

  // Global keyboard shortcuts including ⌘K command palette & \ focus mode
  useEffect(() => {
    const onKeyDown = (e) => {
      const isInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((v) => !v);
        return;
      }
      if (e.key === 'Escape') {
        setExportOpen(false);
        setCommandOpen(false);
        setBridgeTab(null);
        setAgentBarOpen(false);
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
      } else if (e.key === '\\') {
        editor.toggleLeftPanel();
        editor.toggleRightPanel();
      } else if (k === 'v') editor.setTool('select');
      else if (k === 'h') editor.setTool('hand');
      else if (k === 'a') setAgentBarOpen((v) => !v);
      else if (k === 'f') editor.addEmptyFrame(640, 380, 'Frame', '#FFFFFF');
      else if (k === 's') editor.addSticker('puff');
      else if (k === 'g') editor.addGridMesh('modularGrid');
      else if (k === 'b') setBridgeTab('blender');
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
      notify('Added Shader Region mask — drag it across the layer!');
    } else if (actionKey === 'loadAscii') {
      editor.loadTemplate('ascii-cutout');
      notify('Loaded ASCII Cutout scene');
    } else if (actionKey === 'loadDepth') {
      editor.loadTemplate('depth-sculpture');
      notify('Loaded Depth Sculpture scene');
    } else if (actionKey === 'addText') {
      editor.addText();
      notify('Added Text layer — double-click to edit');
    }
  };

  return (
    <div className={`pp-app fg-app ${editor.doc.theme}`}>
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

      {/* Full-bleed infinite Paper.design × Figma canvas */}
      <div className="pp-canvas-full">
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
          onUpdateMeshPoint={editor.updateMeshPoint}
          onDropFile={(file) => handleFileImport(file)}
        />
      </div>

      {/* Serene floating Top Bar pills */}
      <TopBar
        theme={editor.doc.theme}
        onToggleTheme={() => editor.setTheme(editor.doc.theme === 'dark' ? 'light' : 'dark')}
        activeTemplateId={editor.doc.activeTemplateId}
        onLoadTemplate={(id) => {
          editor.loadTemplate(id);
          notify('Loaded scene');
        }}
        zoom={editor.doc.camera.z}
        onResetZoom={() => editor.setCamera({ x: 0, y: 0, z: 0.92 })}
        canUndo={editor.canUndo}
        canRedo={editor.canRedo}
        onUndo={editor.undo}
        onRedo={editor.redo}
        leftOpen={editor.doc.leftPanelOpen}
        rightOpen={editor.doc.rightPanelOpen}
        onToggleLeft={editor.toggleLeftPanel}
        onToggleRight={editor.toggleRightPanel}
        onOpenCommand={() => setCommandOpen(true)}
        onOpenBridge={() => setBridgeTab('agents')}
        onOpenGuide={() => editor.setOnboarding({ open: true, step: 0 })}
        onOpenExport={() => setExportOpen(true)}
      />

      {/* Floating Left Glass Panel (Layers | Engines | Looks) */}
      <AnimatePresence initial={false}>
        {editor.doc.leftPanelOpen && (
          <motion.div
            className="pp-float-left"
            initial={{ x: -272, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -272, opacity: 0 }}
            transition={PANEL_SPRING}
          >
            <LeftPanel
              pages={editor.doc.pages}
              activePageId={editor.doc.activePageId}
              onAddPage={editor.addPage}
              onSelectPage={editor.selectPage}
              onRenamePage={editor.renamePage}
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
              onAddSticker={editor.addSticker}
              onAddGridMesh={editor.addGridMesh}
              onAddMesh3D={editor.addMesh3D}
              onOpenBridge={(tab) => setBridgeTab(tab)}
              onTriggerImageUpload={() => imageInputRef.current?.click()}
              onTriggerVideoUpload={() => videoInputRef.current?.click()}
              onAddRegion={editor.addShaderRegion}
              onDeleteRegion={editor.deleteShaderRegion}
              onApplyPreset={(preset) => {
                editor.applyPresetToSelected(preset);
                notify(`Applied "${preset.name}"`);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Right Glass Inspector */}
      <AnimatePresence initial={false}>
        {editor.doc.rightPanelOpen && (
          <motion.div
            className="pp-float-right"
            initial={{ x: 300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 300, opacity: 0 }}
            transition={PANEL_SPRING}
          >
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
              onUpdateMeshPoint={editor.updateMeshPoint}
              onOpenBridge={(tab) => setBridgeTab(tab)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating AI Agent Prompt Bar (inspired by modern agentic canvas) */}
      <AgentBar
        open={agentBarOpen}
        onClose={() => setAgentBarOpen(false)}
        onRunPrompt={(prompt) => {
          const msg = editor.runAgentCommand(prompt);
          notify(msg);
          return msg;
        }}
        onOpenMcp={() => {
          setAgentBarOpen(false);
          setBridgeTab('agents');
        }}
      />

      {/* Figma UI3 Floating Bottom Dock with Design | Motion Switch */}
      <BottomDock
        tool={editor.doc.tool}
        workspaceMode={editor.doc.workspaceMode}
        agentBarOpen={agentBarOpen}
        onToggleAgentBar={() => setAgentBarOpen((v) => !v)}
        onSetWorkspaceMode={editor.setWorkspaceMode}
        onSelectTool={editor.setTool}
        onCreateEmptyFrame={(w, h, name, fill) => {
          editor.addEmptyFrame(w, h, name, fill);
          notify(`Created ${w}×${h} frame`);
        }}
        onAddSticker={(arch) => {
          editor.addSticker(arch);
          notify('Added Die-Cut Sticker');
        }}
        onAddGridMesh={(mode) => {
          editor.addGridMesh(mode);
          notify('Added Modular Grid');
        }}
        onOpenBridge={(tab) => setBridgeTab(tab)}
        onTriggerImageUpload={() => imageInputRef.current?.click()}
        onTriggerVideoUpload={() => videoInputRef.current?.click()}
        onAddText={editor.addText}
        onAddRegion={() => editor.addShaderRegion()}
      />

      {/* Smooth Motion Timeline Drawer (revealed in Motion mode) */}
      <AnimatePresence>
        {editor.doc.workspaceMode === 'motion' && (
          <motion.div
            className="pp-timeline-float"
            initial={{ y: 190, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 190, opacity: 0 }}
            transition={PANEL_SPRING}
          >
            <TimelinePanel
              open
              onToggleOpen={() => editor.setWorkspaceMode('design')}
              nodes={editor.doc.nodes}
              selectedNode={editor.selectedNode}
              timeline={editor.doc.timeline}
              onSetTimeline={editor.setTimeline}
              onUpdateKeyframe={editor.updateKeyframe}
              onDeleteKeyframe={editor.deleteKeyframe}
              onApplyPreset={(preset, node) => {
                editor.applyAnimationPreset(preset, node);
                notify(`Added "${preset.label}"`);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <OnboardingTour
        open={editor.doc.onboarding.open}
        step={editor.doc.onboarding.step}
        onStepChange={(step) => editor.setOnboarding({ step })}
        onClose={() => editor.setOnboarding({ open: false })}
        onAction={handleOnboardingAction}
      />

      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        actions={{
          setMode: editor.setWorkspaceMode,
          toggleTheme: () => editor.setTheme(editor.doc.theme === 'dark' ? 'light' : 'dark'),
          openBridge: (tab) => setBridgeTab(tab),
          openExport: () => setExportOpen(true),
          addFrame: editor.addFrame,
          addSticker: editor.addSticker,
          addGridMesh: editor.addGridMesh,
          addMesh3D: editor.addMesh3D,
          addText: editor.addText,
          addRegion: () => editor.addShaderRegion(),
          loadTemplate: editor.loadTemplate,
          applyPreset: editor.applyPresetToSelected,
        }}
      />

      {bridgeTab && (
        <BridgeModal
          initialTab={bridgeTab}
          selectedNode={editor.selectedNode}
          onImportMesh3D={(meshData, name) => editor.addMesh3D('custom', meshData, name)}
          onClose={() => setBridgeTab(null)}
          onNotify={notify}
        />
      )}

      {exportOpen && (
        <ExportModal
          doc={editor.doc}
          canvasRef={canvasRef}
          onClose={() => setExportOpen(false)}
          onNotify={notify}
        />
      )}

      <AnimatePresence>
        {toast && (
          <motion.div
            className="fg-toast"
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
