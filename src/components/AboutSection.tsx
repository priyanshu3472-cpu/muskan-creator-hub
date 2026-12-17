import React from 'react';
import { ArrowUpRight, Instagram } from 'lucide-react';
import {
  AUDIENCE_BREAKDOWN,
  type AudienceMetric,
} from '../data/muskaanData';

interface AboutSectionProps {
  creatorName: string;
  handle: string;
  instagramUrl: string;
  metrics: readonly AudienceMetric[];
}

export function AboutSection({
  creatorName,
  handle,
  instagramUrl,
  metrics,
}: AboutSectionProps) {
  return (
    <section
      id="about"
      className="scroll-mt-16 py-14 sm:py-20 bg-gradient-to-br from-[#240610] via-[#3A0C1D] to-[#240610] text-[#FAF4ED] border-t border-[#D4AF37]/25"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Editorial Story */}
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold tracking-wider text-[#E8CA6E]">
              About {creatorName}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#FAF4ED] tracking-tight">
              Fashion, Skincare &amp; Keepsakes Crafted With Heart
            </h2>
            <p className="text-sm sm:text-base text-[#EADCD4] leading-relaxed">
              Known online as <span className="text-[#E8CA6E] font-medium">{handle}</span>,
              Muskaan blends high-retention beauty &amp; ethnic styling storytelling with
              a deeply personal handwritten stationery service. Whether partnering with
              emerging Indian skincare labels or packing and posting a Physical Letter to
              your loved ones across India, every detail is crafted with warmth.
            </p>

            {/* Unboxed Metadata Pills Replacement */}
            <div className="pt-2 space-y-2 border-t border-[#D4AF37]/25 text-xs sm:text-sm text-[#EADCD4]">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="font-semibold text-[#E8CA6E]">Community:</span>
                {AUDIENCE_BREAKDOWN.demographics.map((item, idx) => (
                  <React.Fragment key={item}>
                    {idx > 0 && <span aria-hidden="true">·</span>}
                    <span>{item}</span>
                  </React.Fragment>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="font-semibold text-[#E8CA6E]">Content Pillars:</span>
                {AUDIENCE_BREAKDOWN.contentPillars.map((item, idx) => (
                  <React.Fragment key={item}>
                    {idx > 0 && <span aria-hidden="true">·</span>}
                    <span>{item}</span>
                  </React.Fragment>
                ))}
              </div>
            </div>

            <div className="pt-1">
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                referrerPolicy="no-referrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#4F1228] border border-[#D4AF37]/40 hover:border-[#E8CA6E] text-sm font-semibold text-[#FAF4ED] transition-colors"
              >
                <Instagram className="w-4 h-4 text-[#E8CA6E]" />
                <span>Follow {handle}</span>
                <ArrowUpRight className="w-4 h-4 text-[#E8CA6E]" />
              </a>
            </div>
          </div>

          {/* Right Highlight Metrics Grid */}
          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            {metrics.map((metric) => (
              <div
                key={metric.id}
                className="p-5 sm:p-6 rounded-2xl bg-[#3A0C1D]/85 border border-[#D4AF37]/30 space-y-1.5"
              >
                <p className="font-mono text-2xl sm:text-3xl font-bold text-[#E8CA6E] tabular-nums">
                  {metric.value}
                </p>
                <p className="text-sm font-semibold text-[#FAF4ED]">{metric.label}</p>
                <p className="text-xs text-[#D5C3BC]">{metric.caption}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
