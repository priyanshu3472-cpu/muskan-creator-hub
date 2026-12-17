import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { CUSTOM_LETTER_PRODUCT, DEFAULT_HUB_STATE } from './data/muskaanData';
import { auth } from './firebase';
import { AboutSection } from './components/AboutSection';
import { CustomLetterSection } from './components/CustomLetterSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { MenuDrawer } from './components/MenuDrawer';
import { Navbar } from './components/Navbar';
import { ProfileModal } from './components/ProfileModal';
import { WorkWithMeModal } from './components/WorkWithMeModal';

export default function App() {
  const profile = DEFAULT_HUB_STATE;
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isWorkWithMeOpen, setIsWorkWithMeOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [profileFocusOrderId, setProfileFocusOrderId] = useState<string | undefined>(
    undefined
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const navigateToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleOpenProfile = useCallback((focusOrderId?: string) => {
    setProfileFocusOrderId(focusOrderId);
    setIsProfileOpen(true);
  }, []);

  const signedInLabel = user
    ? (user.displayName?.split(' ')[0] || user.email?.split('@')[0] || 'Account')
    : null;

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#FAF4ED] text-[#220A12] app-shell-root">
        <Navbar
          creatorName={profile.creatorName}
          signedInLabel={signedInLabel}
          onNavigate={navigateToSection}
          onOpenWorkWithMe={() => setIsWorkWithMeOpen(true)}
          onOpenProfile={() => handleOpenProfile()}
          onOpenMenu={() => setIsMenuOpen(true)}
        />

        <main className="flex-1">
          <HeroSection
            profile={profile}
            onNavigate={navigateToSection}
            onOpenWorkWithMe={() => setIsWorkWithMeOpen(true)}
          />

          <CustomLetterSection
            product={profile.products[0] ?? CUSTOM_LETTER_PRODUCT}
            customerUid={user?.uid ?? null}
            customerEmail={user?.email ?? null}
            onOpenMyOrders={(orderId) => handleOpenProfile(orderId)}
          />

          <AboutSection
            creatorName={profile.creatorName}
            handle={profile.handle}
            instagramUrl={profile.instagramUrl}
            metrics={profile.metrics}
          />
        </main>

        <Footer
          creatorName={profile.creatorName}
          handle={profile.handle}
          instagramUrl={profile.instagramUrl}
          onNavigate={navigateToSection}
          onOpenWorkWithMe={() => setIsWorkWithMeOpen(true)}
          onOpenProfile={() => handleOpenProfile()}
        />

        <MenuDrawer
          isOpen={isMenuOpen}
          creatorName={profile.creatorName}
          handle={profile.handle}
          signedInLabel={signedInLabel}
          onClose={() => setIsMenuOpen(false)}
          onNavigate={navigateToSection}
          onOpenWorkWithMe={() => setIsWorkWithMeOpen(true)}
          onOpenProfile={() => handleOpenProfile()}
        />

        <WorkWithMeModal
          isOpen={isWorkWithMeOpen}
          creatorName={profile.creatorName}
          handle={profile.handle}
          instagramUrl={profile.instagramUrl}
          onClose={() => setIsWorkWithMeOpen(false)}
        />

        <ProfileModal
          isOpen={isProfileOpen}
          user={user}
          authReady={authReady}
          initialFocusOrderId={profileFocusOrderId}
          onClose={() => setIsProfileOpen(false)}
        />
      </div>
    </ErrorBoundary>
  );
}
