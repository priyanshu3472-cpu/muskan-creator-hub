import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { CampaignType, CreatorProfileState } from './data/creatorConfig';
import {
  buildInstagramProfileUrl,
  normalizeInstagramHandle,
} from './utils/inquiryBuilder';
import {
  loadCreatorProfile,
  resetCreatorProfile,
  saveCreatorProfile,
} from './utils/storage';
import {
  fetchInstagramAuthStatus,
  fetchInstagramAuthUrl,
  fetchLiveInstagramDashboard,
  isTrustedOAuthOrigin,
  logoutInstagramSession,
  uploadInstagramScreenshot,
  type InstagramAuthStatus,
  type SyncedInstagramReel,
} from './utils/instagramAuth';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { StoryReachSection } from './components/StoryReachSection';
import { WorkShowcase3D } from './components/WorkShowcase3D';
import { FutureShopSection } from './components/FutureShopSection';
import { WorkWithMeModal } from './components/WorkWithMeModal';
import {
  CreatorSetupDrawer,
  type SetupTab,
} from './components/CreatorSetupDrawer';
import { InstagramGlyph } from './components/DecorativeMotifs';

export default function App() {
  const [profile, setProfile] = useState<CreatorProfileState>(() =>
    loadCreatorProfile()
  );
  const [isWorkModalOpen, setIsWorkModalOpen] = useState(false);
  const [selectedBookingType, setSelectedBookingType] = useState<
    CampaignType | undefined
  >(undefined);
  const [isSetupOpen, setIsSetupOpen] = useState(false);
  const [setupInitialTab, setSetupInitialTab] = useState<SetupTab>('instagram');

  // Direct Instagram OAuth state
  const [authStatus, setAuthStatus] = useState<InstagramAuthStatus>({
    connected: false,
    configured: false,
    redirectUri:
      typeof window !== 'undefined'
        ? `${window.location.origin}/auth/callback`
        : '/auth/callback',
  });
  const [instagramConnecting, setInstagramConnecting] = useState(false);
  const [instagramSyncing, setInstagramSyncing] = useState(false);
  const [instagramError, setInstagramError] = useState<string | null>(null);
  const [instagramNeedsSetup, setInstagramNeedsSetup] = useState(false);
  const [syncedReels, setSyncedReels] = useState<SyncedInstagramReel[]>([]);

  // Zero-Meta-API Instagram Screenshot Sync state
  const [screenshotParsing, setScreenshotParsing] = useState(false);
  const [screenshotSuccess, setScreenshotSuccess] = useState<string | null>(null);
  const [screenshotError, setScreenshotError] = useState<string | null>(null);

  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  const stopPopupPolling = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const handleUpdateProfile = useCallback((next: CreatorProfileState) => {
    setProfile(next);
    saveCreatorProfile(next);
  }, []);

  const syncLiveInstagramDashboard = useCallback(async () => {
    setInstagramSyncing(true);
    setInstagramError(null);
    try {
      const live = await fetchLiveInstagramDashboard();
      setSyncedReels(live.recentReels || []);
      setProfile((prev) => {
        const cleanHandle = live.username || prev.instagramHandle;
        const next: CreatorProfileState = {
          ...prev,
          instagramHandle: cleanHandle,
          instagramProfileUrl:
            cleanHandle === 'fake_smiileee_04'
              ? 'https://www.instagram.com/fake_smiileee_04?jplx=YTh5dDJlbXc1dXJ6'
              : `https://www.instagram.com/${cleanHandle}/`,
          stats: {
            ...prev.stats,
            followers: live.stats.followers || prev.stats.followers,
            reach30d: live.stats.reach30d || prev.stats.reach30d,
            views30d: live.stats.views30d || prev.stats.views30d,
            lastSyncedDate: live.stats.lastSyncedDate,
          },
        };
        saveCreatorProfile(next);
        return next;
      });
    } catch (err) {
      setInstagramError(
        err instanceof Error ? err.message : 'Could not sync Instagram dashboard.'
      );
    } finally {
      setInstagramSyncing(false);
    }
  }, []);

  // Check OAuth session status on mount
  useEffect(() => {
    let cancelled = false;
    fetchInstagramAuthStatus()
      .then((status) => {
        if (cancelled) return;
        setAuthStatus(status);
        if (status.connected) {
          syncLiveInstagramDashboard();
        }
      })
      .catch(() => {
        // Offline / static mode fallback
      });
    return () => {
      cancelled = true;
    };
  }, [syncLiveInstagramDashboard]);

  // Listen for exact same-origin postMessage from OAuth callback popup
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!isTrustedOAuthOrigin(event.origin)) return;
      if (!popupRef.current || event.source !== popupRef.current) return;

      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        stopPopupPolling();
        popupRef.current = null;
        setInstagramConnecting(false);
        setInstagramError(null);
        setInstagramNeedsSetup(false);
        setAuthStatus((prev) => ({ ...prev, connected: true }));
        syncLiveInstagramDashboard();
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        stopPopupPolling();
        popupRef.current = null;
        setInstagramConnecting(false);
        setInstagramError(
          typeof event.data?.error === 'string'
            ? event.data.error
            : 'Instagram sign-in failed.'
        );
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      stopPopupPolling();
    };
  }, [stopPopupPolling, syncLiveInstagramDashboard]);

  const handleDirectInstagramConnect = async () => {
    setInstagramError(null);
    setInstagramConnecting(true);

    try {
      const data = await fetchInstagramAuthUrl();
      if (!data.url) {
        setInstagramConnecting(false);
        setInstagramNeedsSetup(Boolean(data.needsSetup));
        setInstagramError(
          data.error ||
            'Instagram App credentials are required to enable direct sign-in.'
        );
        // Open Creator Setup drawer so the user sees the exact Callback URI & setup steps
        setSetupInitialTab('instagram');
        setIsSetupOpen(true);
        return;
      }

      // Open Instagram's OAuth authorize URL directly (never a container route)
      const popup = window.open(
        data.url,
        'instagram_oauth_popup',
        'width=580,height=680'
      );

      if (!popup) {
        setInstagramConnecting(false);
        setInstagramError(
          'Popups were blocked. Please allow popups for this site to sign in with Instagram.'
        );
        setSetupInitialTab('instagram');
        setIsSetupOpen(true);
        return;
      }

      popupRef.current = popup;
      stopPopupPolling();
      pollTimerRef.current = window.setInterval(async () => {
        if (!popup.closed) return;
        stopPopupPolling();
        popupRef.current = null;
        setInstagramConnecting(false);
        try {
          const status = await fetchInstagramAuthStatus();
          setAuthStatus(status);
          if (status.connected) {
            syncLiveInstagramDashboard();
          }
        } catch {
          // Ignore transient status check errors when user closes popup
        }
      }, 500);
    } catch (err) {
      setInstagramConnecting(false);
      setInstagramError(
        err instanceof Error ? err.message : 'Unable to start Instagram sign-in.'
      );
      setSetupInitialTab('instagram');
      setIsSetupOpen(true);
    }
  };

  const handleDisconnectInstagram = async () => {
    try {
      await logoutInstagramSession();
    } catch {
      // Clear local state regardless
    }
    setAuthStatus((prev) => ({ ...prev, connected: false }));
    setSyncedReels([]);
    setInstagramError(null);
  };

  const handleUploadScreenshot = useCallback(async (file: File) => {
    setScreenshotParsing(true);
    setScreenshotError(null);
    setScreenshotSuccess(null);

    try {
      const result = await uploadInstagramScreenshot(file);
      const {
        followers,
        reach30d,
        views30d,
        username,
        syncedDate,
        detectedSummary,
      } = result;
      const extractedAny = Boolean(followers || reach30d || views30d || username);

      if (!extractedAny) {
        setScreenshotError(
          'No Instagram numbers were clearly visible in this image. Please upload a clear screenshot of Muskan’s IG Profile or Professional Dashboard Insights.'
        );
        return;
      }

      setProfile((prev) => {
        const nextHandle = username
          ? normalizeInstagramHandle(username) || prev.instagramHandle
          : prev.instagramHandle;
        const next: CreatorProfileState = {
          ...prev,
          instagramHandle: nextHandle,
          instagramProfileUrl:
            nextHandle === 'fake_smiileee_04'
              ? 'https://www.instagram.com/fake_smiileee_04?jplx=YTh5dDJlbXc1dXJ6'
              : `https://www.instagram.com/${nextHandle}/`,
          stats: {
            ...prev.stats,
            followers: followers || prev.stats.followers,
            reach30d: reach30d || prev.stats.reach30d,
            views30d: views30d || prev.stats.views30d,
            lastSyncedDate: syncedDate
              ? `IG Screenshot · ${syncedDate}`
              : prev.stats.lastSyncedDate,
          },
        };
        saveCreatorProfile(next);
        return next;
      });

      const foundParts: string[] = [];
      if (followers) foundParts.push(`Followers: ${followers}`);
      if (reach30d) foundParts.push(`30d Reach: ${reach30d}`);
      if (views30d) foundParts.push(`Views: ${views30d}`);

      setScreenshotSuccess(
        foundParts.length > 0
          ? `Synced from screenshot (${foundParts.join(' · ')})`
          : detectedSummary || 'Synced Instagram screenshot details.'
      );
    } catch (err) {
      setScreenshotError(
        err instanceof Error
          ? err.message
          : 'Could not read Instagram screenshot. Please try a clearer image.'
      );
    } finally {
      setScreenshotParsing(false);
    }
  }, []);

  const handleResetProfile = () => {
    const fresh = resetCreatorProfile();
    setProfile(fresh);
    setScreenshotSuccess(null);
    setScreenshotError(null);
  };

  const openWorkModal = (campaignType?: CampaignType) => {
    setSelectedBookingType(campaignType);
    setIsWorkModalOpen(true);
  };

  const openSetup = (tab: SetupTab) => {
    setSetupInitialTab(tab);
    setIsSetupOpen(true);
  };

  const scrollToWork = () => {
    const target = document.getElementById('my-work');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const cleanHandle = normalizeInstagramHandle(profile.instagramHandle);
  const igHref = buildInstagramProfileUrl(
    profile.instagramHandle,
    profile.instagramProfileUrl
  );

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#3A2026]">
      <Navbar
        creatorName={profile.creatorName}
        instagramHandle={profile.instagramHandle}
        instagramProfileUrl={profile.instagramProfileUrl}
        hasProducts={profile.products.length > 0}
        onWorkWithMe={() => openWorkModal()}
      />

      <main className="flex-1">
        <HeroSection
          profile={profile}
          onWorkWithMe={() => openWorkModal()}
          onSeeMyWork={scrollToWork}
        />

        <StoryReachSection
          profile={profile}
          instagramConnected={authStatus.connected}
          instagramSyncing={instagramSyncing}
          screenshotParsing={screenshotParsing}
          screenshotSuccess={screenshotSuccess}
          screenshotError={screenshotError}
          onWorkWithMe={() => openWorkModal()}
          onRefreshInstagram={syncLiveInstagramDashboard}
          onUploadScreenshot={handleUploadScreenshot}
          onOpenSyncStats={() => openSetup('instagram')}
        />

        <WorkShowcase3D
          collaborations={profile.collaborations}
          instagramHandle={cleanHandle}
          onAddCollaboration={() => openSetup('collaborations')}
          onBookFormat={(type) => openWorkModal(type)}
        />

        <FutureShopSection
          products={profile.products}
          creatorName={profile.creatorName}
        />
      </main>

      {/* Minimal, clean editorial footer */}
      <footer className="bg-white border-t border-[var(--accent-border)] transition-colors duration-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[#7A5962]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-display text-lg font-semibold text-[#3A2026]">
              {profile.creatorName}
            </span>
            <span aria-hidden="true">·</span>
            <a
              href={igHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[var(--accent-text)] hover:opacity-80 transition-opacity"
            >
              <InstagramGlyph className="w-4 h-4" />
              <span>@{cleanHandle}</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => openWorkModal()}
              className="font-medium text-[#3A2026] hover:text-[var(--accent)] transition-colors cursor-pointer py-1.5"
            >
              Work With Me
            </button>
            <button
              type="button"
              onClick={() => openSetup('instagram')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7A5962] hover:text-[#3A2026] transition-colors cursor-pointer py-1.5"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Creator Setup &amp; Products</span>
            </button>
          </div>
        </div>
      </footer>

      <WorkWithMeModal
        isOpen={isWorkModalOpen}
        creatorName={profile.creatorName}
        instagramHandle={profile.instagramHandle}
        initialCampaignType={selectedBookingType}
        onClose={() => setIsWorkModalOpen(false)}
      />

      <CreatorSetupDrawer
        isOpen={isSetupOpen}
        initialTab={setupInitialTab}
        profile={profile}
        authStatus={authStatus}
        instagramConnecting={instagramConnecting}
        instagramSyncing={instagramSyncing}
        instagramError={instagramError}
        instagramNeedsSetup={instagramNeedsSetup}
        screenshotParsing={screenshotParsing}
        screenshotSuccess={screenshotSuccess}
        screenshotError={screenshotError}
        syncedReels={syncedReels}
        onConnectInstagram={handleDirectInstagramConnect}
        onRefreshInstagram={syncLiveInstagramDashboard}
        onDisconnectInstagram={handleDisconnectInstagram}
        onUploadScreenshot={handleUploadScreenshot}
        onUpdateProfile={handleUpdateProfile}
        onResetProfile={handleResetProfile}
        onClose={() => setIsSetupOpen(false)}
      />
    </div>
  );
}
