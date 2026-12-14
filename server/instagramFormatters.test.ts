import test from 'node:test';
import assert from 'node:assert/strict';
import {
  consumeOAuthState,
  createOAuthState,
  isAllowedRequestOrigin,
  renderOAuthCallbackHtml,
} from './oauthHelpers';
import {
  extractInsightMetricValue,
  formatInstagramMetric,
  mapInstagramMediaToReels,
} from './instagramFormatters';

test('OAuth state is single-use and rejects mismatched nonce', () => {
  const { state, nonce } = createOAuthState();
  assert.equal(consumeOAuthState(state, 'wrong-nonce'), false);

  // Re-create because failed consume deletes the single-use state
  const fresh = createOAuthState();
  assert.equal(consumeOAuthState(fresh.state, fresh.nonce), true);
  assert.equal(consumeOAuthState(fresh.state, fresh.nonce), false);
});

test('isAllowedRequestOrigin enforces exact APP_URL origin', () => {
  process.env['APP_URL'] = 'https://example-app.run.app/';
  assert.equal(isAllowedRequestOrigin('https://example-app.run.app'), true);
  assert.equal(isAllowedRequestOrigin('https://evil.run.app'), false);
  assert.equal(isAllowedRequestOrigin(undefined), false);
});

test('renderOAuthCallbackHtml escapes script-breaking characters', () => {
  const html = renderOAuthCallbackHtml(false, '</script><script>alert(1)</script>');
  assert.ok(!html.includes('</script><script>'));
  assert.ok(html.includes('\\u003c/script>'));
});

test('formatInstagramMetric formats counts cleanly like Instagram Dashboard', () => {
  assert.equal(formatInstagramMetric(850), '850');
  assert.equal(formatInstagramMetric(2240), '2.2K');
  assert.equal(formatInstagramMetric(18400), '18.4K');
  assert.equal(formatInstagramMetric(1250000), '1.2M');
  assert.equal(formatInstagramMetric(null), '');
});

test('extractInsightMetricValue reads total_value and time-series values', () => {
  const totalMetrics = [{ name: 'reach', total_value: { value: 245000 } }];
  assert.equal(extractInsightMetricValue(totalMetrics, 'reach'), 245000);

  const seriesMetrics = [
    { name: 'views', values: [{ value: 1200 }, { value: 3300 }] },
  ];
  assert.equal(extractInsightMetricValue(seriesMetrics, 'views'), 4500);
  assert.equal(extractInsightMetricValue(seriesMetrics, 'missing'), null);
});

test('mapInstagramMediaToReels maps real media items safely', () => {
  const reels = mapInstagramMediaToReels([
    {
      id: '179999',
      caption: 'Festive maroon kurta styling #fashion #indianwear',
      media_type: 'VIDEO',
      media_product_type: 'REELS',
      permalink: 'https://www.instagram.com/reel/ABC123/',
      timestamp: '2026-12-10T10:00:00Z',
      like_count: 1450,
      comments_count: 42,
    },
  ]);

  assert.equal(reels.length, 1);
  assert.equal(reels[0].title, 'Festive maroon kurta styling');
  assert.equal(reels[0].mediaType, 'Reel');
  assert.equal(reels[0].engagementLabel, '1.4K likes · 42 comments');
});
