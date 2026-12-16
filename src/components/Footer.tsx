import React from 'react';
import { Instagram } from 'lucide-react';

interface FooterProps {
  creatorName: string;
  handle: string;
  instagramUrl: string;
  onNavigate: (sectionId: string) => void;
}

export function Footer({
  creatorName,
  handle,
  instagramUrl,
  onNavigate,
}: FooterProps) {
  return (
    <footer className="bg-white border-t border-[#F3D5DC]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5 space-y-2">
            <p className="font-display text-2xl font-bold text-[#1F1A1C]">
              {creatorName}
            </p>
            <p className="text-xs sm:text-sm text-[#66575D] max-w-xs leading-relaxed">
              Fashion, Lifestyle &amp; Beauty Creator Bio Hub, Boutique Storefront &amp;
              Brand Portfolio.
            </p>
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              referrerPolicy="no-referrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D83A56] hover:text-[#BF2D48] pt-1"
            >
              <Instagram className="w-4 h-4" />
              <span>{handle}</span>
            </a>
          </div>

          <div className="md:col-span-4 space-y-2">
            <p className="text-xs font-semibold text-[#1F1A1C] uppercase tracking-wider">
              Quick Links
            </p>
            <div className="flex flex-col items-start gap-1.5 text-xs sm:text-sm text-[#66575D]">
              <button
                type="button"
                onClick={() => onNavigate('store')}
                className="hover:text-[#D83A56] transition-colors cursor-pointer py-0.5"
              >
                Shop My Store
              </button>
              <button
                type="button"
                onClick={() => onNavigate('media-kit')}
                className="hover:text-[#D83A56] transition-colors cursor-pointer py-0.5"
              >
                Audience &amp; Media Kit
              </button>
              <button
                type="button"
                onClick={() => onNavigate('collaborations')}
                className="hover:text-[#D83A56] transition-colors cursor-pointer py-0.5"
              >
                Brand Collaborations
              </button>
            </div>
          </div>

          <div className="md:col-span-3 space-y-2">
            <p className="text-xs font-semibold text-[#1F1A1C] uppercase tracking-wider">
              Bookings
            </p>
            <div className="flex flex-col items-start gap-1.5 text-xs sm:text-sm text-[#66575D]">
              <button
                type="button"
                onClick={() => onNavigate('work-with-me')}
                className="hover:text-[#D83A56] transition-colors cursor-pointer py-0.5"
              >
                Collab Packages
              </button>
              <button
                type="button"
                onClick={() => onNavigate('work-with-me')}
                className="hover:text-[#D83A56] transition-colors cursor-pointer py-0.5"
              >
                Work With Me
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-[#F3D5DC] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#66575D]">
          <p>© 2026 {creatorName} Creator Hub. All rights reserved.</p>
          <p>{handle}</p>
        </div>
      </div>
    </footer>
  );
}
