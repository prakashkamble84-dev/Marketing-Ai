-- Module 20: Workspace-scoped In-App Notifications with strict recipient & workspace RLS + deduplicated event triggers

create extension if not exists "uuid-ossp";

create table if not exists public.notifications (
  id uuid default extensions.uuid_generate_v4() primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  type text not null check (type in ('invitation', 'team', 'campaign', 'calendar')),
  title text not null check (char_length(trim(title)) > 0 and char_length(title) <= 160),
  message text not null check (char_length(trim(message)) > 0 and char_length(message) <= 1000),
  entity_type text check (entity_type is null or entity_type in ('invitation', 'member', 'campaign', 'calendar_event')),
  entity_id uuid,
  dedupe_key text,
  is_read boolean not null default false,
  read_at timestamp with time zone,
  created_at timestamp with time zone not null default timezone('utc'::text, now()),
  updated_at timestamp with time zone not null default timezone('utc'::text, now())
);

create index if not exists notifications_recipient_workspace_idx
  on public.notifications (recipient_id, workspace_id, is_read, created_at desc);

create unique index if not exists notifications_recipient_dedupe_uidx
  on public.notifications (recipient_id, dedupe_key)
  where dedupe_key is not null;

-- Keep updated_at and read_at synchronized
create or replace function public.set_notifications_timestamps()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  if new.is_read = true and (old.is_read is distinct from true) and new.read_at is null then
    new.read_at = timezone('utc'::text, now());
  elsif new.is_read = false then
    new.read_at = null;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notifications_timestamps on public.notifications;
create trigger trg_notifications_timestamps
  before update on public.notifications
  for each row
  execute function public.set_notifications_timestamps();

-- Prevent client updates to immutable notification fields (only is_read / read_at may change)
create or replace function public.protect_notification_immutable_columns()
returns trigger
language plpgsql
as $$
begin
  if current_setting('app.internal_notification_write', true) is distinct from 'on' then
    if new.workspace_id is distinct from old.workspace_id
      or new.recipient_id is distinct from old.recipient_id
      or new.actor_id is distinct from old.actor_id
      or new.type is distinct from old.type
      or new.title is distinct from old.title
      or new.message is distinct from old.message
      or new.entity_type is distinct from old.entity_type
      or new.entity_id is distinct from old.entity_id
      or new.dedupe_key is distinct from old.dedupe_key then
      raise exception 'Only notification read status may be updated';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_notification_immutable_columns on public.notifications;
create trigger trg_protect_notification_immutable_columns
  before update on public.notifications
  for each row
  execute function public.protect_notification_immutable_columns();

-- Helper: validate whether authenticated caller can access a notification row
create or replace function public.can_access_notification(
  p_recipient_id uuid,
  p_workspace_id uuid,
  p_type text,
  p_entity_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    auth.uid() is not null
    and p_recipient_id = auth.uid()
    and (
      public.is_workspace_member(p_workspace_id)
      or (
        p_type = 'invitation'
        and exists (
          select 1
          from public.workspace_invitations wi
          where wi.id = p_entity_id
            and wi.workspace_id = p_workspace_id
            and lower(wi.invited_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
        )
      )
    );
$$;

revoke all on function public.can_access_notification(uuid, uuid, text, uuid) from public;
grant execute on function public.can_access_notification(uuid, uuid, text, uuid) to authenticated;

-- Enable strict Row Level Security (no client INSERT policy; notifications are created by server triggers)
alter table public.notifications enable row level security;

drop policy if exists "Recipients can view their own workspace notifications" on public.notifications;
create policy "Recipients can view their own workspace notifications"
  on public.notifications
  for select
  to authenticated
  using (public.can_access_notification(recipient_id, workspace_id, type, entity_id));

drop policy if exists "Recipients can update read status of their own notifications" on public.notifications;
create policy "Recipients can update read status of their own notifications"
  on public.notifications
  for update
  to authenticated
  using (public.can_access_notification(recipient_id, workspace_id, type, entity_id))
  with check (public.can_access_notification(recipient_id, workspace_id, type, entity_id));

drop policy if exists "Recipients can delete their own notifications" on public.notifications;
create policy "Recipients can delete their own notifications"
  on public.notifications
  for delete
  to authenticated
  using (public.can_access_notification(recipient_id, workspace_id, type, entity_id));

-- Internal helper to insert deduplicated notifications safely
create or replace function public.create_system_notification(
  p_workspace_id uuid,
  p_recipient_id uuid,
  p_actor_id uuid,
  p_type text,
  p_title text,
  p_message text,
  p_entity_type text,
  p_entity_id uuid,
  p_dedupe_key text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_recipient_id is null or p_workspace_id is null then
    return;
  end if;

  insert into public.notifications (
    workspace_id,
    recipient_id,
    actor_id,
    type,
    title,
    message,
    entity_type,
    entity_id,
    dedupe_key
  )
  values (
    p_workspace_id,
    p_recipient_id,
    p_actor_id,
    p_type,
    left(trim(p_title), 160),
    left(trim(p_message), 1000),
    p_entity_type,
    p_entity_id,
    p_dedupe_key
  )
  on conflict (recipient_id, dedupe_key) where dedupe_key is not null do nothing;
end;
$$;

revoke all on function public.create_system_notification(uuid, uuid, uuid, text, text, text, text, uuid, text) from public;

-- 1. Trigger for workspace invitations (new pending invite -> invitee if registered; accepted -> inviter)
create or replace function public.notify_on_workspace_invitation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_invitee_id uuid;
  v_ws_name text;
begin
  select w.name into v_ws_name from public.workspaces w where w.id = new.workspace_id;

  if tg_op = 'INSERT' and new.status = 'Pending' then
    select u.id into v_invitee_id
    from auth.users u
    where lower(u.email) = lower(new.invited_email)
    limit 1;

    if v_invitee_id is not null and v_invitee_id <> new.invited_by then
      perform public.create_system_notification(
        new.workspace_id,
        v_invitee_id,
        new.invited_by,
        'invitation',
        'Workspace invitation received',
        format('You have been invited to join %s as %s.', coalesce(v_ws_name, 'a workspace'), new.role),
        'invitation',
        new.id,
        'inv-created-' || new.id::text
      );
    end if;
  elsif tg_op = 'UPDATE' and old.status = 'Pending' and new.status = 'Accepted' then
    if new.invited_by is not null and new.invited_by is distinct from new.accepted_by then
      perform public.create_system_notification(
        new.workspace_id,
        new.invited_by,
        new.accepted_by,
        'invitation',
        'Workspace invitation accepted',
        format('%s accepted the %s invitation to %s.', new.invited_email, new.role, coalesce(v_ws_name, 'your workspace')),
        'invitation',
        new.id,
        'inv-accepted-' || new.id::text
      );
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_notify_workspace_invitation on public.workspace_invitations;
create trigger trg_notify_workspace_invitation
  after insert or update on public.workspace_invitations
  for each row
  execute function public.notify_on_workspace_invitation();

-- 2. Trigger for team membership events (joined, role updated, removed)
create or replace function public.notify_on_workspace_member_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin record;
  v_member_label text;
  v_ws_exists boolean;
begin
  if tg_op = 'INSERT' then
    select coalesce(nullif(trim(p.full_name), ''), p.email, 'A new member')
    into v_member_label
    from public.profiles p
    where p.id = new.user_id;

    for v_admin in
      select m.user_id
      from public.workspace_members m
      where m.workspace_id = new.workspace_id
        and m.status = 'Active'
        and m.role in ('Owner', 'Admin')
        and m.user_id <> new.user_id
    loop
      perform public.create_system_notification(
        new.workspace_id,
        v_admin.user_id,
        new.user_id,
        'team',
        'Team member joined',
        format('%s joined the workspace as %s.', coalesce(v_member_label, 'A new member'), new.role),
        'member',
        new.id,
        'member-joined-' || new.id::text
      );
    end loop;
    return new;
  end if;

  if tg_op = 'UPDATE' and old.role is distinct from new.role then
    if auth.uid() is distinct from new.user_id then
      perform public.create_system_notification(
        new.workspace_id,
        new.user_id,
        auth.uid(),
        'team',
        'Workspace role updated',
        format('Your workspace role was updated from %s to %s.', old.role, new.role),
        'member',
        new.id,
        'member-role-' || new.id::text || '-' || new.role || '-' || to_char(timezone('utc'::text, now()), 'YYYYMMDDHH24MISS')
      );
    end if;
    return new;
  end if;

  if tg_op = 'DELETE' then
    select exists (select 1 from public.workspaces w where w.id = old.workspace_id) into v_ws_exists;
    if v_ws_exists then
      select coalesce(nullif(trim(p.full_name), ''), p.email, 'A member')
      into v_member_label
      from public.profiles p
      where p.id = old.user_id;

      for v_admin in
        select m.user_id
        from public.workspace_members m
        where m.workspace_id = old.workspace_id
          and m.status = 'Active'
          and m.role in ('Owner', 'Admin')
          and m.user_id <> coalesce(auth.uid(), old.user_id)
      loop
        perform public.create_system_notification(
          old.workspace_id,
          v_admin.user_id,
          auth.uid(),
          'team',
          'Team member removed',
          format('%s (%s) was removed from the workspace.', coalesce(v_member_label, 'A member'), old.role),
          'member',
          old.id,
          'member-removed-' || old.id::text
        );
      end loop;
    end if;
    return old;
  end if;

  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_notify_workspace_member_change on public.workspace_members;
create trigger trg_notify_workspace_member_change
  after insert or update or delete on public.workspace_members
  for each row
  execute function public.notify_on_workspace_member_change();

-- 3. Trigger for campaign creation and status changes
create or replace function public.notify_on_campaign_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_member record;
  v_actor uuid;
  v_title text;
  v_message text;
  v_dedupe text;
begin
  v_actor := coalesce(auth.uid(), new.created_by);

  if tg_op = 'INSERT' then
    v_title := 'New campaign created';
    v_message := format('Campaign "%s" was created (%s).', new.name, new.status);
    v_dedupe := 'campaign-created-' || new.id::text;
  elsif tg_op = 'UPDATE' and old.status is distinct from new.status then
    v_title := 'Campaign status updated';
    v_message := format('Campaign "%s" changed status from %s to %s.', new.name, old.status, new.status);
    v_dedupe := 'campaign-status-' || new.id::text || '-' || new.status || '-' || to_char(timezone('utc'::text, now()), 'YYYYMMDDHH24MISS');
  else
    return new;
  end if;

  for v_member in
    select m.user_id
    from public.workspace_members m
    where m.workspace_id = new.workspace_id
      and m.status = 'Active'
      and m.user_id is distinct from v_actor
  loop
    perform public.create_system_notification(
      new.workspace_id,
      v_member.user_id,
      v_actor,
      'campaign',
      v_title,
      v_message,
      'campaign',
      new.id,
      v_dedupe
    );
  end loop;

  return new;
end;
$$;

drop trigger if exists trg_notify_campaign_event on public.campaigns;
create trigger trg_notify_campaign_event
  after insert or update on public.campaigns
  for each row
  execute function public.notify_on_campaign_event();

-- 4. Trigger for scheduled content events on calendar_events
create or replace function public.notify_on_calendar_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_member record;
  v_actor uuid;
  v_title text;
  v_message text;
  v_dedupe text;
begin
  v_actor := coalesce(auth.uid(), new.created_by);

  if tg_op = 'INSERT' and new.status = 'Scheduled' then
    v_title := 'Content scheduled';
    v_message := format('"%s" was scheduled for %s%s.', new.title, new.scheduled_date::text, case when new.scheduled_time <> '' then ' at ' || new.scheduled_time else '' end);
    v_dedupe := 'calendar-scheduled-' || new.id::text;
  elsif tg_op = 'UPDATE' and old.status is distinct from 'Scheduled' and new.status = 'Scheduled' then
    v_title := 'Content scheduled';
    v_message := format('"%s" was marked Scheduled for %s%s.', new.title, new.scheduled_date::text, case when new.scheduled_time <> '' then ' at ' || new.scheduled_time else '' end);
    v_dedupe := 'calendar-rescheduled-' || new.id::text || '-' || to_char(timezone('utc'::text, now()), 'YYYYMMDDHH24MISS');
  else
    return new;
  end if;

  for v_member in
    select m.user_id
    from public.workspace_members m
    where m.workspace_id = new.workspace_id
      and m.status = 'Active'
      and m.user_id is distinct from v_actor
  loop
    perform public.create_system_notification(
      new.workspace_id,
      v_member.user_id,
      v_actor,
      'calendar',
      v_title,
      v_message,
      'calendar_event',
      new.id,
      v_dedupe
    );
  end loop;

  return new;
end;
$$;

drop trigger if exists trg_notify_calendar_event on public.calendar_events;
create trigger trg_notify_calendar_event
  after insert or update on public.calendar_events
  for each row
  execute function public.notify_on_calendar_event();

-- Enable Supabase Realtime on notifications when publication is configured
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    execute 'alter publication supabase_realtime add table public.notifications';
  end if;
exception
  when duplicate_object then
    null;
end $$;
