import { useEffect, useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { WorkspaceRole } from '../../types/contentAsset';
import { WorkspaceSettingsData } from '../../types/team';
import { validateWorkspaceSettingsInput } from '../../utils/teamUtils';

interface WorkspaceSettingsProps {
  workspace: WorkspaceSettingsData;
  actorRole: WorkspaceRole;
  loading: boolean;
  isDemoMode: boolean;
  onSave: (input: {
    name: string;
    industry: string;
    description: string;
  }) => Promise<void>;
}

export default function WorkspaceSettings({
  workspace,
  actorRole,
  loading,
  isDemoMode,
  onSave,
}: WorkspaceSettingsProps) {
  const [formState, setFormState] = useState({
    name: workspace.name,
    industry: workspace.industry,
    description: workspace.description,
  });
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<{
    name?: string;
    industry?: string;
    description?: string;
  }>({});
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    setFormState({
      name: workspace.name,
      industry: workspace.industry,
      description: workspace.description,
    });
    setIsDirty(false);
    setErrors({});
    setSaveError('');
  }, [workspace.id, workspace.name, workspace.industry, workspace.description]);

  const canEdit = isDemoMode
    ? true
    : Boolean(workspace.id && ['Owner', 'Admin'].includes(actorRole));

  const updateField = (
    field: 'name' | 'industry' | 'description',
    value: string
  ) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
    setIsDirty(true);
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleReset = () => {
    setFormState({
      name: workspace.name,
      industry: workspace.industry,
      description: workspace.description,
    });
    setIsDirty(false);
    setErrors({});
    setSaveError('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || saving) return;

    const validationErrors = validateWorkspaceSettingsInput(formState);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setSaveError('');
    setSaving(true);

    try {
      await onSave(formState);
      setIsDirty(false);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Unable to save workspace settings.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="h-6 w-48 animate-pulse rounded bg-slate-100" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="h-11 animate-pulse rounded-lg bg-slate-50" />
          <div className="h-11 animate-pulse rounded-lg bg-slate-50" />
        </div>
        <div className="h-24 animate-pulse rounded-lg bg-slate-50" />
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSave}
      className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-semibold text-slate-900">Workspace Settings</h3>
          <p className="text-xs text-slate-500">
            {isDemoMode
              ? 'Demo mode: changes update your local session brand settings.'
              : 'Persisted to your workspace record in Supabase.'}
          </p>
        </div>
        {!isDemoMode && !canEdit && (
          <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-600">
            Read-only ({actorRole})
          </span>
        )}
      </div>

      {saveError && (
        <div
          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
          role="alert"
        >
          {saveError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div>
          <label
            htmlFor="workspace-name-input"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Workspace name <span className="text-rose-600">*</span>
          </label>
          <input
            id="workspace-name-input"
            value={formState.name}
            disabled={!canEdit || saving}
            onChange={(e) => updateField('name', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20 disabled:bg-slate-50"
            placeholder="Workspace Name"
          />
          {errors.name && (
            <p className="mt-1 text-xs text-rose-600" role="alert">
              {errors.name}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="workspace-industry-input"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Industry
          </label>
          <input
            id="workspace-industry-input"
            value={formState.industry}
            disabled={!canEdit || saving}
            onChange={(e) => updateField('industry', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20 disabled:bg-slate-50"
            placeholder="Industry"
          />
          {errors.industry && (
            <p className="mt-1 text-xs text-rose-600" role="alert">
              {errors.industry}
            </p>
          )}
        </div>

        <div className="col-span-full">
          <label
            htmlFor="workspace-description-input"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Business description
          </label>
          <textarea
            id="workspace-description-input"
            rows={4}
            value={formState.description}
            disabled={!canEdit || saving}
            onChange={(e) => updateField('description', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20 disabled:bg-slate-50"
            placeholder="Description"
          />
          {errors.description && (
            <p className="mt-1 text-xs text-rose-600" role="alert">
              {errors.description}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={handleReset}
          disabled={!isDirty || saving || !canEdit}
          className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RotateCcw size={16} />
          Reset
        </button>
        <button
          type="submit"
          disabled={!isDirty || saving || !canEdit}
          className="flex items-center gap-2 rounded-lg bg-[#C7A15A] px-4 py-2 text-sm font-medium text-white hover:bg-[#b08c4e] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Save size={16} />
          {saving ? 'Saving...' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}
