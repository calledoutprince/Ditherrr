import React from 'react';

/**
 * Clean geometric placeholder logo mark.
 * Replace this SVG when your final brand logo is ready.
 */
export default function BrandMark({ size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <rect x="2" y="2" width="14" height="14" rx="3.5" stroke="currentColor" strokeWidth="1.6" />
      <rect x="6" y="6" width="6" height="6" rx="1.2" fill="currentColor" />
    </svg>
  );
}
