import { DEFAULT_CREATOR_CONFIG, type CreatorProfileState } from '../data/creatorConfig';

const STORAGE_KEY = 'muskan_creator_bio_hub_v1';

export function loadCreatorProfile(): CreatorProfileState {
  if (typeof window === 'undefined') {
    return DEFAULT_CREATOR_CONFIG;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CREATOR_CONFIG;
    const parsed = JSON.parse(raw) as Partial<CreatorProfileState>;
    const storedViews = parsed.stats?.views30d;
    const migratedViews =
      !storedViews || storedViews === '10,449'
        ? DEFAULT_CREATOR_CONFIG.stats.views30d
        : storedViews;
    return {
      ...DEFAULT_CREATOR_CONFIG,
      ...parsed,
      // Always preserve freshly generated sticker assets unless explicitly customized
      heroStickerSrc: parsed.heroStickerSrc || DEFAULT_CREATOR_CONFIG.heroStickerSrc,
      storyStickerSrc: parsed.storyStickerSrc || DEFAULT_CREATOR_CONFIG.storyStickerSrc,
      stats: {
        followers: parsed.stats?.followers || DEFAULT_CREATOR_CONFIG.stats.followers,
        reach30d: parsed.stats?.reach30d || DEFAULT_CREATOR_CONFIG.stats.reach30d,
        views30d: migratedViews,
        posts: parsed.stats?.posts || DEFAULT_CREATOR_CONFIG.stats.posts,
        lastSyncedDate:
          parsed.stats?.lastSyncedDate || DEFAULT_CREATOR_CONFIG.stats.lastSyncedDate,
      },
      collaborations: Array.isArray(parsed.collaborations)
        ? parsed.collaborations
        : DEFAULT_CREATOR_CONFIG.collaborations,
      products: Array.isArray(parsed.products)
        ? parsed.products
        : DEFAULT_CREATOR_CONFIG.products,
    };
  } catch {
    return DEFAULT_CREATOR_CONFIG;
  }
}

export function saveCreatorProfile(profile: CreatorProfileState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetCreatorProfile(): CreatorProfileState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors gracefully
    }
  }
  return DEFAULT_CREATOR_CONFIG;
}
