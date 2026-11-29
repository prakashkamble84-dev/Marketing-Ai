import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { WorkspaceRole } from '../../types/contentAsset';
import {
  InvitableRole,
  TeamMember,
  WorkspaceInvitation,
} from '../../types/team';
import {
  getAllowedInviteRoles,
  validateInvitationInput,
} from '../../utils/teamUtils';

interface InviteDialogProps {
  actorRole: WorkspaceRole;
  existingMembers: TeamMember[];
  existingInvitations: WorkspaceInvitation[];
  isDemoMode: boolean;
  onClose: () => void;
  onInvite: (email: string, role: InvitableRole) => Promise<void>;
}

export default function InviteDialog({
  actorRole,
  existingMembers,
  existingInvitations,
  isDemoMode,
  onClose,
  onInvite,
}: InviteDialogProps) {
  const allowedRoles = getAllowedInviteRoles(actorRole);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<InvitableRole>(
    allowedRoles.includes('Editor') ? 'Editor' : allowedRoles[0] ?? 'Viewer'
  );
  const [errors, setErrors] = useState<{ email?: string; role?: string }>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, submitting]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const validationErrors = validateInvitationInput(
      email,
      role,
      actorRole,
      existingMembers,
      existingInvitations
    );

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setSubmitError('');
    setSubmitting(true);

    try {
      await onInvite(email.trim(), role);
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to create workspace invitation.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={() => !submitting && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="invite-dialog-title"
    >
      <form
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 id="invite-dialog-title" className="text-xl font-bold text-slate-900">
              Invite Member
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {isDemoMode
                ? 'Demo mode: creates a local pending invitation without sending email.'
                : 'Creates a secure pending invitation in Supabase. Your teammate can accept it after signing in or by entering the invitation code.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close invitation dialog"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C7A15A]"
          >
            <X size={20} />
          </button>
        </div>

        {submitError && (
          <div
            className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
            role="alert"
          >
            {submitError}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label
              htmlFor="invite-email-input"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Email address <span className="text-rose-600">*</span>
            </label>
            <input
              id="invite-email-input"
              name="email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              placeholder="teammate@company.com"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-rose-600" role="alert">
                {errors.email}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="invite-role-select"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Workspace role
            </label>
            <select
              id="invite-role-select"
              name="role"
              value={role}
              onChange={(e) => {
                setRole(e.target.value as InvitableRole);
                if (errors.role) setErrors((prev) => ({ ...prev, role: undefined }));
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20"
            >
              {allowedRoles.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            {errors.role && (
              <p className="mt-1 text-xs text-rose-600" role="alert">
                {errors.role}
              </p>
            )}
            {actorRole === 'Admin' && (
              <p className="mt-1 text-xs text-slate-500">
                Admins can invite Editors and Viewers. Only workspace Owners can invite Admins.
              </p>
            )}
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || allowedRoles.length === 0}
            className="rounded-lg bg-[#171717] px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {submitting ? 'Creating...' : 'Send Invitation'}
          </button>
        </div>
      </form>
    </div>
  );
}
