import {
  CUSTOM_LETTER_PRODUCT,
  DEFAULT_HUB_STATE,
  MAX_COLLAB_BUDGET_INR,
  MIN_COLLAB_BUDGET_INR,
  type AudienceMetric,
  type CollaborationType,
  type CreatorHubState,
  type StoreProduct,
} from '../data/muskaanData';

export type StoreFilter = 'all' | 'own' | 'collab';

export interface CartItem {
  product: StoreProduct;
  quantity: number;
}

export interface CartTotals {
  itemCount: number;
  subtotalInr: number;
}

export interface InquiryFormInput {
  brandName: string;
  contact: string;
  collaborationType: CollaborationType;
  timeline: string;
  budgetInr: string | number;
  message: string;
}

export interface InquiryValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof InquiryFormInput, string>>;
}

export interface CheckoutFormInput {
  customerName: string;
  phoneOrWhatsapp: string;
  addressNote: string;
}

export interface CheckoutValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof CheckoutFormInput, string>>;
}

export interface WheelSegment {
  metric: AudienceMetric;
  startAngle: number;
  endAngle: number;
  path: string;
}

const STORAGE_KEY = 'muskaan_creator_hub_v2';

export function formatInr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}

export function clampCollabBudget(rawBudget: number | string): number {
  const numeric =
    typeof rawBudget === 'number'
      ? rawBudget
      : Number(String(rawBudget).replace(/[^\d]/g, ''));
  if (!Number.isFinite(numeric)) return MIN_COLLAB_BUDGET_INR;
  return Math.min(
    MAX_COLLAB_BUDGET_INR,
    Math.max(MIN_COLLAB_BUDGET_INR, Math.round(numeric))
  );
}

export function filterProducts(
  products: readonly StoreProduct[],
  filter: StoreFilter
): StoreProduct[] {
  if (filter === 'all') return [...products];
  return products.filter((item) => item.kind === filter);
}

export function addToCart(
  cart: readonly CartItem[],
  product: StoreProduct
): CartItem[] {
  const existing = cart.find((entry) => entry.product.id === product.id);
  if (existing) {
    return cart.map((entry) =>
      entry.product.id === product.id
        ? { ...entry, quantity: entry.quantity + 1 }
        : entry
    );
  }
  return [...cart, { product, quantity: 1 }];
}

export function updateCartQuantity(
  cart: readonly CartItem[],
  productId: string,
  delta: number
): CartItem[] {
  return cart
    .map((entry) =>
      entry.product.id === productId
        ? { ...entry, quantity: entry.quantity + delta }
        : entry
    )
    .filter((entry) => entry.quantity > 0);
}

export function removeFromCart(
  cart: readonly CartItem[],
  productId: string
): CartItem[] {
  return cart.filter((entry) => entry.product.id !== productId);
}

export function calculateCartTotals(cart: readonly CartItem[]): CartTotals {
  return cart.reduce(
    (acc, entry) => ({
      itemCount: acc.itemCount + entry.quantity,
      subtotalInr: acc.subtotalInr + entry.product.priceInr * entry.quantity,
    }),
    { itemCount: 0, subtotalInr: 0 }
  );
}

export function validateInquiryForm(
  input: InquiryFormInput
): InquiryValidationResult {
  const errors: InquiryValidationResult['errors'] = {};

  if (input.brandName.trim().length < 2) {
    errors.brandName = 'Please enter your brand or creator name (at least 2 characters).';
  }

  const contactTrimmed = input.contact.trim();
  if (!contactTrimmed || contactTrimmed.length < 4) {
    errors.contact = 'Please enter your email, WhatsApp, or Instagram handle.';
  }

  if (input.timeline.trim().length < 2) {
    errors.timeline = 'Please choose or enter a campaign timeline.';
  }

  const numericBudget =
    typeof input.budgetInr === 'number'
      ? input.budgetInr
      : Number(String(input.budgetInr).replace(/[^\d]/g, ''));
  if (
    !Number.isFinite(numericBudget) ||
    numericBudget < MIN_COLLAB_BUDGET_INR ||
    numericBudget > MAX_COLLAB_BUDGET_INR
  ) {
    errors.budgetInr = `Collaboration budget must be between ₹5,000 and ₹5,00,000.`;
  }

  if (input.message.trim().length < 5) {
    errors.message = 'Please add brief collaboration notes (at least 5 characters).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateCheckoutForm(
  input: CheckoutFormInput
): CheckoutValidationResult {
  const errors: CheckoutValidationResult['errors'] = {};

  if (!input.customerName.trim()) {
    errors.customerName = 'Please enter your full name.';
  }

  const digits = input.phoneOrWhatsapp.replace(/[^\d]/g, '');
  if (digits.length < 10) {
    errors.phoneOrWhatsapp = 'Please enter a valid 10-digit WhatsApp or phone number.';
  }

  if (input.addressNote.trim().length < 6) {
    errors.addressNote = 'Please enter your complete delivery address.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function sanitizeExternalUrl(
  raw: string,
  fallback = 'https://www.instagram.com/fake_smiileee_04'
): string {
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Fall through
  }
  return fallback;
}

function polarToCartesian(cx: number, cy: number, r: number, deg: number) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return {
    x: Number((cx + r * Math.cos(rad)).toFixed(2)),
    y: Number((cy + r * Math.sin(rad)).toFixed(2)),
  };
}

export function buildWheelSegments(
  metrics: readonly AudienceMetric[],
  cx = 110,
  cy = 110,
  outerR = 92,
  innerR = 58
): WheelSegment[] {
  const totalWeight = metrics.reduce((sum, m) => sum + Math.max(1, m.weight), 0) || 1;
  const gap = 4;
  let cursor = 0;

  return metrics.map((metric) => {
    const sweep = (Math.max(1, metric.weight) / totalWeight) * 360;
    const startAngle = cursor + gap / 2;
    const endAngle = cursor + sweep - gap / 2;
    cursor += sweep;

    const p1 = polarToCartesian(cx, cy, outerR, startAngle);
    const p2 = polarToCartesian(cx, cy, outerR, endAngle);
    const p3 = polarToCartesian(cx, cy, innerR, endAngle);
    const p4 = polarToCartesian(cx, cy, innerR, startAngle);
    const largeArc = endAngle - startAngle > 180 ? 1 : 0;

    const path = [
      `M ${p1.x} ${p1.y}`,
      `A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x} ${p2.y}`,
      `L ${p3.x} ${p3.y}`,
      `A ${innerR} ${innerR} 0 ${largeArc} 0 ${p4.x} ${p4.y}`,
      'Z',
    ].join(' ');

    return {
      metric,
      startAngle,
      endAngle,
      path,
    };
  });
}

export function loadHubState(): CreatorHubState {
  if (typeof window === 'undefined') return DEFAULT_HUB_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_HUB_STATE;
    const parsed = JSON.parse(raw) as Partial<CreatorHubState>;
    const customLetterOverride = Array.isArray(parsed.products)
      ? parsed.products.find((p) => p.id === CUSTOM_LETTER_PRODUCT.id)
      : undefined;

    return {
      ...DEFAULT_HUB_STATE,
      ...parsed,
      // Enforce strictly ONLY the Custom Letter product in the storefront
      products: [
        customLetterOverride
          ? {
              ...CUSTOM_LETTER_PRODUCT,
              priceInr:
                Number.isFinite(customLetterOverride.priceInr) &&
                customLetterOverride.priceInr > 0
                  ? customLetterOverride.priceInr
                  : CUSTOM_LETTER_PRODUCT.priceInr,
              note: customLetterOverride.note || CUSTOM_LETTER_PRODUCT.note,
            }
          : CUSTOM_LETTER_PRODUCT,
      ],
      metrics:
        Array.isArray(parsed.metrics) && parsed.metrics.length > 0
          ? parsed.metrics
          : DEFAULT_HUB_STATE.metrics,
    };
  } catch {
    return DEFAULT_HUB_STATE;
  }
}

export function saveHubState(state: CreatorHubState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetHubState(): CreatorHubState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
  return DEFAULT_HUB_STATE;
}
