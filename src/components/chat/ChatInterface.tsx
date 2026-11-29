import { useRef, useState } from 'react';
import { AlertCircle, Send } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { resolveModuleDataMode } from '../../utils/appMode';
import {
  CHAT_CLIENT_LIMITS,
  ChatDisplayMessage,
  ChatHistoryTurn,
  mapChatApiError,
} from '../../utils/chatUtils';

export default function ChatInterface() {
  const { session, appMode, authError } = useAuth();
  const dataMode = resolveModuleDataMode(appMode);
  const isLiveMode = dataMode !== 'demo';

  const [messages, setMessages] = useState<ChatDisplayMessage[]>([]);
  const [history, setHistory] = useState<ChatHistoryTurn[]>([]);
  const [input, setInput] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const inFlightRef = useRef(false);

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

    if (dataMode === 'loading') {
      setError('Verifying your authentication session. Please wait.');
      return;
    }

    if (dataMode === 'unauthenticated') {
      setError(authError || mapChatApiError(401));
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
          setError(mapChatApiError(401));
          return;
        }
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({ message: trimmed, history }),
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
          className="mx-4 mb-2 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
        >
          <AlertCircle size={14} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex gap-2 border-t border-slate-200 p-4">
        <input
          type="text"
          aria-label="Chat message"
          placeholder="Ask your marketing assistant..."
          maxLength={CHAT_CLIENT_LIMITS.MAX_MESSAGE_LENGTH}
          disabled={pending}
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
          disabled={pending || !input.trim()}
          aria-label="Send message"
          className="rounded bg-emerald-600 p-2 text-white disabled:opacity-50"
        >
          <Send size={20} />
        </button>
      </div>
    </div>
  );
}
