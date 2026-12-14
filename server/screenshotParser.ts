export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

// ~6 MB binary image ≈ 8 MB base64 characters
export const MAX_BASE64_LENGTH = 8_500_000;

export interface ParsedInstagramScreenshot {
  isInstagramScreenshot: boolean;
  username: string;
  followers: string;
  reach30d: string;
  views30d: string;
  detectedSummary: string;
}

export interface ScreenshotPayloadValidation {
  valid: boolean;
  mimeType?: string;
  cleanBase64?: string;
  error?: string;
}

/**
 * Validates and cleans an uploaded screenshot payload before sending to Gemini.
 */
export function validateScreenshotPayload(body: unknown): ScreenshotPayloadValidation {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Missing screenshot payload.' };
  }

  const record = body as Record<string, unknown>;
  const mimeType = typeof record['mimeType'] === 'string' ? record['mimeType'].trim().toLowerCase() : '';
  const rawBase64 = typeof record['imageBase64'] === 'string' ? record['imageBase64'].trim() : '';

  if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
    return {
      valid: false,
      error: 'Unsupported image format. Please upload a PNG, JPG, or WebP screenshot.',
    };
  }

  // Strip optional data URI prefix if caller included it
  const cleanBase64 = rawBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '').replace(/\s+/g, '');

  if (!cleanBase64 || cleanBase64.length < 32) {
    return { valid: false, error: 'Uploaded screenshot appears empty.' };
  }

  if (cleanBase64.length > MAX_BASE64_LENGTH) {
    return {
      valid: false,
      error: 'Screenshot file is too large. Please upload an image under 6 MB.',
    };
  }

  if (!/^[A-Za-z0-9+/=]+$/.test(cleanBase64)) {
    return { valid: false, error: 'Invalid base64 image encoding.' };
  }

  return { valid: true, mimeType, cleanBase64 };
}

function sanitizeMetricText(value: unknown): string {
  if (typeof value !== 'string') return '';
  const cleaned = value.trim();
  if (!cleaned || /^null|none|n\/a|unknown|—|-$/i.test(cleaned)) {
    return '';
  }
  // Keep compact metric strings only (e.g. "18.4K", "2,240", "1.2M+")
  return cleaned.slice(0, 24);
}

function sanitizeHandle(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/^@+/, '').replace(/[^a-zA-Z0-9._]/g, '').slice(0, 40);
}

/**
 * Parses and sanitizes the JSON returned by Gemini vision extraction.
 */
export function sanitizeParsedScreenshotJson(rawJsonText: string): ParsedInstagramScreenshot {
  let parsed: Record<string, unknown> = {};
  try {
    const trimmed = rawJsonText.trim().replace(/^```json\s*/i, '').replace(/```$/, '');
    const obj = JSON.parse(trimmed);
    if (obj && typeof obj === 'object') {
      parsed = obj as Record<string, unknown>;
    }
  } catch {
    return {
      isInstagramScreenshot: false,
      username: '',
      followers: '',
      reach30d: '',
      views30d: '',
      detectedSummary: '',
    };
  }

  return {
    isInstagramScreenshot: Boolean(parsed['isInstagramScreenshot']),
    username: sanitizeHandle(parsed['username']),
    followers: sanitizeMetricText(parsed['followers']),
    reach30d: sanitizeMetricText(parsed['reach30d']),
    views30d: sanitizeMetricText(parsed['views30d']),
    detectedSummary:
      typeof parsed['detectedSummary'] === 'string'
        ? parsed['detectedSummary'].trim().slice(0, 180)
        : '',
  };
}

/**
 * Merges newly extracted screenshot stats with existing dashboard stats
 * without erasing previously synced fields (e.g. Profile screenshot + Insights screenshot).
 */
export function mergeScreenshotStats(
  existing: { followers: string; reach30d: string; views30d: string; lastSyncedDate: string },
  extracted: ParsedInstagramScreenshot,
  dateLabel: string
): { followers: string; reach30d: string; views30d: string; lastSyncedDate: string } {
  const hasAnyNew = Boolean(extracted.followers || extracted.reach30d || extracted.views30d);
  return {
    followers: extracted.followers || existing.followers,
    reach30d: extracted.reach30d || existing.reach30d,
    views30d: extracted.views30d || existing.views30d,
    lastSyncedDate: hasAnyNew ? `IG Screenshot · ${dateLabel}` : existing.lastSyncedDate,
  };
}
