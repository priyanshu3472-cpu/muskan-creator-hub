import React, { useCallback, useState } from 'react';
import type { CreatorHubState, StoreProduct } from './data/muskaanData';
import {
  addToCart,
  calculateCartTotals,
  loadHubState,
  removeFromCart,
  resetHubState,
  saveHubState,
  updateCartQuantity,
  type CartItem,
  type StoreFilter,
} from './utils/storeLogic';
import { Navbar } from './components/Navbar';
import { MenuDrawer } from './components/MenuDrawer';
import { HeroSection } from './components/HeroSection';
import { StoreSection } from './components/StoreSection';
import { CartDrawer } from './components/CartDrawer';
import { MediaKitSection } from './components/MediaKitSection';
import { CollaborationsSection } from './components/CollaborationsSection';
import { WorkWithMeSection } from './components/WorkWithMeSection';
import { CreatorModeDrawer } from './components/CreatorModeDrawer';
import { Footer } from './components/Footer';

export default function App() {
  const [profile, setProfile] = useState<CreatorHubState>(() => loadHubState());
  const [storeFilter, setStoreFilter] = useState<StoreFilter>('all');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [creatorMode, setCreatorMode] = useState(false);
  const [isCreatorEditorOpen, setIsCreatorEditorOpen] = useState(false);

  const navigateToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleShopStore = useCallback(
    (filter: StoreFilter = 'all') => {
      setStoreFilter(filter);
      navigateToSection('store');
    },
    [navigateToSection]
  );

  const handleAddToCart = useCallback((product: StoreProduct) => {
    setCart((prev) => addToCart(prev, product));
  }, []);

  const handleUpdateQuantity = useCallback((productId: string, delta: number) => {
    setCart((prev) => updateCartQuantity(prev, productId, delta));
  }, []);

  const handleRemoveItem = useCallback((productId: string) => {
    setCart((prev) => removeFromCart(prev, productId));
  }, []);

  const handleUpdateProfile = useCallback((next: CreatorHubState) => {
    setProfile(next);
    saveHubState(next);
  }, []);

  const handleDeleteProduct = useCallback((productId: string) => {
    setProfile((prev) => {
      const next = {
        ...prev,
        products: prev.products.filter((p) => p.id !== productId),
      };
      saveHubState(next);
      return next;
    });
  }, []);

  const handleDeleteCollaboration = useCallback((collabId: string) => {
    setProfile((prev) => {
      const next = {
        ...prev,
        collaborations: prev.collaborations.filter((c) => c.id !== collabId),
      };
      saveHubState(next);
      return next;
    });
  }, []);

  const handleResetDefaults = useCallback(() => {
    const fresh = resetHubState();
    setProfile(fresh);
  }, []);

  const cartTotals = calculateCartTotals(cart);

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF5F7] text-[#1F1A1C]">
      <Navbar
        creatorName={profile.creatorName}
        cartCount={cartTotals.itemCount}
        creatorMode={creatorMode}
        onShopStore={() => handleShopStore('all')}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenMenu={() => setIsMenuOpen(true)}
        onNavigate={navigateToSection}
      />

      <main className="flex-1">
        <HeroSection
          profile={profile}
          onShopStore={handleShopStore}
          onNavigate={navigateToSection}
        />

        <StoreSection
          products={profile.products}
          activeFilter={storeFilter}
          cartCount={cartTotals.itemCount}
          cartSubtotalInr={cartTotals.subtotalInr}
          creatorMode={creatorMode}
          onFilterChange={setStoreFilter}
          onAddToCart={handleAddToCart}
          onOpenCart={() => setIsCartOpen(true)}
          onOpenCreatorEditor={() => setIsCreatorEditorOpen(true)}
          onDeleteProduct={handleDeleteProduct}
        />

        <MediaKitSection metrics={profile.metrics} />

        <CollaborationsSection
          collaborations={profile.collaborations}
          creatorMode={creatorMode}
          onOpenCreatorEditor={() => setIsCreatorEditorOpen(true)}
          onDeleteCollaboration={handleDeleteCollaboration}
        />

        <WorkWithMeSection
          creatorName={profile.creatorName}
          handle={profile.handle}
        />
      </main>

      <Footer
        creatorName={profile.creatorName}
        handle={profile.handle}
        instagramUrl={profile.instagramUrl}
        onNavigate={navigateToSection}
      />

      <MenuDrawer
        isOpen={isMenuOpen}
        creatorName={profile.creatorName}
        handle={profile.handle}
        creatorMode={creatorMode}
        onClose={() => setIsMenuOpen(false)}
        onNavigate={navigateToSection}
        onToggleCreatorMode={() => setCreatorMode((prev) => !prev)}
        onOpenCreatorEditor={() => {
          setCreatorMode(true);
          setIsCreatorEditorOpen(true);
        }}
      />

      <CartDrawer
        isOpen={isCartOpen}
        items={cart}
        onClose={() => setIsCartOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
      />

      <CreatorModeDrawer
        isOpen={isCreatorEditorOpen}
        profile={profile}
        onClose={() => setIsCreatorEditorOpen(false)}
        onUpdateProfile={handleUpdateProfile}
        onResetDefaults={handleResetDefaults}
      />
    </div>
  );
}
