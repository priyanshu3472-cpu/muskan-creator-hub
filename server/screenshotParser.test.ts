import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mergeScreenshotStats,
  sanitizeParsedScreenshotJson,
  validateScreenshotPayload,
} from './screenshotParser';

test('validateScreenshotPayload accepts valid PNG/JPEG/WebP base64 and rejects invalid types', () => {
  const validSample = Buffer.from('fake-png-binary-content-for-unit-test-123456').toString('base64');
  const ok = validateScreenshotPayload({
    mimeType: 'image/png',
    imageBase64: `data:image/png;base64,${validSample}`,
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.mimeType, 'image/png');
  assert.equal(ok.cleanBase64, validSample);

  const badMime = validateScreenshotPayload({
    mimeType: 'image/svg+xml',
    imageBase64: validSample,
  });
  assert.equal(badMime.valid, false);

  const badEncoding = validateScreenshotPayload({
    mimeType: 'image/jpeg',
    imageBase64: 'not!valid!base64!chars***',
  });
  assert.equal(badEncoding.valid, false);
});

test('sanitizeParsedScreenshotJson cleans handles and strips N/A placeholders', () => {
  const parsed = sanitizeParsedScreenshotJson(
    JSON.stringify({
      isInstagramScreenshot: true,
      username: '@fake_smiileee_04',
      followers: '14.8K',
      reach30d: 'N/A',
      views30d: '2.2K',
      detectedSummary: 'Found followers and Reel views.',
    })
  );
  assert.equal(parsed.isInstagramScreenshot, true);
  assert.equal(parsed.username, 'fake_smiileee_04');
  assert.equal(parsed.followers, '14.8K');
  assert.equal(parsed.reach30d, '');
  assert.equal(parsed.views30d, '2.2K');
});

test('mergeScreenshotStats preserves previously synced fields across multiple screenshots', () => {
  const afterProfile = mergeScreenshotStats(
    { followers: '', reach30d: '', views30d: '', lastSyncedDate: '' },
    {
      isInstagramScreenshot: true,
      username: 'fake_smiileee_04',
      followers: '14.8K',
      reach30d: '',
      views30d: '',
      detectedSummary: 'Profile followers',
    },
    '14 Dec 2026'
  );
  assert.equal(afterProfile.followers, '14.8K');

  const afterInsights = mergeScreenshotStats(
    afterProfile,
    {
      isInstagramScreenshot: true,
      username: '',
      followers: '',
      reach30d: '185K',
      views30d: '410K',
      detectedSummary: '30-day insights',
    },
    '14 Dec 2026'
  );
  assert.equal(afterInsights.followers, '14.8K');
  assert.equal(afterInsights.reach30d, '185K');
  assert.equal(afterInsights.views30d, '410K');
  assert.equal(afterInsights.lastSyncedDate, 'IG Screenshot · 14 Dec 2026');
});
