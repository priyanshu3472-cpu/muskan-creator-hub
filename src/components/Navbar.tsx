import React from 'react';
import { Menu, ShoppingBag } from 'lucide-react';

interface NavbarProps {
  creatorName: string;
  cartCount: number;
  creatorMode: boolean;
  onShopStore: () => void;
  onOpenCart: () => void;
  onOpenMenu: () => void;
  onNavigate: (sectionId: string) => void;
}

export function Navbar({
  creatorName,
  cartCount,
  creatorMode,
  onShopStore,
  onOpenCart,
  onOpenMenu,
  onNavigate,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 h-16 bg-white/95 backdrop-blur-md border-b border-[#F3D5DC]">
      <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#bio-hub"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('bio-hub');
          }}
          className="font-display text-2xl font-bold tracking-tight text-[#1F1A1C] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D83A56] rounded"
        >
          {creatorName}
        </a>

        {/* Zone 2: Clean Desktop Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#5D4C52]"
        >
          <a
            href="#bio-hub"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('bio-hub');
            }}
            className="hover:text-[#D83A56] transition-colors whitespace-nowrap shrink-0 py-1.5"
          >
            Bio Hub
          </a>
          <a
            href="#store"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('store');
            }}
            className="hover:text-[#D83A56] transition-colors whitespace-nowrap shrink-0 py-1.5"
          >
            My Store
          </a>
          <a
            href="#media-kit"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('media-kit');
            }}
            className="hover:text-[#D83A56] transition-colors whitespace-nowrap shrink-0 py-1.5"
          >
            Media Kit
          </a>
          <a
            href="#collaborations"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('collaborations');
            }}
            className="hover:text-[#D83A56] transition-colors whitespace-nowrap shrink-0 py-1.5"
          >
            Collaborations
          </a>
          <a
            href="#work-with-me"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('work-with-me');
            }}
            className="hover:text-[#D83A56] transition-colors whitespace-nowrap shrink-0 py-1.5"
          >
            Work With Me
          </a>
        </nav>

        {/* Zone 3: Shop CTA, Cart Trigger, and Slide-Out Menu Button */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {creatorMode && (
            <span className="hidden sm:inline-block text-[11px] font-semibold text-[#D83A56] pr-1 whitespace-nowrap">
              Creator Mode On
            </span>
          )}

          <button
            type="button"
            onClick={onShopStore}
            className="px-4 py-2 min-h-[40px] rounded-xl bg-[#D83A56] hover:bg-[#BF2D48] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D83A56]"
          >
            Shop Store
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping bag (${cartCount} ${cartCount === 1 ? 'item' : 'items'})`}
            data-testid="header-cart-button"
            className="relative min-w-[44px] min-h-[44px] px-2.5 rounded-xl border border-[#F3D5DC] bg-[#FFF5F7] hover:bg-[#FCE7EB] text-[#1F1A1C] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D83A56]"
          >
            <ShoppingBag className="w-4 h-4 text-[#D83A56]" />
            {cartCount > 0 && (
              <span
                data-testid="header-cart-count"
                className="font-mono text-xs font-semibold tabular-nums text-[#D83A56]"
              >
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open navigation menu"
            data-testid="hamburger-menu-button"
            className="min-w-[44px] min-h-[44px] rounded-xl border border-[#F3D5DC] bg-white hover:bg-[#FFF5F7] text-[#1F1A1C] inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D83A56]"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
