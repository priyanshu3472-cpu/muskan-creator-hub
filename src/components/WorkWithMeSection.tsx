import React, { useState } from 'react';
import { Check, Send } from 'lucide-react';
import {
  COLLABORATION_TYPES,
  COLLAB_PACKAGES,
  type CollaborationType,
} from '../data/muskaanData';
import { formatInr, validateInquiryForm } from '../utils/storeLogic';

interface WorkWithMeSectionProps {
  creatorName: string;
  handle: string;
}

export function WorkWithMeSection({
  creatorName,
  handle,
}: WorkWithMeSectionProps) {
  const [selectedPkgId, setSelectedPkgId] = useState<string>(COLLAB_PACKAGES[0].id);
  const [brandName, setBrandName] = useState('');
  const [contact, setContact] = useState('');
  const [collaborationType, setCollaborationType] =
    useState<CollaborationType>('Styling Reel');
  const [budgetInr, setBudgetInr] = useState('6500');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<{
    brandName?: string;
    contact?: string;
    budgetInr?: string;
    message?: string;
  }>({});
  const [submittedSummary, setSubmittedSummary] = useState<{
    brandName: string;
    contact: string;
    collaborationType: CollaborationType;
    budgetDisplay: string;
    message: string;
  } | null>(null);

  const handleSelectPackage = (
    pkgId: string,
    type: CollaborationType,
    startingBudget: number
  ) => {
    setSelectedPkgId(pkgId);
    setCollaborationType(type);
    setBudgetInr(String(startingBudget));
    setSubmittedSummary(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateInquiryForm({
      brandName,
      contact,
      collaborationType,
      budgetInr,
      message,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    const numericBudget = Number(budgetInr.replace(/[^\d]/g, '')) || 5000;
    setErrors({});
    setSubmittedSummary({
      brandName: brandName.trim(),
      contact: contact.trim(),
      collaborationType,
      budgetDisplay: formatInr(numericBudget),
      message: message.trim(),
    });
  };

  return (
    <section
      id="work-with-me"
      className="scroll-mt-20 py-12 sm:py-16 bg-[#FCE7EB]/55 border-b border-[#F3D5DC]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1A1C]">
            Collab Packages &amp; Work With Me
          </h2>
          <p className="mt-1.5 text-sm text-[#66575D] max-w-2xl">
            Pick a campaign package below to auto-fill your collaboration type, or
            send a custom brief directly to {creatorName} ({handle}).
          </p>
        </div>

        {/* Clickable Package Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {COLLAB_PACKAGES.map((pkg) => {
            const active = selectedPkgId === pkg.id;
            return (
              <button
                key={pkg.id}
                type="button"
                onClick={() =>
                  handleSelectPackage(
                    pkg.id,
                    pkg.collaborationType,
                    pkg.startingBudgetInr
                  )
                }
                data-testid={`package-card-${pkg.id}`}
                aria-pressed={active}
                className={`p-5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  active
                    ? 'bg-white border-[#D83A56] shadow-[0_12px_28px_-18px_rgba(216,58,86,0.45)]'
                    : 'bg-white/90 border-[#F3D5DC] hover:border-[#D83A56]/60'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-[#1F1A1C]">
                      {pkg.title}
                    </h3>
                    <span className="font-mono text-sm font-semibold text-[#D83A56] tabular-nums whitespace-nowrap">
                      {formatInr(pkg.startingBudgetInr)}+
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs sm:text-sm text-[#66575D] leading-relaxed">
                    {pkg.summary}
                  </p>
                </div>
                <p className="text-xs font-semibold text-[#9E243B]">
                  {pkg.deliverables}
                </p>
              </button>
            );
          })}
        </div>

        {/* Direct Inquiry Form Card */}
        <div className="bg-white rounded-3xl border border-[#F3D5DC] p-6 sm:p-8 shadow-[0_20px_44px_-30px_rgba(216,58,86,0.3)]">
          {submittedSummary ? (
            <div data-testid="inquiry-confirmation" className="space-y-4">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#D83A56]">
                <Check className="w-5 h-5" />
                <span>Collaboration Inquiry Sent!</span>
              </div>
              <h3 className="font-display text-2xl font-semibold text-[#1F1A1C]">
                Thank you, {submittedSummary.brandName}
              </h3>
              <p className="text-sm text-[#5E4E54] leading-relaxed">
                Your <span className="font-semibold text-[#1F1A1C]">{submittedSummary.collaborationType}</span>{' '}
                brief ({submittedSummary.budgetDisplay}) has been logged for {creatorName}. We&apos;ll
                reply shortly on <span className="font-semibold text-[#1F1A1C]">{submittedSummary.contact}</span>.
              </p>
              <div className="p-4 rounded-2xl bg-[#FFF5F7] border border-[#F3D5DC] text-xs sm:text-sm text-[#5E4E54]">
                &ldquo;{submittedSummary.message}&rdquo;
              </div>
              <button
                type="button"
                onClick={() => {
                  setSubmittedSummary(null);
                  setBrandName('');
                  setContact('');
                  setMessage('');
                }}
                className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#D83A56] hover:bg-[#BF2D48] text-white text-sm font-semibold cursor-pointer"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#1F1A1C]">
                  Collaborate With Me
                </h3>
                <p className="text-xs sm:text-sm text-[#66575D] mt-1">
                  Share your campaign timeline and deliverables below.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="inquiry-brand-name"
                    className="block text-xs font-semibold text-[#1F1A1C] mb-1.5"
                  >
                    Brand / Name
                  </label>
                  <input
                    id="inquiry-brand-name"
                    type="text"
                    value={brandName}
                    onChange={(e) => {
                      setBrandName(e.target.value);
                      if (errors.brandName) {
                        setErrors((prev) => ({ ...prev, brandName: undefined }));
                      }
                    }}
                    placeholder="e.g., Velvet Cosmetics"
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl border border-[#F3D5DC] focus:outline-none focus:border-[#D83A56]"
                  />
                  {errors.brandName && (
                    <p role="alert" className="mt-1 text-xs text-[#C62846]">
                      {errors.brandName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="inquiry-contact"
                    className="block text-xs font-semibold text-[#1F1A1C] mb-1.5"
                  >
                    Email or WhatsApp
                  </label>
                  <input
                    id="inquiry-contact"
                    type="text"
                    value={contact}
                    onChange={(e) => {
                      setContact(e.target.value);
                      if (errors.contact) {
                        setErrors((prev) => ({ ...prev, contact: undefined }));
                      }
                    }}
                    placeholder="riya@brand.in or +91 98765 43210"
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl border border-[#F3D5DC] focus:outline-none focus:border-[#D83A56]"
                  />
                  {errors.contact && (
                    <p role="alert" className="mt-1 text-xs text-[#C62846]">
                      {errors.contact}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="inquiry-collab-type"
                    className="block text-xs font-semibold text-[#1F1A1C] mb-1.5"
                  >
                    Collaboration Type
                  </label>
                  <select
                    id="inquiry-collab-type"
                    value={collaborationType}
                    onChange={(e) =>
                      setCollaborationType(e.target.value as CollaborationType)
                    }
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl border border-[#F3D5DC] bg-white focus:outline-none focus:border-[#D83A56]"
                  >
                    {COLLABORATION_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="inquiry-budget"
                    className="block text-xs font-semibold text-[#1F1A1C] mb-1.5"
                  >
                    Estimated Budget (₹)
                  </label>
                  <input
                    id="inquiry-budget"
                    type="text"
                    inputMode="numeric"
                    value={budgetInr}
                    onChange={(e) => {
                      setBudgetInr(e.target.value);
                      if (errors.budgetInr) {
                        setErrors((prev) => ({ ...prev, budgetInr: undefined }));
                      }
                    }}
                    placeholder="e.g., 8500"
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono tabular-nums rounded-xl border border-[#F3D5DC] focus:outline-none focus:border-[#D83A56]"
                  />
                  {errors.budgetInr && (
                    <p role="alert" className="mt-1 text-xs text-[#C62846]">
                      {errors.budgetInr}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="inquiry-message"
                  className="block text-xs font-semibold text-[#1F1A1C] mb-1.5"
                >
                  Campaign Brief &amp; Message
                </label>
                <textarea
                  id="inquiry-message"
                  rows={3}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (errors.message) {
                      setErrors((prev) => ({ ...prev, message: undefined }));
                    }
                  }}
                  placeholder="Share product details, target launch dates, and key deliverables..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#F3D5DC] focus:outline-none focus:border-[#D83A56]"
                />
                {errors.message && (
                  <p role="alert" className="mt-1 text-xs text-[#C62846]">
                    {errors.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                data-testid="submit-inquiry-button"
                className="w-full sm:w-auto min-h-[46px] px-7 py-3 rounded-xl bg-[#D83A56] hover:bg-[#BF2D48] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Send Inquiry</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
