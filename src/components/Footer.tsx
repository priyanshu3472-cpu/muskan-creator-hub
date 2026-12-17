import React from 'react';
import { Instagram, UserCircle2 } from 'lucide-react';

interface FooterProps {
  creatorName: string;
  handle: string;
  instagramUrl: string;
  onNavigate: (sectionId: string) => void;
  onOpenWorkWithMe: () => void;
  onOpenProfile: () => void;
}

export function Footer({
  creatorName,
  handle,
  instagramUrl,
  onNavigate,
  onOpenWorkWithMe,
  onOpenProfile,
}: FooterProps) {
  return (
    <footer className="bg-[#19040B] text-[#EADCD4] border-t border-[#D4AF37]/25">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <p className="font-display text-xl font-bold text-[#FAF4ED]">
              {creatorName}
            </p>
            <p className="text-xs text-[#C7B3AB]">
              Creator Collaborations &amp; Physical Letter Postal Boutique
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="hover:text-[#E8CA6E] transition-colors cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={onOpenWorkWithMe}
              className="hover:text-[#E8CA6E] transition-colors cursor-pointer"
            >
              Work With Me
            </button>
            <button
              type="button"
              onClick={() => onNavigate('custom-letter')}
              className="hover:text-[#E8CA6E] transition-colors cursor-pointer"
            >
              Physical Letter
            </button>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="hover:text-[#E8CA6E] transition-colors cursor-pointer"
            >
              About
            </button>
            <button
              type="button"
              onClick={onOpenProfile}
              data-testid="footer-my-profile-btn"
              className="inline-flex items-center gap-1.5 text-[#E8CA6E] hover:text-[#FAF4ED] transition-colors cursor-pointer"
            >
              <UserCircle2 className="w-3.5 h-3.5" />
              <span>My Profile</span>
            </button>
          </nav>
        </div>

        <div className="mt-6 pt-5 border-t border-[#D4AF37]/15 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#AE9790]">
          <p>© 2026 {creatorName} Boutique. All rights reserved.</p>
          <a
            href={instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
            className="inline-flex items-center gap-1.5 text-[#E8CA6E] hover:text-[#FAF4ED] transition-colors"
          >
            <Instagram className="w-3.5 h-3.5" />
            <span>{handle}</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
