import React from 'react';

export function FloralBurst({ className = 'w-24 h-24' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {Array.from({ length: 12 }).map((_, idx) => {
        const angle = idx * 30;
        return (
          <ellipse
            key={angle}
            cx="60"
            cy="24"
            rx="6.5"
            ry="20"
            fill="var(--accent-blush, #FDE2E7)"
            transform={`rotate(${angle} 60 60)`}
          />
        );
      })}
      <circle cx="60" cy="60" r="10" fill="var(--accent-soft, #FFF7F8)" />
    </svg>
  );
}

export function BlushWaveDivider({ className = 'w-full max-w-[340px]' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 20"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M2 10C18 2 34 2 50 10C66 18 82 18 98 10C114 2 130 2 146 10C162 18 178 18 194 10C210 2 226 2 242 10C258 18 274 18 290 10C306 2 322 2 338 10C346 14 352 15 358 12"
        stroke="var(--accent-border, #FADAE0)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function InstagramGlyph({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}
