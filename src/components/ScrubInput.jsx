import React, { useRef, useState } from 'react';

/**
 * Figma-style scrubbable numeric input.
 * Drag horizontally on the label to smoothly scrub values, or click the field to type.
 */
export default function ScrubInput({
  label,
  value,
  min = -9999,
  max = 9999,
  step = 1,
  unit = '',
  onChange,
}) {
  const startXRef = useRef(0);
  const startValRef = useRef(0);
  const [scrubbing, setScrubbing] = useState(false);

  const handleLabelPointerDown = (e) => {
    e.preventDefault();
    startXRef.current = e.clientX;
    startValRef.current = Number(value) || 0;
    setScrubbing(true);

    const handleMove = (mv) => {
      const dx = mv.clientX - startXRef.current;
      const mult = mv.shiftKey ? 4 : 1;
      const next = Math.max(min, Math.min(max, startValRef.current + dx * step * mult));
      const decimals = step < 0.01 ? 3 : step < 0.1 ? 2 : step < 1 ? 1 : 0;
      onChange(Number(next.toFixed(decimals)));
    };

    const handleUp = () => {
      setScrubbing(false);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  return (
    <div className={`scrub-input ${scrubbing ? 'scrubbing' : ''}`}>
      <span
        className="scrub-label"
        onPointerDown={handleLabelPointerDown}
        title="Drag left/right to scrub value (hold Shift for 4×)"
      >
        {label}
      </span>
      <input
        type="number"
        className="scrub-field"
        value={Number.isFinite(value) ? value : 0}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          const parsed = Number(e.target.value);
          if (Number.isFinite(parsed)) {
            onChange(Math.max(min, Math.min(max, parsed)));
          }
        }}
      />
      {unit && <span className="scrub-unit">{unit}</span>}
    </div>
  );
}
