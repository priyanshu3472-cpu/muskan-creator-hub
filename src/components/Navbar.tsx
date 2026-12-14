import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { buildInstagramProfileUrl } from '../utils/inquiryBuilder';

interface NavbarProps {
  creatorName: string;
  instagramHandle: string;
  instagramProfileUrl: string;
  hasProducts: boolean;
  onWorkWithMe: () => void;
}

export function Navbar({
  creatorName,
  instagramHandle,
  instagramProfileUrl,
  hasProducts,
  onWorkWithMe,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const igHref = buildInstagramProfileUrl(instagramHandle, instagramProfileUrl);

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[var(--accent-border)] transition-colors duration-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          className="font-display text-2xl font-semibold tracking-tight text-[#3A2026] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] rounded"
        >
          {creatorName}
        </a>

        {/* Zone 2: Clean single-line text nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6B4A52]"
        >
          <a
            href="#story-reach"
            className="hover:text-[#3A2026] transition-colors whitespace-nowrap shrink-0"
          >
            Story &amp; Reach
          </a>
          <a
            href="#my-work"
            className="hover:text-[#3A2026] transition-colors whitespace-nowrap shrink-0"
          >
            See My Work
          </a>
          {hasProducts && (
            <a
              href="#my-products"
              className="hover:text-[#3A2026] transition-colors whitespace-nowrap shrink-0"
            >
              My Products
            </a>
          )}
          <a
            href={igHref}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--accent)] transition-colors whitespace-nowrap shrink-0"
          >
            Instagram
          </a>
        </nav>

        {/* Zone 3: Primary action + mobile navigation toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onWorkWithMe}
            className="px-4 sm:px-5 py-2.5 min-h-[40px] text-sm font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] active:scale-[0.98] rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            Work With Me
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden w-11 h-11 rounded-lg border border-[var(--accent-border)] text-[#3A2026] flex items-center justify-center hover:bg-[var(--accent-soft)] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Collapsible Phone Navigation Panel */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[var(--accent-border)] bg-white px-4 py-3 flex flex-col gap-1"
        >
          <a
            href="#story-reach"
            onClick={() => setMobileMenuOpen(false)}
            className="py-3 px-3 rounded-lg text-sm font-medium text-[#3A2026] hover:bg-[var(--accent-soft)] transition-colors"
          >
            Story, Reach &amp; Colour Wheel
          </a>
          <a
            href="#my-work"
            onClick={() => setMobileMenuOpen(false)}
            className="py-3 px-3 rounded-lg text-sm font-medium text-[#3A2026] hover:bg-[var(--accent-soft)] transition-colors"
          >
            See My Work
          </a>
          {hasProducts && (
            <a
              href="#my-products"
              onClick={() => setMobileMenuOpen(false)}
              className="py-3 px-3 rounded-lg text-sm font-medium text-[#3A2026] hover:bg-[var(--accent-soft)] transition-colors"
            >
              My Products
            </a>
          )}
          <a
            href={igHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMobileMenuOpen(false)}
            className="py-3 px-3 rounded-lg text-sm font-medium text-[var(--accent-text)] hover:bg-[var(--accent-soft)] transition-colors"
          >
            Instagram (@{instagramHandle})
          </a>
        </nav>
      )}
    </header>
  );
}
