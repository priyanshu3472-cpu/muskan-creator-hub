import { GoogleGenAI, Type } from '@google/genai';
import {
  sanitizeParsedScreenshotJson,
  validateScreenshotPayload,
} from '../../../server/screenshotParser';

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
 * Cloudflare Pages Function: POST /api/instagram/parse-screenshot
 * Extracts real Instagram Profile / Professional Dashboard numbers from an uploaded screenshot
 * using server-side GEMINI_API_KEY configured in Cloudflare Pages Environment Variables.
 */
export async function onRequestPost(context: PagesContext): Promise<Response> {
  let body: unknown;
  try {
    body = await context.request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const validation = validateScreenshotPayload(body);
  if (!validation.valid || !validation.mimeType || !validation.cleanBase64) {
    return jsonResponse(
      { error: validation.error || 'Invalid screenshot upload.' },
      400
    );
  }

  const apiKey = context.env?.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return jsonResponse(
      {
        error:
          'GEMINI_API_KEY is not configured in Cloudflare Pages environment variables.',
      },
      500
    );
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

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
      return jsonResponse(
        {
          error:
            'No Instagram followers, reach, or views numbers were detected in that image. Please upload a clear screenshot of your Instagram Profile or Professional Dashboard.',
        },
        400
      );
    }

    const syncedDate = new Date().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    return jsonResponse({
      ...parsed,
      syncedDateLabel: syncedDate,
    });
  } catch (err) {
    console.error(
      'Cloudflare screenshot parse error:',
      err instanceof Error ? err.message : 'Unknown'
    );
    return jsonResponse(
      {
        error:
          'Could not read the Instagram screenshot right now. Please try again with a crisp PNG/JPG screenshot.',
      },
      500
    );
  }
}
