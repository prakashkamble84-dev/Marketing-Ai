import { useState } from 'react';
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
import {
  Button,
  Dialog,
  DialogFooter,
  DialogHeader,
  ErrorBanner,
  FieldError,
  FieldHelper,
  FieldLabel,
  Input,
  Select,
} from '../ui';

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
    <Dialog
      onClose={onClose}
      busy={submitting}
      titleId="invite-dialog-title"
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit}>
        <DialogHeader
          titleId="invite-dialog-title"
          title="Invite Member"
          description={
            isDemoMode
              ? 'Demo mode: creates a local pending invitation without sending email.'
              : 'Creates a secure pending invitation in Supabase. Your teammate can accept it after signing in or by entering the invitation code.'
          }
          onClose={onClose}
          closeLabel="Close invitation dialog"
          busy={submitting}
        />

        {submitError && <ErrorBanner message={submitError} className="mb-4" />}

        <div className="space-y-4">
          <div>
            <FieldLabel htmlFor="invite-email-input" required>
              Email address
            </FieldLabel>
            <Input
              id="invite-email-input"
              name="email"
              type="email"
              hasError={Boolean(errors.email)}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              placeholder="teammate@company.com"
            />
            {errors.email && <FieldError>{errors.email}</FieldError>}
          </div>

          <div>
            <FieldLabel htmlFor="invite-role-select">Workspace role</FieldLabel>
            <Select
              id="invite-role-select"
              name="role"
              hasError={Boolean(errors.role)}
              value={role}
              onChange={(e) => {
                setRole(e.target.value as InvitableRole);
                if (errors.role) setErrors((prev) => ({ ...prev, role: undefined }));
              }}
            >
              {allowedRoles.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
            {errors.role && <FieldError>{errors.role}</FieldError>}
            {actorRole === 'Admin' && (
              <FieldHelper>
                Admins can invite Editors and Viewers. Only workspace Owners can invite Admins.
              </FieldHelper>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={submitting || allowedRoles.length === 0}
          >
            {submitting ? 'Creating...' : 'Send Invitation'}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
