import { useEffect, useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { WorkspaceRole } from '../../types/contentAsset';
import { WorkspaceSettingsData } from '../../types/team';
import { validateWorkspaceSettingsInput } from '../../utils/teamUtils';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  ErrorBanner,
  FieldError,
  FieldLabel,
  Input,
  LoadingState,
  Textarea,
} from '../ui';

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
      <Card className="p-5">
        <LoadingState rows={3} label="Loading workspace settings..." />
      </Card>
    );
  }

  return (
    <Card>
      <form onSubmit={handleSave}>
        <CardHeader className="flex-col sm:flex-row sm:items-center">
          <div>
            <CardTitle>Workspace Settings</CardTitle>
            <CardDescription className="text-xs">
              {isDemoMode
                ? 'Demo mode: changes update your local session brand settings.'
                : 'Persisted to your workspace record in Supabase.'}
            </CardDescription>
          </div>
          {!isDemoMode && !canEdit && (
            <Badge variant="neutral">Read-only ({actorRole})</Badge>
          )}
        </CardHeader>

        <CardContent className="space-y-6">
          {saveError && <ErrorBanner message={saveError} />}

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <FieldLabel htmlFor="workspace-name-input" required>
                Workspace name
              </FieldLabel>
              <Input
                id="workspace-name-input"
                value={formState.name}
                disabled={!canEdit || saving}
                hasError={Boolean(errors.name)}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="Workspace Name"
              />
              {errors.name && <FieldError>{errors.name}</FieldError>}
            </div>

            <div>
              <FieldLabel htmlFor="workspace-industry-input">
                Industry
              </FieldLabel>
              <Input
                id="workspace-industry-input"
                value={formState.industry}
                disabled={!canEdit || saving}
                hasError={Boolean(errors.industry)}
                onChange={(e) => updateField('industry', e.target.value)}
                placeholder="Industry"
              />
              {errors.industry && <FieldError>{errors.industry}</FieldError>}
            </div>

            <div className="col-span-full">
              <FieldLabel htmlFor="workspace-description-input">
                Business description
              </FieldLabel>
              <Textarea
                id="workspace-description-input"
                rows={4}
                value={formState.description}
                disabled={!canEdit || saving}
                hasError={Boolean(errors.description)}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="Describe your company, target audience, and brand voice..."
              />
              {errors.description && (
                <FieldError>{errors.description}</FieldError>
              )}
            </div>
          </div>
        </CardContent>

        <CardFooter className="justify-start">
          <Button
            type="button"
            variant="secondary"
            onClick={handleReset}
            disabled={!isDirty || saving || !canEdit}
          >
            <RotateCcw size={15} aria-hidden="true" />
            Reset
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={!isDirty || saving || !canEdit}
          >
            <Save size={15} aria-hidden="true" />
            {saving ? 'Saving...' : 'Save changes'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
