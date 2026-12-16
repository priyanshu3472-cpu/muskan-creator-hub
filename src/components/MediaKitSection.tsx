import React, { useMemo, useState } from 'react';
import {
  AUDIENCE_BREAKDOWN,
  type AudienceMetric,
} from '../data/muskaanData';
import { buildWheelSegments } from '../utils/storeLogic';

interface MediaKitSectionProps {
  metrics: readonly AudienceMetric[];
}

export function MediaKitSection({ metrics }: MediaKitSectionProps) {
  const [activeMetricId, setActiveMetricId] =
    useState<AudienceMetric['id']>('views');

  const segments = useMemo(() => buildWheelSegments(metrics), [metrics]);
  const activeMetric =
    metrics.find((m) => m.id === activeMetricId) || metrics[0];

  return (
    <section
      id="media-kit"
      className="scroll-mt-20 py-12 sm:py-16 bg-[#FFF5F7] border-b border-[#F3D5DC]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left: Metrics Grid & Demographics */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1A1C]">
                Audience &amp; Media Kit
              </h2>
              <p className="mt-1.5 text-sm text-[#66575D] max-w-xl">
                Verified creator insights and high-intent beauty &amp; lifestyle
                community metrics across India.
              </p>
            </div>

            {/* 4 Key Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              {metrics.map((metric) => {
                const isSelected = metric.id === activeMetric.id;
                return (
                  <button
                    key={metric.id}
                    type="button"
                    onMouseEnter={() => setActiveMetricId(metric.id)}
                    onClick={() => setActiveMetricId(metric.id)}
                    data-testid={`metric-card-${metric.id}`}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-white border-[#D83A56] shadow-[0_10px_24px_-16px_rgba(216,58,86,0.45)]'
                        : 'bg-white/85 border-[#F3D5DC] hover:bg-white'
                    }`}
                  >
                    <p className="font-mono text-2xl font-semibold text-[#1F1A1C] tabular-nums">
                      {metric.value}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-[#D83A56]">
                      {metric.label}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#66575D]">
                      {metric.caption}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Clean Unboxed Audience Breakdown & Content Pillars */}
            <div className="pt-2 space-y-3 border-t border-[#F3D5DC]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-[#1F1A1C]">
                <span className="font-semibold text-[#66575D]">
                  Audience Breakdown:
                </span>
                {AUDIENCE_BREAKDOWN.demographics.map((item, idx) => (
                  <React.Fragment key={item}>
                    {idx > 0 && (
                      <span aria-hidden="true" className="text-[#C7A6B0]">
                        ·
                      </span>
                    )}
                    <span className="font-medium">{item}</span>
                  </React.Fragment>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-[#1F1A1C]">
                <span className="font-semibold text-[#66575D]">
                  Content Pillars:
                </span>
                {AUDIENCE_BREAKDOWN.contentPillars.map((pillar, idx) => (
                  <React.Fragment key={pillar}>
                    {idx > 0 && (
                      <span aria-hidden="true" className="text-[#C7A6B0]">
                        ·
                      </span>
                    )}
                    <span className="font-medium">{pillar}</span>
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Interactive Media Kit Wheel Card */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-full max-w-sm bg-white rounded-3xl border border-[#F3D5DC] p-6 shadow-[0_20px_44px_-28px_rgba(216,58,86,0.32)] flex flex-col items-center">
              <div className="relative w-56 h-56 sm:w-60 sm:h-60">
                <svg
                  viewBox="0 0 220 220"
                  className="w-full h-full overflow-visible"
                  role="img"
                  aria-label={`Audience Media Kit chart highlighting ${activeMetric.label}: ${activeMetric.value}`}
                >
                  {segments.map((seg) => {
                    const selected = seg.metric.id === activeMetric.id;
                    return (
                      <path
                        key={seg.metric.id}
                        d={seg.path}
                        fill={seg.metric.color}
                        opacity={selected ? 1 : 0.72}
                        stroke="#FFFFFF"
                        strokeWidth={selected ? 2.5 : 1.5}
                        onMouseEnter={() => setActiveMetricId(seg.metric.id)}
                        onClick={() => setActiveMetricId(seg.metric.id)}
                        className="cursor-pointer transition-opacity duration-150"
                      />
                    );
                  })}
                </svg>

                {/* Center Metric Hub */}
                <div className="absolute inset-[27%] rounded-full bg-[#FFF5F7] border border-[#F3D5DC] flex flex-col items-center justify-center text-center px-2 pointer-events-none">
                  <span
                    data-testid="mediakit-wheel-value"
                    className="font-mono text-2xl sm:text-3xl font-semibold text-[#1F1A1C] tabular-nums leading-none"
                  >
                    {activeMetric.value}
                  </span>
                  <span className="mt-1.5 text-xs font-semibold text-[#D83A56]">
                    {activeMetric.label}
                  </span>
                </div>
              </div>

              <p className="mt-4 text-xs text-[#66575D] text-center">
                Tap or hover segments to inspect Muskaan&apos;s reach breakdown
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
