import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import {
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  consumeOAuthState,
  createOAuthState,
  deleteSessionToken,
  getRedirectUri,
  getSessionEntry,
  isAllowedRequestOrigin,
  renderOAuthCallbackHtml,
  saveSessionToken,
} from './server/oauthHelpers.ts';
import {
  extractInsightMetricValue,
  formatInstagramMetric,
  mapInstagramMediaToReels,
  type RawInstagramInsightMetric,
  type RawInstagramMediaItem,
} from './server/instagramFormatters.ts';
import {
  sanitizeParsedScreenshotJson,
  validateScreenshotPayload,
} from './server/screenshotParser.ts';

// Meta Official "Instagram API with Instagram Login" endpoints (Creator & Business accounts)
const INSTAGRAM_AUTHORIZE_URL = 'https://www.instagram.com/oauth/authorize';
const INSTAGRAM_TOKEN_URL = 'https://api.instagram.com/oauth/access_token';
const INSTAGRAM_GRAPH_BASE = 'https://graph.instagram.com';
const INSTAGRAM_SCOPES = 'instagram_business_basic,instagram_business_manage_insights';

const app = express();

// CRITICAL: Nginx terminates TLS and forwards X-Forwarded-Proto: https.
app.set('trust proxy', 1);
app.use(express.json({ limit: '9mb' }));
app.use(cookieParser());

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env['GEMINI_API_KEY']?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const BASE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/',
};

const STATE_COOKIE_BASE = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/auth/callback',
};

function isInstagramOAuthConfigured(): boolean {
  return Boolean(
    process.env['INSTAGRAM_CLIENT_ID']?.trim() &&
      process.env['INSTAGRAM_CLIENT_SECRET']?.trim()
  );
}

// 1. Return Instagram OAuth authorize URL and bind single-use CSRF state cookie
app.get('/api/auth/url', (_req, res) => {
  const clientId = process.env['INSTAGRAM_CLIENT_ID']?.trim();
  const clientSecret = process.env['INSTAGRAM_CLIENT_SECRET']?.trim();
  const redirectUri = getRedirectUri('/auth/callback');

  if (!clientId || !clientSecret) {
    res.status(400).json({
      needsSetup: true,
      redirectUri,
      error:
        'Instagram App credentials are not configured yet. Add INSTAGRAM_CLIENT_ID and INSTAGRAM_CLIENT_SECRET in Settings > Secrets.',
    });
    return;
  }

  const { state, nonce } = createOAuthState();
  res.cookie(STATE_COOKIE_NAME, nonce, {
    ...STATE_COOKIE_BASE,
    maxAge: 10 * 60 * 1000,
  });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: INSTAGRAM_SCOPES,
    state,
  });

  res.json({ url: `${INSTAGRAM_AUTHORIZE_URL}?${params.toString()}` });
});

// 2. OAuth Callback Handler (register both /auth/callback and /auth/callback/)
app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
  const error =
    typeof req.query['error'] === 'string'
      ? req.query['error_description'] || req.query['error']
      : undefined;
  const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
  const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
  const stateNonce = req.cookies?.[STATE_COOKIE_NAME] as string | undefined;

  res.clearCookie(STATE_COOKIE_NAME, STATE_COOKIE_BASE);

  if (error || !code || !consumeOAuthState(state, stateNonce)) {
    res
      .status(400)
      .type('html')
      .send(
        renderOAuthCallbackHtml(
          false,
          typeof error === 'string' ? error : 'Invalid or expired Instagram login session'
        )
      );
    return;
  }

  const clientId = process.env['INSTAGRAM_CLIENT_ID']?.trim() || '';
  const clientSecret = process.env['INSTAGRAM_CLIENT_SECRET']?.trim() || '';
  const redirectUri = getRedirectUri('/auth/callback');

  try {
    // Step A: Exchange authorization code for short-lived Instagram User access token
    const tokenResp = await fetch(INSTAGRAM_TOKEN_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
        code: code.replace(/#_$/, ''), // Meta occasionally appends #_
      }),
    });

    const tokenData = (await tokenResp.json()) as {
      access_token?: string;
      user_id?: string | number;
      error_message?: string;
      error?: { message?: string };
    };

    if (!tokenResp.ok || !tokenData.access_token) {
      throw new Error(
        tokenData.error_message || tokenData.error?.message || 'Instagram token exchange failed'
      );
    }

    let finalToken = tokenData.access_token;

    // Step B: Best-effort upgrade to 60-day long-lived Instagram access token
    try {
      const longUrl = new URL(`${INSTAGRAM_GRAPH_BASE}/access_token`);
      longUrl.searchParams.set('grant_type', 'ig_exchange_token');
      longUrl.searchParams.set('client_secret', clientSecret);
      longUrl.searchParams.set('access_token', tokenData.access_token);
      const longResp = await fetch(longUrl.toString(), {
        headers: { Accept: 'application/json' },
      });
      if (longResp.ok) {
        const longData = (await longResp.json()) as { access_token?: string };
        if (longData.access_token) {
          finalToken = longData.access_token;
        }
      }
    } catch {
      // Keep valid short-lived token if long-lived exchange fails
    }

    const sessionId = crypto.randomBytes(32).toString('hex');
    saveSessionToken(
      sessionId,
      finalToken,
      tokenData.user_id !== undefined ? String(tokenData.user_id) : undefined
    );

    res.cookie(SESSION_COOKIE_NAME, sessionId, {
      ...BASE_COOKIE_OPTIONS,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.type('html').send(renderOAuthCallbackHtml(true));
  } catch (err) {
    console.error('Instagram OAuth callback error:', err instanceof Error ? err.message : 'Unknown');
    res
      .status(500)
      .type('html')
      .send(renderOAuthCallbackHtml(false, 'Could not complete Instagram sign-in'));
  }
});

// 3. Check connection status
app.get('/api/auth/status', (req, res) => {
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  res.json({
    connected: Boolean(getSessionEntry(sid)),
    configured: isInstagramOAuthConfigured(),
    redirectUri: getRedirectUri('/auth/callback'),
  });
});

// 4. Logout (enforces exact Origin CSRF check for SameSite=None cookie mutations)
app.post('/api/auth/logout', (req, res) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  deleteSessionToken(sid);
  res.clearCookie(SESSION_COOKIE_NAME, BASE_COOKIE_OPTIONS);
  res.json({ ok: true });
});

// 5. Fetch real Instagram Professional Dashboard stats + real Reels via Meta Graph API
app.get('/api/instagram/dashboard', async (req, res) => {
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const session = getSessionEntry(sid);
  if (!session) {
    res.status(401).json({ error: 'Not signed in with Instagram' });
    return;
  }

  const headers = {
    Accept: 'application/json',
    Authorization: `Bearer ${session.accessToken}`,
  };

  try {
    // Fetch real creator profile + exact follower count
    const profileUrl = `${INSTAGRAM_GRAPH_BASE}/v22.0/me?fields=user_id,username,name,account_type,followers_count,follows_count,media_count,profile_picture_url`;
    const profileResp = await fetch(profileUrl, { headers });
    const profileData = (await profileResp.json()) as {
      user_id?: string;
      username?: string;
      name?: string;
      account_type?: string;
      followers_count?: number;
      media_count?: number;
      profile_picture_url?: string;
      error?: { message?: string };
    };

    if (!profileResp.ok || profileData.error) {
      res.status(400).json({
        error:
          profileData.error?.message ||
          'Could not read Instagram profile. Ensure the account is a Creator or Business account.',
      });
      return;
    }

    // Fetch real 30-day Professional Dashboard Insights (Reach & Views)
    const nowSec = Math.floor(Date.now() / 1000);
    const thirtyDaysAgoSec = nowSec - 30 * 24 * 60 * 60;
    let rawMetrics: RawInstagramInsightMetric[] = [];

    try {
      const insightsUrl = `${INSTAGRAM_GRAPH_BASE}/v22.0/me/insights?metric=reach,views&period=day&metric_type=total_value&since=${thirtyDaysAgoSec}&until=${nowSec}`;
      const insightsResp = await fetch(insightsUrl, { headers });
      if (insightsResp.ok) {
        const insightsJson = (await insightsResp.json()) as {
          data?: RawInstagramInsightMetric[];
        };
        if (Array.isArray(insightsJson.data)) {
          rawMetrics = insightsJson.data;
        }
      }
    } catch {
      // Insights may require Professional (Creator/Business) account with >100 followers
    }

    // Fetch real recent Reels / Media so Muskan can link real collaborations with 1 click
    let recentReels = [] as ReturnType<typeof mapInstagramMediaToReels>;
    try {
      const mediaUrl = `${INSTAGRAM_GRAPH_BASE}/v22.0/me/media?fields=id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count,thumbnail_url,media_url&limit=12`;
      const mediaResp = await fetch(mediaUrl, { headers });
      if (mediaResp.ok) {
        const mediaJson = (await mediaResp.json()) as {
          data?: RawInstagramMediaItem[];
        };
        recentReels = mapInstagramMediaToReels(mediaJson.data);
      }
    } catch {
      // Media fetch is best-effort alongside dashboard numbers
    }

    const reachVal = extractInsightMetricValue(rawMetrics, 'reach');
    const viewsVal = extractInsightMetricValue(rawMetrics, 'views');

    const syncedDate = new Date().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    res.json({
      username: profileData.username || '',
      name: profileData.name || '',
      accountType: profileData.account_type || '',
      stats: {
        followers: formatInstagramMetric(profileData.followers_count),
        reach30d: formatInstagramMetric(reachVal),
        views30d: formatInstagramMetric(viewsVal),
        lastSyncedDate: `Live IG · ${syncedDate}`,
      },
      rawCounts: {
        followers: profileData.followers_count ?? null,
        reach30d: reachVal,
        views30d: viewsVal,
        mediaCount: profileData.media_count ?? null,
      },
      recentReels,
    });
  } catch (err) {
    console.error('Instagram dashboard fetch error:', err instanceof Error ? err.message : 'Unknown');
    res.status(500).json({ error: 'Failed to sync data from Instagram Graph API' });
  }
});

// 6. Zero-Meta-API Alternative: Extract real Instagram Dashboard numbers from a phone screenshot
app.post('/api/instagram/parse-screenshot', async (req, res) => {
  const validation = validateScreenshotPayload(req.body);
  if (!validation.valid || !validation.mimeType || !validation.cleanBase64) {
    res.status(400).json({ error: validation.error || 'Invalid screenshot upload.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(500).json({
      error: 'Gemini screenshot reader is not configured on this server.',
    });
    return;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: validation.mimeType,
              data: validation.cleanBase64,
            },
          },
          {
            text: [
              'Read this Instagram screenshot (Profile, Professional Dashboard, Insights, or Reel screen).',
              'Extract ONLY exact real numbers visibly written on screen.',
              'NEVER guess, estimate, or invent any number that is not visibly shown.',
              'Return empty string "" for any field not clearly visible in the screenshot.',
              'Fields:',
              '- isInstagramScreenshot: true if this is an Instagram screen, otherwise false.',
              '- username: Instagram handle without @ if shown.',
              '- followers: exact Followers count as shown (e.g., "14.8K" or "2,410").',
              '- reach30d: exact Accounts Reached / Reach in last 30 days as shown (e.g., "185K").',
              '- views30d: exact Views / Plays / Content Views / Interactions as shown (e.g., "420K" or "2.2K").',
              '- detectedSummary: one short plain sentence listing which real numbers were found.',
            ].join('\n'),
          },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isInstagramScreenshot: { type: Type.BOOLEAN },
            username: { type: Type.STRING },
            followers: { type: Type.STRING },
            reach30d: { type: Type.STRING },
            views30d: { type: Type.STRING },
            detectedSummary: { type: Type.STRING },
          },
          required: [
            'isInstagramScreenshot',
            'username',
            'followers',
            'reach30d',
            'views30d',
            'detectedSummary',
          ],
        },
      },
    });

    const parsed = sanitizeParsedScreenshotJson(response.text ?? '{}');
    if (
      !parsed.isInstagramScreenshot &&
      !parsed.followers &&
      !parsed.reach30d &&
      !parsed.views30d
    ) {
      res.status(400).json({
        error:
          'No Instagram followers, reach, or views numbers were detected in that image. Please upload a clear screenshot of your Instagram Profile or Professional Dashboard.',
      });
      return;
    }

    const syncedDate = new Date().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    res.json({
      ...parsed,
      syncedDate,
    });
  } catch (err) {
    console.error('Screenshot parse error:', err instanceof Error ? err.message : 'Unknown');
    res.status(500).json({
      error: 'Could not read that screenshot right now. Please try another clear PNG/JPG screenshot.',
    });
  }
});

// Mount Vite middleware in dev (or serve dist/ + SPA fallback in production) on 0.0.0.0:3000
async function startServer() {
  const port = Number(process.env['PORT'] || 3000);
  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve('dist');
    app.use(express.static(distPath));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
