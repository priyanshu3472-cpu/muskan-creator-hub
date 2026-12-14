import React, { useEffect, useState } from 'react';
import { Check, Copy, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import type {
  CampaignType,
  CreatorProduct,
  CreatorProfileState,
  RealCollaboration,
} from '../data/creatorConfig';
import {
  CAMPAIGN_OPTIONS,
  generateDeployableConfigSnippet,
  normalizeInstagramHandle,
  validateInstagramReelUrl,
} from '../utils/inquiryBuilder';
import type {
  InstagramAuthStatus,
  SyncedInstagramReel,
} from '../utils/instagramAuth';
import { InstagramConnectCard } from './InstagramConnectCard';
import { ScreenshotSyncCard } from './ScreenshotSyncCard';

export type SetupTab = 'instagram' | 'collaborations' | 'products';

interface CreatorSetupDrawerProps {
  isOpen: boolean;
  initialTab: SetupTab;
  profile: CreatorProfileState;
  authStatus: InstagramAuthStatus;
  instagramConnecting: boolean;
  instagramSyncing: boolean;
  instagramError: string | null;
  instagramNeedsSetup: boolean;
  screenshotParsing: boolean;
  screenshotSuccess: string | null;
  screenshotError: string | null;
  syncedReels: SyncedInstagramReel[];
  onConnectInstagram: () => void;
  onRefreshInstagram: () => void;
  onDisconnectInstagram: () => void;
  onUploadScreenshot: (file: File) => void;
  onUpdateProfile: (next: CreatorProfileState) => void;
  onResetProfile: () => void;
  onClose: () => void;
}

export function CreatorSetupDrawer({
  isOpen,
  initialTab,
  profile,
  authStatus,
  instagramConnecting,
  instagramSyncing,
  instagramError,
  instagramNeedsSetup,
  screenshotParsing,
  screenshotSuccess,
  screenshotError,
  syncedReels,
  onConnectInstagram,
  onRefreshInstagram,
  onDisconnectInstagram,
  onUploadScreenshot,
  onUpdateProfile,
  onResetProfile,
  onClose,
}: CreatorSetupDrawerProps) {
  const [activeTab, setActiveTab] = useState<SetupTab>(initialTab);

  // Tab 1: Instagram & Exact Dashboard Stats
  const [igHandleInput, setIgHandleInput] = useState(profile.instagramHandle);
  const [followers, setFollowers] = useState(profile.stats.followers);
  const [reach30d, setReach30d] = useState(profile.stats.reach30d);
  const [views30d, setViews30d] = useState(profile.stats.views30d);
  const [lastSyncedDate, setLastSyncedDate] = useState(
    profile.stats.lastSyncedDate
  );
  const [statsSavedBanner, setStatsSavedBanner] = useState(false);

  // Tab 2: Add Real Collaboration
  const [brandName, setBrandName] = useState('');
  const [campaignType, setCampaignType] =
    useState<CampaignType>('Product Review Reel');
  const [reelUrl, setReelUrl] = useState('');
  const [viewsLabel, setViewsLabel] = useState('');
  const [dateLabel, setDateLabel] = useState('');
  const [highlightNote, setHighlightNote] = useState('');
  const [collabError, setCollabError] = useState('');

  // Tab 3: Future Products & GitHub/Cloudflare Export
  const [productName, setProductName] = useState('');
  const [productCategory, setProductCategory] = useState('Beauty & Skincare');
  const [productPrice, setProductPrice] = useState('');
  const [productUrl, setProductUrl] = useState('');
  const [productNote, setProductNote] = useState('');
  const [productError, setProductError] = useState('');
  const [configCopied, setConfigCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setStatsSavedBanner(false);
    }
  }, [isOpen, initialTab]);

  // Keep form fields synced when Screenshot Sync or Live IG Sync updates profile stats
  useEffect(() => {
    setIgHandleInput(profile.instagramHandle);
    setFollowers(profile.stats.followers);
    setReach30d(profile.stats.reach30d);
    setViews30d(profile.stats.views30d);
    setLastSyncedDate(profile.stats.lastSyncedDate);
  }, [
    profile.instagramHandle,
    profile.stats.followers,
    profile.stats.reach30d,
    profile.stats.views30d,
    profile.stats.lastSyncedDate,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSaveStats = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeInstagramHandle(igHandleInput) || profile.instagramHandle;
    const todayLabel =
      lastSyncedDate.trim() ||
      new Date().toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });

    onUpdateProfile({
      ...profile,
      instagramHandle: cleaned,
      instagramProfileUrl:
        cleaned === 'fake_smiileee_04'
          ? 'https://www.instagram.com/fake_smiileee_04?jplx=YTh5dDJlbXc1dXJ6'
          : `https://www.instagram.com/${cleaned}/`,
      stats: {
        ...profile.stats,
        followers: followers.trim(),
        reach30d: reach30d.trim(),
        views30d: views30d.trim(),
        lastSyncedDate:
          followers.trim() || reach30d.trim() || views30d.trim()
            ? todayLabel
            : '',
      },
    });
    setLastSyncedDate(
      followers.trim() || reach30d.trim() || views30d.trim() ? todayLabel : ''
    );
    setStatsSavedBanner(true);
  };

  const handleAddCollaboration = (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandName.trim()) {
      setCollabError('Please enter the real brand name.');
      return;
    }
    if (!validateInstagramReelUrl(reelUrl)) {
      setCollabError(
        'Please paste a valid Instagram Reel or Post URL (e.g. https://www.instagram.com/reel/...).'
      );
      return;
    }

    const newCollab: RealCollaboration = {
      id: `collab_${Date.now()}`,
      brandName: brandName.trim(),
      campaignType,
      reelUrl: reelUrl.trim(),
      viewsLabel: viewsLabel.trim(),
      dateLabel: dateLabel.trim(),
      highlightNote: highlightNote.trim(),
    };

    onUpdateProfile({
      ...profile,
      collaborations: [newCollab, ...profile.collaborations],
    });

    setBrandName('');
    setReelUrl('');
    setViewsLabel('');
    setDateLabel('');
    setHighlightNote('');
    setCollabError('');
  };

  const handleDeleteCollaboration = (id: string) => {
    onUpdateProfile({
      ...profile,
      collaborations: profile.collaborations.filter((item) => item.id !== id),
    });
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(productPrice);
    if (!productName.trim()) {
      setProductError('Please enter a product name.');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setProductError('Please enter a valid price in INR.');
      return;
    }
    if (!/^https?:\/\//i.test(productUrl.trim())) {
      setProductError('Please enter a valid product URL starting with https://');
      return;
    }

    const nextProduct: CreatorProduct = {
      id: `prod_${Date.now()}`,
      name: productName.trim(),
      category: productCategory.trim() || 'Featured',
      priceInr: Math.round(numericPrice),
      productUrl: productUrl.trim(),
      note: productNote.trim(),
    };

    onUpdateProfile({
      ...profile,
      products: [nextProduct, ...profile.products],
    });

    setProductName('');
    setProductPrice('');
    setProductUrl('');
    setProductNote('');
    setProductError('');
  };

  const handleDeleteProduct = (id: string) => {
    onUpdateProfile({
      ...profile,
      products: profile.products.filter((item) => item.id !== id),
    });
  };

  const handleCopyDeployConfig = async () => {
    const snippet = generateDeployableConfigSnippet(profile);
    try {
      await navigator.clipboard.writeText(snippet);
      setConfigCopied(true);
      setTimeout(() => setConfigCopied(false), 2500);
    } catch {
      setConfigCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#2A1419]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="creator-setup-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl h-full bg-white border-l border-[#F3D4DC] shadow-2xl flex flex-col">
        {/* Drawer Header */}
        <div className="px-6 py-5 border-b border-[#F6E2E7] flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#C83D58]">
              Creator Studio · Zero Fake Data
            </p>
            <h2
              id="creator-setup-title"
              className="font-display text-2xl font-medium text-[#3A2026]"
            >
              Instagram Sync &amp; Real Work
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Creator Setup panel"
            className="w-10 h-10 rounded-lg border border-[#F2D5DC] flex items-center justify-center text-[#6E5158] hover:text-[#3A2026] hover:bg-[#FFF5F7] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Bar */}
        <div
          role="tablist"
          aria-label="Creator setup sections"
          className="px-6 pt-4 pb-3 border-b border-[#F6E2E7] flex items-center gap-2 overflow-x-auto"
        >
          {(
            [
              { id: 'instagram', label: 'IG Dashboard Stats' },
              { id: 'collaborations', label: 'Real Collaborations' },
              { id: 'products', label: 'Products & Deploy' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#D64560] text-white'
                    : 'bg-[#FFF5F7] text-[#6E5158] hover:text-[#3A2026]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'instagram' && (
            <div className="space-y-6">
              <ScreenshotSyncCard
                parsing={screenshotParsing}
                successMessage={screenshotSuccess}
                errorMessage={screenshotError}
                onSelectScreenshot={onUploadScreenshot}
              />

              <form
                onSubmit={handleSaveStats}
                className="space-y-5 pt-4 border-t border-[#F4DCE2]"
              >
                <div>
                  <h3 className="font-display text-lg font-medium text-[#3A2026]">
                    Manual Edit / Override
                  </h3>
                  <p className="text-xs text-[#6E5158] mt-1 leading-relaxed">
                    Fine-tune any number directly from Muskan&apos;s Instagram Professional
                    Dashboard below.
                  </p>
                </div>

              <div>
                <label
                  htmlFor="setup-ig-handle"
                  className="block text-xs font-semibold text-[#3A2026] mb-1.5"
                >
                  Instagram Username or Profile Link
                </label>
                <input
                  id="setup-ig-handle"
                  type="text"
                  value={igHandleInput}
                  onChange={(e) => {
                    setIgHandleInput(e.target.value);
                    setStatsSavedBanner(false);
                  }}
                  placeholder="fake_smiileee_04"
                  className="w-full px-3.5 py-2.5 text-sm text-[#3A2026] border border-[#E8CCD3] rounded-xl focus:outline-none focus:border-[#D64560]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="setup-ig-followers"
                    className="block text-xs font-semibold text-[#3A2026] mb-1.5"
                  >
                    Followers (Exact from IG)
                  </label>
                  <input
                    id="setup-ig-followers"
                    type="text"
                    value={followers}
                    onChange={(e) => {
                      setFollowers(e.target.value);
                      setStatsSavedBanner(false);
                    }}
                    placeholder="e.g., 14.8K"
                    className="w-full px-3.5 py-2.5 text-sm font-mono text-[#3A2026] border border-[#E8CCD3] rounded-xl focus:outline-none focus:border-[#D64560]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="setup-ig-reach"
                    className="block text-xs font-semibold text-[#3A2026] mb-1.5"
                  >
                    Accounts Reached (30 Days)
                  </label>
                  <input
                    id="setup-ig-reach"
                    type="text"
                    value={reach30d}
                    onChange={(e) => {
                      setReach30d(e.target.value);
                      setStatsSavedBanner(false);
                    }}
                    placeholder="e.g., 210K+"
                    className="w-full px-3.5 py-2.5 text-sm font-mono text-[#3A2026] border border-[#E8CCD3] rounded-xl focus:outline-none focus:border-[#D64560]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="setup-ig-views"
                    className="block text-xs font-semibold text-[#3A2026] mb-1.5"
                  >
                    Views &amp; Reel Reach
                  </label>
                  <input
                    id="setup-ig-views"
                    type="text"
                    value={views30d}
                    onChange={(e) => {
                      setViews30d(e.target.value);
                      setStatsSavedBanner(false);
                    }}
                    placeholder="e.g., 480K+"
                    className="w-full px-3.5 py-2.5 text-sm font-mono text-[#3A2026] border border-[#E8CCD3] rounded-xl focus:outline-none focus:border-[#D64560]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="setup-ig-syncdate"
                    className="block text-xs font-semibold text-[#3A2026] mb-1.5"
                  >
                    Last Synced Date
                  </label>
                  <input
                    id="setup-ig-syncdate"
                    type="text"
                    value={lastSyncedDate}
                    onChange={(e) => {
                      setLastSyncedDate(e.target.value);
                      setStatsSavedBanner(false);
                    }}
                    placeholder="Auto-filled today"
                    className="w-full px-3.5 py-2.5 text-sm text-[#3A2026] border border-[#E8CCD3] rounded-xl focus:outline-none focus:border-[#D64560]"
                  />
                </div>
              </div>

              {statsSavedBanner && (
                <p
                  role="status"
                  className="text-xs font-semibold text-[#1E7A4C] bg-[#F1FBF5] border border-[#C6ECD6] px-3.5 py-2.5 rounded-xl"
                >
                  Instagram Dashboard metrics updated live on Muskan&apos;s bio hub.
                </p>
              )}

              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={onResetProfile}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8B656F] hover:text-[#3A2026] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Defaults</span>
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#D64560] hover:bg-[#BE3650] rounded-xl transition-colors cursor-pointer"
                >
                  Save IG Dashboard Stats
                </button>
              </div>
              </form>

              <details
                open={authStatus.connected || instagramNeedsSetup || Boolean(instagramError)}
                className="pt-4 border-t border-[#F4DCE2] group"
              >
                <summary className="text-xs font-semibold text-[#8A6570] hover:text-[#3A2026] cursor-pointer select-none">
                  Optional: Direct Meta API Login (only if Meta Developer Mode is enabled)
                </summary>
                <div className="mt-3">
                  <InstagramConnectCard
                    authStatus={authStatus}
                    connecting={instagramConnecting}
                    syncing={instagramSyncing}
                    errorMessage={instagramError}
                    needsSetup={instagramNeedsSetup}
                    connectedUsername={profile.instagramHandle}
                    onConnect={onConnectInstagram}
                    onRefresh={onRefreshInstagram}
                    onDisconnect={onDisconnectInstagram}
                  />
                </div>
              </details>
            </div>
          )}

          {activeTab === 'collaborations' && (
            <div className="space-y-6">
              {syncedReels.length > 0 && (
                <div className="p-4 rounded-2xl bg-[#FFF6F8] border border-[#F4D4DC] space-y-3">
                  <p className="text-xs font-semibold text-[#C83D58]">
                    Synced from @{profile.instagramHandle} · Pick a Real Reel
                  </p>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {syncedReels.map((reel) => (
                      <div
                        key={reel.id}
                        className="p-2.5 rounded-xl bg-white border border-[#F2D5DC] flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#3A2026] truncate">
                            {reel.title}
                          </p>
                          <p className="text-[11px] text-[#7E5D65] truncate">
                            {reel.mediaType} · {reel.engagementLabel}
                            {reel.dateLabel ? ` · ${reel.dateLabel}` : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setReelUrl(reel.permalink);
                            setViewsLabel(reel.engagementLabel);
                            setDateLabel(reel.dateLabel);
                            setHighlightNote(reel.title);
                            setCollabError('');
                          }}
                          className="px-2.5 py-1.5 text-[11px] font-semibold text-[#B8344E] bg-[#FFF2F5] hover:bg-[#FFE3EA] rounded-lg shrink-0 cursor-pointer"
                        >
                          Use Reel
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <form
                onSubmit={handleAddCollaboration}
                className="space-y-4 p-4 rounded-2xl bg-[#FFF7F8] border border-[#F5DCE2]"
              >
                <h3 className="font-display text-lg font-medium text-[#3A2026]">
                  Add Real Collaboration Reel
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="collab-brand-name"
                      className="block text-xs font-semibold text-[#3A2026] mb-1"
                    >
                      Brand Name
                    </label>
                    <input
                      id="collab-brand-name"
                      type="text"
                      value={brandName}
                      onChange={(e) => {
                        setBrandName(e.target.value);
                        setCollabError('');
                      }}
                      placeholder="Actual brand worked with"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E8CCD3] rounded-lg focus:outline-none focus:border-[#D64560]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="collab-type"
                      className="block text-xs font-semibold text-[#3A2026] mb-1"
                    >
                      Campaign Type
                    </label>
                    <select
                      id="collab-type"
                      value={campaignType}
                      onChange={(e) =>
                        setCampaignType(e.target.value as CampaignType)
                      }
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E8CCD3] rounded-lg focus:outline-none focus:border-[#D64560]"
                    >
                      {CAMPAIGN_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="collab-reel-url"
                    className="block text-xs font-semibold text-[#3A2026] mb-1"
                  >
                    Real Instagram Reel URL
                  </label>
                  <input
                    id="collab-reel-url"
                    type="url"
                    value={reelUrl}
                    onChange={(e) => {
                      setReelUrl(e.target.value);
                      setCollabError('');
                    }}
                    placeholder="https://www.instagram.com/reel/..."
                    className="w-full px-3 py-2 text-sm bg-white border border-[#E8CCD3] rounded-lg focus:outline-none focus:border-[#D64560]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="collab-views"
                      className="block text-xs font-semibold text-[#3A2026] mb-1"
                    >
                      Exact Views (Optional)
                    </label>
                    <input
                      id="collab-views"
                      type="text"
                      value={viewsLabel}
                      onChange={(e) => setViewsLabel(e.target.value)}
                      placeholder="e.g., 2.2K views"
                      className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#E8CCD3] rounded-lg focus:outline-none focus:border-[#D64560]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="collab-date"
                      className="block text-xs font-semibold text-[#3A2026] mb-1"
                    >
                      Month / Year (Optional)
                    </label>
                    <input
                      id="collab-date"
                      type="text"
                      value={dateLabel}
                      onChange={(e) => setDateLabel(e.target.value)}
                      placeholder="e.g., Dec 2026"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E8CCD3] rounded-lg focus:outline-none focus:border-[#D64560]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="collab-note"
                    className="block text-xs font-semibold text-[#3A2026] mb-1"
                  >
                    Short Campaign Highlight (Optional)
                  </label>
                  <input
                    id="collab-note"
                    type="text"
                    value={highlightNote}
                    onChange={(e) => setHighlightNote(e.target.value)}
                    placeholder="e.g., Festive kurta styling & honest fabric review"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#E8CCD3] rounded-lg focus:outline-none focus:border-[#D64560]"
                  />
                </div>

                {collabError && (
                  <p role="alert" className="text-xs font-medium text-[#C52845]">
                    {collabError}
                  </p>
                )}

                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#D64560] hover:bg-[#BE3650] rounded-xl transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add to 3D Showcase</span>
                </button>
              </form>

              {/* List of Added Real Collaborations */}
              <div className="space-y-3">
                <p className="text-xs font-semibold text-[#6E5158]">
                  Saved Real Collaborations ({profile.collaborations.length})
                </p>
                {profile.collaborations.length === 0 ? (
                  <p className="text-sm text-[#8B6870]">
                    No real collaborations added yet. Add an Instagram Reel URL above to
                    display it in the 3D floating gallery.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {profile.collaborations.map((item) => (
                      <li
                        key={item.id}
                        className="p-3.5 rounded-xl border border-[#F2D5DC] bg-white flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#3A2026] truncate">
                            {item.brandName}
                          </p>
                          <p className="text-xs text-[#7F5D66] truncate">
                            {item.campaignType}
                            {item.viewsLabel ? ` · ${item.viewsLabel}` : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteCollaboration(item.id)}
                          aria-label={`Remove ${item.brandName}`}
                          className="w-8 h-8 rounded-lg text-[#9D6F7A] hover:text-[#C52845] hover:bg-[#FFF2F4] flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {activeTab === 'products' && (
            <div className="space-y-6">
              {/* Future Products Shelf Manager */}
              <form
                onSubmit={handleAddProduct}
                className="space-y-3.5 p-4 rounded-2xl bg-[#FFF7F8] border border-[#F5DCE2]"
              >
                <h3 className="font-display text-lg font-medium text-[#3A2026]">
                  Future Products Shelf
                </h3>
                <p className="text-xs text-[#6E5158] leading-relaxed">
                  Ready whenever you want to list your own fashion or beauty products.
                  Adding a product automatically displays the &ldquo;My Products&rdquo;
                  section on the bio hub.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="prod-name"
                      className="block text-xs font-semibold text-[#3A2026] mb-1"
                    >
                      Product Name
                    </label>
                    <input
                      id="prod-name"
                      type="text"
                      value={productName}
                      onChange={(e) => {
                        setProductName(e.target.value);
                        setProductError('');
                      }}
                      placeholder="e.g., Rose Lip Tint"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E8CCD3] rounded-lg focus:outline-none focus:border-[#D64560]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="prod-price"
                      className="block text-xs font-semibold text-[#3A2026] mb-1"
                    >
                      Price (INR)
                    </label>
                    <input
                      id="prod-price"
                      type="number"
                      min={1}
                      value={productPrice}
                      onChange={(e) => {
                        setProductPrice(e.target.value);
                        setProductError('');
                      }}
                      placeholder="499"
                      className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#E8CCD3] rounded-lg focus:outline-none focus:border-[#D64560]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="prod-category"
                      className="block text-xs font-semibold text-[#3A2026] mb-1"
                    >
                      Category
                    </label>
                    <input
                      id="prod-category"
                      type="text"
                      value={productCategory}
                      onChange={(e) => setProductCategory(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E8CCD3] rounded-lg focus:outline-none focus:border-[#D64560]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="prod-url"
                      className="block text-xs font-semibold text-[#3A2026] mb-1"
                    >
                      Shop / Order URL
                    </label>
                    <input
                      id="prod-url"
                      type="url"
                      value={productUrl}
                      onChange={(e) => {
                        setProductUrl(e.target.value);
                        setProductError('');
                      }}
                      placeholder="https://..."
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E8CCD3] rounded-lg focus:outline-none focus:border-[#D64560]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="prod-note"
                    className="block text-xs font-semibold text-[#3A2026] mb-1"
                  >
                    Short Note (Optional)
                  </label>
                  <input
                    id="prod-note"
                    type="text"
                    value={productNote}
                    onChange={(e) => setProductNote(e.target.value)}
                    placeholder="Why Muskan recommends it"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#E8CCD3] rounded-lg focus:outline-none focus:border-[#D64560]"
                  />
                </div>

                {productError && (
                  <p role="alert" className="text-xs font-medium text-[#C52845]">
                    {productError}
                  </p>
                )}

                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#D64560] hover:bg-[#BE3650] rounded-xl transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Product</span>
                </button>
              </form>

              {profile.products.length > 0 && (
                <ul className="space-y-2">
                  {profile.products.map((prod) => (
                    <li
                      key={prod.id}
                      className="p-3 rounded-xl border border-[#F2D5DC] flex items-center justify-between gap-3"
                    >
                      <span className="text-sm font-medium text-[#3A2026] truncate">
                        {prod.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(prod.id)}
                        aria-label={`Remove ${prod.name}`}
                        className="w-8 h-8 rounded-lg text-[#9D6F7A] hover:text-[#C52845] flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {/* Cloudflare / Railway / GitHub Static Export Helper */}
              <div className="p-4 rounded-2xl border border-[#F1DCE1] bg-[#FDF9FA] space-y-3">
                <h3 className="font-display text-lg font-medium text-[#3A2026]">
                  Deploy to Cloudflare, Railway or GitHub
                </h3>
                <p className="text-xs text-[#6E5158] leading-relaxed">
                  Once you enter Muskan&apos;s real Instagram stats and Reels here, copy
                  the generated config and replace{' '}
                  <code className="font-mono text-[#B8344E]">
                    DEFAULT_CREATOR_CONFIG
                  </code>{' '}
                  inside{' '}
                  <code className="font-mono text-[#B8344E]">
                    src/data/creatorConfig.ts
                  </code>{' '}
                  before running <code className="font-mono">npm run build</code>.
                </p>
                <button
                  type="button"
                  onClick={handleCopyDeployConfig}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#3A2026] bg-white border border-[#E8CCD3] hover:border-[#D64560] rounded-xl transition-colors cursor-pointer"
                >
                  {configCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#1E7A4C]" />
                      <span>Copied Config Snippet</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy creatorConfig.ts for Deploy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
