import { onRequestGet as handleStatus } from '../functions/api/instagram/status';
import { onRequestPost as handleParseScreenshot } from '../functions/api/instagram/parse-screenshot';

export interface WorkerAssetsBinding {
  fetch(request: Request): Promise<Response>;
}

export interface WorkerEnv {
  GEMINI_API_KEY?: string;
  ASSETS?: WorkerAssetsBinding;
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
 * Cloudflare Worker entrypoint supporting Static Assets (./dist) + Backend API routes (/api/*).
 * Works directly with Cloudflare's default "npx wrangler deploy" GitHub deployment flow.
 */
export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === '/api/instagram/status') {
      if (request.method !== 'GET') {
        return jsonResponse({ error: 'Method not allowed.' }, 405);
      }
      return handleStatus({ request, env });
    }

    if (pathname === '/api/instagram/parse-screenshot') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method not allowed.' }, 405);
      }
      return handleParseScreenshot({ request, env });
    }

    if (pathname.startsWith('/api/')) {
      return jsonResponse({ error: 'API route not found.' }, 404);
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('Static assets binding unavailable.', { status: 404 });
  },
};
