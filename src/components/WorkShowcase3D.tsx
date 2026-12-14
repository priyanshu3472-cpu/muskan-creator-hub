import React, { useRef, useState } from 'react';
import { ArrowUpRight, Film, Plus, Play, X } from 'lucide-react';
import type { CampaignType, RealCollaboration } from '../data/creatorConfig';
import { InstagramGlyph } from './DecorativeMotifs';

interface WorkShowcase3DProps {
  collaborations: RealCollaboration[];
  instagramHandle: string;
  onAddCollaboration: () => void;
  onBookFormat: (campaignType: CampaignType) => void;
}

interface Floating3DCardProps {
  index: number;
  children: React.ReactNode;
  accentTint: string;
}

/**
 * Interactive 3D floating card using CSS perspective, pointer-tracked tilt,
 * and multi-depth translateZ layers (compositor-only transforms).
 */
function Floating3DCard({ index, children, accentTint }: Floating3DCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const floatClass =
    index % 3 === 0
      ? 'animate-float-1'
      : index % 3 === 1
      ? 'animate-float-2'
      : 'animate-float-3';

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 14;
    const rx = (0.5 - py) * 14;
    setTilt({
      rx,
      ry,
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
      active: true,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  return (
    <div
      className={`${floatClass} [perspective:1200px]`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div
        ref={cardRef}
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(0)`,
          transformStyle: 'preserve-3d',
          transition: tilt.active
            ? 'transform 90ms ease-out'
            : 'transform 450ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className="relative h-full rounded-2xl bg-white border border-[#F3D4DC] shadow-[0_24px_48px_-24px_rgba(92,38,52,0.22)] hover:shadow-[0_34px_60px_-22px_rgba(214,69,96,0.28)] p-6 flex flex-col justify-between overflow-hidden"
      >
        {/* Subtle depth backdrop layer */}
        <div
          aria-hidden="true"
          style={{
            background: tilt.active
              ? `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255, 224, 232, 0.55), transparent 65%)`
              : `linear-gradient(145deg, ${accentTint} 0%, rgba(255,255,255,0) 60%)`,
          }}
          className="pointer-events-none absolute inset-0 transition-opacity duration-200"
        />

        {/* Subtle 3D geometric corner hairline matching hero motif */}
        <div
          aria-hidden="true"
          style={{ transform: 'translateZ(12px)' }}
          className="pointer-events-none absolute top-4 right-4 w-8 h-8 border-t border-r border-[#F2B5C2]"
        />

        <div
          style={{ transform: 'translateZ(26px)', transformStyle: 'preserve-3d' }}
          className="relative z-10 flex-1 flex flex-col justify-between"
        >
          {children}
        </div>
      </div>
    </div>
  );
}

export function WorkShowcase3D({
  collaborations,
  instagramHandle,
  onAddCollaboration,
  onBookFormat,
}: WorkShowcase3DProps) {
  const [activeFilter, setActiveFilter] = useState<'All' | CampaignType>('All');
  const [selectedCollab, setSelectedCollab] = useState<RealCollaboration | null>(
    null
  );

  const filteredCollabs =
    activeFilter === 'All'
      ? collaborations
      : collaborations.filter((item) => item.campaignType === activeFilter);

  const hasRealWork = collaborations.length > 0;

  return (
    <section id="my-work" className="bg-white py-14 sm:py-16 lg:py-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-8">
        {/* Section Heading & Controls */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-xl">
            <p className="text-xs font-semibold text-[var(--accent-text)] tracking-wide mb-2 transition-colors duration-200">
              See My Work · Real Collaborations Only
            </p>
            <h2 className="font-display text-3xl sm:text-[2.6rem] leading-[1.12] font-medium text-[#3A2026] tracking-tight [text-wrap:balance]">
              Verified Brand Collaborations
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#6E5158]">
              {hasRealWork
                ? 'Every 3D card below links directly to a real Instagram Reel—no mockups or inflated reach.'
                : 'Only real brand collaborations are displayed here. Link an Instagram Reel to showcase it in 3D.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onAddCollaboration}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-[var(--accent-text)] bg-[var(--accent-soft)] hover:opacity-90 border border-[var(--accent-border)] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              <Plus className="w-4 h-4" />
              <span>Add Real Collaboration</span>
            </button>
          </div>
        </div>

        {/* Category Filter Tabs when Real Collaborations Exist */}
        {hasRealWork && (
          <div
            role="tablist"
            aria-label="Filter real collaborations by campaign type"
            className="flex flex-wrap items-center gap-1.5 p-1 bg-[#FFF5F7] border border-[#F5DCE2] rounded-xl w-fit mb-10"
          >
            {(
              [
                'All',
                'Collaboration Reel',
                'Product Review Reel',
                'Promotional',
              ] as const
            ).map((tab) => {
              const active = activeFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveFilter(tab)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#3A2026] shadow-xs'
                      : 'text-[#76545C] hover:text-[#3A2026]'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        )}

        {/* 3D Floating Cards Grid (Only Real Collaborations) */}
        {hasRealWork ? (
          filteredCollabs.length > 0 ? (
            <div
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
              data-testid="real-collaborations-grid"
            >
              {filteredCollabs.map((collab, idx) => (
                <Floating3DCard
                  key={collab.id}
                  index={idx}
                  accentTint={
                    idx % 2 === 0
                      ? 'rgba(255, 238, 242, 0.72)'
                      : 'rgba(255, 244, 239, 0.72)'
                  }
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#8C646E] mb-4">
                      <span className="font-medium text-[#B8344E]">
                        {collab.campaignType}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {collab.dateLabel || 'Verified Reel'}
                      </span>
                    </div>

                    <h3 className="font-display text-2xl font-medium text-[#3A2026] leading-snug">
                      {collab.brandName}
                    </h3>

                    {collab.highlightNote && (
                      <p className="mt-3 text-sm leading-relaxed text-[#6E5158]">
                        {collab.highlightNote}
                      </p>
                    )}

                    {/* Floating 3D Reel Metric Panel */}
                    <div
                      style={{ transform: 'translateZ(18px)' }}
                      className="mt-6 p-4 rounded-xl bg-[#FFF7F8] border border-[#F6DCE2] flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-xs text-[#86636C]">Instagram Reel Reach</p>
                        <p className="font-mono text-lg font-semibold text-[#3A2026] tabular-nums mt-0.5">
                          {collab.viewsLabel || 'Live on Instagram'}
                        </p>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-[#D64560] text-white flex items-center justify-center shrink-0">
                        <Play className="w-4 h-4 ml-0.5" />
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-[#F6E2E7] flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedCollab(collab)}
                      className="text-xs font-semibold text-[#6E5158] hover:text-[#3A2026] transition-colors cursor-pointer"
                    >
                      View Brief
                    </button>
                    <a
                      href={collab.reelUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C83D58] hover:text-[#96233A] transition-colors whitespace-nowrap shrink-0"
                    >
                      <InstagramGlyph className="w-3.5 h-3.5" />
                      <span>Watch Reel</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </Floating3DCard>
              ))}
            </div>
          ) : (
            <div className="p-10 rounded-2xl bg-[#FFF8F9] border border-[#F5DCE2] text-center">
              <p className="font-display text-xl text-[#3A2026]">
                No real collaborations under &ldquo;{activeFilter}&rdquo; yet
              </p>
              <p className="mt-2 text-sm text-[#6E5158]">
                Switch back to All or add a verified Instagram Reel in this category.
              </p>
            </div>
          )
        ) : (
          <div
            data-testid="empty-collaborations-state"
            className="p-6 sm:p-10 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-6 transition-colors duration-200"
          >
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-white border border-[var(--accent-border)] text-[var(--accent)] flex items-center justify-center shrink-0">
                <Film className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-xl font-medium text-[#3A2026]">
                  No real collaborations linked yet
                </h3>
                <p className="mt-1 text-sm text-[#6E5158] max-w-md">
                  Connect @{instagramHandle} or paste a real Instagram Reel link to showcase verified brand work in 3D here.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onAddCollaboration}
              className="w-full sm:w-auto px-5 py-3 min-h-[44px] text-sm font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Link Real Reel
            </button>
          </div>
        )}
      </div>

      {/* Clean Lightbox / Reel Detail Modal */}
      {selectedCollab && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2A1419]/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="collab-detail-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedCollab(null);
          }}
        >
          <div className="w-full max-w-lg bg-white rounded-2xl border border-[#F3D4DC] shadow-2xl p-6 sm:p-7 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#C83D58]">
                  {selectedCollab.campaignType}
                  {selectedCollab.dateLabel ? ` · ${selectedCollab.dateLabel}` : ''}
                </p>
                <h3
                  id="collab-detail-title"
                  className="font-display text-2xl font-medium text-[#3A2026] mt-1"
                >
                  {selectedCollab.brandName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCollab(null)}
                aria-label="Close collaboration details"
                className="w-9 h-9 rounded-lg border border-[#F2D5DC] flex items-center justify-center text-[#6E5158] hover:text-[#3A2026] hover:bg-[#FFF5F7] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedCollab.highlightNote && (
              <p className="text-sm leading-relaxed text-[#5F4149]">
                {selectedCollab.highlightNote}
              </p>
            )}

            <div className="p-4 rounded-xl bg-[#FFF6F8] border border-[#F5DAE0] flex items-center justify-between">
              <span className="text-xs font-medium text-[#7C5A63]">
                Verified Reel Views
              </span>
              <span className="font-mono text-base font-semibold text-[#3A2026] tabular-nums">
                {selectedCollab.viewsLabel || 'View on Instagram'}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  const type = selectedCollab.campaignType;
                  setSelectedCollab(null);
                  onBookFormat(type);
                }}
                className="text-sm font-semibold text-[#C83D58] hover:text-[#96233A] cursor-pointer"
              >
                Book Similar Campaign
              </button>
              <a
                href={selectedCollab.reelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#D64560] hover:bg-[#BE3650] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <InstagramGlyph className="w-4 h-4" />
                <span>Watch on Instagram</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
