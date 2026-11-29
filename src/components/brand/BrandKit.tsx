import { useEffect, useState } from 'react';
import { Save, RotateCcw, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useBrand } from '../../context/BrandContext';
import { fetchWorkspaceContext } from '../../services/contentAssets';
import { updateWorkspaceSettings } from '../../services/teamWorkspace';
import { resolveModuleDataMode } from '../../utils/appMode';

export default function BrandKit() {
  const { user, appMode, authError } = useAuth();
  const { brand, setBrand, brandLoading, brandError } = useBrand();
  const dataMode = resolveModuleDataMode(appMode);
  const isDemoMode = dataMode === 'demo';

  const [localBrand, setLocalBrand] = useState(brand);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveFeedback, setSaveFeedback] = useState('');

  useEffect(() => {
    if (!isDirty) {
      setLocalBrand(brand);
    }
  }, [brand, isDirty]);

  const handleSave = async () => {
    if (isDemoMode) {
      setBrand(localBrand);
      setIsDirty(false);
      setSaveFeedback('Demo brand kit updated for this browser session.');
      return;
    }

    if (dataMode !== 'live' || !user) {
      setSaveError(authError || 'Sign in to update your workspace brand kit.');
      return;
    }

    setSaving(true);
    setSaveError('');
    setSaveFeedback('');

    try {
      const ctx = await fetchWorkspaceContext(user.id);
      if (!ctx.workspaceId) {
        throw new Error('No active workspace linked to your account.');
      }
      const updated = await updateWorkspaceSettings(ctx.workspaceId, {
        name: localBrand.name,
        industry: localBrand.industry,
        description: localBrand.description,
      });
      setBrand((prev) => ({
        ...prev,
        name: updated.name,
        industry: updated.industry,
        description: updated.description,
        primaryColor: localBrand.primaryColor,
        voice: localBrand.voice,
      }));
      setIsDirty(false);
      setSaveFeedback('Workspace identity saved to Supabase.');
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Unable to save brand kit changes.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setLocalBrand(brand);
    setIsDirty(false);
    setSaveError('');
  };

  const updateField = (field: string, value: string) => {
    setLocalBrand({ ...localBrand, [field]: value });
    setIsDirty(true);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">Brand Kit</h1>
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
            Define your brand once. Keep your marketing consistent.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2 text-slate-600 hover:text-slate-900 disabled:opacity-50"
            disabled={!isDirty || saving}
          >
            <RotateCcw size={16} /> Reset
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-2 rounded-lg bg-[#C7A15A] px-4 py-2 font-medium text-white hover:bg-[#b08c4e] disabled:opacity-50"
            disabled={!isDirty || saving || (!isDemoMode && brandLoading)}
          >
            <Save size={16} /> {saving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </div>

      {!isDemoMode && (brandError || saveError || authError) && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle size={16} className="shrink-0" />
          <span>{saveError || brandError || authError}</span>
        </div>
      )}

      {saveFeedback && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 size={16} className="shrink-0" />
          <span>{saveFeedback}</span>
        </div>
      )}

      {!isDemoMode && brandLoading ? (
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="font-semibold text-slate-900">Brand Identity</h3>
            <input
              value={localBrand.name}
              onChange={(e) => updateField('name', e.target.value)}
              className="w-full rounded-lg border p-2.5"
              placeholder="Brand Name"
            />
            <textarea
              value={localBrand.description}
              onChange={(e) => updateField('description', e.target.value)}
              className="w-full rounded-lg border p-2.5"
              placeholder="Description"
            />

            <h3 className="pt-4 font-semibold text-slate-900">Colors</h3>
            <div className="flex items-center gap-4">
              <input
                type="color"
                value={localBrand.primaryColor}
                onChange={(e) => updateField('primaryColor', e.target.value)}
                className="h-10 w-20 cursor-pointer rounded"
              />
              <span className="font-mono text-sm">{localBrand.primaryColor}</span>
            </div>

            <h3 className="pt-4 font-semibold text-slate-900">Voice</h3>
            <select
              value={localBrand.voice}
              onChange={(e) => updateField('voice', e.target.value)}
              className="w-full rounded-lg border p-2.5"
            >
              <option>Professional</option>
              <option>Friendly</option>
              <option>Bold</option>
              <option>Playful</option>
              <option>Premium</option>
              <option>Educational</option>
            </select>
          </div>

          <div className="sticky top-20 self-start rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="mb-4 font-semibold text-slate-900">Live Brand Preview</h3>
            <div
              className="rounded-lg border border-slate-100 bg-[#F8F7F4] p-6"
              style={{ borderColor: localBrand.primaryColor }}
            >
              <h2
                className="text-3xl font-bold"
                style={{ color: localBrand.primaryColor }}
              >
                {localBrand.name || 'Workspace Brand'}
              </h2>
              <p className="mt-3 text-slate-700">
                {localBrand.description || 'Add a workspace description to preview it here.'}
              </p>
              <div className="mt-6 flex items-center gap-4">
                <div
                  className="flex size-12 items-center justify-center rounded-full text-white"
                  style={{ backgroundColor: localBrand.primaryColor }}
                >
                  Logo
                </div>
                <button
                  type="button"
                  className="rounded-lg px-5 py-2 font-medium text-white shadow-sm"
                  style={{ backgroundColor: localBrand.primaryColor }}
                >
                  Get Started
                </button>
              </div>
              <p className="mt-6 border-t pt-4 text-sm font-medium text-slate-500">
                Voice: {localBrand.voice}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
