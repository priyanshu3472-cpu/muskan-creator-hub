export type ProductKind = 'own' | 'collab';

export interface StoreProduct {
  id: string;
  title: string;
  note: string;
  priceInr: number;
  kind: ProductKind;
  imageUrl: string;
  promoCode?: string;
  shopUrl?: string;
  brandLabel?: string;
}

export interface AudienceMetric {
  id: 'views' | 'reach' | 'followers' | 'accountReach';
  label: string;
  value: string;
  caption: string;
  weight: number;
  color: string;
}

export interface BrandCollaboration {
  id: string;
  brandName: string;
  deliverable: string;
  highlight: string;
  linkUrl: string;
}

export interface CollabPackage {
  id: string;
  title: string;
  collaborationType: CollaborationType;
  startingBudgetInr: number;
  summary: string;
  deliverables: string;
}

export type CollaborationType =
  | 'Styling Reel'
  | 'Product Review & Story'
  | 'Multi-Post Campaign'
  | 'Brand Ambassadorship';

export interface CreatorHubState {
  creatorName: string;
  handle: string;
  instagramUrl: string;
  tagline: string;
  bio: string;
  avatarUrl: string;
  products: StoreProduct[];
  metrics: AudienceMetric[];
  collaborations: BrandCollaboration[];
}

export const COLLABORATION_TYPES: readonly CollaborationType[] = [
  'Styling Reel',
  'Product Review & Story',
  'Multi-Post Campaign',
  'Brand Ambassadorship',
] as const;

export const COLLAB_PACKAGES: readonly CollabPackage[] = [
  {
    id: 'pkg-styling-reel',
    title: 'Styling Reel',
    collaborationType: 'Styling Reel',
    startingBudgetInr: 6500,
    summary: '30–45s outfit transition or beauty lookbook Reel tailored for high saves.',
    deliverables: '1 HD Reel + Story Repost',
  },
  {
    id: 'pkg-review-story',
    title: 'Product Review & Story',
    collaborationType: 'Product Review & Story',
    startingBudgetInr: 9500,
    summary: 'Honest texture test, close-up application & tracked swipe-up link frame.',
    deliverables: '1 Dedicated Reel + 3 Story Frames',
  },
  {
    id: 'pkg-multi-post',
    title: 'Multi-Post Campaign',
    collaborationType: 'Multi-Post Campaign',
    startingBudgetInr: 18000,
    summary: 'Full launch bundle with hero Reel, skincare routine carousel & usage rights.',
    deliverables: '2 Reels + 1 Carousel + 5 Stories',
  },
];

export const AUDIENCE_BREAKDOWN = {
  demographics: ['78% Women', 'Ages 18–24 & 25–34', 'India (Tier 1 & 2 Cities)'],
  contentPillars: ['Beauty Reviews', 'Styling', 'Skincare', 'Short-Form Reels'],
};

export const DEFAULT_HUB_STATE: CreatorHubState = {
  creatorName: 'Muskaan',
  handle: '@miss_muskaan_24',
  instagramUrl: 'https://www.instagram.com/miss_muskaan_24/',
  tagline: 'Fashion, Lifestyle & Social Media Influencer',
  bio: 'Authentic styling, everyday skincare routines, and honest product reviews. Shop my official boutique pieces and favorite brand collaborations.',
  avatarUrl: '/src/assets/images/muskan_maroon_chibi_hero_1797248705659.jpg',
  products: [
    {
      id: 'prod-kurti-set',
      title: "Muskaan's Festive Maroon Kurti Set",
      note: 'Soft breathable cotton-silk with delicate antique zari neckline.',
      priceInr: 1499,
      kind: 'own',
      brandLabel: 'Own Brand',
      imageUrl: '/src/assets/images/product_maroon_kurti_set_1797416765827.jpg',
    },
    {
      id: 'prod-rose-oil',
      title: 'Rose Glow Face Oil & Tint',
      note: 'Lightweight botanical elixir for glass-skin prep before makeup.',
      priceInr: 699,
      kind: 'own',
      brandLabel: 'Own Brand',
      imageUrl: '/src/assets/images/product_rose_face_oil_1797416764965.jpg',
    },
    {
      id: 'prod-scrunchie-trio',
      title: 'Silk Satin Scrunchie Trio',
      note: 'Blush, champagne & wine mulberry satin set — zero hair crease.',
      priceInr: 399,
      kind: 'own',
      brandLabel: 'Own Brand',
      imageUrl: '/src/assets/images/product_satin_scrunchie_trio_1797416765736.jpg',
    },
    {
      id: 'prod-lip-tint',
      title: 'Velvet Rosewood Lip Tint',
      note: 'Soft blurred berry-pink flush worn in my everyday GRWM Reels.',
      priceInr: 499,
      kind: 'collab',
      brandLabel: 'Collab Pick',
      promoCode: 'MUSKAAN15',
      shopUrl: 'https://www.instagram.com/miss_muskaan_24/',
      imageUrl: '/src/assets/images/product_velvet_lip_tint_1797416766575.jpg',
    },
    {
      id: 'prod-sunglasses',
      title: 'Classic Tortoise Sunglasses',
      note: 'Lightweight UV-400 amber frames for effortless brunch looks.',
      priceInr: 899,
      kind: 'collab',
      brandLabel: 'Collab Pick',
      promoCode: 'SUNNY10',
      shopUrl: 'https://www.instagram.com/miss_muskaan_24/',
      imageUrl: '/src/assets/images/product_classic_sunglasses_1797416766813.jpg',
    },
    {
      id: 'prod-face-mist',
      title: 'Dewy Niacinamide Facial Mist',
      note: 'Ultra-fine rose hydrosol & niacinamide refresh spray for glow.',
      priceInr: 649,
      kind: 'collab',
      brandLabel: 'Collab Pick',
      promoCode: 'GLOW15',
      shopUrl: 'https://www.instagram.com/miss_muskaan_24/',
      imageUrl: '/src/assets/images/product_niacinamide_mist_1797416768406.jpg',
    },
  ],
  metrics: [
    {
      id: 'views',
      label: 'Top Views',
      value: '10K+',
      caption: 'Monthly Reel Views',
      weight: 38,
      color: '#D83A56',
    },
    {
      id: 'reach',
      label: 'Total Reach',
      value: '19K+',
      caption: '30-Day Discovery',
      weight: 28,
      color: '#EA6B81',
    },
    {
      id: 'followers',
      label: 'Followers',
      value: '558+',
      caption: 'Engaged Community',
      weight: 19,
      color: '#9F2B4C',
    },
    {
      id: 'accountReach',
      label: 'Account Reach',
      value: '126',
      caption: 'Avg. Daily Accounts',
      weight: 15,
      color: '#E5989B',
    },
  ],
  collaborations: [
    {
      id: 'collab-nykaa',
      brandName: 'Nykaa Fashion',
      deliverable: 'Reel + Story',
      highlight: 'Festive maroon kurti lookbook & affordable ethnic accessory styling with direct storefront swipe-ups.',
      linkUrl: 'https://www.instagram.com/miss_muskaan_24/',
    },
    {
      id: 'collab-myntra',
      brandName: 'Myntra Studio',
      deliverable: 'Styling Reel',
      highlight: '3 transitional ethnic-to-casual college outfits curated with high-save transition edits.',
      linkUrl: 'https://www.instagram.com/miss_muskaan_24/',
    },
    {
      id: 'collab-mamaearth',
      brandName: 'Mamaearth Skincare',
      deliverable: 'Product Review Reel',
      highlight: 'Honest 7-day AM glow serum wear-test & texture close-up under natural daylight.',
      linkUrl: 'https://www.instagram.com/miss_muskaan_24/',
    },
    {
      id: 'collab-plum',
      brandName: 'Plum Goodness',
      deliverable: 'Reel + Carousel',
      highlight: 'Niacinamide mist & velvet tint 5-minute everyday glow tutorial for warm undertones.',
      linkUrl: 'https://www.instagram.com/miss_muskaan_24/',
    },
  ],
};
