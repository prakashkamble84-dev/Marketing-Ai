-- Module 19: Team & Workspace Membership, Invitations, and Role-Based Authorization

create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- 1. Extend workspaces with business/team settings metadata
alter table public.workspaces
  add column if not exists industry text not null default '' check (char_length(industry) <= 120),
  add column if not exists description text not null default '' check (char_length(description) <= 2000),
  add column if not exists updated_at timestamp with time zone not null default timezone('utc'::text, now());

create or replace function public.set_workspaces_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

drop trigger if exists trg_workspaces_updated_at on public.workspaces;
create trigger trg_workspaces_updated_at
  before update on public.workspaces
  for each row
  execute function public.set_workspaces_updated_at();

-- 2. Workspace memberships table (source of truth for workspace roles & membership status)
create table if not exists public.workspace_members (
  id uuid default extensions.uuid_generate_v4() primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'Viewer' check (role in ('Owner', 'Admin', 'Editor', 'Viewer')),
  status text not null default 'Active' check (status in ('Active', 'Suspended')),
  joined_at timestamp with time zone not null default timezone('utc'::text, now()),
  updated_at timestamp with time zone not null default timezone('utc'::text, now()),
  unique (workspace_id, user_id)
);

create index if not exists workspace_members_workspace_joined_idx
  on public.workspace_members (workspace_id, joined_at asc);

create or replace function public.set_workspace_members_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

drop trigger if exists trg_workspace_members_updated_at on public.workspace_members;
create trigger trg_workspace_members_updated_at
  before update on public.workspace_members
  for each row
  execute function public.set_workspace_members_updated_at();

-- Backfill existing workspace assignments from profiles safely
insert into public.workspace_members (workspace_id, user_id, role, status)
select
  p.workspace_id,
  p.id,
  coalesce(nullif(p.role, ''), 'Viewer'),
  'Active'
from public.profiles p
where p.workspace_id is not null
on conflict (workspace_id, user_id) do nothing;

-- Prevent deleting or demoting the last active Owner of an existing workspace
create or replace function public.prevent_last_workspace_owner_loss()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_workspace_exists boolean;
  v_other_owners integer;
begin
  if tg_op = 'DELETE' then
    if old.role = 'Owner' and old.status = 'Active' then
      select exists (
        select 1 from public.workspaces w where w.id = old.workspace_id
      ) into v_workspace_exists;

      if v_workspace_exists then
        select count(*) into v_other_owners
        from public.workspace_members m
        where m.workspace_id = old.workspace_id
          and m.id <> old.id
          and m.role = 'Owner'
          and m.status = 'Active';

        if v_other_owners = 0 then
          raise exception 'Cannot remove the last Owner from the workspace';
        end if;
      end if;
    end if;
    return old;
  end if;

  if tg_op = 'UPDATE' then
    if old.role = 'Owner' and old.status = 'Active' and (new.role <> 'Owner' or new.status <> 'Active') then
      select count(*) into v_other_owners
      from public.workspace_members m
      where m.workspace_id = old.workspace_id
        and m.id <> old.id
        and m.role = 'Owner'
        and m.status = 'Active';

      if v_other_owners = 0 then
        raise exception 'Cannot demote or deactivate the last Owner of the workspace';
      end if;
    end if;
    return new;
  end if;

  return null;
end;
$$;

drop trigger if exists trg_prevent_last_workspace_owner_loss on public.workspace_members;
create trigger trg_prevent_last_workspace_owner_loss
  before update or delete on public.workspace_members
  for each row
  execute function public.prevent_last_workspace_owner_loss();

-- Protect profiles.workspace_id and profiles.role from direct client escalation
create or replace function public.protect_profile_membership_columns()
returns trigger
language plpgsql
as $$
begin
  if current_setting('app.internal_membership_sync', true) is distinct from 'on' then
    if new.workspace_id is distinct from old.workspace_id or new.role is distinct from old.role then
      raise exception 'Direct modification of workspace_id or role on profiles is not permitted';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_membership_columns on public.profiles;
create trigger trg_protect_profile_membership_columns
  before update on public.profiles
  for each row
  execute function public.protect_profile_membership_columns();

-- Keep profiles.workspace_id and profiles.role synchronized with workspace_members
create or replace function public.sync_profile_from_workspace_member()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform set_config('app.internal_membership_sync', 'on', true);

  if tg_op = 'DELETE' then
    update public.profiles
    set workspace_id = null,
        role = 'Viewer'
    where id = old.user_id
      and workspace_id = old.workspace_id;
    return old;
  end if;

  update public.profiles
  set workspace_id = new.workspace_id,
      role = case when new.status = 'Active' then new.role else 'Viewer' end
  where id = new.user_id
    and (workspace_id is null or workspace_id = new.workspace_id);

  return new;
end;
$$;

drop trigger if exists trg_sync_profile_from_workspace_member on public.workspace_members;
create trigger trg_sync_profile_from_workspace_member
  after insert or update or delete on public.workspace_members
  for each row
  execute function public.sync_profile_from_workspace_member();

-- 3. Non-recursive RLS helper functions
create or replace function public.is_workspace_member(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.workspace_members m
    where m.workspace_id = p_workspace_id
      and m.user_id = auth.uid()
      and m.status = 'Active'
  )
  or exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.workspace_id = p_workspace_id
  );
$$;

create or replace function public.get_workspace_role(p_workspace_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select m.role
      from public.workspace_members m
      where m.workspace_id = p_workspace_id
        and m.user_id = auth.uid()
        and m.status = 'Active'
      limit 1
    ),
    (
      select p.role
      from public.profiles p
      where p.id = auth.uid()
        and p.workspace_id = p_workspace_id
      limit 1
    )
  );
$$;

-- 4. Invitations table (token_hash stored as SHA-256 hex digest; raw token never persisted)
create table if not exists public.workspace_invitations (
  id uuid default extensions.uuid_generate_v4() primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  invited_email text not null check (char_length(trim(invited_email)) between 5 and 320 and position('@' in invited_email) > 1),
  role text not null default 'Editor' check (role in ('Admin', 'Editor', 'Viewer')),
  status text not null default 'Pending' check (status in ('Pending', 'Accepted', 'Revoked', 'Expired')),
  invited_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamp with time zone not null default (timezone('utc'::text, now()) + interval '7 days'),
  accepted_at timestamp with time zone,
  accepted_by uuid references auth.users(id) on delete set null,
  revoked_at timestamp with time zone,
  created_at timestamp with time zone not null default timezone('utc'::text, now()),
  updated_at timestamp with time zone not null default timezone('utc'::text, now())
);

create unique index if not exists workspace_invitations_pending_email_uidx
  on public.workspace_invitations (workspace_id, lower(invited_email))
  where status = 'Pending';

create index if not exists workspace_invitations_workspace_created_idx
  on public.workspace_invitations (workspace_id, created_at desc);

create or replace function public.set_workspace_invitations_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

drop trigger if exists trg_workspace_invitations_updated_at on public.workspace_invitations;
create trigger trg_workspace_invitations_updated_at
  before update on public.workspace_invitations
  for each row
  execute function public.set_workspace_invitations_updated_at();

-- 5. Enable & harden RLS on workspaces, profiles, workspace_members, workspace_invitations
alter table public.workspaces enable row level security;
alter table public.profiles enable row level security;
alter table public.workspace_members enable row level security;
alter table public.workspace_invitations enable row level security;

-- Workspaces policies
drop policy if exists "Users can view their own workspace" on public.workspaces;
create policy "Users can view their own workspace"
  on public.workspaces
  for select
  to authenticated
  using (public.is_workspace_member(id));

drop policy if exists "Workspace owners and admins can update workspace" on public.workspaces;
create policy "Workspace owners and admins can update workspace"
  on public.workspaces
  for update
  to authenticated
  using (public.get_workspace_role(id) in ('Owner', 'Admin'))
  with check (public.get_workspace_role(id) in ('Owner', 'Admin'));

-- Profiles policies (same-workspace read, self full_name-only update via trigger protection)
drop policy if exists "Users can view their own profile" on public.profiles;
drop policy if exists "Workspace members can view teammate profiles" on public.profiles;
create policy "Workspace members can view teammate profiles"
  on public.profiles
  for select
  to authenticated
  using (
    auth.uid() = id
    or (workspace_id is not null and public.is_workspace_member(workspace_id))
  );

drop policy if exists "Users can update their own profile details" on public.profiles;
create policy "Users can update their own profile details"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Workspace members policies (read-only via table; mutations strictly via SECURITY DEFINER RPCs)
drop policy if exists "Workspace members can view team memberships" on public.workspace_members;
create policy "Workspace members can view team memberships"
  on public.workspace_members
  for select
  to authenticated
  using (public.is_workspace_member(workspace_id));

-- Workspace invitations policies (token_hash column excluded via column privileges)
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

drop policy if exists "Workspace admins can view invitations" on public.workspace_invitations;
create policy "Workspace admins can view invitations"
  on public.workspace_invitations
  for select
  to authenticated
  using (
    public.get_workspace_role(workspace_id) in ('Owner', 'Admin')
    or (
      lower(invited_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      and status = 'Pending'
    )
  );

-- 6. Server-side SECURITY DEFINER RPC functions for membership & invitation operations

create or replace function public.list_workspace_members(p_workspace_id uuid)
returns table (
  id uuid,
  workspace_id uuid,
  user_id uuid,
  email text,
  full_name text,
  role text,
  status text,
  joined_at timestamp with time zone
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_workspace_member(p_workspace_id) then
    raise exception 'Not authorized to view members of this workspace';
  end if;

  return query
  select
    m.id,
    m.workspace_id,
    m.user_id,
    coalesce(p.email, '')::text as email,
    coalesce(nullif(trim(p.full_name), ''), split_part(coalesce(p.email, 'Member'), '@', 1))::text as full_name,
    m.role,
    m.status,
    m.joined_at
  from public.workspace_members m
  left join public.profiles p on p.id = m.user_id
  where m.workspace_id = p_workspace_id
  order by
    case m.role
      when 'Owner' then 1
      when 'Admin' then 2
      when 'Editor' then 3
      else 4
    end,
    m.joined_at asc;
end;
$$;

create or replace function public.update_workspace_member_role(
  p_workspace_id uuid,
  p_target_user_id uuid,
  p_new_role text
)
returns table (
  id uuid,
  workspace_id uuid,
  user_id uuid,
  role text,
  status text,
  joined_at timestamp with time zone
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_role text;
  v_target_role text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if p_new_role not in ('Owner', 'Admin', 'Editor', 'Viewer') then
    raise exception 'Invalid workspace role';
  end if;

  v_actor_role := public.get_workspace_role(p_workspace_id);
  if v_actor_role not in ('Owner', 'Admin') then
    raise exception 'Only workspace Owners and Admins can update member roles';
  end if;

  select m.role into v_target_role
  from public.workspace_members m
  where m.workspace_id = p_workspace_id
    and m.user_id = p_target_user_id;

  if v_target_role is null then
    raise exception 'Workspace member not found';
  end if;

  if v_actor_role = 'Admin' then
    if v_target_role in ('Owner', 'Admin') then
      raise exception 'Admins cannot modify Owner or other Admin roles';
    end if;
    if p_new_role in ('Owner', 'Admin') then
      raise exception 'Only a workspace Owner can assign Owner or Admin roles';
    end if;
  end if;

  return query
  update public.workspace_members m
  set role = p_new_role
  where m.workspace_id = p_workspace_id
    and m.user_id = p_target_user_id
  returning m.id, m.workspace_id, m.user_id, m.role, m.status, m.joined_at;
end;
$$;

create or replace function public.remove_workspace_member(
  p_workspace_id uuid,
  p_target_user_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_role text;
  v_target_role text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  v_actor_role := public.get_workspace_role(p_workspace_id);
  if v_actor_role not in ('Owner', 'Admin') then
    raise exception 'Only workspace Owners and Admins can remove members';
  end if;

  select m.role into v_target_role
  from public.workspace_members m
  where m.workspace_id = p_workspace_id
    and m.user_id = p_target_user_id;

  if v_target_role is null then
    raise exception 'Workspace member not found';
  end if;

  if v_actor_role = 'Admin' and v_target_role in ('Owner', 'Admin') then
    raise exception 'Admins cannot remove Owners or other Admins';
  end if;

  delete from public.workspace_members m
  where m.workspace_id = p_workspace_id
    and m.user_id = p_target_user_id;
end;
$$;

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
    join public.profiles p on p.id = m.user_id
    where m.workspace_id = p_workspace_id
      and lower(coalesce(p.email, '')) = v_clean_email
  ) then
    raise exception 'This user is already a member of the workspace';
  end if;

  -- Expire stale pending invites for this email before creating a fresh one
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
  v_workspace_id uuid;
  v_actor_role text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select wi.workspace_id into v_workspace_id
  from public.workspace_invitations wi
  where wi.id = p_invitation_id;

  if v_workspace_id is null then
    raise exception 'Invitation not found';
  end if;

  v_actor_role := public.get_workspace_role(v_workspace_id);
  if v_actor_role not in ('Owner', 'Admin') then
    raise exception 'Only workspace Owners and Admins can revoke invitations';
  end if;

  return query
  update public.workspace_invitations wi
  set status = 'Revoked',
      revoked_at = timezone('utc'::text, now())
  where wi.id = p_invitation_id
    and wi.status = 'Pending'
  returning wi.id, wi.workspace_id, wi.invited_email, wi.role, wi.status, wi.revoked_at;
end;
$$;

create or replace function public.accept_workspace_invitation(
  p_token text default null,
  p_invitation_id uuid default null
)
returns table (
  workspace_id uuid,
  role text,
  status text
)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user_id uuid;
  v_user_email text;
  v_token_hash text;
  v_inv public.workspace_invitations%rowtype;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'You must be signed in to accept an invitation';
  end if;

  select lower(u.email) into v_user_email
  from auth.users u
  where u.id = v_user_id;

  if v_user_email is null or v_user_email = '' then
    raise exception 'Authenticated user email could not be verified';
  end if;

  if p_token is not null and trim(p_token) <> '' then
    v_token_hash := encode(digest(trim(p_token), 'sha256'), 'hex');
    select * into v_inv
    from public.workspace_invitations wi
    where wi.token_hash = v_token_hash
    limit 1;
  elsif p_invitation_id is not null then
    select * into v_inv
    from public.workspace_invitations wi
    where wi.id = p_invitation_id
    limit 1;
  else
    raise exception 'Invitation token or ID is required';
  end if;

  if v_inv.id is null then
    raise exception 'Invitation not found or invalid token';
  end if;

  if v_inv.status <> 'Pending' then
    raise exception 'This invitation is no longer pending (status: %)', v_inv.status;
  end if;

  if v_inv.expires_at <= timezone('utc'::text, now()) then
    update public.workspace_invitations
    set status = 'Expired'
    where id = v_inv.id;
    raise exception 'This invitation has expired';
  end if;

  if lower(v_inv.invited_email) <> v_user_email then
    raise exception 'This invitation was issued for a different email address';
  end if;

  perform set_config('app.internal_membership_sync', 'on', true);

  insert into public.workspace_members (workspace_id, user_id, role, status)
  values (v_inv.workspace_id, v_user_id, v_inv.role, 'Active')
  on conflict (workspace_id, user_id)
  do update set role = excluded.role, status = 'Active';

  update public.profiles
  set workspace_id = v_inv.workspace_id,
      role = v_inv.role
  where id = v_user_id;

  update public.workspace_invitations
  set status = 'Accepted',
      accepted_at = timezone('utc'::text, now()),
      accepted_by = v_user_id
  where id = v_inv.id;

  return query
  select v_inv.workspace_id, v_inv.role, 'Accepted'::text;
end;
$$;

revoke all on function public.is_workspace_member(uuid) from public;
revoke all on function public.get_workspace_role(uuid) from public;
revoke all on function public.list_workspace_members(uuid) from public;
revoke all on function public.update_workspace_member_role(uuid, uuid, text) from public;
revoke all on function public.remove_workspace_member(uuid, uuid) from public;
revoke all on function public.create_workspace_invitation(uuid, text, text) from public;
revoke all on function public.revoke_workspace_invitation(uuid) from public;
revoke all on function public.accept_workspace_invitation(text, uuid) from public;

grant execute on function public.is_workspace_member(uuid) to authenticated;
grant execute on function public.get_workspace_role(uuid) to authenticated;
grant execute on function public.list_workspace_members(uuid) to authenticated;
grant execute on function public.update_workspace_member_role(uuid, uuid, text) to authenticated;
grant execute on function public.remove_workspace_member(uuid, uuid) to authenticated;
grant execute on function public.create_workspace_invitation(uuid, text, text) to authenticated;
grant execute on function public.revoke_workspace_invitation(uuid) to authenticated;
grant execute on function public.accept_workspace_invitation(text, uuid) to authenticated;
