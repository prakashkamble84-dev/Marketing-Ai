import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Send } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { fetchWorkspaceContext } from '../../services/contentAssets';
import { WorkspaceRole } from '../../types/contentAsset';
import { resolveModuleDataMode } from '../../utils/appMode';
import {
  CHAT_CLIENT_LIMITS,
  ChatDisplayMessage,
  ChatHistoryTurn,
  isAuthRecoveryStatus,
  mapChatApiError,
} from '../../utils/chatUtils';

export default function ChatInterface() {
  const { session, user, appMode, authError } = useAuth();
  const dataMode = resolveModuleDataMode(appMode);
  const isLiveMode = dataMode !== 'demo';

  const [messages, setMessages] = useState<ChatDisplayMessage[]>([]);
  const [history, setHistory] = useState<ChatHistoryTurn[]>([]);
  const [input, setInput] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<WorkspaceRole>(
    isLiveMode ? 'Viewer' : 'Owner'
  );
  const [contextLoading, setContextLoading] = useState<boolean>(
    dataMode === 'loading' || dataMode === 'live'
  );
  const inFlightRef = useRef(false);

  useEffect(() => {
    if (!isLiveMode) {
      setWorkspaceId(null);
      setUserRole('Owner');
      setContextLoading(false);
      return;
    }

    if (dataMode === 'loading') {
      setContextLoading(true);
      return;
    }

    if (dataMode === 'unauthenticated' || !user) {
      setWorkspaceId(null);
      setUserRole('Viewer');
      setContextLoading(false);
      return;
    }

    let cancelled = false;
    setContextLoading(true);

    fetchWorkspaceContext(user.id)
      .then((ctx) => {
        if (cancelled) return;
        setWorkspaceId(ctx.workspaceId);
        setUserRole(ctx.role);
      })
      .catch(() => {
        if (cancelled) return;
        setWorkspaceId(null);
        setUserRole('Viewer');
      })
      .finally(() => {
        if (!cancelled) {
          setContextLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [dataMode, isLiveMode, user]);

  const canSendChat = !isLiveMode
    ? true
    : Boolean(
        dataMode === 'live' &&
          !contextLoading &&
          workspaceId &&
          ['Owner', 'Admin', 'Editor'].includes(userRole)
      );

  const resolveAccessToken = async (): Promise<string | null> => {
    if (!isLiveMode || !supabase) return null;

    const { data, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) return null;

    let activeSession = data.session ?? session;
    const nowSec = Math.floor(Date.now() / 1000);

    if (
      activeSession?.expires_at &&
      activeSession.expires_at <= nowSec + 30
    ) {
      const { data: refreshed, error: refreshError } =
        await supabase.auth.refreshSession();
      if (!refreshError && refreshed.session) {
        activeSession = refreshed.session;
      }
    }

    return activeSession?.access_token ?? null;
  };

  const sendMessage = async () => {
    const trimmed = input.trim();
    if (!trimmed || inFlightRef.current || pending) return;

    setNeedsSignIn(false);

    if (dataMode === 'loading' || contextLoading) {
      setError('Verifying your authentication session. Please wait.');
      return;
    }

    if (dataMode === 'unauthenticated') {
      setNeedsSignIn(true);
      setError(authError || mapChatApiError(401));
      return;
    }

    if (isLiveMode && !workspaceId) {
      setError('An active workspace is required before using the AI assistant.');
      return;
    }

    if (isLiveMode && !['Owner', 'Admin', 'Editor'].includes(userRole)) {
      setError(
        'Viewers have read-only workspace access and cannot send AI assistant prompts.'
      );
      return;
    }

    if (trimmed.length > CHAT_CLIENT_LIMITS.MAX_MESSAGE_LENGTH) {
      setError(
        `Message exceeds the maximum length of ${CHAT_CLIENT_LIMITS.MAX_MESSAGE_LENGTH} characters.`
      );
      return;
    }

    inFlightRef.current = true;
    setPending(true);
    setError('');

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      if (isLiveMode) {
        const token = await resolveAccessToken();
        if (!token) {
          setNeedsSignIn(true);
          setError(mapChatApiError(401));
          return;
        }
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: trimmed,
          history,
          ...(workspaceId ? { workspaceId } : {}),
        }),
      });

      let data: {
        response?: string;
        history?: ChatHistoryTurn[];
        error?: string;
      } | null = null;

      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (!response.ok || typeof data?.response !== 'string') {
        if (isAuthRecoveryStatus(response.status)) {
          setNeedsSignIn(true);
        }
        setError(mapChatApiError(response.status, data?.error));
        return;
      }

      setMessages((prev) => [
        ...prev,
        { role: 'user', text: trimmed },
        { role: 'ai', text: data.response as string },
      ]);
      if (Array.isArray(data.history)) {
        setHistory(data.history);
      }
      setInput('');
    } catch {
      setError('Unable to connect to the chat service. Please try again.');
    } finally {
      inFlightRef.current = false;
      setPending(false);
    }
  };

  return (
    <div className="flex h-full flex-col">
      {isLiveMode && dataMode === 'live' && !contextLoading && workspaceId && userRole === 'Viewer' && (
        <div className="mx-4 mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
          Viewer role is read-only. AI assistant prompts require Editor, Admin, or Owner access.
        </div>
      )}

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`rounded-lg p-3 ${
              m.role === 'user'
                ? 'self-end bg-slate-100'
                : 'self-start bg-emerald-50'
            }`}
          >
            {m.text}
          </div>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="mx-4 mb-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
        >
          <div className="flex items-center gap-2">
            <AlertCircle size={14} className="shrink-0" />
            <span>{error}</span>
          </div>
          {needsSignIn && (
            <Link
              to="/signin"
              className="font-semibold text-rose-900 underline hover:no-underline"
            >
              Sign in
            </Link>
          )}
        </div>
      )}

      <div className="flex gap-2 border-t border-slate-200 p-4">
        <input
          type="text"
          aria-label="Chat message"
          placeholder={
            canSendChat
              ? 'Ask your marketing assistant...'
              : 'Read-only access in this workspace'
          }
          maxLength={CHAT_CLIENT_LIMITS.MAX_MESSAGE_LENGTH}
          disabled={pending || !canSendChat}
          className="flex-1 rounded border p-2 disabled:bg-slate-50"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            if (error) setError('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              sendMessage();
            }
          }}
        />
        <button
          type="button"
          onClick={sendMessage}
          disabled={pending || !canSendChat || !input.trim()}
          aria-label="Send message"
          className="rounded bg-emerald-600 p-2 text-white disabled:opacity-50"
        >
          <Send size={20} />
        </button>
      </div>
    </div>
  );
}
