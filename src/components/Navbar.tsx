import React from 'react';
import { Menu, UserCircle2 } from 'lucide-react';

interface NavbarProps {
  creatorName: string;
  signedInLabel: string | null;
  onNavigate: (sectionId: string) => void;
  onOpenWorkWithMe: () => void;
  onOpenProfile: () => void;
  onOpenMenu: () => void;
}

export function Navbar({
  creatorName,
  signedInLabel,
  onNavigate,
  onOpenWorkWithMe,
  onOpenProfile,
  onOpenMenu,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 h-16 bg-[#240610]/95 backdrop-blur-md border-b border-[#D4AF37]/25 text-[#FAF4ED]">
      <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('home');
          }}
          className="font-display text-2xl font-bold tracking-tight text-[#FAF4ED] hover:text-[#E8CA6E] transition-colors whitespace-nowrap shrink-0 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
        >
          {creatorName}
        </a>

        {/* Zone 2: Clean Desktop Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#E9D9CF]"
        >
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('home');
            }}
            className="hover:text-[#E8CA6E] transition-colors whitespace-nowrap shrink-0 py-1.5"
          >
            Home
          </a>
          <button
            type="button"
            onClick={onOpenWorkWithMe}
            data-testid="nav-work-with-me-btn"
            className="hover:text-[#E8CA6E] transition-colors whitespace-nowrap shrink-0 py-1.5 cursor-pointer"
          >
            Work With Me
          </button>
          <a
            href="#custom-letter"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('custom-letter');
            }}
            className="hover:text-[#E8CA6E] transition-colors whitespace-nowrap shrink-0 py-1.5"
          >
            Physical Letter
          </a>
          <a
            href="#about"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('about');
            }}
            className="hover:text-[#E8CA6E] transition-colors whitespace-nowrap shrink-0 py-1.5"
          >
            About
          </a>
        </nav>

        {/* Zone 3: My Profile Entry + Mobile Menu Trigger */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenProfile}
            data-testid="nav-my-profile-btn"
            className="px-4 py-2 min-h-[40px] rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E8CA6E] hover:from-[#C49E2A] hover:to-[#DFBE5B] text-[#240610] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-[0_8px_20px_-8px_rgba(212,175,55,0.55)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8CA6E]"
          >
            <UserCircle2 className="w-4 h-4 shrink-0" />
            <span className="truncate max-w-[120px]">
              {signedInLabel ? `My Profile · ${signedInLabel}` : 'My Profile'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open navigation menu"
            data-testid="hamburger-menu-button"
            className="md:hidden min-w-[44px] min-h-[44px] rounded-xl border border-[#D4AF37]/30 bg-[#3A0C1D] hover:bg-[#4F1228] text-[#FAF4ED] inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
