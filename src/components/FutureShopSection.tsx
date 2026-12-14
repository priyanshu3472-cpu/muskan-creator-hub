import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { CreatorProduct } from '../data/creatorConfig';
import { formatInr } from '../utils/inquiryBuilder';

interface FutureShopSectionProps {
  products: CreatorProduct[];
  creatorName: string;
}

/**
 * Automatically appears once Muskan adds her own products via Creator Setup or creatorConfig.ts.
 * Keeps the bio hub minimal and uncluttered until products are launched.
 */
export function FutureShopSection({
  products,
  creatorName,
}: FutureShopSectionProps) {
  if (products.length === 0) return null;

  return (
    <section
      id="my-products"
      className="bg-[#FFF8F9] border-t border-[#F6E2E7] py-18 lg:py-24"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        <div className="max-w-xl mb-10">
          <p className="text-xs font-semibold text-[#C83D58] tracking-wide mb-2">
            Curated by {creatorName}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#3A2026] tracking-tight">
            My Products &amp; Favorites
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <div
              key={product.id}
              className="rounded-2xl bg-white border border-[#F3D4DC] p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#88636D] mb-2">
                  <span>{product.category}</span>
                  <span className="font-mono font-semibold text-[#3A2026] tabular-nums">
                    {formatInr(product.priceInr)}
                  </span>
                </div>
                <h3 className="font-display text-xl font-medium text-[#3A2026]">
                  {product.name}
                </h3>
                {product.note && (
                  <p className="mt-2 text-sm text-[#6E5158] leading-relaxed">
                    {product.note}
                  </p>
                )}
              </div>

              <a
                href={product.productUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#C83D58] hover:text-[#96233A] transition-colors pt-2 border-t border-[#F7E5E9]"
              >
                <span>Shop Product</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
