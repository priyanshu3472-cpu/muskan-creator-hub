import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Heart,
  ImagePlus,
  Mail,
  MessageCircle,
  Minus,
  PackageSearch,
  Plus,
  QrCode,
  Sparkles,
  Truck,
  Upload,
} from 'lucide-react';
import {
  ADMIN_UPI_ACCOUNT_NAME,
  ADMIN_UPI_ID,
  ADMIN_UPI_QR_IMAGE_URL,
} from '../config/paymentConfig';
import {
  CUSTOM_LETTER_PRODUCT,
  type StoreProduct,
} from '../data/muskaanData';
import {
  submitStoreOrder,
  type SubmitOrderResult,
} from '../services/orderService';
import { processPaymentScreenshotFile } from '../utils/imageUpload';
import {
  formatFileSizeLabel,
  formatPaymentMethodLabel,
  formatPaymentStatusLabel,
  loadSavedCustomerDefaults,
  validateOrderCheckoutForm,
  type OrderCheckoutInput,
  type PaymentMethod,
  type PaymentScreenshotMeta,
} from '../utils/orderLogic';
import { formatInr } from '../utils/storeLogic';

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
  const [letterMessage, setLetterMessage] = useState('');
  const [senderName, setSenderName] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [senderAddress, setSenderAddress] = useState('');
  const [receiverName, setReceiverName] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [receiverAddress, setReceiverAddress] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [utrOrNote, setUtrOrNote] = useState('');
  const [paymentScreenshotUrl, setPaymentScreenshotUrl] = useState('');
  const [paymentScreenshotMeta, setPaymentScreenshotMeta] =
    useState<PaymentScreenshotMeta | null>(null);
  const [processingScreenshot, setProcessingScreenshot] = useState(false);

  const [imgFailed, setImgFailed] = useState(false);
  const [qrImgError, setQrImgError] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [copiedOrderId, setCopiedOrderId] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [errors, setErrors] = useState<
    Partial<Record<keyof OrderCheckoutInput, string>>
  >({});
  const [confirmedOrder, setConfirmedOrder] = useState<
    | (SubmitOrderResult & {
        itemCount: number;
        totalAmount: number;
        senderName: string;
        receiverName: string;
      })
    | null
  >(null);

  const qrCardRef = useRef<HTMLDivElement | null>(null);
  const screenshotInputRef = useRef<HTMLInputElement | null>(null);

  // Pre-fill saved sender defaults when signed in
  useEffect(() => {
    if (!customerUid) return;
    const saved = loadSavedCustomerDefaults(customerUid);
    setSenderName((prev) => prev || saved.senderName);
    setSenderPhone((prev) => prev || saved.senderPhone);
    setSenderEmail((prev) => prev || saved.senderEmail || customerEmail || '');
    setSenderAddress((prev) => prev || saved.senderAddress);
  }, [customerUid, customerEmail]);

  useEffect(() => {
    if (paymentMethod === 'DIRECT_QR') {
      const id = window.requestAnimationFrame(() => {
        qrCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
      return () => window.cancelAnimationFrame(id);
    }
  }, [paymentMethod]);

  const totalAmount = product.priceInr * quantity;

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(ADMIN_UPI_ID);
      setCopiedUpi(true);
      window.setTimeout(() => setCopiedUpi(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleCopyOrderId = async (orderId: string) => {
    try {
      await navigator.clipboard.writeText(orderId);
      setCopiedOrderId(true);
      window.setTimeout(() => setCopiedOrderId(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleScreenshotSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setProcessingScreenshot(true);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.paymentScreenshotUrl;
      return next;
    });

    try {
      const processed = await processPaymentScreenshotFile(file);
      setPaymentScreenshotUrl(processed.dataUrl);
      setPaymentScreenshotMeta(processed.meta);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not read that screenshot. Please pick a JPG, PNG, or WEBP image.';
      setPaymentScreenshotUrl('');
      setPaymentScreenshotMeta(null);
      setErrors((prev) => ({ ...prev, paymentScreenshotUrl: msg }));
    } finally {
      setProcessingScreenshot(false);
      if (screenshotInputRef.current) {
        screenshotInputRef.current.value = '';
      }
    }
  };

  const handleRemoveScreenshot = () => {
    setPaymentScreenshotUrl('');
    setPaymentScreenshotMeta(null);
    if (screenshotInputRef.current) {
      screenshotInputRef.current.value = '';
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const validation = validateOrderCheckoutForm({
      letterMessage,
      senderName,
      senderPhone,
      senderEmail,
      senderAddress,
      receiverName,
      receiverPhone,
      receiverAddress,
      paymentMethod,
      utrOrNote,
      paymentScreenshotUrl,
      paymentScreenshotMeta,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const result = await submitStoreOrder({
        letterMessage,
        senderName,
        senderPhone,
        senderEmail,
        senderAddress,
        receiverName,
        receiverPhone,
        receiverAddress,
        items: [{ product, quantity }],
        totalAmount,
        paymentMethod,
        utrOrNote,
        paymentScreenshotUrl,
        paymentScreenshotMeta,
        customerUid,
      });

      setConfirmedOrder({
        ...result,
        itemCount: quantity,
        totalAmount,
        senderName: senderName.trim(),
        receiverName: receiverName.trim(),
      });
      setLetterMessage('');
      setReceiverName('');
      setReceiverPhone('');
      setReceiverAddress('');
      setUtrOrNote('');
      setPaymentScreenshotUrl('');
      setPaymentScreenshotMeta(null);
      setPaymentMethod('COD');
      setQuantity(1);
    } catch {
      setSubmitError(
        'Could not place your Custom Letter order right now. Please check your connection and try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      id="custom-letter"
      className="scroll-mt-16 py-14 sm:py-20 bg-[#F4ECE2] border-b border-[#E6D5C8]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold tracking-wider text-[#8A1538]">
            Signature Keepsake Atelier · Handwritten With Love
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#220A12] tracking-tight">
            {product.title}
          </h2>
          <p className="text-sm sm:text-base text-[#63454E] max-w-2xl leading-relaxed">
            Write your heartfelt letter below, fill in Sender and Receiver details, and
            choose Cash on Delivery or Direct Admin UPI QR — crafted cleanly with zero
            decoration clutter.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Sticky Showcase Column */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-[#FFFDF9] rounded-[24px] border border-[#D4AF37]/40 overflow-hidden shadow-[0_24px_54px_-30px_rgba(36,6,16,0.3)]">
            <div className="relative aspect-[4/3] bg-[#3A0C1D] overflow-hidden">
              {!imgFailed && product.imageUrl ? (
                <img
                  src={product.imageUrl}
                  alt={product.title}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#3A0C1D] to-[#240610] flex flex-col items-center justify-center p-8 text-center">
                  <Sparkles className="w-9 h-9 text-[#E8CA6E] mb-2" />
                  <span className="font-display text-xl font-semibold text-[#FAF4ED]">
                    {product.title}
                  </span>
                </div>
              )}

              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#19040B]/70 via-[#19040B]/25 to-transparent" />
              <div className="pointer-events-none absolute bottom-3.5 left-5 right-5 flex items-center justify-between text-[#FAF4ED]">
                <span className="font-display italic text-sm sm:text-base">
                  &ldquo;Sealed with sweetness, written just for you&rdquo;
                </span>
                <Heart className="w-4 h-4 fill-[#E8CA6E]/80 text-[#E8CA6E] shrink-0" />
              </div>
            </div>

            <div className="p-6 space-y-5">
              <div className="flex items-baseline justify-between gap-3 pb-4 border-b border-[#E6D5C8]">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#8A1538]">
                  <span>Blush Cotton Paper</span>
                  <span aria-hidden="true">·</span>
                  <span>Rose Envelope</span>
                  <span aria-hidden="true">·</span>
                  <span>Cursive Ink</span>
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
                <p className="font-semibold text-[#8A1538]">What&apos;s Included</p>
                <p>Handwritten cursive letter on 300 GSM blush cotton paper sealed inside a rose envelope and dispatched across India.</p>
              </div>

              {/* Clean Quantity Stepper */}
              <div className="pt-2 border-t border-[#E6D5C8] flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#220A12]">
                    Letter Copies
                  </p>
                  <p className="text-[11px] text-[#63454E]">
                    {formatInr(product.priceInr)} per handwritten letter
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
            </div>
          </aside>

          {/* Right Inline Composer & Order Form */}
          <div className="lg:col-span-7 bg-[#FFFDF9] rounded-[24px] border border-[#E6D5C8] p-6 sm:p-8 shadow-[0_24px_54px_-32px_rgba(36,6,16,0.25)]">
            {confirmedOrder ? (
              <div data-testid="order-confirmation-box" className="space-y-5">
                <div className="p-5 rounded-2xl bg-[#FAF4ED] border border-[#D4AF37]/45 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#8A1538]">
                      <Check className="w-4 h-4 shrink-0" />
                      <span>Custom Letter Order Placed</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopyOrderId(confirmedOrder.orderId)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-[#E6D5C8] font-mono text-xs font-semibold text-[#220A12] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{confirmedOrder.orderId}</span>
                      <Copy className="w-3 h-3 text-[#8A1538] shrink-0" />
                    </button>
                  </div>

                  {copiedOrderId && (
                    <p className="text-[11px] font-medium text-[#8A1538]">
                      Order ID copied to clipboard
                    </p>
                  )}

                  <p className="text-sm text-[#220A12] leading-relaxed">
                    Thank you,{' '}
                    <span className="font-semibold">{confirmedOrder.senderName}</span>!
                    Your Pookie Custom Letter for{' '}
                    <span className="font-semibold">{confirmedOrder.receiverName}</span>{' '}
                    ({confirmedOrder.itemCount}{' '}
                    {confirmedOrder.itemCount === 1 ? 'letter' : 'letters'} ·{' '}
                    <span className="font-mono font-semibold tabular-nums">
                      {formatInr(confirmedOrder.totalAmount)}
                    </span>
                    ) is saved.
                  </p>

                  <div className="pt-2 border-t border-[#E6D5C8] space-y-1 text-xs text-[#63454E]">
                    <p>
                      <strong className="text-[#220A12]">Payment Method:</strong>{' '}
                      {formatPaymentMethodLabel(confirmedOrder.paymentMethod)}
                    </p>
                    <p>
                      <strong className="text-[#220A12]">Payment Status:</strong>{' '}
                      {formatPaymentStatusLabel(confirmedOrder.paymentStatus)}
                    </p>
                    <p>
                      <strong className="text-[#220A12]">Status:</strong> Pending Admin
                      Approval (track updates inside My Profile &rarr; My Orders)
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <a
                    href={confirmedOrder.mailtoUrl}
                    data-testid="order-email-alert-btn"
                    className="min-h-[46px] px-4 py-3 rounded-xl bg-[#8A1538] hover:bg-[#6E0F2C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <Mail className="w-4 h-4 text-[#E8CA6E]" />
                    <span>Send Order Email Alert</span>
                  </a>

                  <a
                    href={confirmedOrder.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="order-whatsapp-alert-btn"
                    className="min-h-[46px] px-4 py-3 rounded-xl bg-[#240610] hover:bg-[#3A0C1D] text-[#FAF4ED] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-[#E8CA6E]" />
                    <span>Send WhatsApp Alert</span>
                  </a>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenMyOrders(confirmedOrder.orderId)}
                    data-testid="confirmation-track-order-btn"
                    className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-white border border-[#E6D5C8] hover:border-[#8A1538] text-[#220A12] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <PackageSearch className="w-4 h-4 text-[#8A1538]" />
                    <span>View Order in My Profile</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setConfirmedOrder(null)}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FAF4ED] border border-[#E6D5C8] hover:border-[#8A1538] text-xs font-semibold text-[#63454E] hover:text-[#220A12] cursor-pointer"
                  >
                    Write Another Letter
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handlePlaceOrder} noValidate className="space-y-6">
                {/* 1. Letter Message */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="checkout-letter-message"
                      className="text-sm font-semibold text-[#220A12]"
                    >
                      1. Your Letter Message <span className="text-[#8A1538]">*</span>
                    </label>
                    <span className="font-mono text-xs text-[#63454E] tabular-nums">
                      {letterMessage.length}/3000
                    </span>
                  </div>
                  <textarea
                    id="checkout-letter-message"
                    data-testid="checkout-letter-message"
                    rows={4}
                    maxLength={3000}
                    value={letterMessage}
                    onChange={(e) => {
                      setLetterMessage(e.target.value);
                      if (errors.letterMessage) {
                        setErrors((prev) => ({ ...prev, letterMessage: undefined }));
                      }
                    }}
                    placeholder="Write the exact heartfelt message you want handwritten in your Custom Letter..."
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white border border-[#E6D5C8] focus:outline-none focus:border-[#8A1538]"
                  />
                  {errors.letterMessage && (
                    <p role="alert" className="text-xs text-[#8A1538] font-medium">
                      {errors.letterMessage}
                    </p>
                  )}
                </div>

                {/* 2. Sender Details (From) */}
                <div className="pt-4 border-t border-[#E6D5C8] space-y-3.5">
                  <p className="text-sm font-semibold text-[#220A12]">
                    2. Sender Details (From)
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label
                        htmlFor="checkout-sender-name"
                        className="block text-xs font-medium text-[#63454E] mb-1"
                      >
                        Sender Name <span className="text-[#8A1538]">*</span>
                      </label>
                      <input
                        id="checkout-sender-name"
                        data-testid="checkout-sender-name"
                        type="text"
                        value={senderName}
                        onChange={(e) => setSenderName(e.target.value)}
                        placeholder="Sender full name"
                        className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-[#E6D5C8] focus:outline-none focus:border-[#8A1538]"
                      />
                      {errors.senderName && (
                        <p role="alert" className="mt-1 text-xs text-[#8A1538]">
                          {errors.senderName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="checkout-sender-phone"
                        className="block text-xs font-medium text-[#63454E] mb-1"
                      >
                        Sender Phone / WhatsApp <span className="text-[#8A1538]">*</span>
                      </label>
                      <input
                        id="checkout-sender-phone"
                        data-testid="checkout-sender-phone"
                        type="tel"
                        value={senderPhone}
                        onChange={(e) => setSenderPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-[#E6D5C8] focus:outline-none focus:border-[#8A1538]"
                      />
                      {errors.senderPhone && (
                        <p role="alert" className="mt-1 text-xs text-[#8A1538]">
                          {errors.senderPhone}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-sender-email"
                      className="block text-xs font-medium text-[#63454E] mb-1"
                    >
                      Sender Email (Optional — links order to My Orders)
                    </label>
                    <input
                      id="checkout-sender-email"
                      data-testid="checkout-sender-email"
                      type="email"
                      value={senderEmail}
                      onChange={(e) => setSenderEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-[#E6D5C8] focus:outline-none focus:border-[#8A1538]"
                    />
                    {errors.senderEmail && (
                      <p role="alert" className="mt-1 text-xs text-[#8A1538]">
                        {errors.senderEmail}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-sender-address"
                      className="block text-xs font-medium text-[#63454E] mb-1"
                    >
                      Sender Return Address <span className="text-[#8A1538]">*</span>
                    </label>
                    <textarea
                      id="checkout-sender-address"
                      data-testid="checkout-sender-address"
                      rows={2}
                      value={senderAddress}
                      onChange={(e) => setSenderAddress(e.target.value)}
                      placeholder="House / Flat No., Street, City, PIN Code"
                      className="w-full px-3.5 py-2 text-sm rounded-xl bg-white border border-[#E6D5C8] focus:outline-none focus:border-[#8A1538]"
                    />
                    {errors.senderAddress && (
                      <p role="alert" className="mt-1 text-xs text-[#8A1538]">
                        {errors.senderAddress}
                      </p>
                    )}
                  </div>
                </div>

                {/* 3. Receiver Details (To) */}
                <div className="pt-4 border-t border-[#E6D5C8] space-y-3.5">
                  <p className="text-sm font-semibold text-[#220A12]">
                    3. Receiver Details (To)
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label
                        htmlFor="checkout-receiver-name"
                        className="block text-xs font-medium text-[#63454E] mb-1"
                      >
                        Receiver Name <span className="text-[#8A1538]">*</span>
                      </label>
                      <input
                        id="checkout-receiver-name"
                        data-testid="checkout-receiver-name"
                        type="text"
                        value={receiverName}
                        onChange={(e) => setReceiverName(e.target.value)}
                        placeholder="Receiver full name"
                        className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-[#E6D5C8] focus:outline-none focus:border-[#8A1538]"
                      />
                      {errors.receiverName && (
                        <p role="alert" className="mt-1 text-xs text-[#8A1538]">
                          {errors.receiverName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="checkout-receiver-phone"
                        className="block text-xs font-medium text-[#63454E] mb-1"
                      >
                        Receiver Phone <span className="text-[#8A1538]">*</span>
                      </label>
                      <input
                        id="checkout-receiver-phone"
                        data-testid="checkout-receiver-phone"
                        type="tel"
                        value={receiverPhone}
                        onChange={(e) => setReceiverPhone(e.target.value)}
                        placeholder="+91 98111 22334"
                        className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-[#E6D5C8] focus:outline-none focus:border-[#8A1538]"
                      />
                      {errors.receiverPhone && (
                        <p role="alert" className="mt-1 text-xs text-[#8A1538]">
                          {errors.receiverPhone}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-receiver-address"
                      className="block text-xs font-medium text-[#63454E] mb-1"
                    >
                      Receiver Delivery Address &amp; Pin Code{' '}
                      <span className="text-[#8A1538]">*</span>
                    </label>
                    <textarea
                      id="checkout-receiver-address"
                      data-testid="checkout-receiver-address"
                      rows={2}
                      value={receiverAddress}
                      onChange={(e) => setReceiverAddress(e.target.value)}
                      placeholder="House / Flat No., Street, Landmark, City, PIN Code"
                      className="w-full px-3.5 py-2 text-sm rounded-xl bg-white border border-[#E6D5C8] focus:outline-none focus:border-[#8A1538]"
                    />
                    {errors.receiverAddress && (
                      <p role="alert" className="mt-1 text-xs text-[#8A1538]">
                        {errors.receiverAddress}
                      </p>
                    )}
                  </div>
                </div>

                {/* 4. Payment Option */}
                <div className="pt-4 border-t border-[#E6D5C8] space-y-3">
                  <p className="text-sm font-semibold text-[#220A12]">
                    4. Payment Option
                  </p>

                  <div
                    role="radiogroup"
                    aria-label="Payment method"
                    className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={paymentMethod === 'COD'}
                      onClick={() => {
                        setPaymentMethod('COD');
                        setErrors((prev) => {
                          if (!prev.paymentScreenshotUrl) return prev;
                          const next = { ...prev };
                          delete next.paymentScreenshotUrl;
                          return next;
                        });
                      }}
                      data-testid="payment-option-cod"
                      className={`p-3.5 rounded-2xl border text-left transition-colors flex items-start gap-3 cursor-pointer ${
                        paymentMethod === 'COD'
                          ? 'bg-[#FAF4ED] border-[#8A1538]'
                          : 'bg-white border-[#E6D5C8] hover:border-[#B5892E]'
                      }`}
                    >
                      <Truck className="w-4 h-4 text-[#8A1538] mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#220A12]">
                          Cash on Delivery (COD)
                        </p>
                        <p className="text-[11px] text-[#63454E] mt-0.5">
                          Pay cash upon delivery once approved.
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      role="radio"
                      aria-checked={paymentMethod === 'DIRECT_QR'}
                      onClick={() => setPaymentMethod('DIRECT_QR')}
                      data-testid="payment-option-qr"
                      className={`p-3.5 rounded-2xl border text-left transition-colors flex items-start gap-3 cursor-pointer ${
                        paymentMethod === 'DIRECT_QR'
                          ? 'bg-[#FAF4ED] border-[#8A1538]'
                          : 'bg-white border-[#E6D5C8] hover:border-[#B5892E]'
                      }`}
                    >
                      <QrCode className="w-4 h-4 text-[#8A1538] mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#220A12]">
                          Pay Online via Admin QR Scanner
                        </p>
                        <p className="text-[11px] text-[#63454E] mt-0.5">
                          Scan UPI QR &amp; upload screenshot.
                        </p>
                      </div>
                    </button>
                  </div>

                  {paymentMethod === 'DIRECT_QR' && (
                    <div
                      ref={qrCardRef}
                      data-testid="admin-upi-qr-card"
                      className="p-4 sm:p-5 rounded-2xl bg-[#FAF4ED] border border-[#D4AF37]/45 space-y-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#220A12]">
                          {ADMIN_UPI_ACCOUNT_NAME} · UPI QR
                        </p>
                        <span className="font-mono text-xs font-bold text-[#8A1538] tabular-nums">
                          {formatInr(totalAmount)}
                        </span>
                      </div>

                      <div className="flex flex-col sm:flex-row items-center gap-4 bg-white p-3.5 rounded-xl border border-[#E6D5C8]">
                        {!qrImgError ? (
                          <img
                            src={ADMIN_UPI_QR_IMAGE_URL}
                            alt="Admin UPI QR Scanner"
                            referrerPolicy="no-referrer"
                            onError={() => setQrImgError(true)}
                            className="w-40 h-44 object-contain rounded-lg shrink-0"
                          />
                        ) : (
                          <div className="w-40 h-40 rounded-lg bg-[#FAF4ED] border border-[#E6D5C8] flex flex-col items-center justify-center text-center p-3 shrink-0">
                            <QrCode className="w-10 h-10 text-[#8A1538] mb-1" />
                            <span className="text-[11px] font-semibold text-[#220A12]">
                              Admin UPI ID
                            </span>
                            <span className="text-[11px] font-mono text-[#8A1538] break-all">
                              {ADMIN_UPI_ID}
                            </span>
                          </div>
                        )}

                        <div className="flex-1 space-y-2.5 text-center sm:text-left">
                          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                            <span className="font-mono text-xs font-semibold text-[#220A12]">
                              {ADMIN_UPI_ID}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleCopyUpi()}
                              className="px-2.5 py-1 rounded-lg bg-[#FAF4ED] border border-[#E6D5C8] hover:border-[#8A1538] text-[11px] font-semibold text-[#8A1538] inline-flex items-center gap-1 cursor-pointer"
                            >
                              {copiedUpi ? (
                                <>
                                  <Check className="w-3 h-3" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copy UPI</span>
                                </>
                              )}
                            </button>
                          </div>

                          <p className="text-xs text-[#63454E] leading-relaxed">
                            Scan with GPay, PhonePe, or Paytm to pay{' '}
                            <span className="font-mono font-semibold text-[#220A12]">
                              {formatInr(totalAmount)}
                            </span>
                            , then upload your payment screenshot below.
                          </p>
                        </div>
                      </div>

                      {/* Mandatory Payment Screenshot Upload */}
                      <div className="space-y-1.5">
                        <label
                          htmlFor="checkout-payment-screenshot"
                          className="block text-xs font-semibold text-[#220A12]"
                        >
                          Payment Screenshot <span className="text-[#8A1538]">*</span>
                        </label>

                        <input
                          ref={screenshotInputRef}
                          id="checkout-payment-screenshot"
                          data-testid="payment-screenshot-input"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => void handleScreenshotSelected(e)}
                          className="sr-only"
                        />

                        {!paymentScreenshotUrl ? (
                          <button
                            type="button"
                            disabled={processingScreenshot}
                            onClick={() => screenshotInputRef.current?.click()}
                            data-testid="payment-screenshot-upload-btn"
                            className={`w-full p-3.5 rounded-xl bg-white border border-dashed text-center transition-colors cursor-pointer flex flex-col items-center justify-center gap-1.5 ${
                              errors.paymentScreenshotUrl
                                ? 'border-[#8A1538] bg-[#FDF5F7]'
                                : 'border-[#D4AF37]/60 hover:border-[#8A1538]'
                            }`}
                          >
                            <Upload className="w-4 h-4 text-[#8A1538]" />
                            <span className="text-xs font-semibold text-[#220A12]">
                              {processingScreenshot
                                ? 'Preparing screenshot preview...'
                                : 'Upload UPI Payment Screenshot'}
                            </span>
                            <span className="text-[11px] text-[#63454E]">
                              JPG, PNG, or WEBP · Required for QR orders
                            </span>
                          </button>
                        ) : (
                          <div
                            data-testid="payment-screenshot-preview"
                            className="p-2.5 rounded-xl bg-white border border-[#E6D5C8] flex items-center gap-3"
                          >
                            <img
                              src={paymentScreenshotUrl}
                              alt="Uploaded UPI payment screenshot preview"
                              className="w-16 h-16 rounded-lg object-cover border border-[#E6D5C8] shrink-0 bg-[#FAF4ED]"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-[#220A12] truncate">
                                {paymentScreenshotMeta?.fileName || 'Payment Screenshot'}
                              </p>
                              <p className="text-[11px] text-[#63454E] mt-0.5">
                                {paymentScreenshotMeta
                                  ? `${formatFileSizeLabel(paymentScreenshotMeta.sizeBytes)} · Attached`
                                  : 'Attached'}
                              </p>
                              <div className="mt-1.5 flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => screenshotInputRef.current?.click()}
                                  data-testid="payment-screenshot-change-btn"
                                  className="px-2.5 py-1 rounded-lg bg-[#FAF4ED] border border-[#E6D5C8] hover:border-[#8A1538] text-[11px] font-semibold text-[#220A12] inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <ImagePlus className="w-3 h-3 text-[#8A1538]" />
                                  <span>Change</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={handleRemoveScreenshot}
                                  data-testid="payment-screenshot-remove-btn"
                                  className="px-2.5 py-1 rounded-lg border border-[#E6D5C8] hover:border-[#8A1538] text-[11px] font-semibold text-[#8A1538] cursor-pointer"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        {errors.paymentScreenshotUrl && (
                          <p
                            role="alert"
                            data-testid="payment-screenshot-error"
                            className="text-xs font-medium text-[#8A1538]"
                          >
                            {errors.paymentScreenshotUrl}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="checkout-utr"
                          className="block text-xs font-medium text-[#63454E] mb-1"
                        >
                          UPI Transaction / UTR ID (Optional)
                        </label>
                        <input
                          id="checkout-utr"
                          type="text"
                          value={utrOrNote}
                          onChange={(e) => setUtrOrNote(e.target.value)}
                          placeholder="e.g., 435109281144"
                          className="w-full px-3.5 py-2 text-sm rounded-xl bg-white border border-[#E6D5C8] focus:outline-none focus:border-[#8A1538]"
                        />
                        {errors.utrOrNote && (
                          <p role="alert" className="mt-1 text-xs text-[#8A1538]">
                            {errors.utrOrNote}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {submitError && (
                  <p
                    role="alert"
                    className="p-3 rounded-xl bg-[#FDF0F3] border border-[#8A1538]/25 text-xs font-medium text-[#8A1538]"
                  >
                    {submitError}
                  </p>
                )}

                <div className="pt-4 border-t border-[#E6D5C8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#63454E]">Total Payable</p>
                    <p
                      data-testid="custom-letter-total"
                      className="font-mono text-2xl font-bold text-[#220A12] tabular-nums"
                    >
                      {formatInr(totalAmount)}
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting || processingScreenshot}
                    data-testid="place-order-submit-btn"
                    className="min-h-[48px] px-7 py-3 rounded-xl bg-gradient-to-r from-[#8A1538] to-[#6E0F2C] hover:from-[#720F2C] hover:to-[#560A20] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer shadow-[0_12px_24px_-12px_rgba(138,21,56,0.65)]"
                  >
                    <Heart className="w-4 h-4 text-[#E8CA6E]" />
                    <span>
                      {isSubmitting
                        ? 'Submitting Order...'
                        : processingScreenshot
                        ? 'Processing Screenshot...'
                        : paymentMethod === 'DIRECT_QR'
                        ? `Submit QR Order (${formatInr(totalAmount)})`
                        : `Place COD Order (${formatInr(totalAmount)})`}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
