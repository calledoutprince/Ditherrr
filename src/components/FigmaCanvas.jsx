import React, {
  useEffect,
  useRef,
  useState,
  useMemo,
  forwardRef,
  useImperativeHandle,
} from 'react';
import { Upload } from 'lucide-react';
import { getSharedCompositor } from '../engine/WebGLCompositor';
import { getMockupTemplate } from '../engine/MockupRenderer';
import { evaluateNodesAtTime } from '../data/timeline';

function hasActiveShaders(node) {
  if (!node?.effects?.items) return false;
  if (Object.entries(node.effects.items).some(([id, cfg]) => id !== 'imageOverlay' && cfg?.enabled)) return true;
  if ((node.regions || []).some((r) => r.enabled)) return true;
  if (node.cutout?.enabled || node.depthMap?.enabled) return true;
  return false;
}

const CanvasLayerSurface = ({ node, time, pointerUV, onRegisterCanvas }) => {
  const canvasRef = useRef(null);
  const mediaRef = useRef({ element: null, depthElement: null, src: null, depthSrc: null });
  const [mediaVersion, setMediaVersion] = useState(0);

  useEffect(() => {
    if (canvasRef.current && onRegisterCanvas) {
      onRegisterCanvas(node.id, canvasRef.current);
      return () => onRegisterCanvas(node.id, null);
    }
    return undefined;
  }, [node.id, onRegisterCanvas]);

  // Load image / video / custom depth element when src changes
  useEffect(() => {
    const m = mediaRef.current;
    if (node.type === 'image' && node.src && m.src !== node.src) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        m.element = img;
        m.src = node.src;
        setMediaVersion((v) => v + 1);
      };
      img.src = node.src;
    } else if (node.type === 'video' && node.src && m.src !== node.src) {
      const vid = document.createElement('video');
      vid.src = node.src;
      vid.crossOrigin = 'anonymous';
      vid.muted = node.muted ?? true;
      vid.loop = node.loop ?? true;
      vid.playsInline = true;
      vid.playbackRate = node.playbackRate ?? 1;
      vid.play().catch(() => {});
      m.element = vid;
      m.src = node.src;
    }

    const customDepth = node.depthMap?.customSrc || null;
    if (customDepth && m.depthSrc !== customDepth) {
      const dImg = new Image();
      dImg.crossOrigin = 'anonymous';
      dImg.onload = () => {
        m.depthElement = dImg;
        m.depthSrc = customDepth;
        setMediaVersion((v) => v + 1);
      };
      dImg.src = customDepth;
    } else if (!customDepth) {
      m.depthElement = null;
      m.depthSrc = null;
    }
  }, [node.type, node.src, node.muted, node.loop, node.playbackRate, node.depthMap?.customSrc]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const targetW = Math.max(2, Math.min(900, Math.round(node.width)));
    const targetH = Math.max(2, Math.min(900, Math.round(node.height)));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    try {
      getSharedCompositor().renderNodeToCanvas2D(node, canvas, time, pointerUV, mediaRef.current);
    } catch {
      // Ignore transient WebGL failures on headless contexts
    }
  }, [node, time, pointerUV, mediaVersion]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: '100%',
        height: '100%',
        display: 'block',
        borderRadius: node.cornerRadius || 0,
        pointerEvents: 'none',
      }}
    />
  );
};

const FigmaCanvas = forwardRef(function FigmaCanvas(
  {
    nodes,
    timeline,
    camera,
    onSetCamera,
    tool,
    brush,
    selectedId,
    selectedRegionId,
    onSelectNode,
    onUpdateNode,
    onUpdateRegion,
    onUpdateMeshPoint,
    onAddPaintLayer,
    onAddPaintStroke,
    onDropFile,
  },
  ref
) {
  const containerRef = useRef(null);
  const canvasMapRef = useRef(new Map());
  const [pointerUV, setPointerUV] = useState([0.5, 0.5]);
  const [editingTextId, setEditingTextId] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [snapGuide, setSnapGuide] = useState({ x: false, y: false });
  const dragStateRef = useRef(null);

  const registerCanvas = (id, el) => {
    if (el) canvasMapRef.current.set(id, el);
    else canvasMapRef.current.delete(id);
  };

  const evaluatedNodes = useMemo(
    () => evaluateNodesAtTime(nodes, timeline, timeline.currentTime),
    [nodes, timeline]
  );

  // Imperative composite exporter for ExportModal
  useImperativeHandle(ref, () => ({
    exportComposite(width = 1024, height = 1024, mimeType = 'image/png', quality = 0.94) {
      const rootFrame = evaluatedNodes.find((n) => n.id === selectedId && n.type === 'frame')
        || evaluatedNodes.find((n) => n.type === 'frame')
        || evaluatedNodes[0];
      if (!rootFrame) return null;

      const out = document.createElement('canvas');
      out.width = width;
      out.height = height;
      const ctx = out.getContext('2d');
      const sx = width / Math.max(1, rootFrame.width);
      const sy = height / Math.max(1, rootFrame.height);

      ctx.fillStyle = rootFrame.backgroundColor || '#111114';
      ctx.fillRect(0, 0, width, height);

      const frameCanvas = canvasMapRef.current.get(rootFrame.id);
      if (frameCanvas) {
        ctx.drawImage(frameCanvas, 0, 0, width, height);
      }

      const children = evaluatedNodes.filter((n) => n.parentId === rootFrame.id && n.visible);
      for (const child of children) {
        const cEl = canvasMapRef.current.get(child.id);
        if (!cEl) continue;
        ctx.save();
        ctx.globalAlpha = child.opacity ?? 1;
        ctx.drawImage(cEl, child.x * sx, child.y * sy, child.width * sx, child.height * sy);
        ctx.restore();
      }
      return out.toDataURL(mimeType, quality);
    },
    exportSvg(columns = 32) {
      const dataUrl = this.exportComposite(columns, columns, 'image/png', 1);
      if (!dataUrl) return Promise.resolve('');
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          const temp = document.createElement('canvas');
          temp.width = columns;
          temp.height = columns;
          const ctx = temp.getContext('2d');
          ctx.drawImage(img, 0, 0, columns, columns);
          const data = ctx.getImageData(0, 0, columns, columns).data;
          const cell = 20;
          const parts = [
            `<svg xmlns="http://www.w3.org/2000/svg" width="${columns * cell}" height="${columns * cell}" viewBox="0 0 ${columns * cell} ${columns * cell}">`,
          ];
          for (let y = 0; y < columns; y++) {
            for (let x = 0; x < columns; x++) {
              const i = (y * columns + x) * 4;
              const hex = `#${data[i].toString(16).padStart(2, '0')}${data[i + 1].toString(16).padStart(2, '0')}${data[i + 2].toString(16).padStart(2, '0')}`;
              parts.push(`<rect x="${x * cell}" y="${y * cell}" width="${cell}" height="${cell}" fill="${hex}" />`);
            }
          }
          parts.push('</svg>');
          resolve(parts.join(''));
        };
        img.src = dataUrl;
      });
    },
    recordVideo(durationSeconds = 4, onProgress) {
      return new Promise((resolve, reject) => {
        if (typeof MediaRecorder === 'undefined') {
          reject(new Error('MediaRecorder not supported in this browser.'));
          return;
        }
        const recCanvas = document.createElement('canvas');
        recCanvas.width = 720;
        recCanvas.height = 720;
        const ctx = recCanvas.getContext('2d');
        const stream = recCanvas.captureStream(30);
        const recorder = new MediaRecorder(stream, { mimeType: 'video/webm', videoBitsPerSecond: 4500000 });
        const chunks = [];
        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };
        recorder.onstop = () => {
          onProgress?.(1);
          resolve(new Blob(chunks, { type: 'video/webm' }));
        };
        recorder.start();
        const start = performance.now();
        const draw = () => {
          const url = this.exportComposite(720, 720, 'image/png', 1);
          if (url) {
            const img = new Image();
            img.onload = () => ctx.drawImage(img, 0, 0, 720, 720);
            img.src = url;
          }
          const pct = Math.min(1, (performance.now() - start) / (durationSeconds * 1000));
          onProgress?.(pct);
          if (pct < 1) setTimeout(draw, 1000 / 15);
          else recorder.stop();
        };
        draw();
      });
    },
  }));

  // Zoom / pan wheel
  const handleWheel = (e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.08 : 1 / 1.08;
      onSetCamera((prev) => ({
        ...prev,
        z: Math.max(0.25, Math.min(3.5, prev.z * factor)),
      }));
    } else {
      onSetCamera((prev) => ({ ...prev, x: prev.x - e.deltaX, y: prev.y - e.deltaY }));
    }
  };

  const handleStagePointerDown = (e) => {
    if (e.target !== e.currentTarget && tool !== 'hand') return;
    if (tool === 'hand' || e.button === 1) {
      const startX = e.clientX;
      const startY = e.clientY;
      const origX = camera.x;
      const origY = camera.y;
      const move = (mv) => {
        onSetCamera((prev) => ({ ...prev, x: origX + (mv.clientX - startX), y: origY + (mv.clientY - startY) }));
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      return;
    }
    onSelectNode(null, null);
  };

  const startNodeDrag = (e, node) => {
    if (tool === 'hand' || node.locked || editingTextId === node.id) return;
    e.stopPropagation();
    onSelectNode(node.id, null);
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: node.x,
      origY: node.y,
    };

    const move = (mv) => {
      const d = dragStateRef.current;
      if (!d) return;
      let nextX = Math.round(d.origX + (mv.clientX - d.startX) / camera.z);
      let nextY = Math.round(d.origY + (mv.clientY - d.startY) / camera.z);
      const snapX = Math.abs(nextX + node.width / 2) < 8;
      const snapY = Math.abs(nextY + node.height / 2) < 8;
      if (snapX && !node.parentId) nextX = Math.round(-node.width / 2);
      if (snapY && !node.parentId) nextY = Math.round(-node.height / 2);
      setSnapGuide({ x: snapX && !node.parentId, y: snapY && !node.parentId });
      onUpdateNode(node.id, { x: nextX, y: nextY }, true);
    };
    const up = () => {
      dragStateRef.current = null;
      setSnapGuide({ x: false, y: false });
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const startNodeResize = (e, node) => {
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const origW = node.width;
    const origH = node.height;
    const move = (mv) => {
      const nextW = Math.max(40, Math.round(origW + (mv.clientX - startX) / camera.z));
      const nextH = Math.max(40, Math.round(origH + (mv.clientY - startY) / camera.z));
      onUpdateNode(node.id, { width: nextW, height: nextH }, true);
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const startRegionDrag = (e, node, region) => {
    e.stopPropagation();
    onSelectNode(node.id, region.id);
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = region.x;
    const origY = region.y;
    const move = (mv) => {
      const dx = (mv.clientX - startX) / (node.width * camera.z);
      const dy = (mv.clientY - startY) / (node.height * camera.z);
      onUpdateRegion(node.id, region.id, {
        x: Number(Math.max(0.02, Math.min(0.98, origX + dx)).toFixed(3)),
        y: Number(Math.max(0.02, Math.min(0.98, origY + dy)).toFixed(3)),
      }, true);
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const renderNodeElement = (node) => {
    if (!node.visible) return null;
    const isSelected = selectedId === node.id;
    const children = evaluatedNodes.filter((n) => n.parentId === node.id);
    const isCleanVectorText = node.type === 'text' && (node.textStyle || 'clean') === 'clean' && !hasActiveShaders(node);
    const mockupTpl = node.type === 'mockup' ? getMockupTemplate(node.device) : null;

    const handlePaintPointerDown = (e) => {
      if (tool !== 'brush') return;
      e.stopPropagation();
      let targetNode = node.type === 'paint' ? node : null;
      const rect = e.currentTarget.getBoundingClientRect();
      const toNorm = (clientX, clientY) => ({
        x: Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width))),
        y: Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height))),
      });
      if (!targetNode && onAddPaintLayer) {
        targetNode = onAddPaintLayer(brush?.mode || 'spray', {
          parentId: node.type === 'frame' || node.type === 'mockup' ? node.id : null,
          x: node.type === 'frame' || node.type === 'mockup' ? 0 : node.x,
          y: node.type === 'frame' || node.type === 'mockup' ? 0 : node.y,
          width: node.width,
          height: node.height,
        });
      }
      if (!targetNode || !onAddPaintStroke) return;
      const strokeId = `st-${Date.now()}`;
      const points = [toNorm(e.clientX, e.clientY)];
      const makeStroke = () => ({
        id: strokeId,
        mode: brush?.mode || 'spray',
        size: brush?.size ?? 24,
        color: brush?.color || '#111114',
        opacity: brush?.opacity ?? 0.9,
        scatter: brush?.scatter ?? 0.65,
        seed: (Date.now() % 1000) / 10,
        points: [...points],
      });
      onAddPaintStroke(targetNode.id, makeStroke(), true);
      const move = (mv) => {
        points.push(toNorm(mv.clientX, mv.clientY));
        onAddPaintStroke(targetNode.id, makeStroke(), true);
      };
      const up = () => {
        onAddPaintStroke(targetNode.id, makeStroke(), false);
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    };

    const textVerticalMap = { top: 'flex-start', middle: 'center', bottom: 'flex-end' };
    const textStrokeStyle = node.strokeEnabled && (node.strokeWidth || 0) > 0
      ? { WebkitTextStroke: `${node.strokeWidth}px ${node.strokeColor || '#000000'}` }
      : {};

    return (
      <div
        key={node.id}
        className={`fg-canvas-node ${node.type} ${isSelected ? 'selected' : ''}`}
        style={{
          left: node.x,
          top: node.y,
          width: node.width,
          height: node.height,
          opacity: node.opacity ?? 1,
          transform: `rotate(${node.rotation || 0}deg)`,
          borderRadius: node.cornerRadius || 0,
          mixBlendMode: node.blendMode && node.blendMode !== 'normal' ? node.blendMode : 'normal',
          cursor: tool === 'brush' ? 'crosshair' : undefined,
        }}
        onPointerDown={(e) => (tool === 'brush' ? handlePaintPointerDown(e) : startNodeDrag(e, node))}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setPointerUV([
            Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
            Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / Math.max(1, rect.height))),
          ]);
        }}
        onDoubleClick={(e) => {
          if (node.type === 'text') {
            e.stopPropagation();
            setEditingTextId(node.id);
          }
        }}
      >
        {isCleanVectorText ? (
          editingTextId === node.id ? null : (
            <div
              className="fg-vector-text"
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: textVerticalMap[node.verticalAlign || 'top'] || 'flex-start',
                fontFamily: `"${node.fontFamily || 'Geist'}", "Space Grotesk", sans-serif`,
                fontSize: `${node.fontSize || 32}px`,
                fontWeight: node.fontWeight || 500,
                lineHeight: node.lineHeight ?? 1.25,
                letterSpacing: `${node.letterSpacing ?? 0}px`,
                textAlign: node.align || 'left',
                color: node.fillVisible === false ? 'transparent' : (node.color || '#111114'),
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                userSelect: 'none',
                pointerEvents: 'none',
                ...textStrokeStyle,
              }}
            >
              {node.uppercase ? (node.content || '').toUpperCase() : (node.content || '')}
            </div>
          )
        ) : (
          <CanvasLayerSurface
            node={node}
            time={timeline.currentTime}
            pointerUV={pointerUV}
            onRegisterCanvas={registerCanvas}
          />
        )}

        {/* Child layers clipped inside Frame, Modular Grid, or Mockup screenRect */}
        {(node.type === 'frame' || node.type === 'gridMesh') && (
          <div
            className="fg-frame-children"
            style={{
              overflow: node.clipContent !== false ? 'hidden' : 'visible',
              borderRadius: node.cornerRadius || 0,
              position: 'absolute',
              inset: 0,
            }}
          >
            {children.map((child) => renderNodeElement(child))}
          </div>
        )}

        {node.type === 'mockup' && mockupTpl && (
          <div
            className="fg-mockup-screen-clip"
            style={{
              position: 'absolute',
              left: `${mockupTpl.screenRect.x * 100}%`,
              top: `${mockupTpl.screenRect.y * 100}%`,
              width: `${mockupTpl.screenRect.w * 100}%`,
              height: `${mockupTpl.screenRect.h * 100}%`,
              borderRadius: mockupTpl.screenRect.radius,
              overflow: 'hidden',
            }}
          >
            {children.map((child) => renderNodeElement(child))}
          </div>
        )}

        {/* Inline text editor matching exact typography */}
        {editingTextId === node.id && (
          <textarea
            className="fg-inline-text-editor"
            autoFocus
            defaultValue={node.content}
            style={{
              fontFamily: `"${node.fontFamily || 'Geist'}", "Space Grotesk", sans-serif`,
              fontSize: `${node.fontSize || 32}px`,
              fontWeight: node.fontWeight || 500,
              lineHeight: node.lineHeight ?? 1.25,
              letterSpacing: `${node.letterSpacing ?? 0}px`,
              textAlign: node.align || 'left',
              color: node.color || '#111114',
            }}
            onBlur={(e) => {
              onUpdateNode(node.id, { content: e.target.value });
              setEditingTextId(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setEditingTextId(null);
            }}
            onPointerDown={(e) => e.stopPropagation()}
          />
        )}

        {/* Interactive draggable color pins for Paper.design-style Mesh Gradient */}
        {isSelected && node.type === 'gridMesh' && node.mode === 'interactiveMesh' && (
          (node.meshPoints || []).map((pt) => (
            <div
              key={pt.id}
              className="pp-mesh-pin"
              style={{
                left: `${pt.x * 100}%`,
                top: `${pt.y * 100}%`,
                backgroundColor: pt.color,
              }}
              title="Drag to sculpt mesh gradient"
              onPointerDown={(e) => {
                e.stopPropagation();
                const startX = e.clientX;
                const startY = e.clientY;
                const origX = pt.x;
                const origY = pt.y;
                const move = (mv) => {
                  const dx = (mv.clientX - startX) / (node.width * camera.z);
                  const dy = (mv.clientY - startY) / (node.height * camera.z);
                  onUpdateMeshPoint?.(node.id, pt.id, {
                    x: Number(Math.max(0, Math.min(1, origX + dx)).toFixed(3)),
                    y: Number(Math.max(0, Math.min(1, origY + dy)).toFixed(3)),
                  }, true);
                };
                const up = () => {
                  window.removeEventListener('pointermove', move);
                  window.removeEventListener('pointerup', up);
                };
                window.addEventListener('pointermove', move);
                window.addEventListener('pointerup', up);
              }}
            />
          ))
        )}

        {/* Interactive Shader Region Masks */}
        {(isSelected || node.regions?.some((r) => r.id === selectedRegionId)) &&
          (node.regions || []).map((reg) => {
            if (!reg.enabled) return null;
            const regActive = selectedRegionId === reg.id;
            return (
              <div
                key={reg.id}
                className={`fg-region-overlay ${regActive ? 'active' : ''}`}
                style={{
                  left: `${(reg.x - reg.w / 2) * 100}%`,
                  top: `${(reg.y - reg.h / 2) * 100}%`,
                  width: `${reg.w * 100}%`,
                  height: `${reg.h * 100}%`,
                  borderRadius: reg.shape === 'ellipse' ? '50%' : '8px',
                }}
                onPointerDown={(e) => startRegionDrag(e, node, reg)}
              >
                <span className="fg-region-tag">{reg.name}</span>
              </div>
            );
          })}

        {/* Selection Box + Resize Handle + Size Pill */}
        {isSelected && !selectedRegionId && (
          <>
            <div className="fg-selection-outline" />
            <div className="fg-node-name-tag">{node.name}</div>
            <div className="fg-size-badge">
              {Math.round(node.width)} × {Math.round(node.height)}
            </div>
            <div
              className="fg-resize-handle se"
              title="Resize"
              onPointerDown={(e) => startNodeResize(e, node)}
            />
          </>
        )}
      </div>
    );
  };

  const rootNodes = evaluatedNodes.filter((n) => !n.parentId);

  return (
    <main
      ref={containerRef}
      className={`fg-canvas-stage ${tool === 'hand' ? 'hand-tool' : ''}`}
      onWheel={handleWheel}
      onPointerDown={handleStagePointerDown}
      onDragOver={(e) => {
        if (e.dataTransfer?.types?.includes('Files')) {
          e.preventDefault();
          setIsDragOver(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDragOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        const file = e.dataTransfer?.files?.[0];
        if (file) onDropFile?.(file);
      }}
    >
      {isDragOver && (
        <div className="fg-drop-overlay">
          <Upload size={28} />
          <span>Drop image or video to create a shaded layer</span>
        </div>
      )}

      <div
        className="fg-canvas-world"
        style={{
          transform: `translate(${camera.x}px, ${camera.y}px) scale(${camera.z})`,
        }}
      >
        {snapGuide.x && <div className="fg-snap-guide vertical" />}
        {snapGuide.y && <div className="fg-snap-guide horizontal" />}
        {rootNodes.map((node) => renderNodeElement(node))}
      </div>
    </main>
  );
});

export default FigmaCanvas;
