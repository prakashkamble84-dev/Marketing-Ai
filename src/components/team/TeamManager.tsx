import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, MailCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useBrand } from '../../context/BrandContext';
import { DEMO_INVITATIONS, TEAM_DATA } from '../../data/team';
import { WorkspaceRole } from '../../types/contentAsset';
import {
  InvitableRole,
  TeamMember,
  WorkspaceInvitation,
  WorkspaceSettingsData,
} from '../../types/team';
import { fetchWorkspaceContext } from '../../services/contentAssets';
import {
  acceptWorkspaceInvitation,
  createWorkspaceInvitation,
  fetchWorkspaceSettings,
  listIncomingInvitationsForEmail,
  listWorkspaceInvitations,
  listWorkspaceMembers,
  removeWorkspaceMember,
  revokeWorkspaceInvitation,
  updateWorkspaceMemberRole,
  updateWorkspaceSettings,
} from '../../services/teamWorkspace';
import { resolveModuleDataMode } from '../../utils/appMode';
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  FieldLabel,
  Input,
  Panel,
  TabList,
  TabTrigger,
  WorkspacePageHeader,
} from '../ui';
import TeamMembers from './TeamMembers';
import WorkspaceSettings from './WorkspaceSettings';

export default function TeamManager() {
  const { user, appMode, authError } = useAuth();
  const { brand, setBrand } = useBrand();
  const [searchParams, setSearchParams] = useSearchParams();

  const dataMode = resolveModuleDataMode(appMode);
  const isDemoMode = dataMode === 'demo';
  const isPersistentMode = !isDemoMode;

  const [pendingInviteToken, setPendingInviteToken] = useState<string>('');
  const [manualInviteCode, setManualInviteCode] = useState<string>('');

  const [activeTab, setActiveTab] = useState<'members' | 'settings'>('members');
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<WorkspaceRole>(
    isDemoMode ? 'Owner' : 'Viewer'
  );

  const [members, setMembers] = useState<TeamMember[]>(() =>
    isDemoMode ? TEAM_DATA : []
  );
  const [invitations, setInvitations] = useState<WorkspaceInvitation[]>(() =>
    isDemoMode ? DEMO_INVITATIONS : []
  );
  const [incomingInvitations, setIncomingInvitations] = useState<
    WorkspaceInvitation[]
  >([]);
  const [workspaceSettings, setWorkspaceSettings] =
    useState<WorkspaceSettingsData>(() => ({
      id: null,
      name: isDemoMode ? brand.name : '',
      industry: isDemoMode ? brand.industry : '',
      description: isDemoMode ? brand.description : '',
      isDemo: isDemoMode,
    }));

  const [loading, setLoading] = useState<boolean>(
    dataMode === 'loading' || dataMode === 'live'
  );
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [acceptingInviteId, setAcceptingInviteId] = useState<string | null>(
    null
  );

  // Capture any legacy inviteToken passed in query/hash and immediately strip it from the URL
  useEffect(() => {
    const queryToken = searchParams.get('inviteToken') || '';
    const hashParams =
      typeof window !== 'undefined' && window.location.hash.startsWith('#')
        ? new URLSearchParams(window.location.hash.slice(1))
        : null;
    const hashToken = hashParams?.get('inviteToken') || '';
    const captured = (queryToken || hashToken).trim();

    if (captured) {
      setPendingInviteToken(captured);
    }

    if (queryToken) {
      const next = new URLSearchParams(searchParams);
      next.delete('inviteToken');
      setSearchParams(next, { replace: true });
    }
    if (hashToken && typeof window !== 'undefined' && hashParams) {
      hashParams.delete('inviteToken');
      const nextHash = hashParams.toString();
      const nextUrl = `${window.location.pathname}${window.location.search}${
        nextHash ? `#${nextHash}` : ''
      }`;
      window.history.replaceState(null, '', nextUrl);
    }
  }, [searchParams, setSearchParams]);

  const showSuccess = (message: string) => {
    setFeedback(message);
    setTimeout(() => {
      setFeedback((curr) => (curr === message ? '' : curr));
    }, 5000);
  };

  const loadTeamWorkspace = useCallback(async () => {
    if (dataMode === 'demo') {
      setMembers(TEAM_DATA);
      setInvitations(DEMO_INVITATIONS);
      setIncomingInvitations([]);
      setWorkspaceId(null);
      setUserRole('Owner');
      setWorkspaceSettings({
        id: null,
        name: brand.name,
        industry: brand.industry,
        description: brand.description,
        isDemo: true,
      });
      setError('');
      setLoading(false);
      return;
    }

    if (dataMode === 'loading') {
      setMembers([]);
      setInvitations([]);
      setIncomingInvitations([]);
      setWorkspaceId(null);
      setError('');
      setLoading(true);
      return;
    }

    if (dataMode === 'unauthenticated' || !user) {
      setMembers([]);
      setInvitations([]);
      setIncomingInvitations([]);
      setWorkspaceId(null);
      setUserRole('Viewer');
      setWorkspaceSettings({
        id: null,
        name: '',
        industry: '',
        description: '',
        isDemo: false,
      });
      setError(authError || 'Please sign in to access your team and workspace.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const ctx = await fetchWorkspaceContext(user.id);
      setWorkspaceId(ctx.workspaceId);
      setUserRole(ctx.role);

      if (!ctx.workspaceId) {
        const incoming = user.email
          ? await listIncomingInvitationsForEmail(user.email)
          : [];
        setIncomingInvitations(incoming);
        setMembers([]);
        setInvitations([]);
        setWorkspaceSettings({
          id: null,
          name: '',
          industry: '',
          description: '',
          isDemo: false,
        });
        setLoading(false);
        return;
      }

      const canManageInvites = ['Owner', 'Admin'].includes(ctx.role);
      const [memberRows, wsRow, workspaceInviteRows, incoming] =
        await Promise.all([
          listWorkspaceMembers(ctx.workspaceId),
          fetchWorkspaceSettings(ctx.workspaceId),
          canManageInvites
            ? listWorkspaceInvitations(ctx.workspaceId)
            : Promise.resolve([]),
          user.email
            ? listIncomingInvitationsForEmail(user.email)
            : Promise.resolve([]),
        ]);

      setMembers(memberRows);
      setWorkspaceSettings(wsRow);
      setInvitations(workspaceInviteRows);
      setIncomingInvitations(
        incoming.filter((inv) => inv.workspaceId !== ctx.workspaceId)
      );

      setBrand((prev) => ({
        ...prev,
        name: wsRow.name,
        industry: wsRow.industry,
        description: wsRow.description,
      }));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load team and workspace data.'
      );
      setMembers([]);
      setInvitations([]);
      setIncomingInvitations([]);
    } finally {
      setLoading(false);
    }
  }, [authError, brand.description, brand.industry, brand.name, dataMode, setBrand, user]);

  useEffect(() => {
    loadTeamWorkspace();
  }, [loadTeamWorkspace]);

  const handleInviteMember = async (email: string, role: InvitableRole) => {
    if (dataMode === 'live') {
      if (!workspaceId) {
        throw new Error('No active workspace found for your account.');
      }
      const created = await createWorkspaceInvitation(workspaceId, email, role);
      setInvitations((prev) => [created, ...prev]);
      showSuccess(
        `Invitation created for ${created.invitedEmail}. Share the invitation code or configure the send-workspace-invite Edge Function for email delivery.`
      );
      return;
    }

    if (dataMode !== 'demo') {
      throw new Error('Sign in to an active workspace before sending invitations.');
    }

    const createdDemo: WorkspaceInvitation = {
      id: `demo-inv-${Date.now()}`,
      workspaceId: null,
      invitedEmail: email.trim().toLowerCase(),
      role,
      status: 'Pending',
      invitedBy: 'demo-user-1',
      expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
      createdAt: new Date().toISOString(),
      inviteToken: `demo-token-${Date.now()}`,
      isDemo: true,
    };
    setInvitations((prev) => [createdDemo, ...prev]);
    showSuccess('Demo invitation created locally (not persisted).');
  };

  const handleUpdateRole = async (
    member: TeamMember,
    nextRole: WorkspaceRole
  ) => {
    if (dataMode === 'live') {
      if (!workspaceId) {
        throw new Error('No active workspace found for your account.');
      }
      await updateWorkspaceMemberRole(workspaceId, member.userId, nextRole);
      setMembers((prev) =>
        prev.map((m) => (m.id === member.id ? { ...m, role: nextRole } : m))
      );
      showSuccess(`Updated ${member.name}'s role to ${nextRole}.`);
      return;
    }

    if (dataMode !== 'demo') {
      throw new Error('Sign in to an active workspace before updating roles.');
    }

    setMembers((prev) =>
      prev.map((m) => (m.id === member.id ? { ...m, role: nextRole } : m))
    );
    showSuccess(`Updated demo role for ${member.name} to ${nextRole}.`);
  };

  const handleRemoveMember = async (member: TeamMember) => {
    if (dataMode === 'live') {
      if (!workspaceId) {
        throw new Error('No active workspace found for your account.');
      }
      await removeWorkspaceMember(workspaceId, member.userId);
      setMembers((prev) => prev.filter((m) => m.id !== member.id));
      showSuccess(`Removed ${member.name} from the workspace.`);
      return;
    }

    if (dataMode !== 'demo') {
      throw new Error('Sign in to an active workspace before removing members.');
    }

    setMembers((prev) => prev.filter((m) => m.id !== member.id));
    showSuccess(`Removed ${member.name} from demo session.`);
  };

  const handleRevokeInvitation = async (invitationId: string) => {
    if (dataMode === 'live') {
      await revokeWorkspaceInvitation(invitationId);
      setInvitations((prev) =>
        prev.map((inv) =>
          inv.id === invitationId ? { ...inv, status: 'Revoked' } : inv
        )
      );
      showSuccess('Workspace invitation revoked.');
      return;
    }

    if (dataMode !== 'demo') {
      throw new Error('Sign in to an active workspace before revoking invitations.');
    }

    setInvitations((prev) =>
      prev.map((inv) =>
        inv.id === invitationId ? { ...inv, status: 'Revoked' } : inv
      )
    );
    showSuccess('Demo invitation revoked locally.');
  };

  const handleAcceptInvitation = async (params: {
    token?: string;
    invitationId?: string;
  }) => {
    if (dataMode !== 'live') return;
    const key = params.invitationId || 'token';
    setAcceptingInviteId(key);
    setError('');
    try {
      await acceptWorkspaceInvitation(params);
      if (params.token) {
        setPendingInviteToken('');
        setManualInviteCode('');
      }
      await loadTeamWorkspace();
      showSuccess('Invitation accepted. Your workspace membership is now active.');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to accept workspace invitation.'
      );
    } finally {
      setAcceptingInviteId(null);
    }
  };

  const handleSaveWorkspaceSettings = async (input: {
    name: string;
    industry: string;
    description: string;
  }) => {
    if (dataMode === 'live') {
      if (!workspaceId) {
        throw new Error('No active workspace found for your account.');
      }
      const updated = await updateWorkspaceSettings(workspaceId, input);
      setWorkspaceSettings(updated);
      setBrand((prev) => ({
        ...prev,
        name: updated.name,
        industry: updated.industry,
        description: updated.description,
      }));
      showSuccess('Workspace settings saved to Supabase.');
      return;
    }

    if (dataMode !== 'demo') {
      throw new Error('Sign in to an active workspace before saving settings.');
    }

    const demoUpdated: WorkspaceSettingsData = {
      ...workspaceSettings,
      name: input.name.trim(),
      industry: input.industry.trim(),
      description: input.description.trim(),
      isDemo: true,
    };
    setWorkspaceSettings(demoUpdated);
    setBrand((prev) => ({
      ...prev,
      name: demoUpdated.name,
      industry: demoUpdated.industry,
      description: demoUpdated.description,
    }));
    showSuccess('Demo workspace settings updated locally.');
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <WorkspacePageHeader
        eyebrow="Collaboration & Governance"
        title="Team & Workspace"
        description="Manage your team members, workspace invitations, and organization settings."
        isDemoMode={!isPersistentMode}
      />

      {!isPersistentMode && (
        <Panel className="flex flex-wrap items-center gap-2.5 px-4 py-3 text-xs text-[var(--ms-text-secondary)]">
          <Badge variant="warning">Demo Session</Badge>
          <span>
            Displaying sample team members and invitations. Changes remain in your current browser session and are not saved to Supabase or emailed externally.
          </span>
        </Panel>
      )}

      {dataMode === 'live' && pendingInviteToken && (
        <Panel className="flex flex-col gap-3 border-[#C7A15A]/45 bg-[#C7A15A]/10 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 sm:items-center">
            <MailCheck
              size={18}
              className="mt-0.5 shrink-0 text-[var(--ms-gold-text)] sm:mt-0"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-[var(--ms-text)]">
                Workspace invitation ready to accept
              </p>
              <p className="text-xs text-[var(--ms-text-secondary)]">
                Accept this invitation to join the workspace under your signed-in account ({user?.email}).
              </p>
            </div>
          </div>
          <Button
            variant="primary"
            size="sm"
            disabled={acceptingInviteId === 'token'}
            onClick={() => handleAcceptInvitation({ token: pendingInviteToken })}
          >
            {acceptingInviteId === 'token' ? 'Accepting...' : 'Accept invitation'}
          </Button>
        </Panel>
      )}

      {dataMode === 'live' &&
        incomingInvitations.map((inv) => (
          <Panel
            key={inv.id}
            className="flex flex-col gap-3 border-[var(--ms-success-border)] bg-[var(--ms-success-surface)] p-4 text-sm sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5 sm:items-center">
              <MailCheck
                size={18}
                className="mt-0.5 shrink-0 text-[var(--ms-success-text)] sm:mt-0"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold text-[var(--ms-text)]">
                  Pending workspace invitation ({inv.role})
                </p>
                <p className="text-xs text-[var(--ms-success-text)]">
                  Issued for {inv.invitedEmail}. Accepting switches your active workspace membership.
                </p>
              </div>
            </div>
            <Button
              variant="primary"
              size="sm"
              disabled={acceptingInviteId === inv.id}
              onClick={() => handleAcceptInvitation({ invitationId: inv.id })}
            >
              {acceptingInviteId === inv.id ? 'Accepting...' : 'Accept invitation'}
            </Button>
          </Panel>
        ))}

      {dataMode === 'live' &&
        !loading &&
        !workspaceId &&
        !error &&
        incomingInvitations.length === 0 &&
        !pendingInviteToken && (
          <Panel className="flex flex-col gap-3 border-[var(--ms-warning-border)] bg-[var(--ms-warning-surface)] p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold text-[var(--ms-text)]">
                No workspace linked to your profile yet
              </p>
              <p className="mt-0.5 text-xs text-[var(--ms-warning-text)]">
                Complete onboarding, accept an invitation sent to your email address, or enter an invitation code below.
              </p>
            </div>
            <Link
              to="/onboarding"
              className="inline-flex min-h-[36px] shrink-0 items-center justify-center rounded-lg bg-[#171717] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#2A2A2A] dark:bg-[#F8F7F4] dark:text-[#171717] dark:hover:bg-[#E7E5E4]"
            >
              Complete onboarding
            </Link>
          </Panel>
        )}

      {dataMode === 'live' && !loading && (
        <Card className="p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const trimmedCode = manualInviteCode.trim();
              if (!trimmedCode || acceptingInviteId === 'token') return;
              handleAcceptInvitation({ token: trimmedCode });
            }}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <FieldLabel htmlFor="manual-invite-code" className="mb-1 text-xs">
                Have an invitation code?
              </FieldLabel>
              <Input
                id="manual-invite-code"
                type="text"
                value={manualInviteCode}
                onChange={(e) => setManualInviteCode(e.target.value)}
                placeholder="Paste invitation code"
              />
            </div>
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={!manualInviteCode.trim() || acceptingInviteId === 'token'}
            >
              {acceptingInviteId === 'token' ? 'Accepting...' : 'Join with code'}
            </Button>
          </form>
        </Card>
      )}

      {feedback && (
        <div
          className="flex items-center gap-2 rounded-xl border border-[var(--ms-success-border)] bg-[var(--ms-success-surface)] px-4 py-3 text-sm text-[var(--ms-success-text)]"
          role="status"
        >
          <CheckCircle2 size={16} className="shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <ErrorBanner
          message={error}
          onRetry={dataMode === 'unauthenticated' ? undefined : loadTeamWorkspace}
          action={
            dataMode === 'unauthenticated' ? (
              <Link
                to="/signin"
                className="inline-flex min-h-[36px] items-center justify-center rounded-lg bg-[#171717] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#2A2A2A] dark:bg-[#F8F7F4] dark:text-[#171717] dark:hover:bg-[#E7E5E4]"
              >
                Sign in
              </Link>
            ) : undefined
          }
        />
      )}

      <TabList label="Team and workspace sections">
        <TabTrigger
          id="team-tab-members"
          aria-controls="team-panel-members"
          selected={activeTab === 'members'}
          onClick={() => setActiveTab('members')}
        >
          Members
        </TabTrigger>
        <TabTrigger
          id="team-tab-settings"
          aria-controls="team-panel-settings"
          selected={activeTab === 'settings'}
          onClick={() => setActiveTab('settings')}
        >
          Workspace Settings
        </TabTrigger>
      </TabList>

      {activeTab === 'members' ? (
        <div
          id="team-panel-members"
          role="tabpanel"
          aria-labelledby="team-tab-members"
        >
          <TeamMembers
            members={members}
            invitations={invitations}
            actorRole={userRole}
            currentUserId={user?.id ?? null}
            workspaceId={workspaceId}
            loading={loading}
            isDemoMode={!isPersistentMode}
            onInviteMember={handleInviteMember}
            onUpdateRole={handleUpdateRole}
            onRemoveMember={handleRemoveMember}
            onRevokeInvitation={handleRevokeInvitation}
          />
        </div>
      ) : (
        <div
          id="team-panel-settings"
          role="tabpanel"
          aria-labelledby="team-tab-settings"
        >
          <WorkspaceSettings
            workspace={workspaceSettings}
            actorRole={userRole}
            loading={loading}
            isDemoMode={!isPersistentMode}
            onSave={handleSaveWorkspaceSettings}
          />
        </div>
      )}
    </div>
  );
}
