import React from 'react';
import { X, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';

const STEPS = [
  {
    title: 'Welcome to Ditherrr Studio',
    badge: '1 / 7',
    body: 'A Figma-style real-time WebGL shader, depth-map, and motion compositor. Drag, resize, layer, and animate Frames, Images, Videos, and Typography.',
    tip: 'Use the top toolbar (V, F, I, M, T, K, H) or drop any image/video directly onto the canvas.',
    actionLabel: null,
  },
  {
    title: 'Multi-Shader Stack',
    badge: '2 / 7',
    body: 'Open the Shaders tab on the right inspector to stack any combination of 20 GPU shaders—Bricks, Thermal Infrared, ASCII, Liquid Glass, Halftone, Stipple/Riso, Rounded Mosaic, and more.',
    tip: 'Drag the 6-dot handle to reorder passes in real time. Each Look in the left panel applies in one click.',
    actionLabel: null,
  },
  {
    title: 'Shader Regions (Section Masks)',
    badge: '3 / 7',
    body: 'Want multiple shaders on different sections of the same image, frame, or video? Add a purple Shader Region mask (K) and drag it right over the canvas.',
    tip: 'Each region runs its own independent shader stack with Ellipse, Rectangle, or Split feathering.',
    actionLabel: 'Add Region Now',
    actionKey: 'addRegion',
  },
  {
    title: 'Background Removal (Cutout)',
    badge: '4 / 7',
    body: 'Select any Image or Video layer and enable Background Removal in the Design tab. Use Smart Auto, Light BG, Dark BG, or Chroma Key.',
    tip: 'Set "Shader Target Scope" to Subject Only or Background Only to recreate the purple ASCII silhouette look.',
    actionLabel: 'Try ASCII Cutout Scene',
    actionKey: 'loadAscii',
  },
  {
    title: 'Depth Maps & 3D Parallax',
    badge: '5 / 7',
    body: 'Enable Depth Map on any element to auto-estimate foreground depth (or upload your own depth map image). Move your mouse for real-time 3D parallax and bokeh focus.',
    tip: 'Switch preview to Inferno / Viridis, or slice shaders by depth range (Min/Max Depth).',
    actionLabel: 'Try Depth Sculpture',
    actionKey: 'loadDepth',
  },
  {
    title: 'Editorial Text Shaders',
    badge: '6 / 7',
    body: 'Double-click any Text layer on the canvas to edit inline. Choose curated display fonts and styles like Aura Glow, Contour Nodes, Thermal Edge, or Code Ribbon.',
    tip: 'Text layers are full WebGL textures—you can dither, halftone, or apply glass refraction to typography too.',
    actionLabel: 'Add Text Layer',
    actionKey: 'addText',
  },
  {
    title: 'Keyframe Timeline & Export',
    badge: '7 / 7',
    body: 'Click any diamond (◆) next to Position, Rotation, Opacity, Shader Uniforms, or Region masks to animate over time—or apply a 1-click Animation Preset below.',
    tip: 'Hit Export for high-res PNG/JPEG/WebP, Animated WebM video loops, SVG grids, or shareable JSON.',
    actionLabel: null,
  },
];

export default function OnboardingTour({
  open,
  step,
  onStepChange,
  onClose,
  onAction,
}) {
  if (!open) return null;
  const idx = Math.max(0, Math.min(STEPS.length - 1, step));
  const current = STEPS[idx];

  return (
    <div className="fg-onboarding-card" role="dialog" aria-label="Studio Walkthrough">
      <div className="fg-onb-top">
        <span className="fg-onb-badge">
          <Sparkles size={11} />
          {current.badge}
        </span>
        <button type="button" className="fg-onb-close" aria-label="Dismiss guide" onClick={onClose}>
          <X size={14} />
        </button>
      </div>

      <h3 className="fg-onb-title">{current.title}</h3>
      <p className="fg-onb-body">{current.body}</p>
      <div className="fg-onb-tip">{current.tip}</div>

      <div className="fg-onb-footer">
        <div className="fg-onb-dots">
          {STEPS.map((s, i) => (
            <button
              key={s.title}
              type="button"
              className={`fg-onb-dot ${i === idx ? 'active' : ''}`}
              aria-label={`Go to step ${i + 1}`}
              onClick={() => onStepChange(i)}
            />
          ))}
        </div>

        <div className="fg-onb-actions">
          {current.actionLabel && (
            <button
              type="button"
              className="fg-onb-try"
              onClick={() => onAction(current.actionKey)}
            >
              {current.actionLabel}
            </button>
          )}
          <button
            type="button"
            className="fg-onb-nav"
            disabled={idx === 0}
            aria-label="Previous step"
            onClick={() => onStepChange(idx - 1)}
          >
            <ChevronLeft size={14} />
          </button>
          {idx < STEPS.length - 1 ? (
            <button
              type="button"
              className="fg-onb-next"
              onClick={() => onStepChange(idx + 1)}
            >
              Next
              <ChevronRight size={14} />
            </button>
          ) : (
            <button type="button" className="fg-onb-next" onClick={onClose}>
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
