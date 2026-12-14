import React, { useMemo, useRef, useState } from 'react';
import type { InstagramDashboardStats } from '../data/creatorConfig';
import {
  buildDashboardWheelSegments,
  computeTilt3D,
  findHoveredSegmentIndex,
} from '../utils/dashboardWheel';

interface InstagramDashboardWheelProps {
  stats: InstagramDashboardStats;
}

export function InstagramDashboardWheel({ stats }: InstagramDashboardWheelProps) {
  const wheelBoxRef = useRef<HTMLDivElement>(null);
  const segments = useMemo(() => buildDashboardWheelSegments(stats), [stats]);

  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isHoveringWheel, setIsHoveringWheel] = useState<boolean>(false);
  const [tilt, setTilt] = useState({
    rotateX: 0,
    rotateY: 0,
    shiftX: 0,
    shiftY: 0,
    glareX: 50,
    glareY: 50,
  });

  const safeIndex = activeIndex < segments.length ? activeIndex : 0;
  const activeSeg = segments[safeIndex] || segments[0];

  const prefersReducedMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = wheelBoxRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const radius = rect.width / 2;

    if (!prefersReducedMotion()) {
      const normX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const normY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      setTilt(computeTilt3D(normX, normY, 13));
    }

    setIsHoveringWheel(true);

    const hoveredIdx = findHoveredSegmentIndex(
      e.clientX,
      e.clientY,
      cx,
      cy,
      radius,
      segments
    );
    if (hoveredIdx !== null) {
      setActiveIndex(hoveredIdx);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    handlePointerMove(e);
  };

  const handlePointerLeave = () => {
    setIsHoveringWheel(false);
    setTilt({
      rotateX: 0,
      rotateY: 0,
      shiftX: 0,
      shiftY: 0,
      glareX: 50,
      glareY: 50,
    });
  };

  const hasPlus = activeSeg.value.endsWith('+');
  const displayNumber = hasPlus
    ? activeSeg.value.slice(0, -1)
    : activeSeg.value;

  const shadowX = (-tilt.shiftX * 1.1).toFixed(1);
  const shadowY = (20 - tilt.shiftY * 0.85).toFixed(1);

  return (
    <div
      data-testid="instagram-dashboard-wheel"
      data-active-metric={activeSeg.id}
      data-active-value={activeSeg.value}
      data-tilting={isHoveringWheel ? 'true' : 'false'}
      className="space-y-4"
    >
      {/* 3D Interactive Tactile Instagram Stats Wheel */}
      <div className="flex justify-center">
        <div
          ref={wheelBoxRef}
          onPointerEnter={handlePointerMove}
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerDown}
          onPointerLeave={handlePointerLeave}
          className="relative w-[248px] h-[248px] sm:w-[272px] sm:h-[272px] select-none touch-manipulation cursor-pointer"
          style={{ perspective: '950px' }}
        >
          {/* 3D Tilting Tactile Wheel Disc */}
          <div
            className="relative w-full h-full rounded-full p-2.5 will-change-transform"
            style={{
              background:
                'linear-gradient(145deg, #ffffff 0%, #fff2f5 55%, #f9e3e8 100%)',
              transform: isHoveringWheel
                ? `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg) scale3d(1.03, 1.03, 1.03)`
                : 'rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
              transition: isHoveringWheel
                ? 'transform 90ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 140ms ease-out'
                : 'transform 420ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 420ms cubic-bezier(0.16, 1, 0.3, 1)',
              boxShadow: isHoveringWheel
                ? `${shadowX}px ${shadowY}px 40px -14px ${activeSeg.glowRgba}, inset 0 2px 3px rgba(255,255,255,0.95), 0 0 0 1px rgba(242, 197, 206, 0.9)`
                : '0 22px 42px -20px rgba(214, 69, 96, 0.3), inset 0 2px 3px rgba(255,255,255,0.95), 0 0 0 1px rgba(242, 197, 206, 0.85)',
            }}
          >
            {/* Segmented Rich-Color Radial Ring */}
            <svg
              viewBox="0 0 300 300"
              className="w-full h-full overflow-visible"
              role="img"
              aria-label={`Instagram Dashboard Wheel showing ${activeSeg.label}: ${activeSeg.value}`}
            >
              <defs>
                {segments.map((seg) => (
                  <linearGradient
                    key={seg.id}
                    id={`ig-wheel-grad-${seg.id}`}
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor={seg.colorStart} />
                    <stop offset="100%" stopColor={seg.colorEnd} />
                  </linearGradient>
                ))}
              </defs>

              {/* Soft recessed track ring */}
              <circle
                cx="150"
                cy="150"
                r="98"
                fill="none"
                stroke="#F7E4E9"
                strokeWidth="50"
              />

              {segments.map((seg, idx) => {
                const isSelected = idx === safeIndex;
                return (
                  <g
                    key={seg.id}
                    data-testid={`wheel-slice-${seg.id}`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => setActiveIndex(idx)}
                    style={{
                      transform: isSelected
                        ? `translate3d(${seg.popX}px, ${seg.popY}px, 0)`
                        : 'translate3d(0px, 0px, 0)',
                      opacity: isSelected ? 1 : 0.72,
                      transition:
                        'transform 220ms cubic-bezier(0.16, 1, 0.3, 1), opacity 180ms ease',
                      filter: isSelected
                        ? `drop-shadow(0 8px 14px ${seg.glowRgba})`
                        : 'none',
                    }}
                  >
                    <path
                      d={seg.path}
                      fill={`url(#ig-wheel-grad-${seg.id})`}
                      stroke="#FFFFFF"
                      strokeWidth={isSelected ? '2.5' : '1.5'}
                      strokeLinejoin="round"
                    />
                  </g>
                );
              })}
            </svg>

            {/* Tactile Satin Center Readout Hub */}
            <div
              className="absolute inset-[25.5%] rounded-full flex flex-col items-center justify-center text-center px-3 pointer-events-none"
              style={{
                background:
                  'linear-gradient(155deg, #ffffff 0%, #fff8f9 100%)',
                boxShadow:
                  '0 10px 24px -8px rgba(58, 32, 38, 0.22), inset 0 1px 2px rgba(255,255,255,1)',
                transform: isHoveringWheel
                  ? `translate3d(${(tilt.shiftX * 0.45).toFixed(1)}px, ${(tilt.shiftY * 0.45).toFixed(1)}px, 0)`
                  : 'translate3d(0px, 0px, 0)',
                transition: isHoveringWheel
                  ? 'transform 90ms ease-out'
                  : 'transform 380ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              <span
                className="w-2.5 h-2.5 rounded-full mb-1.5 transition-colors duration-200"
                style={{ backgroundColor: activeSeg.colorStart }}
              />
              <div
                data-testid="wheel-center-value"
                className="font-display text-3xl sm:text-[2rem] leading-none font-semibold text-[#3A2026] tabular-nums tracking-tight"
              >
                <span>{displayNumber}</span>
                {hasPlus && (
                  <span style={{ color: activeSeg.colorStart }} className="ml-0.5">
                    +
                  </span>
                )}
              </div>
              <p
                data-testid="wheel-center-label"
                className="mt-1.5 text-[11px] font-semibold text-[#5E4148] leading-tight"
              >
                {activeSeg.shortLabel}
              </p>
              <p
                data-testid="wheel-center-subtitle"
                className={
                  activeSeg.id === 'views'
                    ? 'mt-0.5 text-[8px] font-normal text-[#BDA4AC] opacity-80 leading-tight'
                    : 'mt-0.5 text-[9.5px] text-[#8A6770] leading-tight line-clamp-1'
                }
              >
                {activeSeg.subtitle}
              </p>
            </div>

            {/* Dynamic Specular Gloss Following Mouse Cursor */}
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-full pointer-events-none transition-opacity duration-200"
              style={{
                opacity: isHoveringWheel ? 1 : 0,
                background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255,255,255,0.38) 0%, rgba(255,255,255,0.08) 32%, transparent 62%)`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Interactive Metric Selector List (Hover on Web / Tap on Phone) */}
      <div
        className="grid grid-cols-3 gap-2"
        role="tablist"
        aria-label="Instagram dashboard metrics"
      >
        {segments.slice(0, 3).map((seg, idx) => {
          const isSelected = idx === safeIndex;
          return (
            <button
              key={seg.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onMouseEnter={() => setActiveIndex(idx)}
              onFocus={() => setActiveIndex(idx)}
              onClick={() => setActiveIndex(idx)}
              className={`px-2.5 py-2.5 min-h-[58px] rounded-xl border text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64560] ${
                isSelected
                  ? 'bg-white border-[#E49AA9] shadow-[0_8px_18px_-10px_rgba(214,69,96,0.35)] -translate-y-0.5'
                  : 'bg-white/70 border-[#F3DCE1] hover:bg-white hover:border-[#EABAC5]'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: seg.colorStart }}
                />
                <span className="font-mono text-sm font-semibold text-[#3A2026] tabular-nums truncate">
                  {seg.value}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#6E5158] leading-tight truncate">
                {seg.shortLabel}
              </p>
            </button>
          );
        })}
      </div>

      {segments[3] && (
        <button
          type="button"
          onMouseEnter={() => setActiveIndex(3)}
          onClick={() => setActiveIndex(3)}
          className={`w-full px-3 py-2 rounded-xl border flex items-center justify-between text-xs transition-all cursor-pointer ${
            safeIndex === 3
              ? 'bg-white border-[#D69B66] shadow-xs'
              : 'bg-white/70 border-[#F3DCE1] hover:bg-white'
          }`}
        >
          <span className="inline-flex items-center gap-2 font-medium text-[#6E5158]">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: segments[3].colorStart }}
            />
            {segments[3].label}
          </span>
          <span className="font-mono font-semibold text-[#3A2026] tabular-nums">
            {segments[3].value}
          </span>
        </button>
      )}
    </div>
  );
}
