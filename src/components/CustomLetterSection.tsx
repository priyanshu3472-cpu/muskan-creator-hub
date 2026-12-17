import React, { useRef, useState } from 'react';
import {
  Check,
  Heart,
  Minus,
  Pause,
  Play,
  Plus,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import {
  CUSTOM_LETTER_PRODUCT,
  type StoreProduct,
} from '../data/muskaanData';
import { formatInr } from '../utils/storeLogic';
import { LetterCheckoutModal } from './LetterCheckoutModal';

interface CustomLetterSectionProps {
  product?: StoreProduct;
  customerUid: string | null;
  customerEmail: string | null;
  onOpenMyOrders: (orderId?: string) => void;
}

export function CustomLetterSection({
  product = CUSTOM_LETTER_PRODUCT,
  customerUid,
  customerEmail,
  onOpenMyOrders,
}: CustomLetterSectionProps) {
  const [quantity, setQuantity] = useState(1);
  const [cartCount, setCartCount] = useState(0);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [isVideoPaused, setIsVideoPaused] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const totalAmount = product.priceInr * quantity;

  const handleBuyNow = () => {
    setIsCheckoutOpen(true);
  };

  const handleAddToCart = () => {
    setCartCount(quantity);
    setIsCheckoutOpen(true);
  };

  const handleOrderCompleted = () => {
    setCartCount(0);
    setQuantity(1);
  };

  const handleToggleVideoPlayback = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play();
      setIsVideoPaused(false);
    } else {
      el.pause();
      setIsVideoPaused(true);
    }
  };

  return (
    <section
      id="custom-letter"
      className="scroll-mt-16 py-14 sm:py-20 bg-[#F4ECE2] border-b border-[#E6D5C8]"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold tracking-wider text-[#8A1538]">
            Handwritten &amp; Mailed Across India · India Post Dispatch
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#220A12] tracking-tight">
            {product.title}
          </h2>
          <p className="text-sm sm:text-base text-[#63454E] max-w-2xl leading-relaxed">
            Send a real handwritten keepsake by post to someone special. Watch our
            step-by-step postal journey, select your copies, and click Buy Now or Add to
            Cart to begin.
          </p>
        </div>

        <article className="bg-[#FFFDF9] rounded-[24px] border border-[#D4AF37]/40 overflow-hidden shadow-[0_24px_54px_-30px_rgba(36,6,16,0.3)] grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Animated Process Video Showcase (1:1 matching 6-stage Studio frames) */}
          <div className="lg:col-span-6 relative aspect-square bg-[#240610] overflow-hidden">
            {!videoFailed ? (
              <>
                <video
                  ref={videoRef}
                  src="/assets/letter_journey.mp4"
                  poster="/assets/letter_journey_poster.jpg"
                  data-testid="letter-process-video"
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="auto"
                  aria-label="6-step Physical Letter Studio journey: order received, print and prepare, pack and dispatch with India Post, secure delivery, live tracking, and delivered with love"
                  onError={() => setVideoFailed(true)}
                  onPlay={() => setIsVideoPaused(false)}
                  onPause={() => setIsVideoPaused(true)}
                  className="w-full h-full object-cover"
                />

                <button
                  type="button"
                  onClick={handleToggleVideoPlayback}
                  aria-label={isVideoPaused ? 'Play journey video' : 'Pause journey video'}
                  data-testid="letter-video-toggle-btn"
                  className="absolute bottom-3 right-3 w-10 h-10 rounded-full bg-[#240610]/75 hover:bg-[#240610] text-[#FAF4ED] border border-[#D4AF37]/45 backdrop-blur-xs inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  {isVideoPaused ? (
                    <Play className="w-4 h-4 translate-x-0.5 text-[#E8CA6E]" />
                  ) : (
                    <Pause className="w-4 h-4 text-[#E8CA6E]" />
                  )}
                </button>
              </>
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#3A0C1D] to-[#240610] flex flex-col items-center justify-center p-8 text-center">
                <Sparkles className="w-9 h-9 text-[#E8CA6E] mb-2" />
                <span className="font-display text-xl font-semibold text-[#FAF4ED]">
                  {product.title}
                </span>
              </div>
            )}
          </div>

          {/* Right Compact Purchase Panel */}
          <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-baseline justify-between gap-3 pb-4 border-b border-[#E6D5C8]">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#8A1538]">
                  <span>300 GSM Cotton Paper</span>
                  <span aria-hidden="true">·</span>
                  <span>Wax-Sealed Envelope</span>
                  <span aria-hidden="true">·</span>
                  <span>India Post</span>
                </div>
                <span
                  data-testid="custom-letter-price"
                  className="font-mono text-2xl font-bold text-[#220A12] tabular-nums shrink-0"
                >
                  {formatInr(product.priceInr)}
                </span>
              </div>

              <p className="text-sm text-[#63454E] leading-relaxed">{product.note}</p>

              <div className="py-3.5 px-4 rounded-2xl bg-[#FAF4ED] border border-[#E6D5C8] space-y-1.5 text-xs text-[#63454E]">
                <p className="font-semibold text-[#8A1538]">Quick 4-Step Order Flow</p>
                <p>
                  1. Your details · 2. Your letter message · 3. Loved one&apos;s postal
                  address · 4. Pay {formatInr(totalAmount)} via UPI card — then we pack
                  &amp; mail it by post.
                </p>
              </div>
            </div>

            <div className="space-y-4 pt-3 border-t border-[#E6D5C8]">
              {/* Quantity & Total Row */}
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#220A12]">
                    Letter Copies
                  </p>
                  <p className="text-[11px] text-[#63454E] font-mono tabular-nums">
                    Total: {formatInr(totalAmount)}
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease letter quantity"
                    className="w-9 h-9 rounded-xl bg-white border border-[#E6D5C8] hover:border-[#8A1538] text-[#220A12] inline-flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span
                    data-testid="letter-quantity-value"
                    className="font-mono text-sm font-bold text-[#220A12] w-6 text-center tabular-nums"
                  >
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                    aria-label="Increase letter quantity"
                    className="w-9 h-9 rounded-xl bg-white border border-[#E6D5C8] hover:border-[#8A1538] text-[#220A12] inline-flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Action Buttons: Buy Now & Add to Cart */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleBuyNow}
                  data-testid="buy-letter-btn"
                  className="min-h-[48px] px-5 py-3 rounded-xl bg-gradient-to-r from-[#8A1538] to-[#6E0F2C] hover:from-[#720F2C] hover:to-[#560A20] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer shadow-[0_12px_24px_-12px_rgba(138,21,56,0.65)] whitespace-nowrap"
                >
                  <Heart className="w-4 h-4 text-[#E8CA6E] shrink-0" />
                  <span>Buy Now · {formatInr(totalAmount)}</span>
                </button>

                <button
                  type="button"
                  onClick={handleAddToCart}
                  data-testid="add-to-cart-btn"
                  className="min-h-[48px] px-5 py-3 rounded-xl bg-[#FAF4ED] border border-[#D4AF37]/60 hover:border-[#8A1538] text-[#220A12] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {cartCount > 0 ? (
                    <>
                      <Check className="w-4 h-4 text-[#8A1538] shrink-0" />
                      <span>In Cart ({cartCount}) · Checkout</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4 text-[#8A1538] shrink-0" />
                      <span>Add to Cart</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </article>
      </div>

      <LetterCheckoutModal
        isOpen={isCheckoutOpen}
        product={product}
        quantity={quantity}
        onChangeQuantity={setQuantity}
        onOrderCompleted={handleOrderCompleted}
        customerUid={customerUid}
        customerEmail={customerEmail}
        onOpenMyOrders={onOpenMyOrders}
        onClose={() => setIsCheckoutOpen(false)}
      />
    </section>
  );
}
