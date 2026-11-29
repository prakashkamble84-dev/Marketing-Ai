export const ASSET_TYPES = ['Images', 'Videos', 'Social Posts', 'Ads', 'Banners'] as const;
export type AssetType = (typeof ASSET_TYPES)[number];

export const ASSET_STATUSES = ['Draft', 'Review', 'Ready', 'Published'] as const;
export type AssetStatus = (typeof ASSET_STATUSES)[number];

export type AssetSortOption = 'recent' | 'name' | 'type';

export type WorkspaceRole = 'Owner' | 'Admin' | 'Editor' | 'Viewer';

export interface WorkspaceMemberContext {
  workspaceId: string | null;
  role: WorkspaceRole;
}

export interface ContentAsset {
  id: string;
  workspaceId: string | null;
  createdBy: string | null;
  title: string;
  description: string;
  type: AssetType;
  status: AssetStatus;
  content: string;
  platform: string;
  date: string;
  createdAt?: string;
  updatedAt?: string;
  isDemo?: boolean;
}

export interface ContentAssetFormInput {
  title: string;
  description: string;
  type: AssetType;
  status: AssetStatus;
  content: string;
  platform: string;
}

export interface ContentAssetDbRow {
  id: string;
  workspace_id: string;
  created_by: string;
  title: string;
  description: string;
  type: AssetType;
  status: AssetStatus;
  content: string;
  platform: string;
  created_at: string;
  updated_at: string;
}
