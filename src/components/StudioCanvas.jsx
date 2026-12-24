import React, {
  useEffect,
  useRef,
  useState,
  forwardRef,
  useImperativeHandle,
} from 'react';
import { Upload } from 'lucide-react';
import { WebGLPipeline } from '../engine/WebGLPipeline';
import { ASPECT_RATIOS } from '../data/presets';

const StudioCanvas = forwardRef(function StudioCanvas(
  { state, isPlaying, onDropImage, onNotify },
  ref
) {
  const viewportRef = useRef(null);
  const canvasRef = useRef(null);
  const pipelineRef = useRef(null);
  const stateRef = useRef(state);
  const playingRef = useRef(isPlaying);
  const timeRef = useRef(2.4);
  const pointerRef = useRef([0.5, 0.5]);
  const [size, setSize] = useState({ width: 560, height: 560 });
  const [webglError, setWebglError] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    playingRef.current = isPlaying;
  }, [isPlaying]);

  // Compute responsive frame size matching the selected aspect ratio
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const ratioObj = ASPECT_RATIOS.find((r) => r.id === state.aspectRatio) || ASPECT_RATIOS[0];
    const targetRatio = ratioObj.width / ratioObj.height;

    const update = () => {
      const rect = el.getBoundingClientRect();
      const maxW = Math.max(120, rect.width);
      const maxH = Math.max(120, rect.height);
      let w = maxW;
      let h = w / targetRatio;
      if (h > maxH) {
        h = maxH;
        w = h * targetRatio;
      }
      setSize({ width: Math.floor(w), height: Math.floor(h) });
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [state.aspectRatio]);

  // Initialize WebGL pipeline once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let pipeline = null;
    try {
      pipeline = new WebGLPipeline(canvas);
      pipelineRef.current = pipeline;
    } catch (err) {
      queueMicrotask(() => setWebglError(err?.message || 'Unable to initialize WebGL context.'));
      return undefined;
    }

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const current = stateRef.current;
      if (playingRef.current && current.motion?.enabled) {
        timeRef.current += dt;
      }
      if (pipelineRef.current) {
        pipelineRef.current.render(current, timeRef.current, pointerRef.current);
      }
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      if (pipelineRef.current) {
        pipelineRef.current.destroy();
        pipelineRef.current = null;
      }
    };
  }, []);

  // Keep canvas backing resolution sharp (capped at 2x DPR)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(size.width * dpr));
    canvas.height = Math.max(1, Math.floor(size.height * dpr));
    if (pipelineRef.current) {
      pipelineRef.current.render(stateRef.current, timeRef.current, pointerRef.current);
    }
  }, [size]);

  // Upload overlay image texture when URL changes
  useEffect(() => {
    const pipeline = pipelineRef.current;
    if (!pipeline) return;
    if (!state.overlayImageUrl) {
      pipeline.clearOverlayImage();
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      pipeline.setOverlayImage(img);
      pipeline.render(stateRef.current, timeRef.current, pointerRef.current);
    };
    img.src = state.overlayImageUrl;
  }, [state.overlayImageUrl]);

  // Imperative export helpers for ExportModal & Favorites
  useImperativeHandle(ref, () => ({
    exportImage(width, height, mimeType = 'image/png', quality = 0.94) {
      const pipeline = pipelineRef.current;
      if (!pipeline) return null;
      return pipeline.renderToDataURL(stateRef.current, timeRef.current, width, height, mimeType, quality);
    },
    captureThumbnail() {
      const pipeline = pipelineRef.current;
      if (!pipeline) return '';
      return pipeline.renderToDataURL(stateRef.current, timeRef.current, 220, 146, 'image/jpeg', 0.85);
    },
    copyImageToClipboard(width, height) {
      return new Promise((resolve, reject) => {
        const dataUrl = pipelineRef.current?.renderToDataURL(
          stateRef.current,
          timeRef.current,
          width,
          height,
          'image/png',
          1
        );
        if (!dataUrl) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        fetch(dataUrl)
          .then((res) => res.blob())
          .then((blob) => {
            if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
              throw new Error('Clipboard image copy not supported in this browser.');
            }
            return navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          })
          .then(resolve)
          .catch(reject);
      });
    },
    exportSvg(columns = 32) {
      const pipeline = pipelineRef.current;
      if (!pipeline) return '';
      const ratioObj = ASPECT_RATIOS.find((r) => r.id === stateRef.current.aspectRatio) || ASPECT_RATIOS[0];
      const rows = Math.max(8, Math.round(columns * (ratioObj.height / ratioObj.width)));
      const dataUrl = pipeline.renderToDataURL(stateRef.current, timeRef.current, columns, rows, 'image/png', 1);
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          const temp = document.createElement('canvas');
          temp.width = columns;
          temp.height = rows;
          const ctx = temp.getContext('2d');
          ctx.drawImage(img, 0, 0, columns, rows);
          const pixels = ctx.getImageData(0, 0, columns, rows).data;
          const cellSize = 20;
          const svgW = columns * cellSize;
          const svgH = rows * cellSize;
          const parts = [
            `<svg xmlns="http://www.w3.org/2000/svg" width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}">`,
          ];
          const bricksOn = stateRef.current.effects?.items?.bricks?.enabled;
          for (let y = 0; y < rows; y++) {
            for (let x = 0; x < columns; x++) {
              const i = (y * columns + x) * 4;
              const hex = `#${pixels[i].toString(16).padStart(2, '0')}${pixels[i + 1].toString(16).padStart(2, '0')}${pixels[i + 2].toString(16).padStart(2, '0')}`;
              parts.push(`<rect x="${x * cellSize}" y="${y * cellSize}" width="${cellSize}" height="${cellSize}" fill="${hex}" />`);
              if (bricksOn) {
                parts.push(
                  `<circle cx="${x * cellSize + cellSize / 2}" cy="${y * cellSize + cellSize / 2}" r="${(cellSize * 0.28).toFixed(2)}" fill="${hex}" stroke="rgba(0,0,0,0.18)" stroke-width="0.9" />`
                );
              }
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
        const canvas = canvasRef.current;
        if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
          reject(new Error('WebM recording is not supported in this browser.'));
          return;
        }
        const stream = canvas.captureStream(30);
        const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
          ? 'video/webm;codecs=vp9'
          : 'video/webm';
        const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6000000 });
        const chunks = [];
        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };
        recorder.onstop = () => {
          onProgress?.(1);
          resolve(new Blob(chunks, { type: 'video/webm' }));
        };
        recorder.onerror = () => reject(new Error('Recording failed.'));

        const start = performance.now();
        const timer = setInterval(() => {
          const pct = Math.min(1, (performance.now() - start) / (durationSeconds * 1000));
          onProgress?.(pct);
          if (pct >= 1) clearInterval(timer);
        }, 100);

        recorder.start();
        setTimeout(() => {
          clearInterval(timer);
          if (recorder.state !== 'inactive') recorder.stop();
        }, durationSeconds * 1000);
      });
    },
  }));

  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const y = 1 - (e.clientY - rect.top) / Math.max(rect.height, 1);
    pointerRef.current = [Math.max(0, Math.min(1, x)), Math.max(0, Math.min(1, y))];
  };

  const handleDragOver = (e) => {
    if (e.dataTransfer?.types?.includes('Files')) {
      e.preventDefault();
      setIsDragOver(true);
    }
  };

  const handleDragLeave = (e) => {
    if (e.currentTarget === e.target) setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file);
      onDropImage(url, file.name);
      onNotify?.(`Dropped ${file.name}`);
    }
  };

  return (
    <div
      className="canvas-viewport-area"
      ref={viewportRef}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {isDragOver && (
        <div className="canvas-drop-overlay">
          <Upload size={26} />
          <span>Drop image to apply as overlay</span>
        </div>
      )}

      <div
        className="canvas-frame"
        style={{ width: size.width, height: size.height }}
      >
        {webglError ? (
          <div className="canvas-fallback">
            <div>
              <strong>WebGL unavailable</strong>
              <p>{webglError}</p>
            </div>
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            onPointerMove={handlePointerMove}
            onPointerLeave={() => {
              pointerRef.current = [0.5, 0.5];
            }}
          />
        )}
      </div>
    </div>
  );
});

export default StudioCanvas;
