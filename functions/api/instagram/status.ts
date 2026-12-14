interface CloudflareEnv {
  GEMINI_API_KEY?: string;
}

interface PagesContext {
  request: Request;
  env: CloudflareEnv;
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

/**
 * Cloudflare Pages Function: GET /api/instagram/status
 * Reports whether server-side Screenshot Sync is ready without exposing any secrets.
 */
export async function onRequestGet(context: PagesContext): Promise<Response> {
  const screenshotSyncReady = Boolean(context.env?.GEMINI_API_KEY?.trim());
  return jsonResponse({
    oauthConfigured: false,
    connected: false,
    screenshotSyncReady,
    runtime: 'cloudflare-pages',
  });
}
