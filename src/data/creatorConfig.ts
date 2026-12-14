export type CampaignType =
  | 'Collaboration Reel'
  | 'Product Review Reel'
  | 'Promotional'
  | 'Custom Campaign';

export interface InstagramDashboardStats {
  followers: string;
  reach30d: string;
  views30d: string;
  posts?: string;
  lastSyncedDate: string;
}

export interface RealCollaboration {
  id: string;
  brandName: string;
  campaignType: CampaignType;
  reelUrl: string;
  viewsLabel: string;
  highlightNote: string;
  dateLabel: string;
}

export interface CreatorProduct {
  id: string;
  name: string;
  category: string;
  priceInr: number;
  productUrl: string;
  note: string;
}

export interface CreatorProfileState {
  creatorName: string;
  greeting: string;
  headline: string;
  bio: string;
  storyTitle: string;
  storyBody: string;
  instagramHandle: string;
  instagramProfileUrl: string;
  heroStickerSrc: string;
  storyStickerSrc: string;
  stats: InstagramDashboardStats;
  collaborations: RealCollaboration[];
  products: CreatorProduct[];
}

/**
 * Single source of truth for Muskan's Creator Bio Hub.
 * Edit values here directly (or export from the in-app Creator Setup panel)
 * before pushing to GitHub / Cloudflare Pages / Railway.
 *
 * ZERO FAKE DATA POLICY:
 * - Instagram dashboard stats mirror Muskan's verified @fake_smiileee_04 dashboard screenshots.
 * - Real collaborations list stays empty until actual brand Instagram Reel links are added.
 */
export const DEFAULT_CREATOR_CONFIG: CreatorProfileState = {
  creatorName: 'Muskan',
  greeting: "Hey, I'm Muskan",
  headline: 'A Fashion, Lifestyle & Social Media Influencer',
  bio: 'UGC Creator crafting honest fashion, lifestyle, and beauty product review Reels that connect modern brands with real audiences.',
  storyTitle: 'My Story of Honest Fashion & Beauty Reviews',
  storyBody:
    'I create authentic, relatable styling and product review Reels across fashion, skincare, and everyday beauty. Every metric shown here mirrors my live Instagram Professional Dashboard—zero inflated numbers, only real community trust.',
  instagramHandle: 'fake_smiileee_04',
  instagramProfileUrl:
    'https://www.instagram.com/fake_smiileee_04?jplx=YTh5dDJlbXc1dXJ6',
  heroStickerSrc: '/src/assets/images/muskan_maroon_chibi_hero_1797248705659.jpg',
  storyStickerSrc: '/src/assets/images/muskan_maroon_chibi_story_1797248705170.jpg',
  stats: {
    followers: '552',
    reach30d: '',
    views30d: '10K+',
    posts: '119',
    lastSyncedDate: 'IG Dashboard · 13 Dec',
  },
  collaborations: [],
  products: [],
};
