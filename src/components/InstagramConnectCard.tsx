import React, { useState } from 'react';
import { Check, Copy, LogOut, RefreshCw } from 'lucide-react';
import type { InstagramAuthStatus } from '../utils/instagramAuth';
import { InstagramGlyph } from './DecorativeMotifs';

interface InstagramConnectCardProps {
  authStatus: InstagramAuthStatus;
  connecting: boolean;
  syncing: boolean;
  errorMessage: string | null;
  needsSetup: boolean;
  connectedUsername?: string;
  onConnect: () => void;
  onRefresh: () => void;
  onDisconnect: () => void;
}

export function InstagramConnectCard({
  authStatus,
  connecting,
  syncing,
  errorMessage,
  needsSetup,
  connectedUsername,
  onConnect,
  onRefresh,
  onDisconnect,
}: InstagramConnectCardProps) {
  const [copiedUri, setCopiedUri] = useState(false);
  const displayCallbackUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/auth/callback`
      : authStatus.redirectUri;

  const handleCopyCallback = async () => {
    try {
      await navigator.clipboard.writeText(displayCallbackUrl);
      setCopiedUri(true);
      setTimeout(() => setCopiedUri(false), 2000);
    } catch {
      setCopiedUri(false);
    }
  };

  return (
    <div
      className="p-4 rounded-2xl bg-[#FFF6F8] border border-[#F4D4DC] space-y-3.5"
      data-testid="instagram-oauth-card"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#C83D58]">
            Direct Instagram Sign-In · Auto Sync
          </p>
          <h3 className="font-display text-lg font-medium text-[#3A2026] mt-0.5">
            {authStatus.connected
              ? `Connected${connectedUsername ? ` · @${connectedUsername}` : ''}`
              : 'Sign in with Instagram Professional Account'}
          </h3>
          <p className="text-xs text-[#6E5158] mt-1 leading-relaxed">
            {authStatus.connected
              ? 'Pulls real followers, 30-day reach, views, and your recent Reels directly from Instagram.'
              : 'Connect your Instagram Creator or Business account once to sync real dashboard numbers automatically—no manual typing.'}
          </p>
        </div>
      </div>

      {/* Primary Action Row */}
      <div className="flex flex-wrap items-center gap-2.5">
        {authStatus.connected ? (
          <>
            <button
              type="button"
              onClick={onRefresh}
              disabled={syncing}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#D64560] hover:bg-[#BE3650] disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? 'Syncing Insights...' : 'Refresh Live IG Stats'}</span>
            </button>
            <button
              type="button"
              onClick={onDisconnect}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-[#6E5158] bg-white border border-[#EBC7D0] hover:border-[#D64560] hover:text-[#3A2026] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Disconnect</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={onConnect}
            disabled={connecting}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#D64560] hover:bg-[#BE3650] disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <InstagramGlyph className="w-4 h-4" />
            <span>
              {connecting ? 'Waiting for Instagram Sign-In...' : 'Sign in with Instagram'}
            </span>
          </button>
        )}
      </div>

      {/* Error or Meta App Credentials Setup Hint */}
      {errorMessage && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-white border border-[#F1C5CF] space-y-2.5 text-xs text-[#5E3E46]"
        >
          <p className="font-semibold text-[#B8344E]">{errorMessage}</p>
          {(needsSetup || !authStatus.configured) && (
            <div className="space-y-2 pt-1 border-t border-[#F6E2E7]">
              <p className="leading-relaxed">
                To enable 1-click direct Instagram login, create a free app in{' '}
                <a
                  href="https://developers.facebook.com/apps/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#C83D58] underline underline-offset-2"
                >
                  Meta for Developers
                </a>{' '}
                (Instagram API with Instagram Login), add this Redirect URI, and set{' '}
                <code className="font-mono text-[#3A2026]">INSTAGRAM_CLIENT_ID</code> &amp;{' '}
                <code className="font-mono text-[#3A2026]">INSTAGRAM_CLIENT_SECRET</code> in{' '}
                <strong>Settings &gt; Secrets</strong>:
              </p>
              <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#FDF9FA] border border-[#F1DCE1]">
                <code className="font-mono text-[11px] text-[#3A2026] truncate">
                  {displayCallbackUrl}
                </code>
                <button
                  type="button"
                  onClick={handleCopyCallback}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-[#B8344E] hover:bg-[#FFF0F3] rounded shrink-0 cursor-pointer"
                >
                  {copiedUri ? (
                    <>
                      <Check className="w-3 h-3" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
