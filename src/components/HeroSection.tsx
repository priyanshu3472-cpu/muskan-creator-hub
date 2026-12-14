import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { CreatorProfileState } from '../data/creatorConfig';
import { buildInstagramProfileUrl, normalizeInstagramHandle } from '../utils/inquiryBuilder';
import { BlushWaveDivider, FloralBurst, InstagramGlyph } from './DecorativeMotifs';
import { InteractiveChibiMedallion } from './InteractiveChibiMedallion';

interface HeroSectionProps {
  profile: CreatorProfileState;
  onWorkWithMe: () => void;
  onSeeMyWork: () => void;
}

export function HeroSection({
  profile,
  onWorkWithMe,
  onSeeMyWork,
}: HeroSectionProps) {
  const cleanHandle = normalizeInstagramHandle(profile.instagramHandle);
  const igHref = buildInstagramProfileUrl(
    profile.instagramHandle,
    profile.instagramProfileUrl
  );

  return (
    <section id="top" className="relative bg-white overflow-x-clip">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-10 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-stretch">
          {/* Left Column: Editorial Typography & Core Actions (Reference Image 2) */}
          <div className="lg:col-span-6 relative flex flex-col justify-center py-2 sm:py-4 lg:py-8">
            <FloralBurst className="hidden sm:block absolute top-0 right-2 w-24 h-24 opacity-80 pointer-events-none select-none" />

            <p className="font-display italic text-2xl sm:text-[1.75rem] text-[var(--accent)] mb-2.5 sm:mb-3 tracking-normal transition-colors duration-200">
              {profile.greeting}
            </p>

            <h1 className="font-display text-[clamp(2.15rem,4.4vw,3.75rem)] leading-[1.08] font-medium text-[#3A2026] tracking-tight max-w-xl [text-wrap:balance]">
              {profile.headline}
            </h1>

            <p className="mt-5 sm:mt-6 text-[15px] sm:text-base leading-relaxed text-[#6E5158] max-w-lg">
              {profile.bio}
            </p>

            {/* Primary & Secondary CTAs (44px+ phone & web touch targets) */}
            <div className="mt-7 sm:mt-8 flex flex-wrap items-center gap-3.5 sm:gap-4">
              <button
                type="button"
                onClick={onWorkWithMe}
                className="flex-1 sm:flex-none px-6 sm:px-7 py-3.5 min-h-[46px] text-sm font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] active:scale-[0.98] rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                style={{
                  boxShadow: '0 8px 20px -6px var(--accent-glow)',
                }}
              >
                Work With Me
              </button>

              <button
                type="button"
                onClick={onSeeMyWork}
                className="flex-1 sm:flex-none px-6 sm:px-7 py-3.5 min-h-[46px] text-sm font-semibold text-[var(--accent-text)] bg-white border border-[var(--accent-border)] hover:bg-[var(--accent-soft)] hover:border-[var(--accent)] active:scale-[0.98] rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                See My Work
              </button>
            </div>

            {/* Wavy Divider from Reference */}
            <div className="mt-8 sm:mt-9 mb-5 sm:mb-6">
              <BlushWaveDivider />
            </div>

            {/* Connected Instagram Row */}
            <div className="flex flex-wrap items-center gap-3 text-sm text-[#5C4047]">
              <span className="font-medium text-[#3A2026] whitespace-nowrap">
                Check Out My
              </span>
              <span
                aria-hidden="true"
                className="inline-block w-8 sm:w-10 h-px bg-[#C7A6AD]"
              />
              <a
                href={igHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${profile.creatorName}'s Instagram profile @${cleanHandle}`}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[44px] rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:border-[var(--accent)] transition-colors text-sm font-medium whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <InstagramGlyph className="w-4 h-4 shrink-0" />
                <span>@{cleanHandle}</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>
          </div>

          {/* Right Column: Soft Tinted Panel + Crossing Frame + 3D Interactive Chubby Chibi Medallion */}
          <div className="lg:col-span-6 relative bg-[var(--accent-soft)] rounded-2xl flex items-center justify-center p-7 sm:p-12 min-h-[360px] sm:min-h-[440px] lg:min-h-[520px] transition-colors duration-200">
            <FloralBurst className="absolute bottom-4 right-4 w-20 h-20 sm:w-24 sm:h-24 opacity-80 pointer-events-none select-none" />

            {/* Architectural thin crossing frame (signature motif from Reference Image 2) */}
            <div className="relative w-full max-w-[300px] sm:max-w-[360px] aspect-[4/4.6] flex items-center justify-center">
              {/* Top & bottom extended hairlines */}
              <div
                aria-hidden="true"
                className="absolute top-3 -left-3 -right-3 h-[1.5px] bg-[var(--accent-line)] transition-colors duration-200"
              />
              <div
                aria-hidden="true"
                className="absolute bottom-3 -left-3 -right-3 h-[1.5px] bg-[var(--accent-line)] transition-colors duration-200"
              />
              {/* Left & right extended hairlines */}
              <div
                aria-hidden="true"
                className="absolute -top-3 -bottom-3 left-3 w-[1.5px] bg-[var(--accent-line)] transition-colors duration-200"
              />
              <div
                aria-hidden="true"
                className="absolute -top-3 -bottom-3 right-3 w-[1.5px] bg-[var(--accent-line)] transition-colors duration-200"
              />

              {/* 3D Hover- & Touch-Interactive Chubby Chibi Medallion */}
              <InteractiveChibiMedallion
                src={profile.heroStickerSrc}
                alt={`${profile.creatorName} chubby chibi beauty and fashion creator sticker`}
                creatorName={profile.creatorName}
                fallbackHandle={cleanHandle}
                testId="hero-chibi-medallion"
                maxTiltDeg={15}
                className="relative z-10 w-[82%] h-[86%]"
              >
                {/* Clickable floating Instagram medallion button shifting in 3D parallax */}
                <a
                  href={igHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Visit @${cleanHandle} on Instagram`}
                  className="pointer-events-auto absolute z-20 top-4 -left-3 sm:top-6 sm:-left-4 w-11 h-11 rounded-full bg-white shadow-[0_10px_24px_-6px_rgba(58,32,38,0.2)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent)] hover:scale-110 transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                >
                  <InstagramGlyph className="w-5 h-5" />
                </a>
              </InteractiveChibiMedallion>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
