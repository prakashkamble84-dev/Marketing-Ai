-- Module 18: Marketing Calendar events persistence with strict workspace isolation and linked-record validation via RLS

create extension if not exists "uuid-ossp";

create table if not exists public.calendar_events (
  id uuid default extensions.uuid_generate_v4() primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0 and char_length(title) <= 200),
  description text not null default '' check (char_length(description) <= 2000),
  event_type text not null default 'Social Post' check (event_type in ('Social Post', 'Video', 'Email', 'Campaign Milestone', 'Website')),
  channel text not null default '' check (char_length(channel) <= 80),
  scheduled_date date not null,
  scheduled_time text not null default '' check (scheduled_time = '' or scheduled_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  status text not null default 'Draft' check (status in ('Draft', 'Scheduled', 'Completed', 'Cancelled')),
  campaign_id uuid references public.campaigns(id) on delete set null,
  content_asset_id uuid references public.content_assets(id) on delete set null,
  created_at timestamp with time zone not null default timezone('utc'::text, now()),
  updated_at timestamp with time zone not null default timezone('utc'::text, now())
);

create index if not exists calendar_events_workspace_date_idx
  on public.calendar_events (workspace_id, scheduled_date asc, scheduled_time asc);

create or replace function public.set_calendar_events_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

drop trigger if exists trg_calendar_events_updated_at on public.calendar_events;
create trigger trg_calendar_events_updated_at
  before update on public.calendar_events
  for each row
  execute function public.set_calendar_events_updated_at();

-- Enforce that linked campaign_id and content_asset_id belong to the same workspace
create or replace function public.validate_calendar_event_workspace_links()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.campaign_id is not null then
    if not exists (
      select 1
      from public.campaigns c
      where c.id = new.campaign_id
        and c.workspace_id = new.workspace_id
    ) then
      raise exception 'Linked campaign does not belong to the event workspace';
    end if;
  end if;

  if new.content_asset_id is not null then
    if not exists (
      select 1
      from public.content_assets a
      where a.id = new.content_asset_id
        and a.workspace_id = new.workspace_id
    ) then
      raise exception 'Linked content asset does not belong to the event workspace';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_calendar_event_workspace_links on public.calendar_events;
create trigger trg_calendar_event_workspace_links
  before insert or update on public.calendar_events
  for each row
  execute function public.validate_calendar_event_workspace_links();

alter table public.calendar_events enable row level security;

drop policy if exists "Workspace members can view calendar events" on public.calendar_events;
create policy "Workspace members can view calendar events"
  on public.calendar_events
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.workspace_id = calendar_events.workspace_id
    )
  );

drop policy if exists "Workspace editors can create calendar events" on public.calendar_events;
create policy "Workspace editors can create calendar events"
  on public.calendar_events
  for insert
  to authenticated
  with check (
    created_by = auth.uid()
    and exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.workspace_id = calendar_events.workspace_id
        and p.role in ('Owner', 'Admin', 'Editor')
    )
    and (
      campaign_id is null
      or exists (
        select 1
        from public.campaigns c
        where c.id = calendar_events.campaign_id
          and c.workspace_id = calendar_events.workspace_id
      )
    )
    and (
      content_asset_id is null
      or exists (
        select 1
        from public.content_assets a
        where a.id = calendar_events.content_asset_id
          and a.workspace_id = calendar_events.workspace_id
      )
    )
  );

drop policy if exists "Workspace editors can update calendar events" on public.calendar_events;
create policy "Workspace editors can update calendar events"
  on public.calendar_events
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.workspace_id = calendar_events.workspace_id
        and p.role in ('Owner', 'Admin', 'Editor')
    )
  )
  with check (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.workspace_id = calendar_events.workspace_id
        and p.role in ('Owner', 'Admin', 'Editor')
    )
    and (
      campaign_id is null
      or exists (
        select 1
        from public.campaigns c
        where c.id = calendar_events.campaign_id
          and c.workspace_id = calendar_events.workspace_id
      )
    )
    and (
      content_asset_id is null
      or exists (
        select 1
        from public.content_assets a
        where a.id = calendar_events.content_asset_id
          and a.workspace_id = calendar_events.workspace_id
      )
    )
  );

drop policy if exists "Workspace editors can delete calendar events" on public.calendar_events;
create policy "Workspace editors can delete calendar events"
  on public.calendar_events
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.workspace_id = calendar_events.workspace_id
        and p.role in ('Owner', 'Admin', 'Editor')
    )
  );
