import React, { useEffect } from 'react';
import { UserCircle2, X } from 'lucide-react';

interface MenuDrawerProps {
  isOpen: boolean;
  creatorName: string;
  handle: string;
  signedInLabel: string | null;
  onClose: () => void;
  onNavigate: (sectionId: string) => void;
  onOpenWorkWithMe: () => void;
  onOpenProfile: () => void;
}

const MENU_ITEMS = [
  { id: 'home', label: 'Home', subtitle: 'Creator overview & highlights', action: 'scroll' },
  {
    id: 'work-with-me',
    label: 'Work With Me',
    subtitle: '5-step collaboration planner (₹5,000+)',
    action: 'collab',
  },
  {
    id: 'custom-letter',
    label: 'Physical Letter to Loved Ones',
    subtitle: 'Write, pay via UPI & post across India',
    action: 'scroll',
  },
  { id: 'about', label: 'About', subtitle: 'Audience reach & creator story', action: 'scroll' },
] as const;

export function MenuDrawer({
  isOpen,
  creatorName,
  handle,
  signedInLabel,
  onClose,
  onNavigate,
  onOpenWorkWithMe,
  onOpenProfile,
}: MenuDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#19040B]/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Navigation menu"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="w-full max-w-sm h-full bg-[#240610] text-[#FAF4ED] border-l border-[#D4AF37]/30 shadow-2xl flex flex-col">
        <div className="px-5 py-4 border-b border-[#D4AF37]/20 flex items-center justify-between">
          <div>
            <p className="font-display text-xl font-bold text-[#FAF4ED]">{creatorName}</p>
            <p className="text-xs text-[#E8CA6E]">{handle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="min-w-[44px] min-h-[44px] rounded-xl border border-[#D4AF37]/30 text-[#EADCD4] hover:text-[#FAF4ED] hover:bg-[#3A0C1D] inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-1.5" aria-label="Drawer navigation">
          {MENU_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onClose();
                if (item.action === 'collab') {
                  onOpenWorkWithMe();
                } else {
                  onNavigate(item.id);
                }
              }}
              className="w-full min-h-[54px] px-4 py-3 rounded-xl text-left hover:bg-[#3A0C1D] border border-transparent hover:border-[#D4AF37]/30 transition-colors cursor-pointer group"
            >
              <p className="text-sm font-semibold text-[#FAF4ED] group-hover:text-[#E8CA6E] transition-colors">
                {item.label}
              </p>
              <p className="text-xs text-[#C7B3AB] mt-0.5">{item.subtitle}</p>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-[#D4AF37]/20 bg-[#1B040C]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenProfile();
            }}
            data-testid="drawer-my-profile-btn"
            className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E8CA6E] hover:from-[#C49E2A] hover:to-[#DFBE5B] text-[#240610] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <UserCircle2 className="w-4 h-4" />
            <span>
              {signedInLabel
                ? `My Profile (${signedInLabel})`
                : 'My Profile · Sign In'}
            </span>
          </button>
        </div>
      </aside>
    </div>
  );
}
