import { useState } from 'react';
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

function getInvitationBadgeClass(status: InvitationStatus) {
  switch (status) {
    case 'Pending':
      return 'border-amber-200 bg-amber-50 text-amber-800';
    case 'Accepted':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';
    case 'Revoked':
      return 'border-rose-200 bg-rose-50 text-rose-700';
    default:
      return 'border-slate-200 bg-slate-100 text-slate-600';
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

  return (
    <div className="space-y-6">
      {actionError && (
        <div
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          role="alert"
        >
          {actionError}
        </div>
      )}

      {/* Active Workspace Members */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-semibold text-slate-900">Team Members</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {loading
                ? 'Loading workspace members...'
                : `${members.length} ${members.length === 1 ? 'member' : 'members'} in this workspace`}
            </p>
          </div>

          <button
            type="button"
            disabled={!canInvite || loading}
            onClick={() => setIsInviteOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#C7A15A] px-4 py-2 text-sm font-medium text-white hover:bg-[#b08c4e] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C7A15A] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <UserPlus size={16} />
            Invite
          </button>
        </div>

        {loading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="h-14 animate-pulse rounded-lg border border-slate-100 bg-slate-50"
              />
            ))}
          </div>
        ) : members.length === 0 ? (
          <div className="p-10 text-center">
            <Users size={32} className="mx-auto mb-3 text-slate-300" />
            <h4 className="text-sm font-semibold text-slate-900">
              No members found in this workspace
            </h4>
            <p className="mt-1 text-xs text-slate-500">
              {canInvite
                ? 'Invite collaborators to start working together.'
                : 'Members assigned to this workspace will appear here.'}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-slate-50 font-medium text-slate-500">
                  <tr>
                    <th className="px-6 py-3">Name</th>
                    <th className="px-6 py-3">Role</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3">Joined</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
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
                      <tr key={member.id} className="border-t border-slate-100">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 font-medium text-slate-900">
                            <span>{member.name}</span>
                            {currentUserId && member.userId === currentUserId && (
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                                You
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-normal text-slate-500">
                            {member.email || 'Email hidden'}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          {assignableRoles.length > 1 ? (
                            <select
                              aria-label={`Role for ${member.name}`}
                              value={member.role}
                              disabled={isBusy}
                              onChange={(e) =>
                                handleRoleSelect(
                                  member,
                                  e.target.value as WorkspaceRole
                                )
                              }
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-[#C7A15A] focus:outline-none disabled:opacity-50"
                            >
                              {assignableRoles.map((roleOption) => (
                                <option key={roleOption} value={roleOption}>
                                  {roleOption}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-800">
                              <Shield size={13} className="text-[#C7A15A]" />
                              <span>{member.role}</span>
                              {lastOwner && (
                                <span className="text-[11px] font-normal text-slate-400">
                                  (Primary Owner)
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                              member.status === 'Active'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {member.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-500">
                          {member.joined || '—'}
                        </td>
                        <td className="px-6 py-4 text-right">
                          {confirmRemoveId === member.id ? (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmRemoveId(null)}
                                className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleConfirmRemove(member)}
                                className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-50"
                              >
                                {isBusy ? 'Removing...' : 'Confirm remove'}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={!removeCheck.allowed || isBusy}
                              onClick={() => setConfirmRemoveId(member.id)}
                              title={removeCheck.reason || `Remove ${member.name}`}
                              aria-label={`Remove ${member.name}`}
                              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent"
                            >
                              <Trash2 size={14} />
                              <span>Remove</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="divide-y divide-slate-100 md:hidden">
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
                        <p className="truncate font-medium text-slate-900">
                          {member.name}
                          {currentUserId && member.userId === currentUserId
                            ? ' (You)'
                            : ''}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {member.email || 'Email hidden'}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                          member.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {member.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {assignableRoles.length > 1 ? (
                        <select
                          aria-label={`Mobile role for ${member.name}`}
                          value={member.role}
                          disabled={isBusy}
                          onChange={(e) =>
                            handleRoleSelect(
                              member,
                              e.target.value as WorkspaceRole
                            )
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
                        >
                          {assignableRoles.map((roleOption) => (
                            <option key={roleOption} value={roleOption}>
                              {roleOption}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-xs font-medium text-slate-700">
                          Role: {member.role}
                        </span>
                      )}

                      {confirmRemoveId === member.id ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveId(null)}
                            className="rounded border border-slate-200 px-2.5 py-1 text-xs text-slate-600"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleConfirmRemove(member)}
                            className="rounded bg-rose-600 px-2.5 py-1 text-xs font-medium text-white"
                          >
                            Confirm
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={!removeCheck.allowed || isBusy}
                          onClick={() => setConfirmRemoveId(member.id)}
                          className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-rose-600 disabled:text-slate-300"
                        >
                          <Trash2 size={13} />
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Workspace Invitations Section */}
      {(canInvite || invitations.length > 0) && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-6">
            <h3 className="font-semibold text-slate-900">Workspace Invitations</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Track pending, accepted, expired, and revoked invitations for this workspace.
            </p>
          </div>

          {loading ? (
            <div className="p-6">
              <div className="h-12 animate-pulse rounded-lg bg-slate-50" />
            </div>
          ) : invitations.length === 0 ? (
            <div className="p-8 text-center">
              <Mail size={28} className="mx-auto mb-2 text-slate-300" />
              <p className="text-sm font-medium text-slate-800">
                No workspace invitations yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Invite team members above to generate a pending workspace invitation.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {invitations.map((inv) => {
                const effectiveStatus = getEffectiveInvitationStatus(inv);
                const isPending = effectiveStatus === 'Pending';
                const isBusy = busyInvitationId === inv.id;

                return (
                  <div
                    key={inv.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-medium text-slate-900">
                          {inv.invitedEmail}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${getInvitationBadgeClass(
                            effectiveStatus
                          )}`}
                        >
                          {effectiveStatus}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        Role: {inv.role} · Expires {inv.expiresAt.slice(0, 10)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isPending && inv.inviteToken && (
                        <button
                          type="button"
                          onClick={() => handleCopyInviteCode(inv)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          {copiedInvitationId === inv.id ? (
                            <>
                              <Check size={13} className="text-emerald-600" />
                              Copied code
                            </>
                          ) : (
                            <>
                              <Copy size={13} />
                              Copy invite code
                            </>
                          )}
                        </button>
                      )}

                      {canInvite && isPending && (
                        confirmRevokeId === inv.id ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmRevokeId(null)}
                              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleConfirmRevoke(inv.id)}
                              className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-50"
                            >
                              {isBusy ? 'Revoking...' : 'Confirm revoke'}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmRevokeId(inv.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                          >
                            <XCircle size={13} />
                            Revoke
                          </button>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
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
