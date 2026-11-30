import { useEffect, useState } from 'react';
import {
  Save,
  RotateCcw,
  CheckCircle2,
  Palette,
  Type,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useBrand } from '../../context/BrandContext';
import { fetchWorkspaceContext } from '../../services/contentAssets';
import { updateWorkspaceSettings } from '../../services/teamWorkspace';
import { resolveModuleDataMode } from '../../utils/appMode';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorBanner,
  FieldHelper,
  FieldLabel,
  Input,
  Panel,
  Select,
  Textarea,
  WorkspacePageHeader,
} from '../ui';

const PRESET_COLORS = [
  { name: 'Charcoal', hex: '#171717' },
  { name: 'Studio Purple', hex: '#7655C9' },
  { name: 'Warm Gold', hex: '#C7A15A' },
  { name: 'Emerald', hex: '#10B981' },
  { name: 'Deep Slate', hex: '#0F172A' },
  { name: 'Crimson', hex: '#BE123C' },
];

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
    if (saveFeedback) setSaveFeedback('');
  };

  const monogram = (localBrand.name.trim()[0] || 'M').toUpperCase();

  return (
    <div className="space-y-8">
      <WorkspacePageHeader
        title="Brand Kit"
        description="Define your brand identity, color palette, and tone once to keep every campaign consistent."
        isDemoMode={isDemoMode}
        actions={
          <>
            <Button
              variant="secondary"
              onClick={handleReset}
              disabled={!isDirty || saving}
            >
              <RotateCcw size={16} aria-hidden="true" />
              Reset
            </Button>
            <Button
              variant="primary"
              onClick={handleSave}
              disabled={!isDirty || saving || (!isDemoMode && brandLoading)}
            >
              <Save size={16} aria-hidden="true" />
              {saving ? 'Saving...' : 'Save changes'}
            </Button>
          </>
        }
      />

      {isDemoMode && (
        <div className="rounded-xl border border-[var(--ms-warning-border)] bg-[var(--ms-warning-surface)] px-4 py-3 text-xs leading-relaxed text-[var(--ms-warning-text)]">
          Demo mode active: brand kit updates apply to this browser session and update AI Studio previews locally.
        </div>
      )}

      {!isDemoMode && (brandError || saveError || authError) && (
        <ErrorBanner message={saveError || brandError || authError || ''} />
      )}

      {saveFeedback && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[var(--ms-success-border)] bg-[var(--ms-success-surface)] px-4 py-3 text-sm text-[var(--ms-success-text)]"
        >
          <CheckCircle2 size={16} className="shrink-0" aria-hidden="true" />
          <span>{saveFeedback}</span>
        </div>
      )}

      {!isDemoMode && brandLoading ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="h-64 animate-pulse rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)]" />
            <div className="h-44 animate-pulse rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)]" />
          </div>
          <div className="h-80 animate-pulse rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] lg:col-span-5" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Brand Settings */}
          <div className="space-y-6 lg:col-span-7">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Brand Identity</CardTitle>
                  <CardDescription>
                    Core name, category, and positioning shared across your workspace.
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <FieldLabel htmlFor="brand-name">Brand name</FieldLabel>
                  <Input
                    id="brand-name"
                    value={localBrand.name}
                    onChange={(e) => updateField('name', e.target.value)}
                    placeholder="e.g., Acme Studio"
                  />
                </div>

                <div>
                  <FieldLabel htmlFor="brand-industry">Industry / Category</FieldLabel>
                  <Input
                    id="brand-industry"
                    value={localBrand.industry}
                    onChange={(e) => updateField('industry', e.target.value)}
                    placeholder="e.g., Beauty & Skincare, B2B SaaS"
                  />
                </div>

                <div>
                  <FieldLabel htmlFor="brand-description">Brand description</FieldLabel>
                  <Textarea
                    id="brand-description"
                    rows={3}
                    value={localBrand.description}
                    onChange={(e) => updateField('description', e.target.value)}
                    placeholder="Describe what your brand builds, who it serves, and what makes it distinct."
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Palette size={16} className="text-[var(--ms-gold-text)]" aria-hidden="true" />
                    Color Palette
                  </CardTitle>
                  <CardDescription>
                    Select your primary brand accent for creative briefs and previews.
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center gap-4">
                  <label
                    htmlFor="brand-primary-color"
                    className="inline-flex cursor-pointer items-center gap-3 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] p-2 pr-4"
                  >
                    <input
                      id="brand-primary-color"
                      type="color"
                      aria-label="Primary brand color"
                      value={localBrand.primaryColor}
                      onChange={(e) => updateField('primaryColor', e.target.value)}
                      className="h-9 w-12 cursor-pointer rounded-md border-0 bg-transparent p-0"
                    />
                    <span className="font-mono text-sm font-medium text-[var(--ms-text)]">
                      {localBrand.primaryColor.toUpperCase()}
                    </span>
                  </label>

                  <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Preset brand colors">
                    {PRESET_COLORS.map((swatch) => {
                      const active =
                        localBrand.primaryColor.toLowerCase() ===
                        swatch.hex.toLowerCase();
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          onClick={() => updateField('primaryColor', swatch.hex)}
                          aria-label={`Select ${swatch.name} (${swatch.hex})`}
                          aria-pressed={active}
                          title={`${swatch.name} (${swatch.hex})`}
                          className={`size-8 rounded-lg border transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)] ${
                            active
                              ? 'scale-105 border-[var(--ms-text)] ring-2 ring-[var(--ms-focus-halo)]'
                              : 'border-[var(--ms-border-strong)] hover:scale-105'
                          }`}
                          style={{ backgroundColor: swatch.hex }}
                        />
                      );
                    })}
                  </div>
                </div>
                <FieldHelper>
                  Primary color updates your Live Brand Preview and AI Studio brief identity.
                </FieldHelper>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles size={16} className="text-[var(--ms-purple-text)]" aria-hidden="true" />
                    Brand Voice & Typography
                  </CardTitle>
                  <CardDescription>
                    Control writing tone in AI Studio and inspect your workspace type scale.
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                <div>
                  <FieldLabel htmlFor="brand-voice">Voice & tone</FieldLabel>
                  <Select
                    id="brand-voice"
                    value={localBrand.voice}
                    onChange={(e) => updateField('voice', e.target.value)}
                  >
                    <option>Professional</option>
                    <option>Friendly</option>
                    <option>Bold</option>
                    <option>Playful</option>
                    <option>Premium</option>
                    <option>Educational</option>
                  </Select>
                  <FieldHelper>
                    AI Studio uses this tone automatically when drafting social, ad, and video copy.
                  </FieldHelper>
                </div>

                <Panel className="p-4">
                  <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-[var(--ms-text)]">
                    <Type size={14} className="text-[var(--ms-gold-text)]" aria-hidden="true" />
                    Workspace Type Pairing
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <span className="block text-[11px] text-[var(--ms-text-muted)]">
                        Display
                      </span>
                      <span className="font-display text-sm font-bold text-[var(--ms-text)]">
                        Plus Jakarta Sans
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[var(--ms-text-muted)]">
                        Body Prose
                      </span>
                      <span className="text-sm font-medium text-[var(--ms-text)]">
                        DM Sans
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[var(--ms-text-muted)]">
                        Tabular Data
                      </span>
                      <span className="font-mono text-sm text-[var(--ms-text)]">
                        JetBrains Mono
                      </span>
                    </div>
                  </div>
                </Panel>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Live Brand Preview */}
          <div className="lg:col-span-5">
            <Card className="lg:sticky lg:top-20">
              <CardHeader>
                <div>
                  <CardTitle>Live Brand Preview</CardTitle>
                  <CardDescription>
                    Real-time summary of how your brand appears across workspace tools.
                  </CardDescription>
                </div>
                {isDirty && <Badge variant="warning">Unsaved edits</Badge>}
              </CardHeader>
              <CardContent>
                <div
                  className="rounded-xl border bg-[var(--ms-canvas)] p-6 transition-colors"
                  style={{ borderColor: localBrand.primaryColor }}
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className="flex size-12 shrink-0 items-center justify-center rounded-xl font-display text-lg font-bold text-white shadow-sm"
                      style={{ backgroundColor: localBrand.primaryColor }}
                      aria-hidden="true"
                    >
                      {monogram}
                    </div>
                    <div className="min-w-0">
                      {localBrand.industry && (
                        <p className="truncate text-xs font-medium text-[var(--ms-text-muted)]">
                          {localBrand.industry}
                        </p>
                      )}
                      <h2
                        className="truncate font-display text-2xl font-bold tracking-tight"
                        style={{ color: localBrand.primaryColor }}
                      >
                        {localBrand.name || 'Workspace Brand'}
                      </h2>
                    </div>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-[var(--ms-text-secondary)]">
                    {localBrand.description ||
                      'Add a workspace description to preview your positioning statement here.'}
                  </p>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <span
                      className="inline-flex min-h-[38px] items-center rounded-lg px-4 py-2 text-xs font-semibold text-white shadow-sm"
                      style={{ backgroundColor: localBrand.primaryColor }}
                    >
                      Primary CTA Preview
                    </span>
                    <span className="inline-flex min-h-[38px] items-center rounded-lg border border-[var(--ms-border-strong)] bg-[var(--ms-surface)] px-4 py-2 text-xs font-medium text-[var(--ms-text)]">
                      Secondary Action
                    </span>
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-2 border-t border-[var(--ms-border)] pt-4 text-xs text-[var(--ms-text-muted)]">
                    <span>
                      Voice: <strong className="text-[var(--ms-text)]">{localBrand.voice}</strong>
                    </span>
                    <span className="font-mono">
                      {localBrand.primaryColor.toUpperCase()}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
