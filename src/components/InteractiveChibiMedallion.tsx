import React, { useRef, useState } from 'react';
import { computeTilt3D } from '../utils/dashboardWheel';

interface InteractiveChibiMedallionProps {
  src: string;
  alt: string;
  creatorName: string;
  fallbackHandle?: string;
  className?: string;
  maxTiltDeg?: number;
  testId?: string;
  children?: React.ReactNode;
}

export function InteractiveChibiMedallion({
  src,
  alt,
  creatorName,
  fallbackHandle,
  className = '',
  maxTiltDeg = 14,
  testId,
  children,
}: InteractiveChibiMedallionProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [tilt, setTilt] = useState({
    rotateX: 0,
    rotateY: 0,
    shiftX: 0,
    shiftY: 0,
    glareX: 50,
    glareY: 50,
  });

  const prefersReducedMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const updateTiltFromPointer = (clientX: number, clientY: number) => {
    if (prefersReducedMotion()) return;
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const normX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const normY = ((clientY - rect.top) / rect.height) * 2 - 1;
    setTilt(computeTilt3D(normX, normY, maxTiltDeg));
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion()) return;
    setIsActive(true);
    updateTiltFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion()) return;
    if (!isActive) setIsActive(true);
    updateTiltFromPointer(e.clientX, e.clientY);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion()) return;
    setIsActive(true);
    updateTiltFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') {
      window.setTimeout(() => {
        setIsActive(false);
        setTilt({
          rotateX: 0,
          rotateY: 0,
          shiftX: 0,
          shiftY: 0,
          glareX: 50,
          glareY: 50,
        });
      }, 320);
    }
  };

  const handlePointerLeave = () => {
    setIsActive(false);
    setTilt({
      rotateX: 0,
      rotateY: 0,
      shiftX: 0,
      shiftY: 0,
      glareX: 50,
      glareY: 50,
    });
  };

  const shadowX = (-tilt.shiftX * 1.1).toFixed(1);
  const shadowY = (20 - tilt.shiftY * 0.9).toFixed(1);

  return (
    <div
      ref={containerRef}
      data-testid={testId}
      data-tilting={isActive ? 'true' : 'false'}
      data-tilt-x={tilt.rotateX}
      data-tilt-y={tilt.rotateY}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      className={`relative select-none cursor-pointer ${className}`}
      style={{
        perspective: '950px',
      }}
    >
      {/* 3D Tilting Oval Medallion */}
      <div
        className="relative w-full h-full rounded-[999px] overflow-hidden flex items-center justify-center will-change-transform"
        style={{
          backgroundColor: 'var(--accent-medallion, #FF7A8E)',
          transform: isActive
            ? `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg) scale3d(1.035, 1.035, 1.035)`
            : 'rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
          transition: isActive
            ? 'transform 90ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 120ms ease-out, background-color 220ms ease'
            : 'transform 420ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 420ms cubic-bezier(0.16, 1, 0.3, 1), background-color 220ms ease',
          boxShadow: isActive
            ? `${shadowX}px ${shadowY}px 44px -14px var(--accent-glow, rgba(214,69,96,0.48)), inset 0 0 0 2px rgba(255,255,255,0.45)`
            : '0 22px 45px -20px var(--accent-glow, rgba(214,69,96,0.45)), inset 0 0 0 1px rgba(255,255,255,0.22)',
        }}
      >
        {!imgFailed ? (
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center will-change-transform pointer-events-none"
            style={{
              transform: isActive
                ? `translate3d(${tilt.shiftX}px, ${tilt.shiftY}px, 0) scale(1.08)`
                : 'translate3d(0px, 0px, 0) scale(1.03)',
              transition: isActive
                ? 'transform 90ms cubic-bezier(0.16, 1, 0.3, 1)'
                : 'transform 420ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-white text-center px-6">
            <span className="font-display text-3xl font-semibold">
              {creatorName}
            </span>
            {fallbackHandle && (
              <span className="text-xs mt-1 opacity-90">@{fallbackHandle}</span>
            )}
          </div>
        )}

        {/* Dynamic Specular Sheen Following Cursor */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none rounded-[999px] transition-opacity duration-200"
          style={{
            opacity: isActive ? 1 : 0,
            background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.12) 28%, transparent 62%)`,
          }}
        />
      </div>

      {/* Optional Parallax Foreground Children (e.g. floating IG badge) */}
      {children && (
        <div
          className="absolute inset-0 z-20 pointer-events-none"
          style={{
            transform: isActive
              ? `translate3d(${(tilt.shiftX * 1.45).toFixed(1)}px, ${(tilt.shiftY * 1.45).toFixed(1)}px, 0)`
              : 'translate3d(0px, 0px, 0)',
            transition: isActive
              ? 'transform 90ms cubic-bezier(0.16, 1, 0.3, 1)'
              : 'transform 420ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}
