import React, { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import type { CampaignType } from '../data/creatorConfig';
import {
  BUDGET_DEFAULT,
  BUDGET_MAX,
  BUDGET_MIN,
  BUDGET_PRESETS,
  BUDGET_STEP,
  CAMPAIGN_OPTIONS,
  buildInstagramDmUrl,
  composeCollaborationMessage,
  formatInr,
  getBudgetTierNote,
  normalizeInstagramHandle,
  validateInquiryPayload,
} from '../utils/inquiryBuilder';
import { InstagramGlyph } from './DecorativeMotifs';

interface WorkWithMeModalProps {
  isOpen: boolean;
  creatorName: string;
  instagramHandle: string;
  initialCampaignType?: CampaignType;
  onClose: () => void;
}

export function WorkWithMeModal({
  isOpen,
  creatorName,
  instagramHandle,
  initialCampaignType,
  onClose,
}: WorkWithMeModalProps) {
  const [campaignType, setCampaignType] = useState<CampaignType>(
    initialCampaignType || 'Collaboration Reel'
  );
  const [budgetInr, setBudgetInr] = useState<number>(BUDGET_DEFAULT);
  const [brandName, setBrandName] = useState<string>('');
  const [customNote, setCustomNote] = useState<string>('');
  const [errors, setErrors] = useState<{
    brandName?: string;
    customNote?: string;
    budgetInr?: string;
  }>({});
  const [submittedState, setSubmittedState] = useState<{
    copied: boolean;
    dmUrl: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (isOpen && initialCampaignType) {
      setCampaignType(initialCampaignType);
    }
  }, [isOpen, initialCampaignType]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const cleanHandle = normalizeInstagramHandle(instagramHandle);
  const liveMessage = composeCollaborationMessage(creatorName, {
    brandName,
    campaignType,
    budgetInr,
    customNote,
  });
  const liveDmUrl = buildInstagramDmUrl(cleanHandle, liveMessage);

  const sliderProgressPercent =
    ((budgetInr - BUDGET_MIN) / (BUDGET_MAX - BUDGET_MIN)) * 100;

  /**
   * Synchronous clipboard copy first so the browser user-gesture token stays intact
   * for immediately launching Muskan's Instagram DM in the exact same click.
   */
  const copyTextSync = (text: string): boolean => {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  };

  const copyTextAsync = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback handled by sync copy
    }
    return copyTextSync(text);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateInquiryPayload({
      brandName,
      campaignType,
      budgetInr,
      customNote,
    });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});

    // 1. Synchronously copy message to clipboard while preserving click gesture
    const copiedSync = copyTextSync(liveMessage);

    // 2. Also fire modern Clipboard API asynchronously without blocking DM launch
    if (navigator.clipboard && navigator.clipboard.writeText) {
      void navigator.clipboard
        .writeText(liveMessage)
        .then(() => {
          setSubmittedState((prev) =>
            prev ? { ...prev, copied: true } : prev
          );
        })
        .catch(() => {
          // Sync fallback already attempted
        });
    }

    // 3. Synchronously launch Muskan's Instagram DM inside the user click gesture
    // so mobile browsers and desktop popup blockers allow it directly without extra steps
    const anchor = document.createElement('a');
    anchor.href = liveDmUrl;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);

    setSubmittedState({
      copied: copiedSync,
      dmUrl: liveDmUrl,
      message: liveMessage,
    });
  };

  const handleCopyAgain = async () => {
    if (!submittedState) return;
    const ok = await copyTextAsync(submittedState.message);
    setSubmittedState({ ...submittedState, copied: ok });
  };

  const handleResetAndEdit = () => {
    setSubmittedState(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#2A1419]/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="work-with-me-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl max-h-[92vh] flex flex-col bg-white rounded-2xl border border-[var(--accent-border)] shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="shrink-0 bg-white px-5 sm:px-6 py-4 border-b border-[var(--accent-border)] flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[var(--accent-text)]">
              Direct Instagram DM Booking · @{cleanHandle}
            </p>
            <h2
              id="work-with-me-title"
              className="font-display text-2xl font-medium text-[#3A2026] mt-0.5"
            >
              Work With {creatorName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Work With Me dialog"
            className="w-10 h-10 rounded-lg border border-[#F2D5DC] flex items-center justify-center text-[#6E5158] hover:text-[#3A2026] hover:bg-[#FFF5F7] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submittedState ? (
          /* Post-Submit Confirmation View */
          <div className="p-6 space-y-5 overflow-y-auto" data-testid="dm-confirmation-view">
            <div className="p-5 rounded-xl bg-[#FFF5F7] border border-[#F3CCD5] space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#B8344E]">
                <Check className="w-4 h-4 shrink-0" />
                <span>
                  {submittedState.copied
                    ? 'Custom note copied & Instagram DM launched'
                    : 'Your Instagram DM brief is ready'}
                </span>
              </div>
              <p className="text-sm text-[#6E5158] leading-relaxed">
                Instagram DM for{' '}
                <span className="font-semibold text-[#3A2026]">@{cleanHandle}</span>{' '}
                opens with your custom message. If Instagram doesn&apos;t pre-fill the box on
                your device, simply paste (Ctrl+V / Long Press) and tap Send.
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#6E5158] mb-2">
                Exact Message Prepared for @{cleanHandle}
              </p>
              <pre className="p-4 rounded-xl bg-[#FDF9FA] border border-[#F1DCE1] text-sm text-[#3A2026] whitespace-pre-wrap font-sans leading-relaxed">
                {submittedState.message}
              </pre>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={submittedState.dmUrl}
                data-testid="direct-dm-link"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#D64560] hover:bg-[#BE3650] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <InstagramGlyph className="w-4 h-4" />
                <span>Open @{cleanHandle} DM</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <button
                type="button"
                onClick={handleCopyAgain}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#3A2026] bg-white border border-[#EBC7D0] hover:bg-[#FFF5F7] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                <span>Copy Message Again</span>
              </button>

              <button
                type="button"
                onClick={handleResetAndEdit}
                className="text-sm font-medium text-[#8B656F] hover:text-[#3A2026] px-3 py-2 cursor-pointer"
              >
                Edit Details
              </button>
            </div>
          </div>
        ) : (
          /* Booking & Budget Builder Form */
          <form onSubmit={handleSubmit} noValidate className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {/* 1. Collaboration Format Options */}
              <fieldset>
                <legend className="text-sm font-semibold text-[#3A2026] mb-2.5">
                  1. Choose Collaboration Option
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CAMPAIGN_OPTIONS.map((option) => {
                    const active = campaignType === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setCampaignType(option)}
                        aria-pressed={active}
                        className={`px-3.5 py-2.5 min-h-[44px] text-sm font-medium rounded-xl border text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                          active
                            ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)] shadow-xs'
                            : 'bg-white border-[#EFE0E4] text-[#5E4148] hover:border-[var(--accent-border)] hover:bg-[var(--accent-soft)]'
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* 2. Budget Slider (Strict ₹5,000 minimum) */}
              <div className="p-4 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <label
                    htmlFor="campaign-budget-slider"
                    className="text-sm font-semibold text-[#3A2026]"
                  >
                    2. Proposed Budget (INR)
                  </label>
                  <div className="flex items-baseline gap-2">
                    <span
                      className="font-mono text-2xl font-semibold text-[var(--accent)] tabular-nums"
                      data-testid="budget-display-value"
                    >
                      {budgetInr >= BUDGET_MAX
                        ? `${formatInr(budgetInr)}+`
                        : formatInr(budgetInr)}
                    </span>
                    <span className="text-xs text-[#8A6770]">
                      Starting {formatInr(BUDGET_DEFAULT)}
                    </span>
                  </div>
                </div>

                <input
                  id="campaign-budget-slider"
                  type="range"
                  min={BUDGET_MIN}
                  max={BUDGET_MAX}
                  step={BUDGET_STEP}
                  value={budgetInr}
                  onChange={(e) => setBudgetInr(Number(e.target.value))}
                  style={{
                    background: `linear-gradient(to right, var(--accent) 0%, var(--accent) ${sliderProgressPercent}%, var(--accent-border) ${sliderProgressPercent}%, var(--accent-border) 100%)`,
                  }}
                  className="w-full budget-slider"
                />

                <div className="flex items-center justify-between text-xs font-mono text-[#8A6770] tabular-nums">
                  <span className="font-semibold text-[var(--accent-text)]">
                    {formatInr(BUDGET_MIN)} min
                  </span>
                  <span>{formatInr(25000)}</span>
                  <span>{formatInr(BUDGET_MAX)}+</span>
                </div>

                {/* Quick Budget Presets */}
                <div className="flex flex-wrap items-center gap-2">
                  {BUDGET_PRESETS.map((preset) => {
                    const selected = budgetInr === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setBudgetInr(preset)}
                        className={`px-3 py-1.5 min-h-[34px] text-xs font-mono font-medium rounded-lg border transition-colors cursor-pointer tabular-nums ${
                          selected
                            ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                            : 'bg-white border-[var(--accent-border)] text-[#66464E] hover:border-[var(--accent)]'
                        }`}
                      >
                        {preset === BUDGET_MAX ? '₹50k+' : `₹${preset / 1000}k`}
                      </button>
                    );
                  })}
                </div>

                <p className="text-xs text-[#7A5760]">{getBudgetTierNote(budgetInr)}</p>
              </div>

              {/* 3. Brand Name & Custom Note */}
              <div className="grid grid-cols-1 gap-3.5">
                <div>
                  <label
                    htmlFor="brand-name-input"
                    className="block text-sm font-semibold text-[#3A2026] mb-1"
                  >
                    3. Your Brand or Name
                  </label>
                  <input
                    id="brand-name-input"
                    type="text"
                    value={brandName}
                    onChange={(e) => {
                      setBrandName(e.target.value);
                      if (errors.brandName) {
                        setErrors((prev) => ({ ...prev, brandName: undefined }));
                      }
                    }}
                    placeholder="e.g., Velvet Skincare or Riya from Glow Studio"
                    className="w-full px-3.5 py-2.5 text-sm text-[#3A2026] bg-white border border-[#E8CCD3] rounded-xl focus:outline-none focus:border-[#D64560] focus:ring-2 focus:ring-[#D64560]/15 placeholder:text-[#AE8D95]"
                  />
                  {errors.brandName && (
                    <p role="alert" className="mt-1 text-xs font-medium text-[#C52845]">
                      {errors.brandName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="custom-note-input"
                    className="block text-sm font-semibold text-[#3A2026] mb-1"
                  >
                    4. Custom Note / Message
                  </label>
                  <textarea
                    id="custom-note-input"
                    rows={2}
                    value={customNote}
                    onChange={(e) => {
                      setCustomNote(e.target.value);
                      if (errors.customNote) {
                        setErrors((prev) => ({ ...prev, customNote: undefined }));
                      }
                    }}
                    placeholder="Share your product details, Reel idea, timeline, or deliverables..."
                    className="w-full px-3.5 py-2.5 text-sm text-[#3A2026] bg-white border border-[#E8CCD3] rounded-xl focus:outline-none focus:border-[#D64560] focus:ring-2 focus:ring-[#D64560]/15 placeholder:text-[#AE8D95] resize-y"
                  />
                  {errors.customNote && (
                    <p role="alert" className="mt-1 text-xs font-medium text-[#C52845]">
                      {errors.customNote}
                    </p>
                  )}
                </div>
              </div>

              {/* Live Preview of Exact DM Text */}
              <div className="p-3.5 rounded-xl bg-[#FDF9FA] border border-[#F1DCE1]">
                <p className="text-xs font-semibold text-[#7C5A63] mb-1.5">
                  Instagram DM Preview (sent with one click to @{cleanHandle})
                </p>
                <pre
                  data-testid="live-dm-preview"
                  className="text-xs text-[#4A2E35] whitespace-pre-wrap font-sans leading-relaxed"
                >
                  {liveMessage}
                </pre>
              </div>
            </div>

            {/* Sticky Bottom Submit Action Bar */}
            <div className="shrink-0 bg-white border-t border-[var(--accent-border)] px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-[#83626B]">
                Copies note &amp; opens @{cleanHandle}&apos;s Instagram DM.
              </p>
              <button
                type="submit"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[46px] text-sm font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] active:scale-[0.99] rounded-xl transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                style={{
                  boxShadow: '0 10px 22px -8px var(--accent-glow)',
                }}
              >
                <InstagramGlyph className="w-4 h-4" />
                <span>Send via Instagram DM</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
