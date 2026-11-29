-- Phase 4: Notification Reliability, Post-Invite Registration Trigger, Deduplication Scoped Uniqueness & Server-Side Validation

-- 1. Reliable workspace-scoped deduplication uniqueness strategy
drop index if exists public.notifications_recipient_dedupe_uidx;
create unique index if not exists notifications_workspace_recipient_dedupe_uidx
  on public.notifications (workspace_id, recipient_id, dedupe_key)
  where dedupe_key is not null;

-- Enforce valid timestamp ordering at the table level
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'notifications_timestamps_order_chk'
      and conrelid = 'public.notifications'::regclass
  ) then
    alter table public.notifications
      add constraint notifications_timestamps_order_chk
      check (read_at is null or read_at >= created_at) not valid;
  end if;
end $$;

-- 2. Tighten column-level grants & enforce server-authoritative timestamps and immutable fields
revoke all on public.notifications from anon, authenticated;
grant select, update (is_read), delete on public.notifications to authenticated;

create or replace function public.set_notifications_timestamps()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  if new.is_read = true and (old.is_read is distinct from true) then
    new.read_at = timezone('utc'::text, now());
  elsif new.is_read = true and old.is_read = true then
    new.read_at = coalesce(old.read_at, timezone('utc'::text, now()));
  elsif new.is_read = false then
    new.read_at = null;
  end if;
  return new;
end;
$$;

create or replace function public.protect_notification_immutable_columns()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_setting('app.internal_notification_write', true) is distinct from 'on' then
    if new.id is distinct from old.id
      or new.workspace_id is distinct from old.workspace_id
      or new.recipient_id is distinct from old.recipient_id
      or new.actor_id is distinct from old.actor_id
      or new.type is distinct from old.type
      or new.title is distinct from old.title
      or new.message is distinct from old.message
      or new.entity_type is distinct from old.entity_type
      or new.entity_id is distinct from old.entity_id
      or new.dedupe_key is distinct from old.dedupe_key
      or new.created_at is distinct from old.created_at then
      raise exception 'Only notification read status may be updated';
    end if;
  end if;
  return new;
end;
$$;

-- 3. Harden create_system_notification with workspace-scoped conflict target and validation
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
declare
  v_clean_title text;
  v_clean_message text;
  v_clean_dedupe text;
begin
  if p_recipient_id is null or p_workspace_id is null then
    return;
  end if;

  if p_type not in ('invitation', 'team', 'campaign', 'calendar') then
    raise exception 'Invalid notification type';
  end if;

  v_clean_title := left(trim(coalesce(p_title, '')), 160);
  v_clean_message := left(trim(coalesce(p_message, '')), 1000);
  v_clean_dedupe := nullif(trim(coalesce(p_dedupe_key, '')), '');

  if v_clean_title = '' or v_clean_message = '' then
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
    v_clean_title,
    v_clean_message,
    p_entity_type,
    p_entity_id,
    v_clean_dedupe
  )
  on conflict (workspace_id, recipient_id, dedupe_key)
  where dedupe_key is not null
  do nothing;
end;
$$;

-- 4. Fix invitation notifications for existing users AND users who register after an invitation is created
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
    if new.expires_at > timezone('utc'::text, now()) then
      select u.id into v_invitee_id
      from auth.users u
      where lower(trim(coalesce(u.email, ''))) = lower(trim(new.invited_email))
      limit 1;

      if v_invitee_id is not null and v_invitee_id is distinct from new.invited_by then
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

create or replace function public.notify_pending_invitations_for_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clean_email text;
  v_inv record;
begin
  v_clean_email := nullif(lower(trim(coalesce(new.email, ''))), '');
  if v_clean_email is null then
    return new;
  end if;

  for v_inv in
    select
      wi.id,
      wi.workspace_id,
      wi.invited_by,
      wi.role,
      w.name as workspace_name
    from public.workspace_invitations wi
    join public.workspaces w on w.id = wi.workspace_id
    where wi.status = 'Pending'
      and wi.expires_at > timezone('utc'::text, now())
      and lower(trim(wi.invited_email)) = v_clean_email
      and wi.invited_by is distinct from new.id
  loop
    perform public.create_system_notification(
      v_inv.workspace_id,
      new.id,
      v_inv.invited_by,
      'invitation',
      'Workspace invitation received',
      format('You have been invited to join %s as %s.', coalesce(v_inv.workspace_name, 'a workspace'), v_inv.role),
      'invitation',
      v_inv.id,
      'inv-created-' || v_inv.id::text
    );
  end loop;

  return new;
end;
$$;

drop trigger if exists trg_notify_pending_invitations_on_auth_user on auth.users;
create trigger trg_notify_pending_invitations_on_auth_user
  after insert or update of email, email_confirmed_at on auth.users
  for each row
  execute function public.notify_pending_invitations_for_user();

-- Idempotent backfill for users who already registered after an invitation was created
do $$
declare
  v_row record;
begin
  for v_row in
    select
      u.id as recipient_id,
      wi.id as invitation_id,
      wi.workspace_id,
      wi.invited_by,
      wi.role,
      w.name as workspace_name
    from public.workspace_invitations wi
    join public.workspaces w on w.id = wi.workspace_id
    join auth.users u
      on lower(trim(coalesce(u.email, ''))) = lower(trim(wi.invited_email))
    where wi.status = 'Pending'
      and wi.expires_at > timezone('utc'::text, now())
      and wi.invited_by is distinct from u.id
  loop
    perform public.create_system_notification(
      v_row.workspace_id,
      v_row.recipient_id,
      v_row.invited_by,
      'invitation',
      'Workspace invitation received',
      format('You have been invited to join %s as %s.', coalesce(v_row.workspace_name, 'a workspace'), v_row.role),
      'invitation',
      v_row.invitation_id,
      'inv-created-' || v_row.invitation_id::text
    );
  end loop;
end $$;

-- 5. Eliminate second-level dedupe key collisions on repeated role, campaign, and calendar state transitions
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
  v_dedupe text;
begin
  if tg_op = 'INSERT' then
    select coalesce(nullif(trim(p.full_name), ''), p.email, 'A new member')
    into v_member_label
    from public.profiles p
    where p.id = new.user_id;

    v_dedupe := 'member-joined-' || new.id::text;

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
        v_dedupe
      );
    end loop;
    return new;
  end if;

  if tg_op = 'UPDATE' and old.role is distinct from new.role then
    if auth.uid() is distinct from new.user_id then
      v_dedupe := 'member-role-' || new.id::text || '-' || old.role || '->' || new.role || '-' ||
        to_char(clock_timestamp() at time zone 'utc', 'YYYYMMDDHH24MISSUS') || '-' || txid_current()::text;
      perform public.create_system_notification(
        new.workspace_id,
        new.user_id,
        auth.uid(),
        'team',
        'Workspace role updated',
        format('Your workspace role was updated from %s to %s.', old.role, new.role),
        'member',
        new.id,
        v_dedupe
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

      v_dedupe := 'member-removed-' || old.id::text;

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
          v_dedupe
        );
      end loop;
    end if;
    return old;
  end if;

  return coalesce(new, old);
end;
$$;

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
    v_dedupe := 'campaign-status-' || new.id::text || '-' || old.status || '->' || new.status || '-' ||
      to_char(clock_timestamp() at time zone 'utc', 'YYYYMMDDHH24MISSUS') || '-' || txid_current()::text;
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
    v_dedupe := 'calendar-rescheduled-' || new.id::text || '-' || old.status || '->' || new.status || '-' ||
      to_char(clock_timestamp() at time zone 'utc', 'YYYYMMDDHH24MISSUS') || '-' || txid_current()::text;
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

-- 6. Server-side scoped mark-all-read RPC (strictly recipient + workspace scoped)
create or replace function public.mark_workspace_notifications_read(
  p_workspace_id uuid default null
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_updated integer;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if p_workspace_id is not null then
    if not public.is_workspace_member(p_workspace_id) then
      raise exception 'Not authorized to update notifications for this workspace';
    end if;

    update public.notifications n
    set is_read = true
    where n.recipient_id = v_user_id
      and n.workspace_id = p_workspace_id
      and n.is_read = false;
  else
    update public.notifications n
    set is_read = true
    where n.recipient_id = v_user_id
      and n.type = 'invitation'
      and n.is_read = false
      and public.can_access_notification(n.recipient_id, n.workspace_id, n.type, n.entity_id);
  end if;

  get diagnostics v_updated = row_count;
  return v_updated;
end;
$$;

-- 7. Function execution privileges
revoke all on function public.set_notifications_timestamps() from public, anon, authenticated;
revoke all on function public.protect_notification_immutable_columns() from public, anon, authenticated;
revoke all on function public.create_system_notification(uuid, uuid, uuid, text, text, text, text, uuid, text) from public, anon, authenticated;
revoke all on function public.notify_on_workspace_invitation() from public, anon, authenticated;
revoke all on function public.notify_pending_invitations_for_user() from public, anon, authenticated;
revoke all on function public.notify_on_workspace_member_change() from public, anon, authenticated;
revoke all on function public.notify_on_campaign_event() from public, anon, authenticated;
revoke all on function public.notify_on_calendar_event() from public, anon, authenticated;

revoke all on function public.mark_workspace_notifications_read(uuid) from public, anon;
grant execute on function public.mark_workspace_notifications_read(uuid) to authenticated;
