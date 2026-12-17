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

export interface CollabPackage {
  id: string;
  title: string;
  collaborationType: CollaborationType;
  startingBudgetInr: number;
  summary: string;
  deliverables: string;
}

export interface CollabBudgetTier {
  id: string;
  label: string;
  defaultBudgetInr: number;
  helper: string;
}

export type CollaborationType =
  | 'Instagram Reel'
  | 'Reel + Story Package'
  | 'Product Review & Unboxing'
  | 'Brand Ambassadorship'
  | 'Custom Brand Campaign'
  | 'Collaboration Inquiry';

export interface CreatorHubState {
  creatorName: string;
  handle: string;
  instagramUrl: string;
  tagline: string;
  bio: string;
  avatarUrl: string;
  products: StoreProduct[];
  metrics: AudienceMetric[];
}

export const MIN_COLLAB_BUDGET_INR = 5000;
export const MAX_COLLAB_BUDGET_INR = 500000;

export const COLLABORATION_TYPES: readonly CollaborationType[] = [
  'Instagram Reel',
  'Reel + Story Package',
  'Product Review & Unboxing',
  'Brand Ambassadorship',
  'Custom Brand Campaign',
  'Collaboration Inquiry',
] as const;

export const COLLAB_PACKAGES: readonly CollabPackage[] = [
  {
    id: 'pkg-reel-starter',
    title: 'Instagram Reel Deal',
    collaborationType: 'Instagram Reel',
    startingBudgetInr: 5000,
    summary: '1 HD Styling / Beauty Reel + Bio Link Mention (₹5,000+)',
    deliverables: '1 HD Reel + Bio Link Mention',
  },
  {
    id: 'pkg-reel-story',
    title: 'Reel + Story Package',
    collaborationType: 'Reel + Story Package',
    startingBudgetInr: 15000,
    summary: '1 Dedicated Hero Reel + 3 Interactive Story Frames (₹15,000+)',
    deliverables: '1 Hero Reel + 3 Story Frames',
  },
  {
    id: 'pkg-unboxing-review',
    title: 'Unboxing & Product Review',
    collaborationType: 'Product Review & Unboxing',
    startingBudgetInr: 25000,
    summary: '1 Authentic Review Reel + 2 Wear-Test Story Updates (₹25,000+)',
    deliverables: '1 Review Reel + 2 Wear-Test Stories',
  },
  {
    id: 'pkg-ambassador',
    title: 'Brand Ambassadorship',
    collaborationType: 'Brand Ambassadorship',
    startingBudgetInr: 50000,
    summary: '3 Campaign Reels + Carousel + Full Usage Rights (₹50,000+)',
    deliverables: '3 Reels + Carousel + Usage Rights',
  },
  {
    id: 'pkg-custom-campaign',
    title: 'Custom Brand Campaign',
    collaborationType: 'Custom Brand Campaign',
    startingBudgetInr: 10000,
    summary: 'Tailored launch campaign built around your product goals',
    deliverables: 'Custom Creator Deliverables',
  },
  {
    id: 'pkg-question',
    title: 'I have a quick question about collaborating',
    collaborationType: 'Collaboration Inquiry',
    startingBudgetInr: 5000,
    summary: 'Ask Muskaan about availability, rates, or campaign fit',
    deliverables: 'Direct Response Within 24 Hours',
  },
];

export const COLLAB_BUDGET_TIERS: readonly CollabBudgetTier[] = [
  {
    id: 'tier-5k-15k',
    label: '₹5,000 – ₹15,000',
    defaultBudgetInr: 5000,
    helper: 'Starter Reel collaborations',
  },
  {
    id: 'tier-15k-35k',
    label: '₹15,000 – ₹35,000',
    defaultBudgetInr: 20000,
    helper: 'Reel + Story & Product Review bundles',
  },
  {
    id: 'tier-35k-75k',
    label: '₹35,000 – ₹75,000',
    defaultBudgetInr: 45000,
    helper: 'Multi-deliverable brand campaigns',
  },
  {
    id: 'tier-75k-plus',
    label: '₹75,000 or more',
    defaultBudgetInr: 100000,
    helper: 'Flagship ambassadorships & usage rights',
  },
];

export const COLLAB_TIMELINES: readonly string[] = [
  'Urgent (Within 1 Week)',
  '2–4 Weeks',
  '1–2 Months',
  'Flexible / Exploring dates',
] as const;

export const COLLAB_CLIENT_TYPES: readonly string[] = [
  'An established beauty or fashion brand',
  'A D2C startup or emerging label',
  'A PR agency, for one of its clients',
  'A boutique or personal business',
] as const;

export const CUSTOM_LETTER_PRODUCT: StoreProduct = {
  id: 'prod-custom-letter',
  title: 'Physical Letter to Your Loved Ones',
  note: 'Write your message online and we handwrite it on 300 GSM blush cotton paper, seal it in a rose envelope, pack it securely, and send it by India Post straight to your loved one’s address.',
  priceInr: 299,
  kind: 'own',
  brandLabel: 'Handwritten & Mailed Across India',
  imageUrl: '/src/assets/images/pookie_letter_edition_1797497226021.jpg',
};

export const AUDIENCE_BREAKDOWN = {
  demographics: ['78% Women', 'Ages 18–24 & 25–34', 'India (Tier 1 & 2 Cities)'],
  contentPillars: ['Beauty Reviews', 'Festive Styling', 'Skincare', 'Short-Form Reels'],
};

export const DEFAULT_HUB_STATE: CreatorHubState = {
  creatorName: 'Muskaan',
  handle: '@fake_smiileee_04',
  instagramUrl: 'https://www.instagram.com/fake_smiileee_04',
  tagline: 'Fashion, Beauty & Luxury Creator Hub',
  bio: 'Partner with Muskaan for authentic beauty & fashion storytelling, or send a real Physical Letter to your loved ones — handwritten, packed, and posted to their doorstep across India.',
  avatarUrl: '/src/assets/images/muskan_maroon_chibi_hero_1797248705659.jpg',
  products: [CUSTOM_LETTER_PRODUCT],
  metrics: [
    {
      id: 'views',
      label: 'Top Views',
      value: '10K+',
      caption: 'Monthly Reel Views',
      weight: 38,
      color: '#8A1538',
    },
    {
      id: 'reach',
      label: 'Total Reach',
      value: '19K+',
      caption: '30-Day Discovery',
      weight: 28,
      color: '#D4AF37',
    },
    {
      id: 'followers',
      label: 'Followers',
      value: '558+',
      caption: 'Engaged Community',
      weight: 19,
      color: '#5B1028',
    },
    {
      id: 'accountReach',
      label: 'Account Reach',
      value: '126',
      caption: 'Avg. Daily Accounts',
      weight: 15,
      color: '#B5892E',
    },
  ],
};
