import type { CampaignType, CreatorProfileState } from '../data/creatorConfig';

export const BUDGET_MIN = 5000;
export const BUDGET_DEFAULT = 5000;
export const BUDGET_MAX = 50000;
export const BUDGET_STEP = 500;

export const CAMPAIGN_OPTIONS: readonly CampaignType[] = [
  'Collaboration Reel',
  'Product Review Reel',
  'Promotional',
  'Custom Campaign',
] as const;

export const BUDGET_PRESETS: readonly number[] = [
  5000,
  10000,
  15000,
  25000,
  35000,
  50000,
] as const;

export interface InquiryPayload {
  brandName: string;
  campaignType: CampaignType;
  budgetInr: number;
  customNote: string;
}

export interface InquiryValidationResult {
  valid: boolean;
  errors: {
    brandName?: string;
    customNote?: string;
    budgetInr?: string;
  };
}

/**
 * Formats an INR amount using Indian numbering commas (e.g. 5000 -> "₹5,000").
 */
export function formatInr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}

/**
 * Clamps a numeric budget into the valid slider range snapped to step size.
 */
export function clampBudget(amount: number): number {
  if (!Number.isFinite(amount)) return BUDGET_DEFAULT;
  const clamped = Math.min(BUDGET_MAX, Math.max(BUDGET_MIN, amount));
  return Math.round(clamped / BUDGET_STEP) * BUDGET_STEP;
}

/**
 * Returns plain-language context for the selected campaign budget (starting strictly at ₹5,000).
 */
export function getBudgetTierNote(amount: number): string {
  if (amount < 15000) {
    return 'Standard starting tier for a dedicated Instagram Reel';
  }
  if (amount < 35000) {
    return 'Priority campaign tier — ideal for Reel + Story deliverables';
  }
  return 'Full partnership package — multi-Reel & brand spotlight';
}

/**
 * Extracts a clean Instagram username from a handle or full Instagram URL.
 */
export function normalizeInstagramHandle(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';

  // Strip full Instagram URLs such as https://www.instagram.com/fake_smiileee_04?jplx=...
  const urlMatch = trimmed.match(
    /(?:https?:\/\/)?(?:www\.)?(?:instagram\.com|instagr\.am|ig\.me\/m)\/([^/?#]+)/i
  );
  const candidate = urlMatch ? urlMatch[1] : trimmed;
  return candidate.replace(/^@+/, '').replace(/[^a-zA-Z0-9._]/g, '');
}

export function buildInstagramProfileUrl(handle: string, fallbackUrl?: string): string {
  const clean = normalizeInstagramHandle(handle);
  if (!clean) {
    return fallbackUrl || 'https://www.instagram.com/';
  }
  if (fallbackUrl && normalizeInstagramHandle(fallbackUrl) === clean) {
    return fallbackUrl;
  }
  return `https://www.instagram.com/${clean}/`;
}

/**
 * Builds the Instagram direct message link (ig.me/m/{handle}?text=...)
 * so one click launches Muskan's DM thread with the message pre-filled where supported.
 */
export function buildInstagramDmUrl(handle: string, message: string): string {
  const clean = normalizeInstagramHandle(handle);
  const base = clean ? `https://ig.me/m/${clean}` : 'https://www.instagram.com/direct/inbox/';
  const trimmed = message.trim();
  if (!trimmed) return base;
  return `${base}?text=${encodeURIComponent(trimmed)}`;
}

/**
 * Validates the Work With Me form without silently substituting empty inputs.
 */
export function validateInquiryPayload(payload: InquiryPayload): InquiryValidationResult {
  const errors: InquiryValidationResult['errors'] = {};

  if (!payload.brandName.trim()) {
    errors.brandName = 'Please enter your name or brand name.';
  }

  if (payload.customNote.trim().length < 8) {
    errors.customNote = 'Please write a short custom note (at least 8 characters) about your campaign.';
  }

  if (!Number.isFinite(payload.budgetInr) || payload.budgetInr < BUDGET_MIN || payload.budgetInr > BUDGET_MAX) {
    errors.budgetInr = `Budget must be between ${formatInr(BUDGET_MIN)} and ${formatInr(BUDGET_MAX)}.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Composes the exact Instagram DM message text from the user's selections.
 */
export function composeCollaborationMessage(
  creatorName: string,
  payload: InquiryPayload
): string {
  const name = creatorName.trim() || 'Muskan';
  const sender = payload.brandName.trim() || '[Your Brand / Name]';
  const budgetLabel =
    payload.budgetInr >= BUDGET_MAX
      ? `${formatInr(payload.budgetInr)}+`
      : formatInr(payload.budgetInr);
  const note = payload.customNote.trim() || '[Your custom campaign note]';

  return [
    `Hi ${name}!`,
    `I'm reaching out from ${sender} for a brand collaboration.`,
    '',
    `Campaign Type: ${payload.campaignType}`,
    `Proposed Budget: ${budgetLabel}`,
    `Note: ${note}`,
    '',
    'Would love to connect and discuss next steps!',
  ].join('\n');
}

/**
 * Validates that a collaboration link is a genuine Instagram Reel/Post URL.
 */
export function validateInstagramReelUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    const isIgHost = host === 'instagram.com' || host === 'instagr.am';
    const hasPath = /^\/(reel|reels|p|tv)\/[a-zA-Z0-9_-]+/i.test(parsed.pathname);
    return (parsed.protocol === 'https:' || parsed.protocol === 'http:') && isIgHost && hasPath;
  } catch {
    return false;
  }
}

/**
 * Checks whether at least one real Instagram Dashboard stat has been synced.
 */
export function hasSyncedDashboardStats(stats: CreatorProfileState['stats']): boolean {
  return Boolean(
    stats.followers.trim() || stats.reach30d.trim() || stats.views30d.trim()
  );
}

/**
 * Generates a ready-to-commit TypeScript config block for Cloudflare / Railway / GitHub deployment.
 */
export function generateDeployableConfigSnippet(profile: CreatorProfileState): string {
  return `export const DEFAULT_CREATOR_CONFIG = ${JSON.stringify(profile, null, 2)};\n`;
}
