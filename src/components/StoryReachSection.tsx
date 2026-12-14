import React, { useRef } from 'react';
import { Check, Loader2, RefreshCw, SlidersHorizontal, Upload } from 'lucide-react';
import type { CreatorProfileState } from '../data/creatorConfig';
import {
  buildInstagramProfileUrl,
  hasSyncedDashboardStats,
  normalizeInstagramHandle,
} from '../utils/inquiryBuilder';
import { FloralBurst } from './DecorativeMotifs';
import { InteractiveChibiMedallion } from './InteractiveChibiMedallion';
import { InstagramDashboardWheel } from './InstagramDashboardWheel';

interface StoryReachSectionProps {
  profile: CreatorProfileState;
  instagramConnected: boolean;
  instagramSyncing: boolean;
  screenshotParsing: boolean;
  screenshotSuccess: string | null;
  screenshotError: string | null;
  onWorkWithMe: () => void;
  onRefreshInstagram: () => void;
  onUploadScreenshot: (file: File) => void;
  onOpenSyncStats: () => void;
}

export function StoryReachSection({
  profile,
  instagramConnected,
  instagramSyncing,
  screenshotParsing,
  screenshotSuccess,
  screenshotError,
  onWorkWithMe,
  onRefreshInstagram,
  onUploadScreenshot,
  onOpenSyncStats,
}: StoryReachSectionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isSynced = hasSyncedDashboardStats(profile.stats);
  const cleanHandle = normalizeInstagramHandle(profile.instagramHandle);
  const igHref = buildInstagramProfileUrl(
    profile.instagramHandle,
    profile.instagramProfileUrl
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadScreenshot(file);
    }
    e.target.value = '';
  };

  return (
    <section
      id="story-reach"
      className="relative bg-[#FFF5F7] border-y border-[#F6DFE4] overflow-x-clip"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-14 sm:py-16 lg:py-24 relative">
        <FloralBurst className="hidden md:block absolute top-10 left-[29%] w-24 h-24 opacity-80 pointer-events-none select-none" />
        <FloralBurst className="hidden md:block absolute bottom-8 right-12 w-24 h-24 opacity-80 pointer-events-none select-none" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 sm:gap-12 lg:gap-8 items-center">
          {/* Left Column: Creator Story (Reference Image 1) */}
          <div className="lg:col-span-4 space-y-5">
            <h2 className="font-display text-3xl sm:text-[2.35rem] leading-[1.14] font-medium text-[#3A2026] tracking-tight [text-wrap:balance]">
              {profile.storyTitle}
            </h2>

            <p className="text-[15px] leading-relaxed text-[#6E5158]">
              {profile.storyBody}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onWorkWithMe}
                className="px-6 py-3 min-h-[44px] text-sm font-semibold text-white bg-[#D64560] hover:bg-[#BE3650] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64560]"
              >
                Work With Me
              </button>
              <a
                href={igHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-[#B8344E] hover:text-[#8E2238] underline underline-offset-4 whitespace-nowrap shrink-0 py-2"
              >
                @{cleanHandle}
              </a>
            </div>
          </div>

          {/* Center Column: Interactive 3D Coral Oval Medallion with Muskan's Story Chibi Sticker */}
          <div className="lg:col-span-4 flex justify-center">
            <InteractiveChibiMedallion
              src={profile.storyStickerSrc}
              alt={`${profile.creatorName} chubby chibi sticker holding smartphone and skincare serum`}
              creatorName={profile.creatorName}
              fallbackHandle={cleanHandle}
              testId="story-chibi-medallion"
              maxTiltDeg={15}
              className="w-60 sm:w-72 aspect-[3/3.6]"
            />
          </div>

          {/* Right Column: Interactive 3D Instagram Dashboard Wheel */}
          <div
            className="lg:col-span-4 lg:pl-4"
            data-testid="instagram-dashboard-stats"
          >
            <div className="flex items-baseline justify-between gap-3 mb-4">
              <div>
                <p className="text-xs font-semibold text-[#B8344E] tracking-wide">
                  Instagram Dashboard Insights
                </p>
                <p className="text-[11px] text-[#7E5D65] mt-0.5">
                  Hover slices or tap metrics to explore
                </p>
              </div>
              {profile.stats.lastSyncedDate && (
                <span className="text-[11px] text-[#8A6870] font-mono tabular-nums whitespace-nowrap shrink-0">
                  {profile.stats.lastSyncedDate}
                </span>
              )}
            </div>

            <InstagramDashboardWheel stats={profile.stats} />

            <div className="mt-5 pt-4 border-t border-[#F3D8DE] space-y-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                aria-label="Upload Instagram Profile or Dashboard screenshot"
                className="sr-only"
              />

              <div className="flex flex-wrap items-center gap-2">
                {instagramConnected ? (
                  <button
                    type="button"
                    onClick={onRefreshInstagram}
                    disabled={instagramSyncing}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] text-xs font-semibold text-white bg-[#D64560] hover:bg-[#BE3650] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64560]"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${instagramSyncing ? 'animate-spin' : ''}`}
                    />
                    <span>
                      {instagramSyncing ? 'Syncing IG...' : 'Refresh Live IG'}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={screenshotParsing}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] text-xs font-semibold text-white bg-[#D64560] hover:bg-[#BE3650] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64560]"
                  >
                    {screenshotParsing ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Reading Screenshot...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-3.5 h-3.5" />
                        <span>Sync via IG Screenshot</span>
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={onOpenSyncStats}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 min-h-[42px] text-xs font-semibold text-[#B8344E] hover:text-[#8E2238] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64560] rounded-lg"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{isSynced ? 'Edit / Manual Sync' : 'Sync IG Dashboard'}</span>
                </button>
              </div>

              {screenshotSuccess && (
                <p
                  role="status"
                  className="flex items-start gap-1.5 text-xs font-medium text-[#1E7A4C]"
                >
                  <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{screenshotSuccess}</span>
                </p>
              )}

              {screenshotError && (
                <p role="alert" className="text-xs font-medium text-[#B8344E]">
                  {screenshotError}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
