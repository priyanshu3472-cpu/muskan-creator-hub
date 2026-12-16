import React, { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { StoreProduct } from '../data/muskaanData';
import {
  filterProducts,
  formatInr,
  sanitizeExternalUrl,
  type StoreFilter,
} from '../utils/storeLogic';

interface StoreSectionProps {
  products: readonly StoreProduct[];
  activeFilter: StoreFilter;
  cartCount: number;
  cartSubtotalInr: number;
  creatorMode: boolean;
  onFilterChange: (filter: StoreFilter) => void;
  onAddToCart: (product: StoreProduct) => void;
  onOpenCart: () => void;
  onOpenCreatorEditor: () => void;
  onDeleteProduct: (productId: string) => void;
}

function ProductCard({
  product,
  creatorMode,
  onAddToCart,
  onDeleteProduct,
}: {
  product: StoreProduct;
  creatorMode: boolean;
  onAddToCart: (product: StoreProduct) => void;
  onDeleteProduct: (productId: string) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const handleAdd = () => {
    onAddToCart(product);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1400);
  };

  const handleCopyPromo = async () => {
    if (!product.promoCode) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(product.promoCode);
      }
    } catch {
      // Ignore clipboard failures in restricted environments
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <article
      data-testid={`product-card-${product.id}`}
      className="bg-white rounded-2xl border border-[#F3D5DC] overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-20px_rgba(216,58,86,0.35)]"
    >
      {/* Product Image Container (4:3 uniform) */}
      <div className="relative aspect-[4/3] bg-[#FFF5F7] overflow-hidden">
        {!imgFailed && product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#FFF5F7] to-[#FCE7EB] flex flex-col items-center justify-center p-4 text-center">
            <Sparkles className="w-7 h-7 text-[#D83A56] mb-1.5" />
            <span className="text-xs font-medium text-[#66575D] line-clamp-2">
              {product.title}
            </span>
          </div>
        )}

        {creatorMode && (
          <button
            type="button"
            onClick={() => onDeleteProduct(product.id)}
            aria-label={`Remove ${product.title}`}
            className="absolute top-2.5 right-2.5 min-w-[36px] min-h-[36px] rounded-lg bg-white/95 border border-[#F3D5DC] text-[#B42843] hover:bg-[#D83A56] hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Product Body */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col">
        <p className="text-xs font-semibold text-[#D83A56] tracking-wide">
          {product.kind === 'own' ? 'Own Brand' : 'Collab Pick'}
        </p>

        <h3 className="mt-1 font-sans text-base font-semibold text-[#1F1A1C] leading-snug">
          {product.title}
        </h3>

        <p className="mt-1 text-xs sm:text-sm text-[#66575D] leading-relaxed line-clamp-2 flex-1">
          {product.note}
        </p>

        <div className="mt-3 pt-3 border-t border-[#F3D5DC]/70 flex items-center justify-between gap-2">
          <span className="font-mono text-base font-semibold text-[#1F1A1C] tabular-nums">
            {formatInr(product.priceInr)}
          </span>

          {product.kind === 'collab' && product.promoCode && (
            <button
              type="button"
              onClick={handleCopyPromo}
              data-testid={`copy-promo-${product.id}`}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] rounded-full bg-[#FFF5F7] border border-[#F3D5DC] hover:border-[#D83A56] text-[11px] font-mono font-semibold text-[#9E243B] transition-colors cursor-pointer whitespace-nowrap"
            >
              {copiedCode ? (
                <>
                  <Check className="w-3 h-3" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>{product.promoCode}</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Action CTA */}
        <div className="mt-3">
          {product.kind === 'own' ? (
            <button
              type="button"
              onClick={handleAdd}
              data-testid={`add-to-cart-${product.id}`}
              className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                justAdded
                  ? 'bg-[#1F1A1C] text-white'
                  : 'bg-[#D83A56] hover:bg-[#BF2D48] text-white'
              }`}
            >
              {justAdded ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Added to Bag</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add to Cart</span>
                </>
              )}
            </button>
          ) : (
            <a
              href={sanitizeExternalUrl(product.shopUrl || '')}
              target="_blank"
              rel="noopener noreferrer"
              referrerPolicy="no-referrer"
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#D83A56] hover:bg-[#BF2D48] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>Shop Collab</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export function StoreSection({
  products,
  activeFilter,
  cartCount,
  cartSubtotalInr,
  creatorMode,
  onFilterChange,
  onAddToCart,
  onOpenCart,
  onOpenCreatorEditor,
  onDeleteProduct,
}: StoreSectionProps) {
  const visibleProducts = filterProducts(products, activeFilter);

  const tabs: Array<{ id: StoreFilter; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'own', label: 'My Store (Own Products)' },
    { id: 'collab', label: 'Collab & Affiliate Picks' },
  ];

  return (
    <section
      id="store"
      className="scroll-mt-20 py-12 sm:py-16 bg-white border-b border-[#F3D5DC]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1A1C]">
              My Store &amp; Collab Picks
            </h2>
            <p className="mt-1.5 text-sm text-[#66575D] max-w-xl">
              Shop boutique favorites by Muskaan or explore tested beauty &amp; fashion
              picks with creator promo codes.
            </p>
          </div>

          {creatorMode && (
            <button
              type="button"
              onClick={onOpenCreatorEditor}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#FFF5F7] border border-[#D83A56] text-xs font-semibold text-[#D83A56] hover:bg-[#FCE7EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </button>
          )}
        </div>

        {/* Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter storefront products"
          className="mt-6 flex flex-wrap items-center gap-2"
        >
          {tabs.map((tab) => {
            const selected = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onFilterChange(tab.id)}
                className={`px-4 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  selected
                    ? 'bg-[#FCE7EB] text-[#9E243B] font-semibold border border-[#EAB6C2]'
                    : 'bg-[#FFF5F7] text-[#66575D] border border-[#F3D5DC] hover:text-[#1F1A1C]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Product Grid */}
        {visibleProducts.length === 0 ? (
          <div className="mt-8 p-8 rounded-2xl bg-[#FFF5F7] border border-[#F3D5DC] text-center">
            <p className="text-sm font-medium text-[#1F1A1C]">
              No products in this filter yet.
            </p>
            <button
              type="button"
              onClick={() => onFilterChange('all')}
              className="mt-3 px-4 py-2 min-h-[40px] rounded-xl bg-white border border-[#F3D5DC] text-xs font-semibold text-[#D83A56] cursor-pointer"
            >
              View All Products
            </button>
          </div>
        ) : (
          <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {visibleProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                creatorMode={creatorMode}
                onAddToCart={onAddToCart}
                onDeleteProduct={onDeleteProduct}
              />
            ))}
          </div>
        )}

        {/* Quick Cart Summary Bar (matches mockup inline summary pill) */}
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={onOpenCart}
            data-testid="inline-cart-summary"
            className="inline-flex items-center gap-2.5 px-5 py-3 min-h-[44px] rounded-full bg-[#FFF5F7] border border-[#F3D5DC] hover:border-[#D83A56] text-xs sm:text-sm font-semibold text-[#1F1A1C] shadow-xs transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-[#D83A56]" />
            <span className="tabular-nums">
              Cart ({cartCount} {cartCount === 1 ? 'Item' : 'Items'}) ·{' '}
              {formatInr(cartSubtotalInr)}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
