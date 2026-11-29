-- Module 17: Campaigns persistence with strict workspace isolation via RLS

create extension if not exists "uuid-ossp";

create table if not exists public.campaigns (
  id uuid default extensions.uuid_generate_v4() primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0 and char_length(name) <= 200),
  objective text not null default 'Awareness' check (objective in ('Awareness', 'Engagement', 'Leads', 'Sales')),
  channels text[] not null default '{}'::text[],
  status text not null default 'Draft' check (status in ('Draft', 'Scheduled', 'Active', 'Paused', 'Completed')),
  start_date date,
  end_date date,
  budget numeric(12, 2) check (budget is null or budget >= 0),
  description text not null default '' check (char_length(description) <= 2000),
  created_at timestamp with time zone not null default timezone('utc'::text, now()),
  updated_at timestamp with time zone not null default timezone('utc'::text, now()),
  constraint campaigns_valid_date_range check (end_date is null or start_date is null or end_date >= start_date)
);

create index if not exists campaigns_workspace_updated_idx
  on public.campaigns (workspace_id, updated_at desc);

create or replace function public.set_campaigns_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

drop trigger if exists trg_campaigns_updated_at on public.campaigns;
create trigger trg_campaigns_updated_at
  before update on public.campaigns
  for each row
  execute function public.set_campaigns_updated_at();

alter table public.campaigns enable row level security;

drop policy if exists "Workspace members can view campaigns" on public.campaigns;
create policy "Workspace members can view campaigns"
  on public.campaigns
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.workspace_id = campaigns.workspace_id
    )
  );

drop policy if exists "Workspace editors can create campaigns" on public.campaigns;
create policy "Workspace editors can create campaigns"
  on public.campaigns
  for insert
  to authenticated
  with check (
    created_by = auth.uid()
    and exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.workspace_id = campaigns.workspace_id
        and p.role in ('Owner', 'Admin', 'Editor')
    )
  );

drop policy if exists "Workspace editors can update campaigns" on public.campaigns;
create policy "Workspace editors can update campaigns"
  on public.campaigns
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.workspace_id = campaigns.workspace_id
        and p.role in ('Owner', 'Admin', 'Editor')
    )
  )
  with check (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.workspace_id = campaigns.workspace_id
        and p.role in ('Owner', 'Admin', 'Editor')
    )
  );

drop policy if exists "Workspace editors can delete campaigns" on public.campaigns;
create policy "Workspace editors can delete campaigns"
  on public.campaigns
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.workspace_id = campaigns.workspace_id
        and p.role in ('Owner', 'Admin', 'Editor')
    )
  );
