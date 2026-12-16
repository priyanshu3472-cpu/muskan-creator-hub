import React, { useEffect } from 'react';
import { SlidersHorizontal, Sparkles, X } from 'lucide-react';

interface MenuDrawerProps {
  isOpen: boolean;
  creatorName: string;
  handle: string;
  creatorMode: boolean;
  onClose: () => void;
  onNavigate: (sectionId: string) => void;
  onToggleCreatorMode: () => void;
  onOpenCreatorEditor: () => void;
}

const MENU_ITEMS = [
  { id: 'bio-hub', label: 'Bio Hub & Profile', subtitle: 'Intro & quick bio links' },
  { id: 'store', label: 'My Store & Collab Picks', subtitle: 'Shop own brand & promo codes' },
  { id: 'media-kit', label: 'Audience & Media Kit', subtitle: 'Verified views, reach & demographics' },
  { id: 'collaborations', label: 'Brand Collaborations', subtitle: 'Past partnerships & deliverables' },
  { id: 'work-with-me', label: 'Collab Packages & Work With Me', subtitle: 'Rates & campaign booking form' },
] as const;

export function MenuDrawer({
  isOpen,
  creatorName,
  handle,
  creatorMode,
  onClose,
  onNavigate,
  onToggleCreatorMode,
  onOpenCreatorEditor,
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
      className="fixed inset-0 z-50 flex justify-end bg-[#1F1A1C]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Navigation menu"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="w-full max-w-sm h-full bg-white border-l border-[#F3D5DC] shadow-2xl flex flex-col">
        <div className="px-5 py-4 border-b border-[#F3D5DC] flex items-center justify-between">
          <div>
            <p className="font-display text-xl font-bold text-[#1F1A1C]">{creatorName}</p>
            <p className="text-xs text-[#66575D]">{handle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="min-w-[44px] min-h-[44px] rounded-xl border border-[#F3D5DC] text-[#66575D] hover:text-[#1F1A1C] hover:bg-[#FFF5F7] inline-flex items-center justify-center cursor-pointer"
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
                onNavigate(item.id);
              }}
              className="w-full min-h-[54px] px-4 py-3 rounded-xl text-left hover:bg-[#FFF5F7] border border-transparent hover:border-[#F3D5DC] transition-colors cursor-pointer group"
            >
              <p className="text-sm font-semibold text-[#1F1A1C] group-hover:text-[#D83A56] transition-colors">
                {item.label}
              </p>
              <p className="text-xs text-[#66575D] mt-0.5">{item.subtitle}</p>
            </button>
          ))}
        </nav>

        {/* Creator Mode Section */}
        <div className="p-4 border-t border-[#F3D5DC] bg-[#FFF5F7] space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#D83A56]" />
              <div>
                <p className="text-sm font-semibold text-[#1F1A1C]">Creator Mode</p>
                <p className="text-xs text-[#66575D]">
                  Edit store items &amp; collabs locally
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={creatorMode}
              aria-label="Toggle Creator Mode"
              data-testid="creator-mode-switch"
              onClick={onToggleCreatorMode}
              className={`w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                creatorMode ? 'bg-[#D83A56]' : 'bg-[#E5C9D0]'
              }`}
            >
              <span
                className={`block w-6 h-6 rounded-full bg-white shadow-xs transition-transform ${
                  creatorMode ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCreatorEditor();
            }}
            data-testid="open-creator-editor-btn"
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-white border border-[#F3D5DC] hover:border-[#D83A56] text-xs font-semibold text-[#1F1A1C] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#D83A56]" />
            <span>Add / Edit Store &amp; Collabs</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
