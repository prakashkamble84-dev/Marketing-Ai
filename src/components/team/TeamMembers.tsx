import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Mail,
  Shield,
  Trash2,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { WorkspaceRole } from '../../types/contentAsset';
import {
  InvitableRole,
  InvitationStatus,
  TeamMember,
  WorkspaceInvitation,
} from '../../types/team';
import {
  canChangeMemberRole,
  canInviteMembers,
  canRemoveMember,
  getAssignableRolesForMember,
  getEffectiveInvitationStatus,
  isLastOwner,
} from '../../utils/teamUtils';
import {
  Badge,
  BadgeVariant,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorBanner,
  LoadingState,
  Select,
  StatusIndicator,
  StatusKind,
} from '../ui';
import InviteDialog from './InviteDialog';

interface TeamMembersProps {
  members: TeamMember[];
  invitations: WorkspaceInvitation[];
  actorRole: WorkspaceRole;
  currentUserId: string | null;
  workspaceId: string | null;
  loading: boolean;
  isDemoMode: boolean;
  onInviteMember: (email: string, role: InvitableRole) => Promise<void>;
  onUpdateRole: (member: TeamMember, nextRole: WorkspaceRole) => Promise<void>;
  onRemoveMember: (member: TeamMember) => Promise<void>;
  onRevokeInvitation: (invitationId: string) => Promise<void>;
}

function getInvitationBadgeVariant(status: InvitationStatus): BadgeVariant {
  switch (status) {
    case 'Pending':
      return 'warning';
    case 'Accepted':
      return 'success';
    case 'Revoked':
      return 'danger';
    default:
      return 'neutral';
  }
}

function getMemberStatusKind(status: TeamMember['status']): StatusKind {
  switch (status) {
    case 'Active':
      return 'success';
    case 'Demo':
      return 'warning';
    default:
      return 'neutral';
  }
}

export default function TeamMembers({
  members,
  invitations,
  actorRole,
  currentUserId,
  workspaceId,
  loading,
  isDemoMode,
  onInviteMember,
  onUpdateRole,
  onRemoveMember,
  onRevokeInvitation,
}: TeamMembersProps) {
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [busyMemberId, setBusyMemberId] = useState<string | null>(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [busyInvitationId, setBusyInvitationId] = useState<string | null>(null);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);
  const [copiedInvitationId, setCopiedInvitationId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  const canInvite =
    canInviteMembers(actorRole) && (isDemoMode || Boolean(workspaceId));

  const { pendingInvitations, historicalInvitations } = useMemo(() => {
    const pending: WorkspaceInvitation[] = [];
    const historical: WorkspaceInvitation[] = [];
    for (const inv of invitations) {
      if (getEffectiveInvitationStatus(inv) === 'Pending') {
        pending.push(inv);
      } else {
        historical.push(inv);
      }
    }
    return { pendingInvitations: pending, historicalInvitations: historical };
  }, [invitations]);

  const handleRoleSelect = async (
    member: TeamMember,
    nextRole: WorkspaceRole
  ) => {
    const check = canChangeMemberRole(actorRole, member, nextRole, members);
    if (!check.allowed) {
      setActionError(check.reason || 'Role update not permitted.');
      return;
    }

    setActionError('');
    setBusyMemberId(member.id);
    try {
      await onUpdateRole(member, nextRole);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to update member role.'
      );
    } finally {
      setBusyMemberId(null);
    }
  };

  const handleConfirmRemove = async (member: TeamMember) => {
    const check = canRemoveMember(actorRole, member, members, currentUserId);
    if (!check.allowed) {
      setActionError(check.reason || 'Removing this member is not permitted.');
      return;
    }

    setActionError('');
    setBusyMemberId(member.id);
    try {
      await onRemoveMember(member);
      setConfirmRemoveId(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to remove team member.'
      );
    } finally {
      setBusyMemberId(null);
    }
  };

  const handleConfirmRevoke = async (invitationId: string) => {
    setActionError('');
    setBusyInvitationId(invitationId);
    try {
      await onRevokeInvitation(invitationId);
      setConfirmRevokeId(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to revoke invitation.'
      );
    } finally {
      setBusyInvitationId(null);
    }
  };

  const handleCopyInviteCode = async (invitation: WorkspaceInvitation) => {
    if (!invitation.inviteToken || typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(invitation.inviteToken);
      setCopiedInvitationId(invitation.id);
      setTimeout(() => {
        setCopiedInvitationId((curr) => (curr === invitation.id ? null : curr));
      }, 2500);
    } catch {
      setActionError('Unable to copy invitation code automatically.');
    }
  };

  const renderInvitationRow = (inv: WorkspaceInvitation) => {
    const effectiveStatus = getEffectiveInvitationStatus(inv);
    const isPending = effectiveStatus === 'Pending';
    const isBusy = busyInvitationId === inv.id;

    return (
      <div
        key={inv.id}
        className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate font-medium text-[var(--ms-text)]">
              {inv.invitedEmail}
            </span>
            <Badge variant={getInvitationBadgeVariant(effectiveStatus)}>
              {effectiveStatus}
            </Badge>
          </div>
          <p className="ms-tabular mt-1 text-xs text-[var(--ms-text-muted)]">
            Role: {inv.role} <span aria-hidden="true">·</span> Expires{' '}
            {inv.expiresAt.slice(0, 10)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isPending && inv.inviteToken && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleCopyInviteCode(inv)}
            >
              {copiedInvitationId === inv.id ? (
                <>
                  <Check
                    size={13}
                    className="text-[var(--ms-success-text)]"
                    aria-hidden="true"
                  />
                  Copied code
                </>
              ) : (
                <>
                  <Copy size={13} aria-hidden="true" />
                  Copy invite code
                </>
              )}
            </Button>
          )}

          {canInvite &&
            isPending &&
            (confirmRevokeId === inv.id ? (
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isBusy}
                  onClick={() => setConfirmRevokeId(null)}
                >
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  disabled={isBusy}
                  onClick={() => handleConfirmRevoke(inv.id)}
                >
                  {isBusy ? 'Revoking...' : 'Confirm revoke'}
                </Button>
              </div>
            ) : (
              <Button
                variant="danger"
                size="sm"
                disabled={isBusy}
                onClick={() => setConfirmRevokeId(inv.id)}
              >
                <XCircle size={13} aria-hidden="true" />
                Revoke
              </Button>
            ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {actionError && <ErrorBanner message={actionError} />}

      {/* Active Workspace Members */}
      <Card className="overflow-hidden">
        <CardHeader className="flex-col sm:flex-row sm:items-center">
          <div>
            <CardTitle>Team Members</CardTitle>
            <CardDescription className="ms-tabular text-xs">
              {loading
                ? 'Loading workspace members...'
                : `${members.length} ${members.length === 1 ? 'member' : 'members'} in this workspace`}
            </CardDescription>
          </div>

          <Button
            variant="primary"
            size="md"
            disabled={!canInvite || loading}
            onClick={() => setIsInviteOpen(true)}
          >
            <UserPlus size={16} aria-hidden="true" />
            Invite
          </Button>
        </CardHeader>

        {loading ? (
          <div className="p-5">
            <LoadingState rows={3} label="Loading team members..." />
          </div>
        ) : members.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={Users}
              title="No members found in this workspace"
              description={
                canInvite
                  ? 'Invite collaborators to start working together.'
                  : 'Members assigned to this workspace will appear here.'
              }
              action={
                canInvite ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setIsInviteOpen(true)}
                  >
                    <UserPlus size={14} aria-hidden="true" />
                    Invite member
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <>
            {/* Desktop Table (lg+ keeps 5 columns spacious alongside the 256px sidebar) */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-left text-sm text-[var(--ms-text-secondary)]">
                <thead className="border-b border-[var(--ms-border)] bg-[var(--ms-canvas)] text-xs font-semibold text-[var(--ms-text-muted)]">
                  <tr>
                    <th className="px-5 py-3">Member</th>
                    <th className="px-5 py-3">Role</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Joined</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ms-border)]">
                  {members.map((member) => {
                    const assignableRoles = getAssignableRolesForMember(
                      actorRole,
                      member,
                      members
                    );
                    const removeCheck = canRemoveMember(
                      actorRole,
                      member,
                      members,
                      currentUserId
                    );
                    const lastOwner = isLastOwner(member, members);
                    const isBusy = busyMemberId === member.id;

                    return (
                      <tr
                        key={member.id}
                        className="transition-colors hover:bg-[var(--ms-canvas)]/70"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2 font-medium text-[var(--ms-text)]">
                            <span>{member.name}</span>
                            {currentUserId && member.userId === currentUserId && (
                              <Badge variant="purple">You</Badge>
                            )}
                          </div>
                          <div className="mt-0.5 text-xs text-[var(--ms-text-muted)]">
                            {member.email || 'Email hidden'}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          {assignableRoles.length > 1 ? (
                            <Select
                              aria-label={`Role for ${member.name}`}
                              value={member.role}
                              disabled={isBusy}
                              onChange={(e) =>
                                handleRoleSelect(
                                  member,
                                  e.target.value as WorkspaceRole
                                )
                              }
                              className="w-auto min-w-[110px] py-1.5 text-xs font-medium"
                            >
                              {assignableRoles.map((roleOption) => (
                                <option key={roleOption} value={roleOption}>
                                  {roleOption}
                                </option>
                              ))}
                            </Select>
                          ) : (
                            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ms-text)]">
                              <Shield
                                size={14}
                                className="text-[var(--ms-gold-text)]"
                                aria-hidden="true"
                              />
                              <span>{member.role}</span>
                              {lastOwner && (
                                <span className="text-[11px] font-normal text-[var(--ms-text-muted)]">
                                  (Primary Owner)
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <StatusIndicator
                            status={getMemberStatusKind(member.status)}
                            label={member.status}
                          />
                        </td>
                        <td className="ms-tabular px-5 py-4 text-xs text-[var(--ms-text-muted)]">
                          {member.joined || '—'}
                        </td>
                        <td className="px-5 py-4 text-right">
                          {confirmRemoveId === member.id ? (
                            <div className="inline-flex items-center gap-2">
                              <Button
                                variant="secondary"
                                size="sm"
                                disabled={isBusy}
                                onClick={() => setConfirmRemoveId(null)}
                              >
                                Cancel
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                disabled={isBusy}
                                onClick={() => handleConfirmRemove(member)}
                              >
                                {isBusy ? 'Removing...' : 'Confirm remove'}
                              </Button>
                            </div>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={!removeCheck.allowed || isBusy}
                              onClick={() => setConfirmRemoveId(member.id)}
                              title={removeCheck.reason || `Remove ${member.name}`}
                              aria-label={`Remove ${member.name}`}
                              className="text-[var(--ms-danger-text)] hover:bg-[var(--ms-danger-surface)]"
                            >
                              <Trash2 size={14} aria-hidden="true" />
                              <span>Remove</span>
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile & Tablet Stacked Cards (< lg) */}
            <div className="divide-y divide-[var(--ms-border)] lg:hidden">
              {members.map((member) => {
                const assignableRoles = getAssignableRolesForMember(
                  actorRole,
                  member,
                  members
                );
                const removeCheck = canRemoveMember(
                  actorRole,
                  member,
                  members,
                  currentUserId
                );
                const isBusy = busyMemberId === member.id;

                return (
                  <div key={member.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate font-medium text-[var(--ms-text)]">
                            {member.name}
                          </p>
                          {currentUserId && member.userId === currentUserId && (
                            <Badge variant="purple">You</Badge>
                          )}
                        </div>
                        <p className="truncate text-xs text-[var(--ms-text-muted)]">
                          {member.email || 'Email hidden'}
                        </p>
                      </div>
                      <StatusIndicator
                        status={getMemberStatusKind(member.status)}
                        label={member.status}
                        className="shrink-0"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        {assignableRoles.length > 1 ? (
                          <Select
                            aria-label={`Mobile role for ${member.name}`}
                            value={member.role}
                            disabled={isBusy}
                            onChange={(e) =>
                              handleRoleSelect(
                                member,
                                e.target.value as WorkspaceRole
                              )
                            }
                            className="w-auto min-w-[110px] py-1.5 text-xs font-medium"
                          >
                            {assignableRoles.map((roleOption) => (
                              <option key={roleOption} value={roleOption}>
                                {roleOption}
                              </option>
                            ))}
                          </Select>
                        ) : (
                          <span className="text-xs font-medium text-[var(--ms-text-secondary)]">
                            Role: {member.role}
                          </span>
                        )}
                        <span className="ms-tabular text-xs text-[var(--ms-text-muted)]">
                          Joined {member.joined || '—'}
                        </span>
                      </div>

                      {confirmRemoveId === member.id ? (
                        <div className="flex items-center gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => setConfirmRemoveId(null)}
                          >
                            Cancel
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => handleConfirmRemove(member)}
                          >
                            Confirm
                          </Button>
                        </div>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={!removeCheck.allowed || isBusy}
                          onClick={() => setConfirmRemoveId(member.id)}
                          aria-label={`Remove ${member.name}`}
                          className="text-[var(--ms-danger-text)] hover:bg-[var(--ms-danger-surface)]"
                        >
                          <Trash2 size={13} aria-hidden="true" />
                          Remove
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </Card>

      {/* Workspace Invitations Section */}
      {(canInvite || invitations.length > 0) && (
        <Card className="overflow-hidden">
          <CardHeader>
            <div>
              <CardTitle>Workspace Invitations</CardTitle>
              <CardDescription className="text-xs">
                Track pending invitations separately from accepted, expired, and revoked records.
              </CardDescription>
            </div>
          </CardHeader>

          {loading ? (
            <div className="p-5">
              <LoadingState rows={2} label="Loading invitations..." />
            </div>
          ) : invitations.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={Mail}
                title="No workspace invitations yet"
                description="Invite team members above to generate a pending workspace invitation."
              />
            </div>
          ) : (
            <div className="divide-y divide-[var(--ms-border)]">
              {pendingInvitations.length > 0 && (
                <div>
                  <div className="border-b border-[var(--ms-border)] bg-[var(--ms-canvas)] px-5 py-2.5 text-xs font-semibold text-[var(--ms-text-secondary)]">
                    Pending Invitations ({pendingInvitations.length})
                  </div>
                  <div className="divide-y divide-[var(--ms-border)]">
                    {pendingInvitations.map(renderInvitationRow)}
                  </div>
                </div>
              )}

              {historicalInvitations.length > 0 && (
                <div>
                  <div className="border-b border-[var(--ms-border)] bg-[var(--ms-canvas)] px-5 py-2.5 text-xs font-semibold text-[var(--ms-text-muted)]">
                    Invitation History ({historicalInvitations.length})
                  </div>
                  <div className="divide-y divide-[var(--ms-border)]">
                    {historicalInvitations.map(renderInvitationRow)}
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      {isInviteOpen && (
        <InviteDialog
          actorRole={actorRole}
          existingMembers={members}
          existingInvitations={invitations}
          isDemoMode={isDemoMode}
          onClose={() => setIsInviteOpen(false)}
          onInvite={onInviteMember}
        />
      )}
    </div>
  );
}
