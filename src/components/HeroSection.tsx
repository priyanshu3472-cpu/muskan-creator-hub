import React, { useState } from 'react';
import { ArrowUpRight, Instagram, ShoppingBag, Sparkles } from 'lucide-react';
import type { CreatorHubState } from '../data/muskaanData';
import type { StoreFilter } from '../utils/storeLogic';

interface HeroSectionProps {
  profile: CreatorHubState;
  onShopStore: (filter?: StoreFilter) => void;
  onNavigate: (sectionId: string) => void;
}

export function HeroSection({
  profile,
  onShopStore,
  onNavigate,
}: HeroSectionProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <section
      id="bio-hub"
      className="scroll-mt-20 bg-gradient-to-b from-[#FCE7EB]/70 via-[#FFF5F7] to-white border-b border-[#F3D5DC]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-8 sm:pt-12 sm:pb-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-7 md:gap-10 items-center">
          {/* Left Copy Column */}
          <div className="md:col-span-7 space-y-4">
            <p className="font-display italic text-xl sm:text-2xl text-[#D83A56]">
              Hey, I&apos;m {profile.creatorName}
            </p>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.85rem] font-semibold tracking-tight leading-[1.15] text-[#1F1A1C]">
              {profile.tagline}
            </h1>

            <p className="text-sm sm:text-base text-[#5E4E54] leading-relaxed max-w-xl">
              {profile.bio}
            </p>

            {/* Instagram Handle Badge + Primary Hero CTAs */}
            <div className="pt-1 flex flex-wrap items-center gap-3">
              <a
                href={profile.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                referrerPolicy="no-referrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-full bg-white border border-[#F3D5DC] hover:border-[#D83A56] text-xs font-semibold text-[#1F1A1C] transition-colors whitespace-nowrap"
              >
                <Instagram className="w-3.5 h-3.5 text-[#D83A56]" />
                <span>{profile.handle}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#8E7780]" />
              </a>
            </div>

            <div className="pt-1 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onShopStore('all')}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-[#D83A56] hover:bg-[#BF2D48] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer shadow-[0_10px_22px_-10px_rgba(216,58,86,0.6)]"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Shop Store</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('media-kit')}
                className="inline-flex items-center justify-center px-5 py-3 min-h-[44px] rounded-xl bg-white border border-[#F3D5DC] hover:border-[#D83A56] text-[#1F1A1C] text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                Media Kit / Collab
              </button>
            </div>
          </div>

          {/* Right Stylized Creator Avatar Card */}
          <div className="md:col-span-5 flex justify-center md:justify-end">
            <div className="relative w-60 h-60 sm:w-72 sm:h-72 lg:w-80 lg:h-80 rounded-3xl bg-white border border-[#F3D5DC] p-3.5 shadow-[0_20px_44px_-24px_rgba(216,58,86,0.38)]">
              <div className="w-full h-full rounded-full bg-gradient-to-br from-[#FCE7EB] via-[#FFD8E0] to-[#F7B6C4] p-2 overflow-hidden flex items-center justify-center">
                {!imgError ? (
                  <img
                    src={profile.avatarUrl}
                    alt={`${profile.creatorName} fashion and beauty creator avatar`}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : (
                  <div className="w-full h-full rounded-full bg-[#FFF5F7] flex flex-col items-center justify-center text-center p-4">
                    <Sparkles className="w-8 h-8 text-[#D83A56] mb-2" />
                    <span className="font-display text-xl font-bold text-[#1F1A1C]">
                      {profile.creatorName}
                    </span>
                    <span className="text-xs text-[#66575D] mt-1">{profile.handle}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Quick Bio Hub Link Pills */}
        <div className="mt-8 pt-6 border-t border-[#F3D5DC]/80">
          <p className="text-xs font-semibold text-[#66575D] tracking-wide mb-3">
            Quick Bio Links
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onShopStore('own')}
              className="px-4 py-2.5 min-h-[44px] rounded-full bg-[#FCE7EB] hover:bg-[#F9D5DD] text-[#9E243B] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              Shop My Store
            </button>
            <button
              type="button"
              onClick={() => onShopStore('collab')}
              className="px-4 py-2.5 min-h-[44px] rounded-full bg-white border border-[#F3D5DC] hover:border-[#D83A56] text-[#1F1A1C] text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              Collab Picks
            </button>
            <button
              type="button"
              onClick={() => onNavigate('media-kit')}
              className="px-4 py-2.5 min-h-[44px] rounded-full bg-white border border-[#F3D5DC] hover:border-[#D83A56] text-[#1F1A1C] text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              Media Kit
            </button>
            <button
              type="button"
              onClick={() => onNavigate('work-with-me')}
              className="px-4 py-2.5 min-h-[44px] rounded-full bg-white border border-[#F3D5DC] hover:border-[#D83A56] text-[#1F1A1C] text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              Work With Me
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
