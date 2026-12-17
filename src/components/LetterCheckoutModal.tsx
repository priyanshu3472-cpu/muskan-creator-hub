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
  Upload,
  X,
} from 'lucide-react';
import {
  ADMIN_UPI_ACCOUNT_NAME,
  ADMIN_UPI_ID,
  ADMIN_UPI_QR_IMAGE_URL,
} from '../config/paymentConfig';
import { type StoreProduct } from '../data/muskaanData';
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

interface LetterCheckoutModalProps {
  isOpen: boolean;
  product: StoreProduct;
  quantity: number;
  onChangeQuantity: (next: number) => void;
  onOrderCompleted: () => void;
  customerUid: string | null;
  customerEmail: string | null;
  onOpenMyOrders: (orderId?: string) => void;
  onClose: () => void;
}

export function LetterCheckoutModal({
  isOpen,
  product,
  quantity,
  onChangeQuantity,
  onOrderCompleted,
  customerUid,
  customerEmail,
  onOpenMyOrders,
  onClose,
}: LetterCheckoutModalProps) {
  const [letterMessage, setLetterMessage] = useState('');
  const [senderName, setSenderName] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [senderAddress, setSenderAddress] = useState('');
  const [receiverName, setReceiverName] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [receiverAddress, setReceiverAddress] = useState('');

  const paymentMethod: PaymentMethod = 'DIRECT_QR';
  const [utrOrNote, setUtrOrNote] = useState('');
  const [paymentScreenshotUrl, setPaymentScreenshotUrl] = useState('');
  const [paymentScreenshotMeta, setPaymentScreenshotMeta] =
    useState<PaymentScreenshotMeta | null>(null);
  const [processingScreenshot, setProcessingScreenshot] = useState(false);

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

  const screenshotInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!customerUid) return;
    const saved = loadSavedCustomerDefaults(customerUid);
    setSenderName((prev) => prev || saved.senderName);
    setSenderPhone((prev) => prev || saved.senderPhone);
    setSenderEmail((prev) => prev || saved.senderEmail || customerEmail || '');
    setSenderAddress((prev) => prev || saved.senderAddress);
  }, [customerUid, customerEmail]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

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
      onOrderCompleted();
    } catch {
      setSubmitError(
        'Could not place your Physical Letter order right now. Please check your connection and try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      data-testid="letter-checkout-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Send Physical Letter Checkout"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#19040B]/70 backdrop-blur-xs"
    >
      <div className="w-full max-w-2xl max-h-[92vh] bg-[#FFFDF9] rounded-[24px] border border-[#D4AF37]/45 shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-4 bg-[#240610] text-[#FAF4ED] border-b border-[#D4AF37]/25 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#E8CA6E] tracking-wide">
              Handwritten &amp; Mailed Across India
            </p>
            <h3 className="font-display text-lg sm:text-xl font-semibold text-[#FAF4ED] truncate">
              {product.title}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            data-testid="close-letter-modal-btn"
            className="min-w-[40px] min-h-[40px] rounded-xl border border-[#D4AF37]/30 text-[#EADCD4] hover:text-[#FAF4ED] hover:bg-[#3A0C1D] inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {confirmedOrder ? (
            <div data-testid="order-confirmation-box" className="space-y-5">
              <div className="p-5 rounded-2xl bg-[#FAF4ED] border border-[#D4AF37]/45 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#8A1538]">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>Physical Letter Order Placed</span>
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
                  Your Physical Letter for{' '}
                  <span className="font-semibold">{confirmedOrder.receiverName}</span> (
                  {confirmedOrder.itemCount}{' '}
                  {confirmedOrder.itemCount === 1 ? 'letter' : 'letters'} ·{' '}
                  <span className="font-mono font-semibold tabular-nums">
                    {formatInr(confirmedOrder.totalAmount)}
                  </span>
                  ) is received.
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
                    <strong className="text-[#220A12]">Status:</strong> Pending Payment
                    Verification (once verified, your letter will be packed &amp; posted to
                    your loved one — track updates inside My Profile &rarr; My Orders)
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
                  onClick={() => {
                    onClose();
                    onOpenMyOrders(confirmedOrder.orderId);
                  }}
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
                  Send Another Letter
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handlePlaceOrder} noValidate className="space-y-6">
              {/* Compact Order Quantity Summary Strip inside Modal */}
              <div className="p-3.5 rounded-2xl bg-[#FAF4ED] border border-[#E6D5C8] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#220A12]">
                    Physical Letter Copies
                  </p>
                  <p className="text-[11px] text-[#63454E]">
                    {formatInr(product.priceInr)} per letter · Packed &amp; posted via India Post
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onChangeQuantity(Math.max(1, quantity - 1))}
                    aria-label="Decrease letter copies in checkout"
                    className="w-8 h-8 rounded-lg bg-white border border-[#E6D5C8] hover:border-[#8A1538] text-[#220A12] inline-flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span
                    data-testid="modal-letter-quantity"
                    className="font-mono text-sm font-bold text-[#220A12] w-6 text-center tabular-nums"
                  >
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => onChangeQuantity(Math.min(20, quantity + 1))}
                    aria-label="Increase letter copies in checkout"
                    className="w-8 h-8 rounded-lg bg-white border border-[#E6D5C8] hover:border-[#8A1538] text-[#220A12] inline-flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* 1. Your Details (Sender / From) */}
              <div className="space-y-3.5">
                <p className="text-sm font-semibold text-[#220A12]">
                  1. Your Details (Sender / From)
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="checkout-sender-name"
                      className="block text-xs font-medium text-[#63454E] mb-1"
                    >
                      Your Name <span className="text-[#8A1538]">*</span>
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
                      Your Phone / WhatsApp <span className="text-[#8A1538]">*</span>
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
                    Your Email (Optional — links order to My Orders)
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
                    Your Return Postal Address <span className="text-[#8A1538]">*</span>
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

              {/* 2. Your Letter Message */}
              <div className="pt-4 border-t border-[#E6D5C8] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="checkout-letter-message"
                    className="text-sm font-semibold text-[#220A12]"
                  >
                    2. Your Letter Message <span className="text-[#8A1538]">*</span>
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
                  placeholder="Write the exact heartfelt message you want handwritten and mailed to your loved one..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white border border-[#E6D5C8] focus:outline-none focus:border-[#8A1538]"
                />
                {errors.letterMessage && (
                  <p role="alert" className="text-xs text-[#8A1538] font-medium">
                    {errors.letterMessage}
                  </p>
                )}
              </div>

              {/* 3. Loved One's Details & Postal Address */}
              <div className="pt-4 border-t border-[#E6D5C8] space-y-3.5">
                <p className="text-sm font-semibold text-[#220A12]">
                  3. Loved One&apos;s Postal Details (Receiver / To)
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="checkout-receiver-name"
                      className="block text-xs font-medium text-[#63454E] mb-1"
                    >
                      Loved One&apos;s Name <span className="text-[#8A1538]">*</span>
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
                      Loved One&apos;s Phone <span className="text-[#8A1538]">*</span>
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
                    Delivery Postal Address &amp; Pin Code{' '}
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

              {/* 4. Complete Payment via UPI QR (Required) */}
              <div className="pt-4 border-t border-[#E6D5C8] space-y-3">
                <div>
                  <p className="text-sm font-semibold text-[#220A12]">
                    4. Complete Payment via UPI Card (Required)
                  </p>
                  <p className="text-xs text-[#63454E] mt-0.5">
                    Scan the QR code below, pay {formatInr(totalAmount)}, and attach your
                    payment screenshot. Once verified, we pack and mail your physical
                    letter straight to your loved one&apos;s address.
                  </p>
                </div>

                <div
                  data-testid="admin-upi-qr-card"
                  className="p-4 sm:p-5 rounded-2xl bg-[#FAF4ED] border border-[#D4AF37]/45 space-y-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#220A12]">
                      {ADMIN_UPI_ACCOUNT_NAME} · Official UPI QR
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
                          JPG, PNG, or WEBP · Required for UPI verification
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
              </div>

              {submitError && (
                <p
                  role="alert"
                  className="p-3 rounded-xl bg-[#FDF0F3] border border-[#8A1538]/25 text-xs font-medium text-[#8A1538]"
                >
                  {submitError}
                </p>
              )}

              {/* Submit Footer */}
              <div className="pt-4 border-t border-[#E6D5C8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-[#63454E]">Total Payable (UPI Prepaid)</p>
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
                      : `Pay ${formatInr(totalAmount)} & Send Letter`}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
