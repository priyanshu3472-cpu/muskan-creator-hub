import React, { useEffect, useState } from 'react';
import { Plus, RotateCcw, X } from 'lucide-react';
import type {
  BrandCollaboration,
  CreatorHubState,
  ProductKind,
  StoreProduct,
} from '../data/muskaanData';

interface CreatorModeDrawerProps {
  isOpen: boolean;
  profile: CreatorHubState;
  onClose: () => void;
  onUpdateProfile: (next: CreatorHubState) => void;
  onResetDefaults: () => void;
}

export function CreatorModeDrawer({
  isOpen,
  profile,
  onClose,
  onUpdateProfile,
  onResetDefaults,
}: CreatorModeDrawerProps) {
  const [activeTab, setActiveTab] = useState<'product' | 'collab'>('product');

  // New Product form state
  const [prodTitle, setProdTitle] = useState('');
  const [prodNote, setProdNote] = useState('');
  const [prodPrice, setProdPrice] = useState('799');
  const [prodKind, setProdKind] = useState<ProductKind>('own');
  const [prodPromo, setProdPromo] = useState('');
  const [prodError, setProdError] = useState('');

  // New Collaboration form state
  const [collabBrand, setCollabBrand] = useState('');
  const [collabDeliverable, setCollabDeliverable] = useState('Reel + Story');
  const [collabHighlight, setCollabHighlight] = useState('');
  const [collabError, setCollabError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(prodPrice);
    if (!prodTitle.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      setProdError('Enter a product title and valid price in ₹.');
      return;
    }

    const newProduct: StoreProduct = {
      id: `custom-prod-${Date.now()}`,
      title: prodTitle.trim(),
      note:
        prodNote.trim() ||
        'Curated favorite added by Muskaan in Creator Mode.',
      priceInr: Math.round(numericPrice),
      kind: prodKind,
      brandLabel: prodKind === 'own' ? 'Own Brand' : 'Collab Pick',
      promoCode:
        prodKind === 'collab' && prodPromo.trim()
          ? prodPromo.trim().toUpperCase()
          : undefined,
      shopUrl: profile.instagramUrl,
      imageUrl:
        prodKind === 'own'
          ? '/src/assets/images/product_rose_face_oil_1797416764965.jpg'
          : '/src/assets/images/product_niacinamide_mist_1797416768406.jpg',
    };

    onUpdateProfile({
      ...profile,
      products: [newProduct, ...profile.products],
    });
    setProdTitle('');
    setProdNote('');
    setProdPromo('');
    setProdError('');
    onClose();
  };

  const handleAddCollab = (e: React.FormEvent) => {
    e.preventDefault();
    if (!collabBrand.trim() || !collabHighlight.trim()) {
      setCollabError('Enter brand name and a short campaign highlight.');
      return;
    }

    const newCollab: BrandCollaboration = {
      id: `custom-collab-${Date.now()}`,
      brandName: collabBrand.trim(),
      deliverable: collabDeliverable.trim() || 'Reel + Story',
      highlight: collabHighlight.trim(),
      linkUrl: profile.instagramUrl,
    };

    onUpdateProfile({
      ...profile,
      collaborations: [newCollab, ...profile.collaborations],
    });
    setCollabBrand('');
    setCollabHighlight('');
    setCollabError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1F1A1C]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Creator Mode Editor"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="w-full max-w-md h-full bg-white border-l border-[#F3D5DC] shadow-2xl flex flex-col">
        <div className="px-5 py-4 border-b border-[#F3D5DC] flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-[#D83A56]">
              Creator Mode (Saved Locally)
            </p>
            <h2 className="font-display text-xl font-semibold text-[#1F1A1C]">
              Manage Store &amp; Collabs
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Creator Mode Editor"
            className="min-w-[44px] min-h-[44px] rounded-xl border border-[#F3D5DC] text-[#66575D] hover:text-[#1F1A1C] inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 pt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('product')}
            className={`flex-1 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold border cursor-pointer ${
              activeTab === 'product'
                ? 'bg-[#FCE7EB] border-[#D83A56] text-[#9E243B]'
                : 'bg-[#FFF5F7] border-[#F3D5DC] text-[#66575D]'
            }`}
          >
            Add Store Product
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('collab')}
            className={`flex-1 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold border cursor-pointer ${
              activeTab === 'collab'
                ? 'bg-[#FCE7EB] border-[#D83A56] text-[#9E243B]'
                : 'bg-[#FFF5F7] border-[#F3D5DC] text-[#66575D]'
            }`}
          >
            Add Brand Collab
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === 'product' ? (
            <form onSubmit={handleAddProduct} className="space-y-4">
              <div>
                <label htmlFor="creator-prod-title" className="block text-xs font-semibold text-[#1F1A1C] mb-1">
                  Product Title
                </label>
                <input
                  id="creator-prod-title"
                  type="text"
                  value={prodTitle}
                  onChange={(e) => setProdTitle(e.target.value)}
                  placeholder="e.g., Festive Kundan Earrings"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#F3D5DC] focus:outline-none focus:border-[#D83A56]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="creator-prod-price" className="block text-xs font-semibold text-[#1F1A1C] mb-1">
                    Price (₹)
                  </label>
                  <input
                    id="creator-prod-price"
                    type="number"
                    min={1}
                    value={prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl border border-[#F3D5DC] focus:outline-none focus:border-[#D83A56]"
                  />
                </div>
                <div>
                  <label htmlFor="creator-prod-kind" className="block text-xs font-semibold text-[#1F1A1C] mb-1">
                    Product Type
                  </label>
                  <select
                    id="creator-prod-kind"
                    value={prodKind}
                    onChange={(e) => setProdKind(e.target.value as ProductKind)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#F3D5DC] bg-white focus:outline-none focus:border-[#D83A56]"
                  >
                    <option value="own">Own Brand</option>
                    <option value="collab">Collab Pick</option>
                  </select>
                </div>
              </div>

              {prodKind === 'collab' && (
                <div>
                  <label htmlFor="creator-prod-promo" className="block text-xs font-semibold text-[#1F1A1C] mb-1">
                    Discount Code (Optional)
                  </label>
                  <input
                    id="creator-prod-promo"
                    type="text"
                    value={prodPromo}
                    onChange={(e) => setProdPromo(e.target.value)}
                    placeholder="e.g., MUSKAAN20"
                    className="w-full px-3.5 py-2.5 text-sm font-mono uppercase rounded-xl border border-[#F3D5DC] focus:outline-none focus:border-[#D83A56]"
                  />
                </div>
              )}

              <div>
                <label htmlFor="creator-prod-note" className="block text-xs font-semibold text-[#1F1A1C] mb-1">
                  Short Note
                </label>
                <textarea
                  id="creator-prod-note"
                  rows={2}
                  value={prodNote}
                  onChange={(e) => setProdNote(e.target.value)}
                  placeholder="Describe shade, fabric, or why you love it..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#F3D5DC] focus:outline-none focus:border-[#D83A56]"
                />
              </div>

              {prodError && (
                <p role="alert" className="text-xs font-medium text-[#C62846]">
                  {prodError}
                </p>
              )}

              <button
                type="submit"
                data-testid="save-creator-product"
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#D83A56] hover:bg-[#BF2D48] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add to Storefront</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleAddCollab} className="space-y-4">
              <div>
                <label htmlFor="creator-collab-brand" className="block text-xs font-semibold text-[#1F1A1C] mb-1">
                  Brand Name
                </label>
                <input
                  id="creator-collab-brand"
                  type="text"
                  value={collabBrand}
                  onChange={(e) => setCollabBrand(e.target.value)}
                  placeholder="e.g., Dot & Key Skincare"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#F3D5DC] focus:outline-none focus:border-[#D83A56]"
                />
              </div>

              <div>
                <label htmlFor="creator-collab-deliverable" className="block text-xs font-semibold text-[#1F1A1C] mb-1">
                  Deliverable
                </label>
                <input
                  id="creator-collab-deliverable"
                  type="text"
                  value={collabDeliverable}
                  onChange={(e) => setCollabDeliverable(e.target.value)}
                  placeholder="Reel + Story"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#F3D5DC] focus:outline-none focus:border-[#D83A56]"
                />
              </div>

              <div>
                <label htmlFor="creator-collab-highlight" className="block text-xs font-semibold text-[#1F1A1C] mb-1">
                  Campaign Highlight
                </label>
                <textarea
                  id="creator-collab-highlight"
                  rows={3}
                  value={collabHighlight}
                  onChange={(e) => setCollabHighlight(e.target.value)}
                  placeholder="Share results or campaign concept..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#F3D5DC] focus:outline-none focus:border-[#D83A56]"
                />
              </div>

              {collabError && (
                <p role="alert" className="text-xs font-medium text-[#C62846]">
                  {collabError}
                </p>
              )}

              <button
                type="submit"
                data-testid="save-creator-collab"
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#D83A56] hover:bg-[#BF2D48] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Collaboration</span>
              </button>
            </form>
          )}
        </div>

        <div className="p-4 border-t border-[#F3D5DC] bg-[#FFF5F7]">
          <button
            type="button"
            onClick={() => {
              onResetDefaults();
              onClose();
            }}
            className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-white border border-[#F3D5DC] hover:border-[#D83A56] text-xs font-semibold text-[#66575D] hover:text-[#1F1A1C] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Sample Data</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
