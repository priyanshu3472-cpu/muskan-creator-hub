import React, { useRef } from 'react';
import { Check, Loader2, Upload } from 'lucide-react';

interface ScreenshotSyncCardProps {
  parsing: boolean;
  successMessage: string | null;
  errorMessage: string | null;
  onSelectScreenshot: (file: File) => void;
}

export function ScreenshotSyncCard({
  parsing,
  successMessage,
  errorMessage,
  onSelectScreenshot,
}: ScreenshotSyncCardProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onSelectScreenshot(file);
    }
    // Reset input so user can upload another screenshot (e.g., Profile then Insights)
    e.target.value = '';
  };

  return (
    <div
      className="p-4 rounded-2xl bg-[#FFF6F8] border border-[#F4D4DC] space-y-3.5"
      data-testid="screenshot-sync-card"
    >
      <div>
        <p className="text-xs font-semibold text-[#C83D58]">
          No Meta Developer Mode Needed · Instant Auto-Fill
        </p>
        <h3 className="font-display text-lg font-medium text-[#3A2026] mt-0.5">
          Sync from Instagram Screenshot
        </h3>
        <p className="text-xs text-[#6E5158] mt-1 leading-relaxed">
          Upload a screenshot of Muskan&apos;s Instagram Profile or Professional Dashboard
          Insights. Exact visible followers, 30-day reach, and views are extracted
          automatically—you can upload Profile first and Insights second to fill all slots.
        </p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleFileChange}
        aria-label="Upload Instagram Profile or Dashboard screenshot"
        className="sr-only"
      />

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={parsing}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#D64560] hover:bg-[#BE3650] disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64560]"
        >
          {parsing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Reading IG Screenshot...</span>
            </>
          ) : (
            <>
              <Upload className="w-4 h-4" />
              <span>Upload IG Dashboard Screenshot</span>
            </>
          )}
        </button>
        <span className="text-[11px] text-[#8A6770]">PNG, JPG or WebP · Max 6 MB</span>
      </div>

      {successMessage && (
        <div
          role="status"
          className="flex items-start gap-2 text-xs font-medium text-[#1E7A4C] bg-[#F1FBF5] border border-[#C6ECD6] px-3.5 py-2.5 rounded-xl"
        >
          <Check className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <p
          role="alert"
          className="text-xs font-medium text-[#B8344E] bg-white border border-[#F1C5CF] px-3.5 py-2.5 rounded-xl"
        >
          {errorMessage}
        </p>
      )}
    </div>
  );
}
