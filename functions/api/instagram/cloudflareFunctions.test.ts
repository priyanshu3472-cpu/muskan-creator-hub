import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequestGet } from './status';
import { onRequestPost } from './parse-screenshot';

test('Cloudflare status function reflects GEMINI_API_KEY availability without leaking keys', async () => {
  const withoutKey = await onRequestGet({
    request: new Request('https://example.pages.dev/api/instagram/status'),
    env: {},
  });
  assert.equal(withoutKey.status, 200);
  const body1 = (await withoutKey.json()) as Record<string, unknown>;
  assert.equal(body1.screenshotSyncReady, false);
  assert.equal(body1.runtime, 'cloudflare-pages');
  assert.equal('apiKey' in body1, false);

  const withKey = await onRequestGet({
    request: new Request('https://example.pages.dev/api/instagram/status'),
    env: { GEMINI_API_KEY: 'test-secret-value' },
  });
  assert.equal(withKey.status, 200);
  const body2 = (await withKey.json()) as Record<string, unknown>;
  assert.equal(body2.screenshotSyncReady, true);
  assert.equal(JSON.stringify(body2).includes('test-secret-value'), false);
});

test('Cloudflare parse-screenshot rejects invalid JSON and unsupported MIME types with 400', async () => {
  const badJson = await onRequestPost({
    request: new Request('https://example.pages.dev/api/instagram/parse-screenshot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid-json',
    }),
    env: { GEMINI_API_KEY: 'test-key' },
  });
  assert.equal(badJson.status, 400);

  const badMime = await onRequestPost({
    request: new Request('https://example.pages.dev/api/instagram/parse-screenshot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mimeType: 'image/svg+xml',
        imageBase64: 'A'.repeat(64),
      }),
    }),
    env: { GEMINI_API_KEY: 'test-key' },
  });
  assert.equal(badMime.status, 400);
});

test('Cloudflare parse-screenshot returns clean 500 error if GEMINI_API_KEY is missing', async () => {
  const missingKey = await onRequestPost({
    request: new Request('https://example.pages.dev/api/instagram/parse-screenshot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mimeType: 'image/png',
        imageBase64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      }),
    }),
    env: {},
  });
  assert.equal(missingKey.status, 500);
  const body = (await missingKey.json()) as { error?: string };
  assert.match(body.error || '', /GEMINI_API_KEY/);
});
