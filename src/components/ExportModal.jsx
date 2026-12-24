import React, { useState } from 'react';
import { X, Download, Copy, Video, FileCode } from 'lucide-react';

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function downloadDataUrl(dataUrl, filename) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export default function ExportModal({ doc, canvasRef, onClose, onNotify }) {
  const [tab, setTab] = useState('image');
  const [format, setFormat] = useState('image/png');
  const [scale, setScale] = useState('1024');
  const [duration, setDuration] = useState(4);
  const [recording, setRecording] = useState(false);
  const [progress, setProgress] = useState(0);

  const safeName = (doc.activeTemplateId || 'ditherrr-studio').toLowerCase().replace(/[^a-z0-9]+/g, '-');

  const handleDownloadImage = () => {
    const dim = Number(scale) || 1024;
    const url = canvasRef.current?.exportComposite(dim, dim, format, 0.94);
    if (!url) return;
    const ext = format === 'image/jpeg' ? 'jpg' : format === 'image/webp' ? 'webp' : 'png';
    downloadDataUrl(url, `${safeName}.${ext}`);
    onNotify?.(`Exported ${dim}×${dim} ${ext.toUpperCase()}`);
  };

  const handleCopyImage = async () => {
    try {
      const dim = Number(scale) || 1024;
      const url = canvasRef.current?.exportComposite(dim, dim, 'image/png', 1);
      if (!url) throw new Error('Canvas unavailable');
      const blob = await (await fetch(url)).blob();
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      onNotify?.('Copied image to clipboard');
    } catch (err) {
      onNotify?.(err?.message || 'Clipboard copy unavailable');
    }
  };

  const handleRecordVideo = async () => {
    if (recording) return;
    setRecording(true);
    setProgress(0);
    try {
      const blob = await canvasRef.current?.recordVideo(duration, (pct) => setProgress(pct));
      if (blob) {
        downloadBlob(blob, `${safeName}.webm`);
        onNotify?.(`Saved ${duration}s WebM video`);
      }
    } catch (err) {
      onNotify?.(err?.message || 'Video export failed');
    } finally {
      setRecording(false);
      setProgress(0);
    }
  };

  const handleExportSvg = async () => {
    const svg = await canvasRef.current?.exportSvg(32);
    if (!svg) return;
    downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `${safeName}.svg`);
    onNotify?.('Exported vector SVG grid');
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify({ nodes: doc.nodes, timeline: doc.timeline }, null, 2));
      onNotify?.('Copied project JSON');
    } catch {
      onNotify?.('Unable to access clipboard');
    }
  };

  return (
    <div className="fg-modal-backdrop" onClick={onClose}>
      <div className="fg-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="fg-modal-head">
          <h2>Export Composition</h2>
          <button type="button" className="fg-icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>
        <div className="fg-modal-body">
          <div className="fg-seg">
            {[
              { id: 'image', label: 'Image' },
              { id: 'video', label: 'Video' },
              { id: 'code', label: 'SVG & JSON' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className={tab === item.id ? 'active' : ''}
                onClick={() => setTab(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          {tab === 'image' && (
            <>
              <div className="fg-param-row">
                <span className="fg-sub-label">Format</span>
                <div className="fg-seg">
                  {[
                    { value: 'image/png', label: 'PNG' },
                    { value: 'image/jpeg', label: 'JPEG' },
                    { value: 'image/webp', label: 'WebP' },
                  ].map((f) => (
                    <button
                      key={f.value}
                      type="button"
                      className={format === f.value ? 'active' : ''}
                      onClick={() => setFormat(f.value)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="fg-param-row">
                <span className="fg-sub-label">Resolution</span>
                <div className="fg-seg">
                  {[
                    { value: '1024', label: '1× (1024)' },
                    { value: '2048', label: '2× (2048)' },
                  ].map((r) => (
                    <button
                      key={r.value}
                      type="button"
                      className={scale === r.value ? 'active' : ''}
                      onClick={() => setScale(r.value)}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="fg-modal-actions">
                <button type="button" className="fg-modal-sec" onClick={handleCopyImage}>
                  <Copy size={14} /> Copy PNG
                </button>
                <button type="button" className="fg-modal-pri" onClick={handleDownloadImage}>
                  <Download size={14} /> Download
                </button>
              </div>
            </>
          )}

          {tab === 'video' && (
            <>
              <div className="fg-param-row">
                <span className="fg-sub-label">Duration (WebM)</span>
                <div className="fg-seg">
                  {[3, 4, 6, 8].map((s) => (
                    <button key={s} type="button" className={duration === s ? 'active' : ''} onClick={() => setDuration(s)}>
                      {s}s
                    </button>
                  ))}
                </div>
              </div>
              {recording && (
                <div className="fg-progress">
                  <div className="fg-progress-fill" style={{ width: `${progress * 100}%` }} />
                </div>
              )}
              <button type="button" className="fg-modal-pri" disabled={recording} onClick={handleRecordVideo}>
                <Video size={14} />
                {recording ? `Recording… ${Math.round(progress * 100)}%` : `Record ${duration}s WebM`}
              </button>
            </>
          )}

          {tab === 'code' && (
            <div className="fg-modal-actions">
              <button type="button" className="fg-modal-pri" onClick={handleExportSvg}>
                <FileCode size={14} /> SVG Grid
              </button>
              <button type="button" className="fg-modal-sec" onClick={handleCopyJson}>
                <Copy size={14} /> Project JSON
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
