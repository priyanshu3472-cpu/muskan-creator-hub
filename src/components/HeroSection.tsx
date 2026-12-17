import React, { useState } from 'react';
import { ArrowUpRight, Briefcase, Heart, Instagram, Sparkles } from 'lucide-react';
import type { CreatorHubState } from '../data/muskaanData';

interface HeroSectionProps {
  profile: CreatorHubState;
  onNavigate: (sectionId: string) => void;
  onOpenWorkWithMe: () => void;
}

export function HeroSection({
  profile,
  onNavigate,
  onOpenWorkWithMe,
}: HeroSectionProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <section
      id="home"
      className="scroll-mt-16 relative overflow-hidden bg-gradient-to-br from-[#240610] via-[#3B0C1E] to-[#52122A] text-[#FAF4ED] border-b border-[#D4AF37]/30"
    >
      {/* Subtle warm radial glow behind portrait */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 w-[440px] h-[440px] rounded-full bg-[#D4AF37]/12 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 w-[360px] h-[360px] rounded-full bg-[#8A1538]/40 blur-3xl"
      />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-center">
          {/* Left Editorial Column */}
          <div className="md:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm font-medium text-[#E8CA6E]">
              <span>Hey, I&apos;m {profile.creatorName}</span>
              <span aria-hidden="true">·</span>
              <a
                href={profile.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                referrerPolicy="no-referrer"
                className="inline-flex items-center gap-1 hover:text-[#FAF4ED] transition-colors"
              >
                <Instagram className="w-3.5 h-3.5" />
                <span>{profile.handle}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl lg:text-[3.25rem] font-semibold tracking-tight leading-[1.12] text-[#FAF4ED]">
              {profile.tagline}
            </h1>

            <p className="text-sm sm:text-base text-[#EADCD4] leading-relaxed max-w-xl">
              {profile.bio}
            </p>

            {/* Focused Dual CTAs */}
            <div className="pt-2 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onOpenWorkWithMe}
                data-testid="hero-work-with-me-btn"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[46px] rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E8CA6E] hover:from-[#C49E2A] hover:to-[#DFBE5B] text-[#240610] text-sm font-semibold transition-all whitespace-nowrap cursor-pointer shadow-[0_14px_28px_-12px_rgba(212,175,55,0.55)]"
              >
                <Briefcase className="w-4 h-4" />
                <span>Work With Me</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('custom-letter')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[46px] rounded-xl bg-[#4F1228]/80 border border-[#D4AF37]/40 hover:border-[#E8CA6E] hover:bg-[#5E1630] text-[#FAF4ED] text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <Heart className="w-4 h-4 text-[#E8CA6E]" />
                <span>Send Physical Letter</span>
              </button>
            </div>
          </div>

          {/* Right Royal Framed Creator Portrait */}
          <div className="md:col-span-5 flex justify-center md:justify-end">
            <div className="relative w-60 h-60 sm:w-72 sm:h-72 lg:w-80 lg:h-80 rounded-[32px] bg-[#3A0C1D] border border-[#D4AF37]/40 p-3.5 shadow-[0_28px_60px_-24px_rgba(0,0,0,0.65)]">
              <div className="w-full h-full rounded-full bg-gradient-to-br from-[#D4AF37]/45 via-[#6E1635] to-[#240610] p-1.5 overflow-hidden flex items-center justify-center">
                {!imgError ? (
                  <img
                    src={profile.avatarUrl}
                    alt={`${profile.creatorName} fashion and beauty creator avatar`}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : (
                  <div className="w-full h-full rounded-full bg-[#3A0C1D] flex flex-col items-center justify-center text-center p-4">
                    <Sparkles className="w-8 h-8 text-[#E8CA6E] mb-2" />
                    <span className="font-display text-xl font-bold text-[#FAF4ED]">
                      {profile.creatorName}
                    </span>
                    <span className="text-xs text-[#E8CA6E] mt-1">{profile.handle}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
