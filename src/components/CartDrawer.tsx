import React, { useEffect, useState } from 'react';
import { Check, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import {
  calculateCartTotals,
  formatInr,
  validateCheckoutForm,
  type CartItem,
} from '../utils/storeLogic';

interface CartDrawerProps {
  isOpen: boolean;
  items: readonly CartItem[];
  onClose: () => void;
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
}

export function CartDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [phoneOrWhatsapp, setPhoneOrWhatsapp] = useState('');
  const [addressNote, setAddressNote] = useState('');
  const [errors, setErrors] = useState<{
    customerName?: string;
    phoneOrWhatsapp?: string;
    addressNote?: string;
  }>({});
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderRef: string;
    customerName: string;
    totalInr: number;
    itemCount: number;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const totals = calculateCartTotals(items);

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateCheckoutForm({
      customerName,
      phoneOrWhatsapp,
      addressNote,
    });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    const orderRef = `MK-${Math.floor(1000 + Math.random() * 9000)}`;
    setConfirmedOrder({
      orderRef,
      customerName: customerName.trim(),
      totalInr: totals.subtotalInr,
      itemCount: totals.itemCount,
    });
    onClearCart();
    setCustomerName('');
    setPhoneOrWhatsapp('');
    setAddressNote('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1F1A1C]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="w-full max-w-md h-full bg-white border-l border-[#F3D5DC] shadow-2xl flex flex-col">
        <div className="px-5 py-4 border-b border-[#F3D5DC] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#D83A56]" />
            <h2 className="font-display text-xl font-semibold text-[#1F1A1C]">
              Your Bag ({totals.itemCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="min-w-[44px] min-h-[44px] rounded-xl border border-[#F3D5DC] text-[#66575D] hover:text-[#1F1A1C] inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmedOrder ? (
          <div
            data-testid="order-confirmation-box"
            className="flex-1 p-6 flex flex-col justify-center space-y-4"
          >
            <div className="p-5 rounded-2xl bg-[#FFF5F7] border border-[#F3D5DC] space-y-2">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#D83A56]">
                <Check className="w-4 h-4" />
                <span>Order Inquiry Confirmed · #{confirmedOrder.orderRef}</span>
              </div>
              <p className="text-sm text-[#1F1A1C]">
                Thank you, <span className="font-semibold">{confirmedOrder.customerName}</span>!
                Your request for {confirmedOrder.itemCount}{' '}
                {confirmedOrder.itemCount === 1 ? 'item' : 'items'} totaling{' '}
                <span className="font-mono font-semibold tabular-nums">
                  {formatInr(confirmedOrder.totalInr)}
                </span>{' '}
                has been received.
              </p>
              <p className="text-xs text-[#66575D]">
                Muskaan&apos;s boutique team will message you on WhatsApp to confirm size
                &amp; dispatch tracking.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setConfirmedOrder(null);
                onClose();
              }}
              className="w-full min-h-[44px] px-4 py-3 rounded-xl bg-[#D83A56] text-white text-sm font-semibold cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex-1 p-6 flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#FFF5F7] border border-[#F3D5DC] flex items-center justify-center">
              <ShoppingBag className="w-5 h-5 text-[#D83A56]" />
            </div>
            <p className="font-display text-lg font-semibold text-[#1F1A1C]">
              Your shopping bag is empty
            </p>
            <p className="text-sm text-[#66575D] max-w-xs">
              Add Own Brand essentials from Muskaan&apos;s store to request delivery or COD.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#D83A56] text-white text-sm font-semibold cursor-pointer"
            >
              Browse Store
            </button>
          </div>
        ) : (
          <form onSubmit={handlePlaceOrder} noValidate className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {items.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  className="p-3 rounded-2xl bg-[#FFF5F7] border border-[#F3D5DC] flex items-center gap-3"
                >
                  <img
                    src={product.imageUrl}
                    alt={product.title}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-xl object-cover shrink-0 bg-white border border-[#F3D5DC]"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#1F1A1C] truncate">
                      {product.title}
                    </p>
                    <p className="font-mono text-xs font-semibold text-[#D83A56] mt-0.5 tabular-nums">
                      {formatInr(product.priceInr)}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(product.id, -1)}
                        aria-label={`Decrease quantity of ${product.title}`}
                        className="w-7 h-7 rounded-lg bg-white border border-[#F3D5DC] inline-flex items-center justify-center text-[#1F1A1C] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-mono text-xs font-semibold w-5 text-center tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(product.id, 1)}
                        aria-label={`Increase quantity of ${product.title}`}
                        className="w-7 h-7 rounded-lg bg-white border border-[#F3D5DC] inline-flex items-center justify-center text-[#1F1A1C] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(product.id)}
                    aria-label={`Remove ${product.title}`}
                    className="min-w-[36px] min-h-[36px] rounded-lg text-[#8D737C] hover:text-[#D83A56] inline-flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              {/* Simple Order Inquiry Form */}
              <div className="pt-2 border-t border-[#F3D5DC] space-y-3">
                <p className="text-xs font-semibold text-[#1F1A1C]">
                  Delivery &amp; Order Inquiry Details
                </p>

                <div>
                  <label htmlFor="checkout-name" className="block text-xs font-medium text-[#66575D] mb-1">
                    Your Name
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g., Riya Sharma"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-[#F3D5DC] focus:outline-none focus:border-[#D83A56]"
                  />
                  {errors.customerName && (
                    <p role="alert" className="mt-1 text-xs text-[#C62846]">
                      {errors.customerName}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="checkout-phone" className="block text-xs font-medium text-[#66575D] mb-1">
                    Phone / WhatsApp Number
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    value={phoneOrWhatsapp}
                    onChange={(e) => setPhoneOrWhatsapp(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-[#F3D5DC] focus:outline-none focus:border-[#D83A56]"
                  />
                  {errors.phoneOrWhatsapp && (
                    <p role="alert" className="mt-1 text-xs text-[#C62846]">
                      {errors.phoneOrWhatsapp}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="checkout-address" className="block text-xs font-medium text-[#66575D] mb-1">
                    Delivery City / Size Note
                  </label>
                  <textarea
                    id="checkout-address"
                    rows={2}
                    value={addressNote}
                    onChange={(e) => setAddressNote(e.target.value)}
                    placeholder="Size M, Mumbai 400001"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-[#F3D5DC] focus:outline-none focus:border-[#D83A56]"
                  />
                  {errors.addressNote && (
                    <p role="alert" className="mt-1 text-xs text-[#C62846]">
                      {errors.addressNote}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="p-5 border-t border-[#F3D5DC] bg-[#FFF5F7] space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-[#66575D]">Total Amount</span>
                <span
                  data-testid="cart-subtotal-value"
                  className="font-mono text-lg font-semibold text-[#1F1A1C] tabular-nums"
                >
                  {formatInr(totals.subtotalInr)}
                </span>
              </div>
              <button
                type="submit"
                className="w-full min-h-[46px] px-5 py-3 rounded-xl bg-[#D83A56] hover:bg-[#BF2D48] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Place Order Inquiry
              </button>
            </div>
          </form>
        )}
      </aside>
    </div>
  );
}
