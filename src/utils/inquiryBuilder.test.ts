import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUDGET_DEFAULT,
  BUDGET_MAX,
  BUDGET_MIN,
  buildInstagramDmUrl,
  buildInstagramProfileUrl,
  clampBudget,
  composeCollaborationMessage,
  formatInr,
  getBudgetTierNote,
  hasSyncedDashboardStats,
  normalizeInstagramHandle,
  validateInquiryPayload,
  validateInstagramReelUrl,
} from './inquiryBuilder';

test('formatInr formats Indian currency with commas', () => {
  assert.equal(formatInr(5000), '₹5,000');
  assert.equal(formatInr(12500), '₹12,500');
  assert.equal(formatInr(50000), '₹50,000');
});

test('clampBudget enforces ₹5,000 minimum, max bound, and ₹500 step', () => {
  assert.equal(BUDGET_MIN, 5000);
  assert.equal(clampBudget(500), 5000);
  assert.equal(clampBudget(4500), 5000);
  assert.equal(clampBudget(99999), BUDGET_MAX);
  assert.equal(clampBudget(5260), 5500);
  assert.equal(clampBudget(BUDGET_DEFAULT), 5000);
});

test('getBudgetTierNote returns accurate tier descriptions for ₹5k+ budgets', () => {
  assert.match(getBudgetTierNote(5000), /Standard starting tier/i);
  assert.match(getBudgetTierNote(20000), /Priority campaign/i);
  assert.match(getBudgetTierNote(45000), /Full partnership/i);
});

test('normalizeInstagramHandle extracts clean handle from URLs and @mentions', () => {
  assert.equal(
    normalizeInstagramHandle('https://www.instagram.com/fake_smiileee_04?jplx=YTh5dDJlbXc1dXJ6'),
    'fake_smiileee_04'
  );
  assert.equal(normalizeInstagramHandle('@fake_smiileee_04'), 'fake_smiileee_04');
  assert.equal(normalizeInstagramHandle('https://ig.me/m/fake_smiileee_04'), 'fake_smiileee_04');
});

test('buildInstagramProfileUrl and buildInstagramDmUrl produce valid Instagram links', () => {
  assert.equal(
    buildInstagramProfileUrl('fake_smiileee_04'),
    'https://www.instagram.com/fake_smiileee_04/'
  );
  const dmUrl = buildInstagramDmUrl('fake_smiileee_04', 'Hi Muskan!');
  assert.equal(dmUrl, 'https://ig.me/m/fake_smiileee_04?text=Hi%20Muskan!');
});

test('validateInquiryPayload rejects missing brand, short note, or budget below ₹5,000', () => {
  const emptyRes = validateInquiryPayload({
    brandName: '',
    campaignType: 'Product Review Reel',
    budgetInr: 4500,
    customNote: 'Hi',
  });
  assert.equal(emptyRes.valid, false);
  assert.ok(emptyRes.errors.brandName);
  assert.ok(emptyRes.errors.customNote);
  assert.ok(emptyRes.errors.budgetInr);

  const okRes = validateInquiryPayload({
    brandName: 'GlowCraft',
    campaignType: 'Product Review Reel',
    budgetInr: 12500,
    customNote: 'Launching a hydrating serum next month.',
  });
  assert.equal(okRes.valid, true);
});

test('composeCollaborationMessage includes campaign type, budget, brand, and custom note', () => {
  const msg = composeCollaborationMessage('Muskan', {
    brandName: 'Velvet Beauty',
    campaignType: 'Product Review Reel',
    budgetInr: 12500,
    customNote: 'Would love an honest 45s review Reel.',
  });
  assert.match(msg, /Hi Muskan!/);
  assert.match(msg, /Velvet Beauty/);
  assert.match(msg, /Campaign Type: Product Review Reel/);
  assert.match(msg, /Proposed Budget: ₹12,500/);
  assert.match(msg, /Would love an honest 45s review Reel\./);
});

test('validateInstagramReelUrl accepts genuine Instagram Reel/Post URLs and rejects invalid ones', () => {
  assert.equal(validateInstagramReelUrl('https://www.instagram.com/reel/C8xYz123AbC/'), true);
  assert.equal(validateInstagramReelUrl('https://instagram.com/p/C8xYz123AbC/?igsh=123'), true);
  assert.equal(validateInstagramReelUrl('https://example.com/reel/123'), false);
  assert.equal(validateInstagramReelUrl('not-a-url'), false);
});

test('hasSyncedDashboardStats accurately detects unsynced vs synced stats', () => {
  assert.equal(
    hasSyncedDashboardStats({ followers: '', reach30d: '', views30d: '', lastSyncedDate: '' }),
    false
  );
  assert.equal(
    hasSyncedDashboardStats({ followers: '14.2K', reach30d: '', views30d: '', lastSyncedDate: '' }),
    true
  );
});
