import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_HUB_STATE } from '../data/muskaanData';
import {
  addToCart,
  buildWheelSegments,
  calculateCartTotals,
  filterProducts,
  formatInr,
  removeFromCart,
  sanitizeExternalUrl,
  updateCartQuantity,
  validateCheckoutForm,
  validateInquiryForm,
} from './storeLogic';

test('formatInr formats Indian rupee amounts cleanly', () => {
  assert.equal(formatInr(1499), '₹1,499');
  assert.equal(formatInr(18000), '₹18,000');
  assert.equal(formatInr(0), '₹0');
});

test('filterProducts returns All, Own Brand, or Collab Pick subsets accurately', () => {
  const all = filterProducts(DEFAULT_HUB_STATE.products, 'all');
  const own = filterProducts(DEFAULT_HUB_STATE.products, 'own');
  const collab = filterProducts(DEFAULT_HUB_STATE.products, 'collab');

  assert.equal(all.length, 6);
  assert.equal(own.length, 3);
  assert.equal(collab.length, 3);
  assert.ok(own.every((p) => p.kind === 'own'));
  assert.ok(collab.every((p) => p.kind === 'collab'));
});

test('cart state helpers handle adding, quantity increments/decrements, removal, and totals', () => {
  const kurti = DEFAULT_HUB_STATE.products[0]; // 1499
  const oil = DEFAULT_HUB_STATE.products[1]; // 699

  let cart = addToCart([], kurti);
  cart = addToCart(cart, kurti);
  cart = addToCart(cart, oil);

  assert.deepEqual(calculateCartTotals(cart), {
    itemCount: 3,
    subtotalInr: 1499 * 2 + 699,
  });

  cart = updateCartQuantity(cart, kurti.id, -1);
  assert.deepEqual(calculateCartTotals(cart), {
    itemCount: 2,
    subtotalInr: 1499 + 699,
  });

  cart = updateCartQuantity(cart, oil.id, -1);
  assert.equal(cart.length, 1);

  cart = removeFromCart(cart, kurti.id);
  assert.deepEqual(calculateCartTotals(cart), {
    itemCount: 0,
    subtotalInr: 0,
  });
});

test('validateInquiryForm rejects incomplete fields and accepts valid submissions', () => {
  const invalid = validateInquiryForm({
    brandName: '',
    contact: 'abc',
    collaborationType: 'Styling Reel',
    budgetInr: '500',
    message: 'Hi',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.brandName);
  assert.ok(invalid.errors.contact);
  assert.ok(invalid.errors.budgetInr);
  assert.ok(invalid.errors.message);

  const valid = validateInquiryForm({
    brandName: 'Glow Studio',
    contact: 'riya@glowstudio.in',
    collaborationType: 'Product Review & Story',
    budgetInr: '9500',
    message: 'Would love a hydrating mist review Reel next week.',
  });
  assert.equal(valid.valid, true);
});

test('validateCheckoutForm requires valid name, 10-digit phone, and delivery note', () => {
  const bad = validateCheckoutForm({
    customerName: '',
    phoneOrWhatsapp: '1234',
    addressNote: 'Hi',
  });
  assert.equal(bad.valid, false);

  const good = validateCheckoutForm({
    customerName: 'Ananya Verma',
    phoneOrWhatsapp: '+91 9876543210',
    addressNote: 'Size M, Indiranagar, Bengaluru 560038',
  });
  assert.equal(good.valid, true);
});

test('sanitizeExternalUrl blocks unsafe javascript: URLs and permits https:', () => {
  assert.equal(
    sanitizeExternalUrl('javascript:alert(1)'),
    'https://www.instagram.com/miss_muskaan_24/'
  );
  assert.equal(
    sanitizeExternalUrl('https://nykaa.com/lip-tint'),
    'https://nykaa.com/lip-tint'
  );
});

test('buildWheelSegments computes valid donut SVG paths for all 4 audience metrics', () => {
  const segments = buildWheelSegments(DEFAULT_HUB_STATE.metrics);
  assert.equal(segments.length, 4);
  assert.ok(segments.every((seg) => seg.path.startsWith('M ')));
});
