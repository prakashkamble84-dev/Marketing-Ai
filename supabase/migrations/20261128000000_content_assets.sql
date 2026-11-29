-- Module 16: Content Assets persistence with strict workspace isolation via RLS

-- Ensure UUID extension exists
create extension if not exists "uuid-ossp";

-- Content assets table linked to workspaces and auth.users
create table if not exists public.content_assets (
  id uuid default extensions.uuid_generate_v4() primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0 and char_length(title) <= 200),
  description text not null default '' check (char_length(description) <= 2000),
  type text not null check (type in ('Images', 'Videos', 'Social Posts', 'Ads', 'Banners')),
  status text not null default 'Draft' check (status in ('Draft', 'Review', 'Ready', 'Published')),
  content text not null default '' check (char_length(content) <= 10000),
  platform text not null default '' check (char_length(platform) <= 80),
  created_at timestamp with time zone not null default timezone('utc'::text, now()),
  updated_at timestamp with time zone not null default timezone('utc'::text, now())
);

-- Index for fast workspace-scoped listing ordered by recency
create index if not exists content_assets_workspace_updated_idx
  on public.content_assets (workspace_id, updated_at desc);

-- Keep updated_at current on updates
create or replace function public.set_content_assets_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

drop trigger if exists trg_content_assets_updated_at on public.content_assets;
create trigger trg_content_assets_updated_at
  before update on public.content_assets
  for each row
  execute function public.set_content_assets_updated_at();

-- Enable Row Level Security
alter table public.content_assets enable row level security;

-- Workspace-level read access for authenticated members of the same workspace
drop policy if exists "Workspace members can view content assets" on public.content_assets;
create policy "Workspace members can view content assets"
  on public.content_assets
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.workspace_id = content_assets.workspace_id
    )
  );

-- Workspace-level insert access for Owner, Admin, and Editor roles
drop policy if exists "Workspace editors can create content assets" on public.content_assets;
create policy "Workspace editors can create content assets"
  on public.content_assets
  for insert
  to authenticated
  with check (
    created_by = auth.uid()
    and exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.workspace_id = content_assets.workspace_id
        and p.role in ('Owner', 'Admin', 'Editor')
    )
  );

-- Workspace-level update access for Owner, Admin, and Editor roles (prevents cross-workspace reassignment)
drop policy if exists "Workspace editors can update content assets" on public.content_assets;
create policy "Workspace editors can update content assets"
  on public.content_assets
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.workspace_id = content_assets.workspace_id
        and p.role in ('Owner', 'Admin', 'Editor')
    )
  )
  with check (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.workspace_id = content_assets.workspace_id
        and p.role in ('Owner', 'Admin', 'Editor')
    )
  );

-- Workspace-level delete access for Owner, Admin, and Editor roles
drop policy if exists "Workspace editors can delete content assets" on public.content_assets;
create policy "Workspace editors can delete content assets"
  on public.content_assets
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.workspace_id = content_assets.workspace_id
        and p.role in ('Owner', 'Admin', 'Editor')
    )
  );
