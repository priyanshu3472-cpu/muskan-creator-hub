export interface RawInstagramInsightMetric {
  name?: string;
  total_value?: { value?: number };
  values?: Array<{ value?: number }>;
}

export interface RawInstagramMediaItem {
  id?: string;
  caption?: string;
  media_type?: string;
  media_product_type?: string;
  permalink?: string;
  timestamp?: string;
  like_count?: number;
  comments_count?: number;
  thumbnail_url?: string;
  media_url?: string;
}

export interface SyncedInstagramReel {
  id: string;
  title: string;
  permalink: string;
  mediaType: string;
  dateLabel: string;
  engagementLabel: string;
  thumbnailUrl?: string;
}

/**
 * Formats raw Instagram counts to match Instagram's Professional Dashboard display
 * (e.g. 950 -> "950", 2240 -> "2.2K", 14820 -> "14.8K", 1250000 -> "1.2M").
 */
export function formatInstagramMetric(count: number | null | undefined): string {
  if (typeof count !== 'number' || !Number.isFinite(count) || count < 0) {
    return '';
  }
  const rounded = Math.round(count);
  if (rounded < 1000) {
    return rounded.toLocaleString('en-IN');
  }
  if (rounded < 1_000_000) {
    const k = Math.floor((rounded / 1000) * 10) / 10;
    const formatted = k >= 100 ? Math.floor(k).toString() : k.toFixed(1).replace(/\.0$/, '');
    return `${formatted}K`;
  }
  const m = Math.floor((rounded / 1_000_000) * 10) / 10;
  const formatted = m >= 100 ? Math.floor(m).toString() : m.toFixed(1).replace(/\.0$/, '');
  return `${formatted}M`;
}

/**
 * Extracts a numeric total from a Meta Graph API insights metric entry,
 * supporting both `total_value.value` and time-series `values[]`.
 */
export function extractInsightMetricValue(
  metrics: RawInstagramInsightMetric[] | undefined,
  metricName: string
): number | null {
  if (!Array.isArray(metrics)) return null;
  const found = metrics.find((m) => m.name === metricName);
  if (!found) return null;

  if (typeof found.total_value?.value === 'number' && Number.isFinite(found.total_value.value)) {
    return found.total_value.value;
  }

  if (Array.isArray(found.values) && found.values.length > 0) {
    let sum = 0;
    let hasAny = false;
    for (const point of found.values) {
      if (typeof point.value === 'number' && Number.isFinite(point.value)) {
        sum += point.value;
        hasAny = true;
      }
    }
    return hasAny ? sum : null;
  }

  return null;
}

/**
 * Maps real Instagram Graph API media objects into clean Reel entries
 * ready to be linked into Muskan's 3D Collaboration Showcase.
 */
export function mapInstagramMediaToReels(
  items: RawInstagramMediaItem[] | undefined
): SyncedInstagramReel[] {
  if (!Array.isArray(items)) return [];

  return items
    .filter((item) => Boolean(item.id && item.permalink))
    .map((item) => {
      const firstLine = (item.caption || '')
        .split('\n')[0]
        .replace(/#\S+/g, '')
        .trim();
      const title =
        firstLine.length > 52
          ? `${firstLine.slice(0, 49).trim()}...`
          : firstLine || (item.media_product_type === 'REELS' ? 'Instagram Reel' : 'Instagram Post');

      let dateLabel = '';
      if (item.timestamp) {
        const parsed = new Date(item.timestamp);
        if (!Number.isNaN(parsed.getTime())) {
          dateLabel = parsed.toLocaleDateString('en-IN', {
            month: 'short',
            year: 'numeric',
          });
        }
      }

      const likes = typeof item.like_count === 'number' ? item.like_count : null;
      const comments = typeof item.comments_count === 'number' ? item.comments_count : null;
      const parts: string[] = [];
      if (likes !== null) parts.push(`${formatInstagramMetric(likes)} likes`);
      if (comments !== null) parts.push(`${formatInstagramMetric(comments)} comments`);

      return {
        id: String(item.id),
        title,
        permalink: String(item.permalink),
        mediaType: item.media_product_type === 'REELS' ? 'Reel' : item.media_type || 'Post',
        dateLabel,
        engagementLabel: parts.join(' · ') || 'Live on Instagram',
        thumbnailUrl: item.thumbnail_url || item.media_url,
      };
    });
}
