import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Instagram,
  X,
} from 'lucide-react';
import {
  COLLAB_BUDGET_TIERS,
  COLLAB_CLIENT_TYPES,
  COLLAB_PACKAGES,
  COLLAB_TIMELINES,
  MAX_COLLAB_BUDGET_INR,
  MIN_COLLAB_BUDGET_INR,
  type CollabPackage,
} from '../data/muskaanData';
import {
  submitCollaborationRequest,
  type SubmitCollaborationResult,
} from '../services/orderService';
import {
  clampCollabBudget,
  formatInr,
  validateInquiryForm,
} from '../utils/storeLogic';

interface WorkWithMeModalProps {
  isOpen: boolean;
  creatorName: string;
  handle: string;
  instagramUrl: string;
  onClose: () => void;
}

const TOTAL_STEPS = 5;

function getTierIdForBudget(amount: number): string {
  if (amount >= 75000) return 'tier-75k-plus';
  if (amount >= 35000) return 'tier-35k-75k';
  if (amount >= 15000) return 'tier-15k-35k';
  return 'tier-5k-15k';
}

export function WorkWithMeModal({
  isOpen,
  creatorName,
  handle,
  instagramUrl,
  onClose,
}: WorkWithMeModalProps) {
  const [step, setStep] = useState<number>(1);
  const [selectedPkg, setSelectedPkg] = useState<CollabPackage>(COLLAB_PACKAGES[0]);
  const [selectedTierId, setSelectedTierId] = useState<string>(
    COLLAB_BUDGET_TIERS[0].id
  );
  const [budgetInr, setBudgetInr] = useState<number>(MIN_COLLAB_BUDGET_INR);
  const [timeline, setTimeline] = useState<string>('');
  const [clientType, setClientType] = useState<string>('');

  const [contactName, setContactName] = useState('');
  const [workEmailOrHandle, setWorkEmailOrHandle] = useState('');
  const [phone, setPhone] = useState('');
  const [companyWebsite, setCompanyWebsite] = useState('');
  const [aboutProject, setAboutProject] = useState('');

  const [stepError, setStepError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<SubmitCollaborationResult | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const resetFormState = () => {
    setStep(1);
    setSelectedPkg(COLLAB_PACKAGES[0]);
    setSelectedTierId(COLLAB_BUDGET_TIERS[0].id);
    setBudgetInr(MIN_COLLAB_BUDGET_INR);
    setTimeline('');
    setClientType('');
    setContactName('');
    setWorkEmailOrHandle('');
    setPhone('');
    setCompanyWebsite('');
    setAboutProject('');
    setStepError(null);
    setSubmitted(null);
  };

  const handleClose = () => {
    onClose();
  };

  const handleNext = () => {
    setStepError(null);
    if (step === 2) {
      if (budgetInr < MIN_COLLAB_BUDGET_INR) {
        setStepError(
          `Minimum collaboration budget is ${formatInr(MIN_COLLAB_BUDGET_INR)}.`
        );
        return;
      }
    }
    if (step === 3 && !timeline.trim()) {
      setStepError("Choose when you'd like to launch.");
      return;
    }
    if (step === 4 && !clientType.trim()) {
      setStepError('Please select who this collaboration is for.');
      return;
    }
    setStep((prev) => Math.min(TOTAL_STEPS, prev + 1));
  };

  const handleBack = () => {
    setStepError(null);
    setStep((prev) => Math.max(1, prev - 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStepError(null);

    const safeBudget = clampCollabBudget(budgetInr);
    const brandDisplay = companyWebsite.trim()
      ? `${contactName.trim()} (${companyWebsite.trim()})`
      : contactName.trim();
    const combinedContact = [workEmailOrHandle.trim(), phone.trim()]
      .filter(Boolean)
      .join(' · ');
    const compiledNotes = [
      clientType ? `Client Type: ${clientType}` : null,
      companyWebsite.trim() ? `Website / Brand: ${companyWebsite.trim()}` : null,
      `Package: ${selectedPkg.title} (${selectedPkg.deliverables})`,
      aboutProject.trim(),
    ]
      .filter(Boolean)
      .join('\n');

    const validation = validateInquiryForm({
      brandName: brandDisplay,
      contact: combinedContact,
      collaborationType: selectedPkg.collaborationType,
      timeline: timeline || COLLAB_TIMELINES[1],
      budgetInr: safeBudget,
      message: aboutProject.trim(),
    });

    if (!validation.valid) {
      const firstErr =
        validation.errors.brandName ||
        validation.errors.contact ||
        validation.errors.budgetInr ||
        validation.errors.message ||
        'Please complete all required contact and campaign fields.';
      setStepError(firstErr);
      return;
    }

    if (phone.replace(/[^\d]/g, '').length < 10) {
      setStepError('Please enter a valid 10-digit WhatsApp or phone number.');
      return;
    }

    setIsSubmitting(true);
    try {
      const saved = await submitCollaborationRequest({
        brandName: brandDisplay,
        contactInfo: combinedContact,
        dealType: selectedPkg.collaborationType,
        timeline: timeline || COLLAB_TIMELINES[1],
        budgetInr: safeBudget,
        notes: compiledNotes,
      });
      setSubmitted(saved);
    } catch {
      setStepError(
        'Could not send your inquiry right now. Please check your connection and try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const progressPct = (step / TOTAL_STEPS) * 100;
  const sliderPct =
    ((budgetInr - MIN_COLLAB_BUDGET_INR) /
      (MAX_COLLAB_BUDGET_INR - MIN_COLLAB_BUDGET_INR)) *
    100;

  return (
    <div
      data-testid="work-with-me-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Work With Me collaboration planner"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#120308]/80 backdrop-blur-sm"
    >
      <div className="w-full max-w-md sm:max-w-lg max-h-[92vh] rounded-[28px] bg-[#1E070F] text-[#FAF4ED] border border-[#D4AF37]/35 shadow-[0_32px_80px_-20px_rgba(0,0,0,0.8)] flex flex-col overflow-hidden">
        {/* Top Modal Header */}
        <div className="px-6 pt-6 pb-4 space-y-4 border-b border-[#D4AF37]/15">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold tracking-wider text-[#E8CA6E]">
              Work With {creatorName} · {handle}
            </span>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close Work With Me popup"
              data-testid="work-with-me-close-btn"
              className="w-9 h-9 rounded-full bg-[#2E0B18] border border-[#D4AF37]/25 hover:border-[#E8CA6E] text-[#EADCD4] hover:text-[#FAF4ED] inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {!submitted && (
            <>
              <div className="space-y-1">
                <h2 className="font-display text-2xl sm:text-[1.75rem] font-semibold tracking-tight leading-tight text-[#FAF4ED]">
                  Let&apos;s plan your brand collab.
                </h2>
                <p className="text-xs sm:text-sm text-[#D9C7BE]">
                  Five quick questions. Collaborations start at{' '}
                  <span className="font-mono font-semibold text-[#E8CA6E]">
                    {formatInr(MIN_COLLAB_BUDGET_INR)}
                  </span>
                  .
                </p>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <span
                  data-testid="collab-step-indicator"
                  className="text-xs font-mono font-medium text-[#E8CA6E] tabular-nums whitespace-nowrap"
                >
                  {step} of {TOTAL_STEPS}
                </span>
                <div className="flex-1 h-1.5 rounded-full bg-[#3A101E] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#D4AF37] to-[#E8CA6E] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {/* Scrollable Step Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {submitted ? (
            <div
              data-testid="inquiry-confirmation"
              className="py-4 space-y-5"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#3A101E] border border-[#E8CA6E]/45 flex items-center justify-center">
                <Check className="w-6 h-6 text-[#E8CA6E]" />
              </div>

              <div className="space-y-1.5">
                <p className="font-mono text-xs font-semibold text-[#E8CA6E]">
                  {submitted.collabId}
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#FAF4ED]">
                  Collaboration inquiry sent!
                </h3>
                <p className="text-sm text-[#D9C7BE] leading-relaxed">
                  Thank you,{' '}
                  <span className="font-semibold text-[#FAF4ED]">
                    {submitted.brandName}
                  </span>
                  . Your{' '}
                  <span className="font-semibold text-[#E8CA6E]">
                    {submitted.dealType}
                  </span>{' '}
                  brief ({formatInr(submitted.budgetInr)} · {submitted.timeline}) has
                  been saved for {creatorName} ({handle}).
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#2B0A16] border border-[#D4AF37]/25 space-y-1.5 text-xs text-[#D9C7BE]">
                <p>
                  <strong className="text-[#FAF4ED]">Contact:</strong>{' '}
                  {submitted.contactInfo}
                </p>
                <p className="whitespace-pre-line">{submitted.notes}</p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  referrerPolicy="no-referrer"
                  className="flex-1 min-h-[44px] px-4 py-2.5 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#E8CA6E] hover:from-[#C49E2A] hover:to-[#DFBE5B] text-[#240610] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Instagram className="w-4 h-4" />
                  <span>Message {handle}</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    resetFormState();
                    handleClose();
                  }}
                  className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#2E0B18] border border-[#D4AF37]/30 hover:border-[#E8CA6E] text-sm font-semibold text-[#FAF4ED] cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : step === 1 ? (
            <div data-testid="collab-step-1" className="space-y-4">
              <h3 className="text-lg font-semibold text-[#FAF4ED]">
                What do you need?
              </h3>

              <div className="space-y-2.5" role="radiogroup" aria-label="Collaboration format">
                {COLLAB_PACKAGES.map((pkg) => {
                  const selected = selectedPkg.id === pkg.id;
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      data-testid={`collab-option-${pkg.id}`}
                      onClick={() => {
                        setSelectedPkg(pkg);
                        const nextBudget = clampCollabBudget(pkg.startingBudgetInr);
                        setBudgetInr(nextBudget);
                        setSelectedTierId(getTierIdForBudget(nextBudget));
                        setStepError(null);
                      }}
                      className={`w-full p-3.5 rounded-2xl border text-left transition-all flex items-start gap-3.5 cursor-pointer ${
                        selected
                          ? 'bg-[#320D1A] border-[#E8CA6E] text-[#FAF4ED]'
                          : 'bg-[#260913] border-[#4E1B2B] hover:border-[#D4AF37]/50 text-[#EADCD4]'
                      }`}
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          selected
                            ? 'border-[#FAF4ED] bg-[#FAF4ED]'
                            : 'border-[#9B7B85]'
                        }`}
                      >
                        {selected && (
                          <span className="w-2 h-2 rounded-full bg-[#1E070F]" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#FAF4ED] leading-snug">
                          {pkg.title}
                        </p>
                        <p className="text-xs text-[#CBB5BE] mt-0.5">
                          {pkg.summary}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : step === 2 ? (
            <div data-testid="collab-step-2" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-semibold text-[#FAF4ED]">
                  What&apos;s your budget for this collab?
                </h3>
                <span className="px-3 py-1 rounded-full bg-[#2E0B18] border border-[#D4AF37]/30 text-xs font-mono font-semibold text-[#E8CA6E]">
                  INR ₹
                </span>
              </div>

              <div className="space-y-2.5" role="radiogroup" aria-label="Budget range">
                {COLLAB_BUDGET_TIERS.map((tier) => {
                  const selected = selectedTierId === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      data-testid={`budget-tier-${tier.id}`}
                      onClick={() => {
                        setSelectedTierId(tier.id);
                        setBudgetInr(clampCollabBudget(tier.defaultBudgetInr));
                        setStepError(null);
                      }}
                      className={`w-full p-3.5 rounded-2xl border text-left transition-all flex items-start gap-3.5 cursor-pointer ${
                        selected
                          ? 'bg-[#320D1A] border-[#E8CA6E]'
                          : 'bg-[#260913] border-[#4E1B2B] hover:border-[#D4AF37]/50'
                      }`}
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          selected
                            ? 'border-[#FAF4ED] bg-[#FAF4ED]'
                            : 'border-[#9B7B85]'
                        }`}
                      >
                        {selected && (
                          <span className="w-2 h-2 rounded-full bg-[#1E070F]" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#FAF4ED]">
                          {tier.label}
                        </p>
                        <p className="text-xs text-[#CBB5BE] mt-0.5">{tier.helper}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Exact Budget Slider (Locked >= ₹5,000) */}
              <div className="p-4 rounded-2xl bg-[#260913] border border-[#4E1B2B] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="modal-budget-slider"
                    className="text-xs font-medium text-[#D9C7BE]"
                  >
                    Fine-tune exact budget
                  </label>
                  <span
                    data-testid="collab-budget-display"
                    className="font-mono text-sm font-bold text-[#E8CA6E] tabular-nums"
                  >
                    {formatInr(budgetInr)}
                  </span>
                </div>
                <input
                  id="modal-budget-slider"
                  data-testid="collab-budget-slider"
                  type="range"
                  min={MIN_COLLAB_BUDGET_INR}
                  max={MAX_COLLAB_BUDGET_INR}
                  step={500}
                  value={budgetInr}
                  onChange={(e) => {
                    const nextBudget = clampCollabBudget(Number(e.target.value));
                    setBudgetInr(nextBudget);
                    setSelectedTierId(getTierIdForBudget(nextBudget));
                    setStepError(null);
                  }}
                  style={{
                    accentColor: '#E8CA6E',
                    background: `linear-gradient(to right, #E8CA6E 0%, #E8CA6E ${sliderPct}%, #4E1B2B ${sliderPct}%, #4E1B2B 100%)`,
                  }}
                  className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] font-mono text-[#B79DA7] tabular-nums">
                  <span>Min: {formatInr(MIN_COLLAB_BUDGET_INR)}</span>
                  <span>Max: {formatInr(MAX_COLLAB_BUDGET_INR)}</span>
                </div>
              </div>
            </div>
          ) : step === 3 ? (
            <div data-testid="collab-step-3" className="space-y-4">
              <h3 className="text-lg font-semibold text-[#FAF4ED]">
                When do you want to start?
              </h3>

              <div className="space-y-2.5" role="radiogroup" aria-label="Campaign timeline">
                {COLLAB_TIMELINES.map((option) => {
                  const selected = timeline === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => {
                        setTimeline(option);
                        setStepError(null);
                      }}
                      className={`w-full p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3.5 cursor-pointer ${
                        selected
                          ? 'bg-[#320D1A] border-[#E8CA6E]'
                          : 'bg-[#260913] border-[#4E1B2B] hover:border-[#D4AF37]/50'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          selected
                            ? 'border-[#FAF4ED] bg-[#FAF4ED]'
                            : 'border-[#9B7B85]'
                        }`}
                      >
                        {selected && (
                          <span className="w-2 h-2 rounded-full bg-[#1E070F]" />
                        )}
                      </span>
                      <span className="text-sm font-medium text-[#FAF4ED]">
                        {option}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : step === 4 ? (
            <div data-testid="collab-step-4" className="space-y-4">
              <h3 className="text-lg font-semibold text-[#FAF4ED]">
                Who is this for?
              </h3>

              <div className="space-y-2.5" role="radiogroup" aria-label="Client type">
                {COLLAB_CLIENT_TYPES.map((option) => {
                  const selected = clientType === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => {
                        setClientType(option);
                        setStepError(null);
                      }}
                      className={`w-full p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3.5 cursor-pointer ${
                        selected
                          ? 'bg-[#320D1A] border-[#E8CA6E]'
                          : 'bg-[#260913] border-[#4E1B2B] hover:border-[#D4AF37]/50'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          selected
                            ? 'border-[#FAF4ED] bg-[#FAF4ED]'
                            : 'border-[#9B7B85]'
                        }`}
                      >
                        {selected && (
                          <span className="w-2 h-2 rounded-full bg-[#1E070F]" />
                        )}
                      </span>
                      <span className="text-sm font-medium text-[#FAF4ED]">
                        {option}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <form
              id="work-with-me-final-form"
              onSubmit={handleSubmit}
              noValidate
              data-testid="collab-step-5"
              className="space-y-4"
            >
              <h3 className="text-lg font-semibold text-[#FAF4ED]">
                Last step: how can {creatorName} reach you?
              </h3>

              <div>
                <label
                  htmlFor="modal-collab-name"
                  className="block text-[11px] font-semibold tracking-wider text-[#CBB5BE] mb-1.5"
                >
                  NAME <span className="text-[#E8CA6E]">*</span>
                </label>
                <input
                  id="modal-collab-name"
                  data-testid="inquiry-brand-name"
                  type="text"
                  value={contactName}
                  onChange={(e) => {
                    setContactName(e.target.value);
                    setStepError(null);
                  }}
                  placeholder="Your name"
                  className="w-full px-4 py-3 min-h-[44px] text-sm rounded-2xl bg-[#260913] border border-[#4E1B2B] text-[#FAF4ED] placeholder:text-[#987B85] focus:outline-none focus:border-[#E8CA6E]"
                />
              </div>

              <div>
                <label
                  htmlFor="modal-collab-email"
                  className="block text-[11px] font-semibold tracking-wider text-[#CBB5BE] mb-1.5"
                >
                  WORK EMAIL OR INSTAGRAM <span className="text-[#E8CA6E]">*</span>
                </label>
                <input
                  id="modal-collab-email"
                  data-testid="inquiry-contact"
                  type="text"
                  value={workEmailOrHandle}
                  onChange={(e) => {
                    setWorkEmailOrHandle(e.target.value);
                    setStepError(null);
                  }}
                  placeholder="you@brand.com or @yourbrand"
                  className="w-full px-4 py-3 min-h-[44px] text-sm rounded-2xl bg-[#260913] border border-[#4E1B2B] text-[#FAF4ED] placeholder:text-[#987B85] focus:outline-none focus:border-[#E8CA6E]"
                />
              </div>

              <div>
                <label
                  htmlFor="modal-collab-phone"
                  className="block text-[11px] font-semibold tracking-wider text-[#CBB5BE] mb-1.5"
                >
                  PHONE / WHATSAPP <span className="text-[#E8CA6E]">*</span>
                </label>
                <input
                  id="modal-collab-phone"
                  data-testid="inquiry-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setStepError(null);
                  }}
                  placeholder="+91 98765 43210"
                  className="w-full px-4 py-3 min-h-[44px] text-sm rounded-2xl bg-[#260913] border border-[#4E1B2B] text-[#FAF4ED] placeholder:text-[#987B85] focus:outline-none focus:border-[#E8CA6E]"
                />
              </div>

              <div>
                <label
                  htmlFor="modal-collab-company"
                  className="block text-[11px] font-semibold tracking-wider text-[#CBB5BE] mb-1.5"
                >
                  BRAND OR WEBSITE <span className="text-[#987B85]">(optional)</span>
                </label>
                <input
                  id="modal-collab-company"
                  type="text"
                  value={companyWebsite}
                  onChange={(e) => setCompanyWebsite(e.target.value)}
                  placeholder="yourbrand.in"
                  className="w-full px-4 py-3 min-h-[44px] text-sm rounded-2xl bg-[#260913] border border-[#4E1B2B] text-[#FAF4ED] placeholder:text-[#987B85] focus:outline-none focus:border-[#E8CA6E]"
                />
              </div>

              <div>
                <label
                  htmlFor="modal-collab-about"
                  className="block text-[11px] font-semibold tracking-wider text-[#CBB5BE] mb-1.5"
                >
                  ABOUT THE COLLABORATION <span className="text-[#E8CA6E]">*</span>
                </label>
                <textarea
                  id="modal-collab-about"
                  data-testid="inquiry-message"
                  rows={3}
                  value={aboutProject}
                  onChange={(e) => {
                    setAboutProject(e.target.value);
                    setStepError(null);
                  }}
                  placeholder="Share your product details, Reel concept, or campaign deliverables..."
                  className="w-full px-4 py-3 text-sm rounded-2xl bg-[#260913] border border-[#4E1B2B] text-[#FAF4ED] placeholder:text-[#987B85] focus:outline-none focus:border-[#E8CA6E]"
                />
              </div>
            </form>
          )}

          {stepError && !submitted && (
            <p
              role="alert"
              data-testid="collab-step-error"
              className="mt-3 text-xs font-medium text-[#F59EA9]"
            >
              {stepError}
            </p>
          )}
        </div>

        {/* Sticky Modal Footer Controls */}
        {!submitted && (
          <div className="px-6 py-4 border-t border-[#D4AF37]/15 bg-[#19050C] flex items-center justify-between gap-3">
            {step === 1 ? (
              <span className="text-xs text-[#B79DA7]">
                Replies within 24 hours.
              </span>
            ) : (
              <button
                type="button"
                onClick={handleBack}
                data-testid="collab-back-btn"
                className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#2E0B18] border border-[#D4AF37]/25 hover:border-[#E8CA6E] text-sm font-semibold text-[#FAF4ED] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
            )}

            {step < TOTAL_STEPS ? (
              <button
                key="collab-step-next-btn"
                type="button"
                onClick={handleNext}
                data-testid="collab-next-btn"
                className="min-h-[44px] pl-5 pr-2 py-1.5 rounded-full bg-[#FAF4ED] hover:bg-[#E8CA6E] text-[#240610] text-sm font-semibold inline-flex items-center gap-3 transition-colors cursor-pointer"
              >
                <span>Next</span>
                <span className="w-8 h-8 rounded-full bg-[#240610] text-[#FAF4ED] inline-flex items-center justify-center">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </button>
            ) : (
              <button
                key="collab-step-submit-btn"
                type="submit"
                form="work-with-me-final-form"
                disabled={isSubmitting}
                data-testid="submit-inquiry-button"
                className="min-h-[44px] pl-5 pr-2 py-1.5 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#E8CA6E] hover:from-[#C49E2A] hover:to-[#DFBE5B] disabled:opacity-60 text-[#240610] text-sm font-semibold inline-flex items-center gap-3 transition-all cursor-pointer"
              >
                <span>{isSubmitting ? 'Sending...' : 'Send enquiry'}</span>
                <span className="w-8 h-8 rounded-full bg-[#240610] text-[#FAF4ED] inline-flex items-center justify-center">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
