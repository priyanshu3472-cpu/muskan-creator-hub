import {
  ADMIN_ALERT_EMAIL,
  ADMIN_UPI_ID,
} from '../config/paymentConfig';
import { formatInr, type CartItem } from './storeLogic';

export type PaymentMethod = 'COD' | 'DIRECT_QR';

export type PaymentStatus =
  | 'COD_PENDING'
  | 'AWAITING_MANUAL_VERIFICATION'
  | 'COD_CONFIRMED'
  | 'PAID_VERIFIED';

export type ApprovalStatus = 'PENDING_APPROVAL' | 'APPROVED';

export type TrackingStage =
  | 'Pending Admin Approval'
  | 'Order Approved — Preparing Dispatch'
  | 'Packed'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered';

export type CollaborationStatus = 'NEW' | 'IN_REVIEW' | 'ACCEPTED' | 'DECLINED';

export const ACTIVE_TRACKING_STAGES: readonly TrackingStage[] = [
  'Order Approved — Preparing Dispatch',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
] as const;

export const COLLABORATION_STATUSES: readonly CollaborationStatus[] = [
  'NEW',
  'IN_REVIEW',
  'ACCEPTED',
  'DECLINED',
] as const;

export interface PaymentScreenshotMeta {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export const EMPTY_SCREENSHOT_META: PaymentScreenshotMeta = {
  fileName: '',
  mimeType: '',
  sizeBytes: 0,
};

export const MAX_PAYMENT_SCREENSHOT_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_PAYMENT_SCREENSHOT_DATA_URL_LENGTH = 450_000;

export function isValidPaymentScreenshotUrl(url: string): boolean {
  const trimmed = url.trim();
  if (trimmed.length < 30 || trimmed.length > MAX_PAYMENT_SCREENSHOT_DATA_URL_LENGTH) {
    return false;
  }
  return (
    /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed) ||
    /^https:\/\/[^\s]+$/.test(trimmed)
  );
}

export function formatFileSizeLabel(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isValidFirestoreDocId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{3,128}$/.test(id.trim());
}

export function isRealPhysicalLetterOrder(order: {
  paymentMethod: PaymentMethod;
  paymentScreenshotUrl: string;
  letterMessage: string;
  items: readonly { id: string }[];
}): boolean {
  if (order.paymentMethod !== 'DIRECT_QR') return false;
  if (!isValidPaymentScreenshotUrl(order.paymentScreenshotUrl)) return false;
  if (order.letterMessage.trim().length < 10) return false;
  return order.items.some((item) => item.id === 'prod-custom-letter');
}

export interface OrderLineItem {
  id: string;
  title: string;
  priceInr: number;
  quantity: number;
}

export interface OrderCheckoutInput {
  letterMessage: string;
  senderName: string;
  senderPhone: string;
  senderEmail: string;
  senderAddress: string;
  receiverName: string;
  receiverPhone: string;
  receiverAddress: string;
  paymentMethod: PaymentMethod;
  utrOrNote: string;
  paymentScreenshotUrl?: string;
  paymentScreenshotMeta?: PaymentScreenshotMeta | null;
}

export interface OrderCheckoutValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof OrderCheckoutInput, string>>;
}

export interface OrderEmailPayload {
  orderId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  deliveryAddress: string;
  letterMessage: string;
  senderName: string;
  senderPhone: string;
  senderEmail: string;
  senderAddress: string;
  receiverName: string;
  receiverPhone: string;
  receiverAddress: string;
  items: readonly OrderLineItem[];
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  approvalStatus: ApprovalStatus;
  utrOrNote: string;
  paymentScreenshotMeta?: PaymentScreenshotMeta;
}

export interface OrderRecord {
  orderId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  deliveryAddress: string;
  letterMessage: string;
  senderName: string;
  senderPhone: string;
  senderEmail: string;
  senderAddress: string;
  receiverName: string;
  receiverPhone: string;
  receiverAddress: string;
  items: OrderLineItem[];
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  approvalStatus: ApprovalStatus;
  trackingStage: TrackingStage;
  courierTrackingId: string;
  trackingNote: string;
  utrOrNote: string;
  paymentScreenshotUrl: string;
  paymentScreenshotMeta: PaymentScreenshotMeta;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface OrderTrackingRecord {
  orderId: string;
  customerFirstName: string;
  itemCount: number;
  itemSummary: string;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  approvalStatus: ApprovalStatus;
  trackingStage: TrackingStage;
  courierTrackingId: string;
  trackingNote: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CollaborationRecord {
  collabId: string;
  brandName: string;
  contactInfo: string;
  dealType: string;
  timeline: string;
  budgetInr: number;
  notes: string;
  status: CollaborationStatus;
  createdAtMs: number;
  updatedAtMs: number;
}

const RECENT_ORDERS_STORAGE_KEY = 'muskaan_recent_orders_v1';

export function generateReadableOrderId(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `MK-${year}${month}${day}-${suffix}`;
}

export function generateReadableCollabId(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `COL-${year}${month}${day}-${suffix}`;
}

export function getInitialOrderStatuses(paymentMethod: PaymentMethod): {
  paymentStatus: PaymentStatus;
  approvalStatus: ApprovalStatus;
  trackingStage: TrackingStage;
} {
  return {
    paymentStatus:
      paymentMethod === 'DIRECT_QR'
        ? 'AWAITING_MANUAL_VERIFICATION'
        : 'COD_PENDING',
    approvalStatus: 'PENDING_APPROVAL',
    trackingStage: 'Pending Admin Approval',
  };
}

export function getApprovedPaymentStatus(
  paymentMethod: PaymentMethod
): PaymentStatus {
  return paymentMethod === 'DIRECT_QR' ? 'PAID_VERIFIED' : 'COD_CONFIRMED';
}

export function formatPaymentMethodLabel(method: PaymentMethod): string {
  return method === 'DIRECT_QR'
    ? 'Online (Admin UPI QR)'
    : 'Cash on Delivery (COD)';
}

export function formatPaymentStatusLabel(status: PaymentStatus): string {
  switch (status) {
    case 'COD_PENDING':
      return 'COD · Pending Confirmation';
    case 'AWAITING_MANUAL_VERIFICATION':
      return 'QR Paid · Awaiting Verification';
    case 'COD_CONFIRMED':
      return 'COD Confirmed';
    case 'PAID_VERIFIED':
      return 'Paid · Verified by Admin';
  }
}

export function formatCollaborationStatusLabel(status: CollaborationStatus): string {
  switch (status) {
    case 'NEW':
      return 'New Inquiry';
    case 'IN_REVIEW':
      return 'In Review';
    case 'ACCEPTED':
      return 'Accepted';
    case 'DECLINED':
      return 'Declined';
  }
}

export function validateOrderCheckoutForm(
  input: OrderCheckoutInput
): OrderCheckoutValidationResult {
  const errors: OrderCheckoutValidationResult['errors'] = {};

  const letterMsg = input.letterMessage.trim();
  if (letterMsg.length < 10 || letterMsg.length > 3000) {
    errors.letterMessage =
      'Please write your letter message (10–3000 characters).';
  }

  const sName = input.senderName.trim();
  if (sName.length < 2 || sName.length > 100) {
    errors.senderName = 'Please enter sender name (2–100 characters).';
  }

  const sDigits = input.senderPhone.replace(/[^\d]/g, '');
  const sPhoneTrimmed = input.senderPhone.trim();
  if (sDigits.length < 10 || sPhoneTrimmed.length > 24) {
    errors.senderPhone = 'Please enter a valid 10-digit sender phone number.';
  }

  const sEmail = input.senderEmail.trim();
  if (sEmail.length > 0) {
    if (sEmail.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sEmail)) {
      errors.senderEmail = 'Please enter a valid email address or leave blank.';
    }
  }

  const sAddr = input.senderAddress.trim();
  if (sAddr.length < 6 || sAddr.length > 400) {
    errors.senderAddress =
      'Please enter sender address and city/pin (6–400 characters).';
  }

  const rName = input.receiverName.trim();
  if (rName.length < 2 || rName.length > 100) {
    errors.receiverName = 'Please enter receiver name (2–100 characters).';
  }

  const rDigits = input.receiverPhone.replace(/[^\d]/g, '');
  const rPhoneTrimmed = input.receiverPhone.trim();
  if (rDigits.length < 10 || rPhoneTrimmed.length > 24) {
    errors.receiverPhone = 'Please enter a valid 10-digit receiver phone number.';
  }

  const rAddr = input.receiverAddress.trim();
  if (rAddr.length < 6 || rAddr.length > 400) {
    errors.receiverAddress =
      'Please enter complete receiver delivery address and pin code (6–400 characters).';
  }

  if (input.utrOrNote.trim().length > 120) {
    errors.utrOrNote = 'UPI reference or note must be under 120 characters.';
  }

  if (input.paymentMethod === 'DIRECT_QR') {
    const screenshot = (input.paymentScreenshotUrl ?? '').trim();
    if (!screenshot) {
      errors.paymentScreenshotUrl =
        'Please upload your UPI payment screenshot before submitting.';
    } else if (!isValidPaymentScreenshotUrl(screenshot)) {
      errors.paymentScreenshotUrl =
        'Uploaded screenshot is invalid or too large. Please select a JPG, PNG, or WEBP image.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function buildOrderLineItems(cart: readonly CartItem[]): OrderLineItem[] {
  return cart.slice(0, 30).map((entry) => ({
    id: entry.product.id.slice(0, 80),
    title: entry.product.title.slice(0, 120),
    priceInr: Math.max(1, Math.round(entry.product.priceInr)),
    quantity: Math.max(1, Math.min(50, Math.round(entry.quantity))),
  }));
}

export function buildItemSummary(items: readonly OrderLineItem[]): string {
  const raw = items
    .map((item) => `${item.title} x${item.quantity}`)
    .join(', ');
  if (raw.length <= 180) return raw || 'Physical Letter to Your Loved Ones';
  return `${raw.slice(0, 177)}...`;
}

export function getFirstNameSafe(fullName: string): string {
  const first = fullName.trim().split(/\s+/)[0] || 'Customer';
  return first.slice(0, 40);
}

export function normalizePhoneLookupKey(rawPhone: string): string {
  const digits = rawPhone.replace(/[^\d]/g, '');
  const canonical = digits.length >= 10 ? digits.slice(-10) : digits;
  return `phone:${canonical}`;
}

export function normalizeEmailLookupKey(rawEmail: string): string {
  return `email:${rawEmail.trim().toLowerCase()}`;
}

export function classifyTrackingQuery(rawQuery: string):
  | { kind: 'orderId'; normalized: string }
  | { kind: 'email'; normalizedKey: string }
  | { kind: 'phone'; normalizedKey: string }
  | { kind: 'invalid' } {
  const trimmed = rawQuery.trim();
  if (!trimmed) return { kind: 'invalid' };

  if (/^MK-[A-Za-z0-9_-]{3,}$/i.test(trimmed)) {
    return { kind: 'orderId', normalized: trimmed.toUpperCase() };
  }

  if (trimmed.includes('@') && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return { kind: 'email', normalizedKey: normalizeEmailLookupKey(trimmed) };
  }

  const digits = trimmed.replace(/[^\d]/g, '');
  if (digits.length >= 10) {
    return { kind: 'phone', normalizedKey: normalizePhoneLookupKey(trimmed) };
  }

  if (/^[A-Za-z0-9_-]{3,128}$/.test(trimmed)) {
    return { kind: 'orderId', normalized: trimmed };
  }

  return { kind: 'invalid' };
}

export async function sha256Hex(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  if (typeof globalThis.crypto?.subtle?.digest === 'function') {
    const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  throw new Error('WebCrypto SHA-256 unavailable in this environment');
}

function buildOrderAlertMessageLines(order: OrderEmailPayload): string[] {
  const itemLines = order.items.map(
    (item, index) =>
      `${index + 1}. ${item.title} x${item.quantity} — ${formatInr(item.priceInr * item.quantity)}`
  );

  return [
    `New Physical Letter Order — Muskaan Boutique (@fake_smiileee_04)`,
    ``,
    `Order ID: ${order.orderId}`,
    `Approval Status: Pending Admin Approval`,
    `Payment Method: ${formatPaymentMethodLabel(order.paymentMethod)}`,
    `Payment Status: ${formatPaymentStatusLabel(order.paymentStatus)}`,
    order.paymentMethod === 'DIRECT_QR' ? `Admin UPI ID: ${ADMIN_UPI_ID}` : null,
    order.utrOrNote ? `UPI UTR / Reference: ${order.utrOrNote}` : null,
    order.paymentMethod === 'DIRECT_QR' && order.paymentScreenshotMeta?.fileName
      ? `Payment Screenshot: Attached (${order.paymentScreenshotMeta.fileName}) — inspect inside Admin Panel`
      : null,
    ``,
    `Sender: ${order.senderName} (${order.senderPhone})`,
    order.senderEmail ? `Sender Email: ${order.senderEmail}` : null,
    `Sender Address: ${order.senderAddress}`,
    ``,
    `Loved One (Receiver): ${order.receiverName} (${order.receiverPhone})`,
    `Postal Delivery Address: ${order.receiverAddress}`,
    ``,
    `Letter Message Preview: ${order.letterMessage.slice(0, 180)}${order.letterMessage.length > 180 ? '...' : ''}`,
    ``,
    `Ordered Items:`,
    ...itemLines,
    ``,
    `Total Amount: ${formatInr(order.totalAmount)}`,
    ``,
    `Action Required: Verify payment, approve ("Approve Order"), print letter, and dispatch via India Post.`,
  ].filter((line): line is string => line !== null);
}

export function buildOrderEmailAlertMailto(
  order: OrderEmailPayload,
  recipientEmail: string = ADMIN_ALERT_EMAIL
): string {
  const subject = `[New Physical Letter ${order.orderId}] ${formatInr(order.totalAmount)} · ${formatPaymentMethodLabel(order.paymentMethod)}`;
  const body = buildOrderAlertMessageLines(order).join('\n');

  return `mailto:${encodeURIComponent(recipientEmail)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;
}

export function buildOrderWhatsAppAlertUrl(order: OrderEmailPayload): string {
  const text = buildOrderAlertMessageLines(order).join('\n');
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function buildCustomerTrackingEmailMailto(order: OrderRecord): string | null {
  const recipient = (order.senderEmail || order.customerEmail).trim();
  if (!recipient) return null;
  const subject = `Physical Letter Order Update (${order.orderId}) — ${order.trackingStage}`;
  const body = [
    `Hi ${order.senderName || order.customerName},`,
    ``,
    `Here is an update on your Physical Letter order ${order.orderId} for ${order.receiverName || 'your loved one'}:`,
    `Status: ${order.trackingStage}`,
    `Payment: ${formatPaymentStatusLabel(order.paymentStatus)}`,
    order.courierTrackingId ? `India Post / Courier Tracking ID: ${order.courierTrackingId}` : null,
    order.trackingNote ? `Note: ${order.trackingNote}` : null,
    ``,
    `You can track your live postal dispatch status anytime on Muskaan's website under "My Profile" using ${order.orderId}.`,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  return `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;
}

export function getTrackingStageIndex(stage: TrackingStage): number {
  return ACTIVE_TRACKING_STAGES.indexOf(stage);
}

const USER_ORDERS_STORAGE_PREFIX = 'muskaan_user_orders_v1_';
const CUSTOMER_PROFILE_STORAGE_PREFIX = 'muskaan_customer_profile_v1_';

export interface SavedCustomerDefaults {
  senderName: string;
  senderPhone: string;
  senderEmail: string;
  senderAddress: string;
}

export function loadRecentLocalOrderIds(limitCount = 10): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((id): id is string => typeof id === 'string' && id.length >= 3)
      .slice(0, limitCount);
  } catch {
    return [];
  }
}

export function saveRecentLocalOrderId(orderId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = loadRecentLocalOrderIds(12).filter((id) => id !== orderId);
    const next = [orderId, ...existing].slice(0, 12);
    window.localStorage.setItem(RECENT_ORDERS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadUserLocalOrderIds(uid: string): string[] {
  if (typeof window === 'undefined' || !uid.trim()) return [];
  try {
    const raw = window.localStorage.getItem(`${USER_ORDERS_STORAGE_PREFIX}${uid.trim()}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((id): id is string => typeof id === 'string' && id.length >= 3)
      .slice(0, 20);
  } catch {
    return [];
  }
}

export function saveUserLocalOrderId(uid: string, orderId: string): void {
  if (typeof window === 'undefined' || !uid.trim() || !orderId.trim()) return;
  try {
    const key = `${USER_ORDERS_STORAGE_PREFIX}${uid.trim()}`;
    const existing = loadUserLocalOrderIds(uid).filter((id) => id !== orderId);
    const next = [orderId, ...existing].slice(0, 20);
    window.localStorage.setItem(key, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

export function mergeUniqueOrderIds(...groups: readonly (readonly string[])[]): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const list of groups) {
    for (const id of list) {
      const clean = id.trim();
      if (clean.length >= 3 && !seen.has(clean)) {
        seen.add(clean);
        merged.push(clean);
      }
    }
  }
  return merged;
}

export function loadSavedCustomerDefaults(uid: string): SavedCustomerDefaults {
  const empty: SavedCustomerDefaults = {
    senderName: '',
    senderPhone: '',
    senderEmail: '',
    senderAddress: '',
  };
  if (typeof window === 'undefined' || !uid.trim()) return empty;
  try {
    const raw = window.localStorage.getItem(`${CUSTOMER_PROFILE_STORAGE_PREFIX}${uid.trim()}`);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<SavedCustomerDefaults>;
    return {
      senderName: String(parsed.senderName ?? ''),
      senderPhone: String(parsed.senderPhone ?? ''),
      senderEmail: String(parsed.senderEmail ?? ''),
      senderAddress: String(parsed.senderAddress ?? ''),
    };
  } catch {
    return empty;
  }
}

export function saveSavedCustomerDefaults(
  uid: string,
  defaults: SavedCustomerDefaults
): void {
  if (typeof window === 'undefined' || !uid.trim()) return;
  try {
    window.localStorage.setItem(
      `${CUSTOMER_PROFILE_STORAGE_PREFIX}${uid.trim()}`,
      JSON.stringify({
        senderName: defaults.senderName.trim().slice(0, 100),
        senderPhone: defaults.senderPhone.trim().slice(0, 24),
        senderEmail: defaults.senderEmail.trim().slice(0, 120),
        senderAddress: defaults.senderAddress.trim().slice(0, 400),
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}
