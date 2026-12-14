export interface InstagramAuthStatus {
  connected: boolean;
  configured: boolean;
  redirectUri: string;
}

export interface SyncedInstagramReel {
  id: string;
  title: string;
  permalink: string;
  mediaType: string;
  dateLabel: string;
  engagementLabel: string;
  thumbnailUrl?: string;
}

export interface LiveInstagramDashboardResponse {
  username: string;
  name: string;
  accountType: string;
  stats: {
    followers: string;
    reach30d: string;
    views30d: string;
    lastSyncedDate: string;
  };
  rawCounts: {
    followers: number | null;
    reach30d: number | null;
    views30d: number | null;
    mediaCount: number | null;
  };
  recentReels: SyncedInstagramReel[];
}

export function isTrustedOAuthOrigin(origin: string): boolean {
  return origin === window.location.origin;
}

export async function fetchInstagramAuthStatus(): Promise<InstagramAuthStatus> {
  const res = await fetch('/api/auth/status', { credentials: 'include' });
  if (!res.ok) {
    return {
      connected: false,
      configured: false,
      redirectUri: `${window.location.origin}/auth/callback`,
    };
  }
  return (await res.json()) as InstagramAuthStatus;
}

export async function fetchInstagramAuthUrl(): Promise<{
  url?: string;
  needsSetup?: boolean;
  redirectUri?: string;
  error?: string;
}> {
  const res = await fetch('/api/auth/url', { credentials: 'include' });
  const data = (await res.json()) as {
    url?: string;
    needsSetup?: boolean;
    redirectUri?: string;
    error?: string;
  };
  return data;
}

export async function fetchLiveInstagramDashboard(): Promise<LiveInstagramDashboardResponse> {
  const res = await fetch('/api/instagram/dashboard', { credentials: 'include' });
  const data = (await res.json()) as LiveInstagramDashboardResponse & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Could not sync Instagram dashboard right now.');
  }
  return data;
}

export async function logoutInstagramSession(): Promise<void> {
  await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'include',
  });
}

export interface ScreenshotSyncResponse {
  isInstagramScreenshot: boolean;
  username: string;
  followers: string;
  reach30d: string;
  views30d: string;
  detectedSummary: string;
  syncedDate: string;
}

export async function uploadInstagramScreenshot(
  file: File
): Promise<ScreenshotSyncResponse> {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    throw new Error('Please choose a PNG, JPG, or WebP screenshot.');
  }
  if (file.size > 6 * 1024 * 1024) {
    throw new Error('Screenshot must be under 6 MB.');
  }

  const imageBase64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });

  const res = await fetch('/api/instagram/parse-screenshot', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      mimeType: file.type,
      imageBase64,
    }),
  });

  const data = (await res.json()) as ScreenshotSyncResponse & { error?: string };
  if (!res.ok) {
    throw new Error(
      data.error || 'Could not extract Instagram dashboard numbers from that screenshot.'
    );
  }
  return data;
}
