import { useEffect, useState } from 'react';
import {
  Save,
  RotateCcw,
  User,
  Bell,
  Palette,
  Lock,
  Settings as SettingsIcon,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useBrand } from '../../context/BrandContext';
import { fetchWorkspaceContext } from '../../services/contentAssets';
import { updateWorkspaceSettings } from '../../services/teamWorkspace';
import { resolveModuleDataMode } from '../../utils/appMode';

export default function Settings() {
  const { user, appMode, authError } = useAuth();
  const { brand, setBrand, brandLoading, brandError } = useBrand();
  const dataMode = resolveModuleDataMode(appMode);
  const isDemoMode = dataMode === 'demo';

  const [activeTab, setActiveTab] = useState('general');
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

  const tabs = [
    { id: 'general', name: 'General', icon: SettingsIcon },
    { id: 'profile', name: 'Profile', icon: User },
    { id: 'notifications', name: 'Notifications', icon: Bell },
    { id: 'appearance', name: 'Appearance', icon: Palette },
    { id: 'security', name: 'Security', icon: Lock },
  ];

  const handleSave = async () => {
    if (isDemoMode) {
      setBrand(localBrand);
      setIsDirty(false);
      setSaveFeedback('Demo workspace settings updated locally.');
      return;
    }

    if (dataMode !== 'live' || !user) {
      setSaveError(authError || 'Sign in to save workspace settings.');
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
      }));
      setIsDirty(false);
      setSaveFeedback('Workspace settings saved to Supabase.');
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Unable to save workspace settings.'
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

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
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
            Manage your workspace, team, and preferences.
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

      <div className="flex flex-col gap-8 md:flex-row">
        <div className="space-y-1 md:w-64">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium ${
                activeTab === tab.id
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <tab.icon size={18} /> {tab.name}
            </button>
          ))}
        </div>

        <div className="flex-1 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          {activeTab === 'general' && (
            <div className="space-y-4">
              <h3 className="mb-4 font-semibold text-slate-900">
                General Settings
              </h3>
              <input
                value={localBrand.name}
                onChange={(e) => {
                  setLocalBrand({ ...localBrand, name: e.target.value });
                  setIsDirty(true);
                }}
                className="w-full rounded-lg border p-2.5"
                placeholder="Workspace Name"
              />
              <textarea
                value={localBrand.description}
                onChange={(e) => {
                  setLocalBrand({ ...localBrand, description: e.target.value });
                  setIsDirty(true);
                }}
                className="w-full rounded-lg border p-2.5"
                placeholder="Business Description"
              />
            </div>
          )}
          {activeTab !== 'general' && (
            <div className="py-10 text-center text-slate-500">
              <SettingsIcon className="mx-auto mb-2 text-slate-300" size={32} />
              <p>Section: {tabs.find((t) => t.id === activeTab)?.name}</p>
              <p className="text-sm">
                {isDemoMode
                  ? 'Demo preview section.'
                  : 'Additional preferences for this section are not yet configured for this workspace.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
