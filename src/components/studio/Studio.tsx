import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useBrand } from '../../context/BrandContext';
import { supabase } from '../../lib/supabase';
import { resolveModuleDataMode } from '../../utils/appMode';
import { mapChatApiError } from '../../utils/chatUtils';
import ContentTypeSelector from './ContentTypeSelector';

export default function Studio() {
  const { session, appMode, authError } = useAuth();
  const { brand, brandLoading } = useBrand();
  const dataMode = resolveModuleDataMode(appMode);
  const isDemoMode = dataMode === 'demo';

  const [activeType, setActiveType] = useState('social');
  const [form, setForm] = useState({
    product: '',
    audience: '',
    goal: 'Awareness',
    voice: brand.voice,
  });
  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    setError('');

    if (isDemoMode) {
      setLoading(true);
      setTimeout(() => {
        setResult(
          `Generated ${activeType} content for ${form.product || 'your product'} using the ${form.voice} voice of ${brand.name}: "Exciting news for ${form.audience || 'your audience'}! Check out our new ${form.product || 'launch'}..."`
        );
        setLoading(false);
      }, 400);
      return;
    }

    if (dataMode === 'loading') {
      setError('Verifying your authentication session. Please wait.');
      return;
    }

    if (dataMode === 'unauthenticated' || !supabase) {
      setError(authError || mapChatApiError(401));
      return;
    }

    if (!form.product.trim()) {
      setError('Please describe what you are promoting.');
      return;
    }

    setLoading(true);
    try {
      const { data, error: sessionErr } = await supabase.auth.getSession();
      const token =
        (!sessionErr && data.session?.access_token) ||
        session?.access_token ||
        null;
      if (!token) {
        setError(mapChatApiError(401));
        return;
      }

      const prompt = [
        `Create a concise ${activeType} marketing draft for ${brand.name || 'our brand'}.`,
        `Promoting: ${form.product.trim()}.`,
        form.audience.trim() ? `Target audience: ${form.audience.trim()}.` : '',
        `Goal: ${form.goal}.`,
        `Brand voice: ${form.voice}.`,
      ]
        .filter(Boolean)
        .join(' ');

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: prompt, history: [] }),
      });

      let payload: { response?: string; error?: string } | null = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (!response.ok || typeof payload?.response !== 'string') {
        setError(mapChatApiError(response.status, payload?.error));
        return;
      }

      setResult(payload.response);
    } catch {
      setError('Unable to connect to the content generation service.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold text-slate-900">AI Studio</h1>
          <span
            className={`rounded-md border px-2 py-0.5 text-xs font-medium ${
              isDemoMode
                ? 'border-amber-200 bg-amber-50 text-amber-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
            }`}
          >
            {isDemoMode ? 'Demo Mode' : 'Supabase Connected'}
          </span>
        </div>
        <p className="text-slate-600">
          {brandLoading
            ? 'Loading workspace brand context...'
            : `Create on-brand marketing content for ${brand.name || 'your workspace'}.`}
        </p>
      </div>

      <ContentTypeSelector activeType={activeType} onSelect={setActiveType} />

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Creation Form */}
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-4 font-semibold text-slate-900">
            Content Configuration
          </h3>
          <input
            placeholder="What are you promoting?"
            className="w-full rounded-lg border p-2.5"
            value={form.product}
            onChange={(e) => setForm({ ...form, product: e.target.value })}
          />
          <input
            placeholder="Who is it for? (e.g., Young professionals)"
            className="w-full rounded-lg border p-2.5"
            value={form.audience}
            onChange={(e) => setForm({ ...form, audience: e.target.value })}
          />
          <select
            className="w-full rounded-lg border p-2.5"
            value={form.goal}
            onChange={(e) => setForm({ ...form, goal: e.target.value })}
          >
            <option>Awareness</option>
            <option>Engagement</option>
            <option>Leads</option>
            <option>Sales</option>
          </select>
          <div className="text-sm">
            Brand Voice: <span className="font-semibold">{form.voice}</span>
          </div>
          <button
            type="button"
            onClick={handleGenerate}
            className="w-full rounded-lg bg-[#171717] p-3 font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            disabled={loading || (!isDemoMode && dataMode !== 'live')}
          >
            {loading ? 'Generating...' : 'Generate content'}
          </button>
        </div>

        {/* Preview */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-4 font-semibold text-slate-900">
            Creative Brief Preview
          </h3>
          <div
            className="rounded-lg border border-slate-100 p-4"
            style={{ borderColor: brand.primaryColor }}
          >
            <div className="space-y-2 text-sm text-slate-700">
              <p>
                <strong>Brand:</strong> {brand.name || 'Workspace'}
              </p>
              <p>
                <strong>Content:</strong> {activeType}
              </p>
              <p>
                <strong>Promoting:</strong> {form.product || '...'}
              </p>
              <p>
                <strong>Audience:</strong> {form.audience || '...'}
              </p>
              <p>
                <strong>Goal:</strong> {form.goal}
              </p>
              <p>
                <strong>Voice:</strong> {form.voice}
              </p>
            </div>
          </div>

          {result && (
            <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800">
              <h4 className="mb-2 font-semibold">
                {isDemoMode ? 'Generated Result (Demo)' : 'Generated Result'}
              </h4>
              <p className="whitespace-pre-wrap">{result}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
