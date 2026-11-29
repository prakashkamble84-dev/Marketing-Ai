-- Phase 3: Unified RLS, Authoritative Membership Authorization, Grants & Database Security Hardening

-- 1. Idempotent backfill & cleanup before removing legacy profiles fallback
insert into public.workspace_members (workspace_id, user_id, role, status)
select
  p.workspace_id,
  p.id,
  case
    when p.role in ('Owner', 'Admin', 'Editor', 'Viewer') then p.role
    else 'Viewer'
  end,
  'Active'
from public.profiles p
join public.workspaces w on w.id = p.workspace_id
join auth.users u on u.id = p.id
where p.workspace_id is not null
on conflict (workspace_id, user_id) do nothing;

do $$
begin
  perform set_config('app.internal_membership_sync', 'on', true);

  update public.profiles p
  set
    workspace_id = next_active.workspace_id,
    role = coalesce(next_active.role, 'Viewer')
  from (
    select
      p2.id as user_id,
      (
        select m2.workspace_id
        from public.workspace_members m2
        where m2.user_id = p2.id
          and m2.status = 'Active'
        order by m2.joined_at asc
        limit 1
      ) as workspace_id,
      (
        select m2.role
        from public.workspace_members m2
        where m2.user_id = p2.id
          and m2.status = 'Active'
        order by m2.joined_at asc
        limit 1
      ) as role
    from public.profiles p2
    where p2.workspace_id is not null
      and not exists (
        select 1
        from public.workspace_members m
        where m.workspace_id = p2.workspace_id
          and m.user_id = p2.id
          and m.status = 'Active'
      )
  ) next_active
  where p.id = next_active.user_id;
end $$;

-- 2. Authoritative membership & role helpers (workspace_members with status = 'Active' only)
create or replace function public.is_workspace_member(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    auth.uid() is not null
    and p_workspace_id is not null
    and exists (
      select 1
      from public.workspace_members m
      where m.workspace_id = p_workspace_id
        and m.user_id = auth.uid()
        and m.status = 'Active'
    );
$$;

create or replace function public.get_workspace_role(p_workspace_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select m.role
  from public.workspace_members m
  where auth.uid() is not null
    and p_workspace_id is not null
    and m.workspace_id = p_workspace_id
    and m.user_id = auth.uid()
    and m.status = 'Active'
  limit 1;
$$;

-- 3. Trigger function hardening (safe search_path, immutable ownership & membership protection)
create or replace function public.set_content_assets_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

create or replace function public.set_campaigns_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

create or replace function public.set_calendar_events_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

create or replace function public.set_workspaces_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

create or replace function public.set_workspace_members_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

create or replace function public.set_workspace_invitations_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

create or replace function public.protect_profile_membership_columns()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_setting('app.internal_membership_sync', true) is distinct from 'on' then
    if new.workspace_id is distinct from old.workspace_id
      or new.role is distinct from old.role
      or new.email is distinct from old.email then
      raise exception 'Direct modification of workspace_id, role, or email on profiles is not permitted';
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.protect_workspace_immutable_ownership()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.workspace_id is distinct from old.workspace_id
    or new.created_by is distinct from old.created_by then
    raise exception 'Reassigning workspace ownership or creator is not permitted';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_content_assets_immutable_ownership on public.content_assets;
create trigger trg_content_assets_immutable_ownership
  before update on public.content_assets
  for each row
  execute function public.protect_workspace_immutable_ownership();

drop trigger if exists trg_campaigns_immutable_ownership on public.campaigns;
create trigger trg_campaigns_immutable_ownership
  before update on public.campaigns
  for each row
  execute function public.protect_workspace_immutable_ownership();

drop trigger if exists trg_calendar_events_immutable_ownership on public.calendar_events;
create trigger trg_calendar_events_immutable_ownership
  before update on public.calendar_events
  for each row
  execute function public.protect_workspace_immutable_ownership();

create or replace function public.set_notifications_timestamps()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  if new.is_read = true and (old.is_read is distinct from true) then
    new.read_at = timezone('utc'::text, now());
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

-- 4. Harden invitation creation & revocation RPCs
create or replace function public.create_workspace_invitation(
  p_workspace_id uuid,
  p_email text,
  p_role text
)
returns table (
  id uuid,
  workspace_id uuid,
  invited_email text,
  role text,
  status text,
  invited_by uuid,
  expires_at timestamp with time zone,
  created_at timestamp with time zone,
  invite_token text
)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_actor_role text;
  v_clean_email text;
  v_raw_token text;
  v_token_hash text;
  v_inv public.workspace_invitations%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  v_actor_role := public.get_workspace_role(p_workspace_id);
  if v_actor_role not in ('Owner', 'Admin') then
    raise exception 'Only workspace Owners and Admins can send invitations';
  end if;

  if p_role not in ('Admin', 'Editor', 'Viewer') then
    raise exception 'Invalid invitation role';
  end if;

  if v_actor_role = 'Admin' and p_role = 'Admin' then
    raise exception 'Only a workspace Owner can invite Admins';
  end if;

  v_clean_email := lower(trim(coalesce(p_email, '')));
  if char_length(v_clean_email) < 5 or position('@' in v_clean_email) <= 1 then
    raise exception 'Please provide a valid email address';
  end if;

  if exists (
    select 1
    from public.workspace_members m
    left join public.profiles p on p.id = m.user_id
    left join auth.users u on u.id = m.user_id
    where m.workspace_id = p_workspace_id
      and m.status = 'Active'
      and lower(coalesce(nullif(trim(p.email), ''), nullif(trim(u.email), ''), '')) = v_clean_email
  ) then
    raise exception 'This user is already a member of the workspace';
  end if;

  update public.workspace_invitations
  set status = 'Expired'
  where workspace_invitations.workspace_id = p_workspace_id
    and lower(workspace_invitations.invited_email) = v_clean_email
    and workspace_invitations.status = 'Pending'
    and workspace_invitations.expires_at <= timezone('utc'::text, now());

  if exists (
    select 1
    from public.workspace_invitations wi
    where wi.workspace_id = p_workspace_id
      and lower(wi.invited_email) = v_clean_email
      and wi.status = 'Pending'
  ) then
    raise exception 'A pending invitation already exists for this email address';
  end if;

  v_raw_token := encode(gen_random_bytes(32), 'hex');
  v_token_hash := encode(digest(v_raw_token, 'sha256'), 'hex');

  insert into public.workspace_invitations (
    workspace_id,
    invited_email,
    role,
    status,
    invited_by,
    token_hash
  )
  values (
    p_workspace_id,
    v_clean_email,
    p_role,
    'Pending',
    auth.uid(),
    v_token_hash
  )
  returning * into v_inv;

  return query
  select
    v_inv.id,
    v_inv.workspace_id,
    v_inv.invited_email,
    v_inv.role,
    v_inv.status,
    v_inv.invited_by,
    v_inv.expires_at,
    v_inv.created_at,
    v_raw_token;
end;
$$;

create or replace function public.revoke_workspace_invitation(p_invitation_id uuid)
returns table (
  id uuid,
  workspace_id uuid,
  invited_email text,
  role text,
  status text,
  revoked_at timestamp with time zone
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inv public.workspace_invitations%rowtype;
  v_actor_role text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select * into v_inv
  from public.workspace_invitations wi
  where wi.id = p_invitation_id
  for update;

  if v_inv.id is null then
    raise exception 'Invitation not found';
  end if;

  v_actor_role := public.get_workspace_role(v_inv.workspace_id);
  if v_actor_role not in ('Owner', 'Admin') then
    raise exception 'Only workspace Owners and Admins can revoke invitations';
  end if;

  if v_inv.status = 'Accepted' then
    raise exception 'Cannot revoke an invitation that has already been accepted';
  elsif v_inv.status = 'Revoked' then
    raise exception 'This invitation has already been revoked';
  elsif v_inv.status = 'Expired' or v_inv.expires_at <= timezone('utc'::text, now()) then
    if v_inv.status = 'Pending' then
      update public.workspace_invitations
      set status = 'Expired'
      where workspace_invitations.id = p_invitation_id;
    end if;
    raise exception 'Cannot revoke an invitation that has already expired';
  elsif v_inv.status <> 'Pending' then
    raise exception 'Only pending invitations can be revoked';
  end if;

  return query
  update public.workspace_invitations wi
  set status = 'Revoked',
      revoked_at = timezone('utc'::text, now())
  where wi.id = p_invitation_id
    and wi.status = 'Pending'
  returning wi.id, wi.workspace_id, wi.invited_email, wi.role, wi.status, wi.revoked_at;

  if not found then
    raise exception 'Invitation could not be revoked because its status changed';
  end if;
end;
$$;

-- 5. Unified RLS policies across all workspace-scoped tables

-- profiles (self + shared active-workspace teammates; no recursion)
drop policy if exists "Workspace members can view teammate profiles" on public.profiles;
create policy "Workspace members can view teammate profiles"
  on public.profiles
  for select
  to authenticated
  using (
    auth.uid() = id
    or exists (
      select 1
      from public.workspace_members m
      where m.user_id = profiles.id
        and m.status = 'Active'
        and public.is_workspace_member(m.workspace_id)
    )
  );

drop policy if exists "Users can update their own profile details" on public.profiles;
create policy "Users can update their own profile details"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- content_assets (unified helper policies; Viewers read-only)
drop policy if exists "Workspace members can view content assets" on public.content_assets;
create policy "Workspace members can view content assets"
  on public.content_assets
  for select
  to authenticated
  using (public.is_workspace_member(workspace_id));

drop policy if exists "Workspace editors can create content assets" on public.content_assets;
create policy "Workspace editors can create content assets"
  on public.content_assets
  for insert
  to authenticated
  with check (
    created_by = auth.uid()
    and public.get_workspace_role(workspace_id) in ('Owner', 'Admin', 'Editor')
  );

drop policy if exists "Workspace editors can update content assets" on public.content_assets;
create policy "Workspace editors can update content assets"
  on public.content_assets
  for update
  to authenticated
  using (public.get_workspace_role(workspace_id) in ('Owner', 'Admin', 'Editor'))
  with check (public.get_workspace_role(workspace_id) in ('Owner', 'Admin', 'Editor'));

drop policy if exists "Workspace editors can delete content assets" on public.content_assets;
create policy "Workspace editors can delete content assets"
  on public.content_assets
  for delete
  to authenticated
  using (public.get_workspace_role(workspace_id) in ('Owner', 'Admin', 'Editor'));

-- campaigns (unified helper policies; Viewers read-only)
drop policy if exists "Workspace members can view campaigns" on public.campaigns;
create policy "Workspace members can view campaigns"
  on public.campaigns
  for select
  to authenticated
  using (public.is_workspace_member(workspace_id));

drop policy if exists "Workspace editors can create campaigns" on public.campaigns;
create policy "Workspace editors can create campaigns"
  on public.campaigns
  for insert
  to authenticated
  with check (
    created_by = auth.uid()
    and public.get_workspace_role(workspace_id) in ('Owner', 'Admin', 'Editor')
  );

drop policy if exists "Workspace editors can update campaigns" on public.campaigns;
create policy "Workspace editors can update campaigns"
  on public.campaigns
  for update
  to authenticated
  using (public.get_workspace_role(workspace_id) in ('Owner', 'Admin', 'Editor'))
  with check (public.get_workspace_role(workspace_id) in ('Owner', 'Admin', 'Editor'));

drop policy if exists "Workspace editors can delete campaigns" on public.campaigns;
create policy "Workspace editors can delete campaigns"
  on public.campaigns
  for delete
  to authenticated
  using (public.get_workspace_role(workspace_id) in ('Owner', 'Admin', 'Editor'));

-- calendar_events (unified helper policies + same-workspace linked campaign/asset validation)
drop policy if exists "Workspace members can view calendar events" on public.calendar_events;
create policy "Workspace members can view calendar events"
  on public.calendar_events
  for select
  to authenticated
  using (public.is_workspace_member(workspace_id));

drop policy if exists "Workspace editors can create calendar events" on public.calendar_events;
create policy "Workspace editors can create calendar events"
  on public.calendar_events
  for insert
  to authenticated
  with check (
    created_by = auth.uid()
    and public.get_workspace_role(workspace_id) in ('Owner', 'Admin', 'Editor')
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
  using (public.get_workspace_role(workspace_id) in ('Owner', 'Admin', 'Editor'))
  with check (
    public.get_workspace_role(workspace_id) in ('Owner', 'Admin', 'Editor')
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
  using (public.get_workspace_role(workspace_id) in ('Owner', 'Admin', 'Editor'));

-- 6. Least-privilege table and column grants (revoke anon entirely; restrict authenticated)
revoke all on public.workspaces from anon, authenticated;
grant select, update (name, industry, description) on public.workspaces to authenticated;

revoke all on public.profiles from anon, authenticated;
grant select, update (full_name) on public.profiles to authenticated;

revoke all on public.workspace_members from anon, authenticated;
grant select on public.workspace_members to authenticated;

revoke all on public.workspace_invitations from anon, authenticated;
grant select (
  id,
  workspace_id,
  invited_email,
  role,
  status,
  invited_by,
  expires_at,
  accepted_at,
  accepted_by,
  revoked_at,
  created_at,
  updated_at
) on public.workspace_invitations to authenticated;

revoke all on public.content_assets from anon, authenticated;
grant select, insert, update, delete on public.content_assets to authenticated;

revoke all on public.campaigns from anon, authenticated;
grant select, insert, update, delete on public.campaigns to authenticated;

revoke all on public.calendar_events from anon, authenticated;
grant select, insert, update, delete on public.calendar_events to authenticated;

revoke all on public.notifications from anon, authenticated;
grant select, update (is_read, read_at), delete on public.notifications to authenticated;

-- 7. Function execution privileges (revoke PUBLIC/anon on all RPCs & trigger functions)
revoke all on function public.set_content_assets_updated_at() from public, anon, authenticated;
revoke all on function public.set_campaigns_updated_at() from public, anon, authenticated;
revoke all on function public.set_calendar_events_updated_at() from public, anon, authenticated;
revoke all on function public.validate_calendar_event_workspace_links() from public, anon, authenticated;
revoke all on function public.set_workspaces_updated_at() from public, anon, authenticated;
revoke all on function public.set_workspace_members_updated_at() from public, anon, authenticated;
revoke all on function public.prevent_last_workspace_owner_loss() from public, anon, authenticated;
revoke all on function public.protect_profile_membership_columns() from public, anon, authenticated;
revoke all on function public.sync_profile_from_workspace_member() from public, anon, authenticated;
revoke all on function public.set_workspace_invitations_updated_at() from public, anon, authenticated;
revoke all on function public.protect_workspace_immutable_ownership() from public, anon, authenticated;
revoke all on function public.set_notifications_timestamps() from public, anon, authenticated;
revoke all on function public.protect_notification_immutable_columns() from public, anon, authenticated;
revoke all on function public.create_system_notification(uuid, uuid, uuid, text, text, text, text, uuid, text) from public, anon, authenticated;
revoke all on function public.notify_on_workspace_invitation() from public, anon, authenticated;
revoke all on function public.notify_on_workspace_member_change() from public, anon, authenticated;
revoke all on function public.notify_on_campaign_event() from public, anon, authenticated;
revoke all on function public.notify_on_calendar_event() from public, anon, authenticated;
revoke all on function public.handle_auth_user_profile_sync() from public, anon, authenticated;

revoke all on function public.is_workspace_member(uuid) from public, anon;
revoke all on function public.get_workspace_role(uuid) from public, anon;
revoke all on function public.get_verified_auth_email() from public, anon;
revoke all on function public.can_access_notification(uuid, uuid, text, uuid) from public, anon;
revoke all on function public.list_workspace_members(uuid) from public, anon;
revoke all on function public.update_workspace_member_role(uuid, uuid, text) from public, anon;
revoke all on function public.remove_workspace_member(uuid, uuid) from public, anon;
revoke all on function public.create_workspace_invitation(uuid, text, text) from public, anon;
revoke all on function public.revoke_workspace_invitation(uuid) from public, anon;
revoke all on function public.accept_workspace_invitation(text, uuid) from public, anon;
revoke all on function public.complete_workspace_onboarding(text, text, text) from public, anon;

grant execute on function public.is_workspace_member(uuid) to authenticated;
grant execute on function public.get_workspace_role(uuid) to authenticated;
grant execute on function public.get_verified_auth_email() to authenticated;
grant execute on function public.can_access_notification(uuid, uuid, text, uuid) to authenticated;
grant execute on function public.list_workspace_members(uuid) to authenticated;
grant execute on function public.update_workspace_member_role(uuid, uuid, text) to authenticated;
grant execute on function public.remove_workspace_member(uuid, uuid) to authenticated;
grant execute on function public.create_workspace_invitation(uuid, text, text) to authenticated;
grant execute on function public.revoke_workspace_invitation(uuid) to authenticated;
grant execute on function public.accept_workspace_invitation(text, uuid) to authenticated;
grant execute on function public.complete_workspace_onboarding(text, text, text) to authenticated;

-- 8. Missing performance & foreign-key indexes
create index if not exists profiles_workspace_id_idx
  on public.profiles (workspace_id)
  where workspace_id is not null;

create index if not exists workspace_members_user_id_idx
  on public.workspace_members (user_id, status, workspace_id);

create index if not exists calendar_events_campaign_id_idx
  on public.calendar_events (campaign_id)
  where campaign_id is not null;

create index if not exists calendar_events_content_asset_id_idx
  on public.calendar_events (content_asset_id)
  where content_asset_id is not null;

create index if not exists workspace_invitations_pending_lower_email_idx
  on public.workspace_invitations (lower(trim(invited_email)))
  where status = 'Pending';
