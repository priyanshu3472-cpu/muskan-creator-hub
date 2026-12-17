import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLLAB_PACKAGES,
  CUSTOM_LETTER_PRODUCT,
  DEFAULT_HUB_STATE,
  MAX_COLLAB_BUDGET_INR,
  MIN_COLLAB_BUDGET_INR,
} from '../data/muskaanData';
import {
  addToCart,
  buildWheelSegments,
  calculateCartTotals,
  clampCollabBudget,
  formatInr,
  removeFromCart,
  sanitizeExternalUrl,
  updateCartQuantity,
  validateInquiryForm,
} from './storeLogic';

test('formatInr formats Indian rupee amounts cleanly', () => {
  assert.equal(formatInr(299), '₹299');
  assert.equal(formatInr(5000), '₹5,000');
  assert.equal(formatInr(500000), '₹5,00,000');
  assert.equal(formatInr(0), '₹0');
});

test('COLLAB_PACKAGES exposes creator deal options starting at ₹5,000+', () => {
  assert.ok(COLLAB_PACKAGES.length >= 4);
  assert.ok(
    COLLAB_PACKAGES.every((pkg) => pkg.startingBudgetInr >= MIN_COLLAB_BUDGET_INR)
  );
});

test('DEFAULT_HUB_STATE strictly contains only Physical Letter to Your Loved Ones product', () => {
  assert.equal(DEFAULT_HUB_STATE.products.length, 1);
  assert.equal(DEFAULT_HUB_STATE.products[0].id, CUSTOM_LETTER_PRODUCT.id);
  assert.equal(DEFAULT_HUB_STATE.products[0].title, 'Physical Letter to Your Loved Ones');
});

test('cart state helpers handle Custom Letter adding, quantity updates, removal, and totals', () => {
  let cart = addToCart([], CUSTOM_LETTER_PRODUCT);
  cart = addToCart(cart, CUSTOM_LETTER_PRODUCT);

  assert.deepEqual(calculateCartTotals(cart), {
    itemCount: 2,
    subtotalInr: CUSTOM_LETTER_PRODUCT.priceInr * 2,
  });

  cart = updateCartQuantity(cart, CUSTOM_LETTER_PRODUCT.id, -1);
  assert.deepEqual(calculateCartTotals(cart), {
    itemCount: 1,
    subtotalInr: CUSTOM_LETTER_PRODUCT.priceInr,
  });

  cart = removeFromCart(cart, CUSTOM_LETTER_PRODUCT.id);
  assert.deepEqual(calculateCartTotals(cart), {
    itemCount: 0,
    subtotalInr: 0,
  });
});

test('clampCollabBudget locks budget strictly between ₹5,000 and ₹5,00,000', () => {
  assert.equal(MIN_COLLAB_BUDGET_INR, 5000);
  assert.equal(MAX_COLLAB_BUDGET_INR, 500000);
  assert.equal(clampCollabBudget(0), 5000);
  assert.equal(clampCollabBudget(3200), 5000);
  assert.equal(clampCollabBudget('1200'), 5000);
  assert.equal(clampCollabBudget(25000), 25000);
  assert.equal(clampCollabBudget(900000), 500000);
});

test('validateInquiryForm enforces minimum ₹5,000 budget, timeline, and collaboration fields', () => {
  const belowMin = validateInquiryForm({
    brandName: '',
    contact: 'abc',
    collaborationType: 'Instagram Reel',
    timeline: '',
    budgetInr: 4500,
    message: 'Hi',
  });
  assert.equal(belowMin.valid, false);
  assert.ok(belowMin.errors.brandName);
  assert.ok(belowMin.errors.contact);
  assert.ok(belowMin.errors.timeline);
  assert.ok(belowMin.errors.budgetInr);
  assert.ok(belowMin.errors.message);

  const validAtMin = validateInquiryForm({
    brandName: 'Glow Studio',
    contact: 'riya@glowstudio.in',
    collaborationType: 'Reel + Story Package',
    timeline: '2–4 Weeks',
    budgetInr: 5000,
    message: 'Would love a skincare launch Reel & 3 Story frames.',
  });
  assert.equal(validAtMin.valid, true);
});

test('sanitizeExternalUrl blocks unsafe javascript: URLs and permits https:', () => {
  assert.equal(
    sanitizeExternalUrl('javascript:alert(1)'),
    'https://www.instagram.com/fake_smiileee_04'
  );
  assert.equal(
    sanitizeExternalUrl('https://www.instagram.com/fake_smiileee_04'),
    'https://www.instagram.com/fake_smiileee_04'
  );
});

test('buildWheelSegments computes valid donut SVG paths for all 4 audience metrics', () => {
  const segments = buildWheelSegments(DEFAULT_HUB_STATE.metrics);
  assert.equal(segments.length, 4);
  assert.ok(segments.every((seg) => seg.path.startsWith('M ')));
});
