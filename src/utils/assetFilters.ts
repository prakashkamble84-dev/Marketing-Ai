import {
  AssetSortOption,
  AssetStatus,
  AssetType,
  ContentAsset,
  ContentAssetDbRow,
} from '../types/contentAsset';

export interface AssetFilterState {
  search: string;
  typeFilter: 'All' | AssetType;
  statusFilter: 'All' | AssetStatus;
  sortBy: AssetSortOption;
}

export interface AssetSummary {
  total: number;
  readyToPublish: number;
  drafts: number;
}

export function mapDbRowToContentAsset(row: ContentAssetDbRow): ContentAsset {
  const dateSource = row.updated_at || row.created_at || '';
  const date = dateSource ? dateSource.slice(0, 10) : '';

  return {
    id: row.id,
    workspaceId: row.workspace_id,
    createdBy: row.created_by,
    title: row.title,
    description: row.description ?? '',
    type: row.type,
    status: row.status,
    content: row.content ?? '',
    platform: row.platform ?? '',
    date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isDemo: false,
  };
}

export function filterAndSortAssets(
  assets: ContentAsset[],
  filters: AssetFilterState
): ContentAsset[] {
  const query = filters.search.trim().toLowerCase();

  const filtered = assets.filter((asset) => {
    const matchesSearch =
      !query ||
      asset.title.toLowerCase().includes(query) ||
      asset.description.toLowerCase().includes(query) ||
      asset.content.toLowerCase().includes(query) ||
      asset.platform.toLowerCase().includes(query);

    const matchesType =
      filters.typeFilter === 'All' || asset.type === filters.typeFilter;

    const matchesStatus =
      filters.statusFilter === 'All' || asset.status === filters.statusFilter;

    return matchesSearch && matchesType && matchesStatus;
  });

  return [...filtered].sort((a, b) => {
    if (filters.sortBy === 'name') {
      return a.title.localeCompare(b.title);
    }
    if (filters.sortBy === 'type') {
      const typeDiff = a.type.localeCompare(b.type);
      return typeDiff !== 0 ? typeDiff : a.title.localeCompare(b.title);
    }
    const aTime = a.updatedAt || a.date || '';
    const bTime = b.updatedAt || b.date || '';
    return bTime.localeCompare(aTime);
  });
}

export function computeAssetSummary(assets: ContentAsset[]): AssetSummary {
  let readyToPublish = 0;
  let drafts = 0;

  for (const asset of assets) {
    if (asset.status === 'Ready' || asset.status === 'Published') {
      readyToPublish += 1;
    } else if (asset.status === 'Draft') {
      drafts += 1;
    }
  }

  return {
    total: assets.length,
    readyToPublish,
    drafts,
  };
}
