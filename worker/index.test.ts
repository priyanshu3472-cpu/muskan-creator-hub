import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './index';

test('Cloudflare Worker routes /api/instagram/status cleanly and enforces GET', async () => {
  const okResp = await worker.fetch(
    new Request('https://muskan-creator-hub.workers.dev/api/instagram/status', {
      method: 'GET',
    }),
    { GEMINI_API_KEY: 'secret-key' }
  );
  assert.equal(okResp.status, 200);
  const data = (await okResp.json()) as Record<string, unknown>;
  assert.equal(data.screenshotSyncReady, true);

  const wrongMethod = await worker.fetch(
    new Request('https://muskan-creator-hub.workers.dev/api/instagram/status', {
      method: 'POST',
    }),
    {}
  );
  assert.equal(wrongMethod.status, 405);
});

test('Cloudflare Worker validates /api/instagram/parse-screenshot and returns 404 for unknown /api routes', async () => {
  const invalidUpload = await worker.fetch(
    new Request('https://muskan-creator-hub.workers.dev/api/instagram/parse-screenshot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mimeType: 'text/plain', imageBase64: 'abc' }),
    }),
    { GEMINI_API_KEY: 'secret-key' }
  );
  assert.equal(invalidUpload.status, 400);

  const unknownApi = await worker.fetch(
    new Request('https://muskan-creator-hub.workers.dev/api/unknown'),
    {}
  );
  assert.equal(unknownApi.status, 404);
});

test('Cloudflare Worker delegates non-API requests to ASSETS binding', async () => {
  let calledUrl = '';
  const resp = await worker.fetch(
    new Request('https://muskan-creator-hub.workers.dev/'),
    {
      ASSETS: {
        async fetch(req: Request) {
          calledUrl = req.url;
          return new Response('<html>ok</html>', { status: 200 });
        },
      },
    }
  );
  assert.equal(resp.status, 200);
  assert.equal(calledUrl, 'https://muskan-creator-hub.workers.dev/');
});
