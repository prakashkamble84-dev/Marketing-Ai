import { TeamMember, WorkspaceInvitation } from '../types/team';

export const TEAM_DATA: TeamMember[] = [
  {
    id: 'demo-member-1',
    workspaceId: null,
    userId: 'demo-user-1',
    name: 'Alice Owner',
    email: 'alice@acme.com',
    role: 'Owner',
    status: 'Active',
    joined: '2026-01-01',
    isDemo: true,
  },
  {
    id: 'demo-member-2',
    workspaceId: null,
    userId: 'demo-user-2',
    name: 'Bob Admin',
    email: 'bob@acme.com',
    role: 'Admin',
    status: 'Active',
    joined: '2026-02-15',
    isDemo: true,
  },
  {
    id: 'demo-member-3',
    workspaceId: null,
    userId: 'demo-user-3',
    name: 'Charlie Editor',
    email: 'charlie@acme.com',
    role: 'Editor',
    status: 'Active',
    joined: '2026-03-10',
    isDemo: true,
  },
  {
    id: 'demo-member-4',
    workspaceId: null,
    userId: 'demo-user-4',
    name: 'Dana Viewer',
    email: 'dana@acme.com',
    role: 'Viewer',
    status: 'Demo',
    joined: '2026-04-01',
    isDemo: true,
  },
];

export const DEMO_INVITATIONS: WorkspaceInvitation[] = [
  {
    id: 'demo-inv-1',
    workspaceId: null,
    invitedEmail: 'taylor@acme.com',
    role: 'Editor',
    status: 'Pending',
    invitedBy: 'demo-user-1',
    expiresAt: '2099-12-31T23:59:59.000Z',
    createdAt: '2026-11-20T10:00:00.000Z',
    isDemo: true,
  },
];
