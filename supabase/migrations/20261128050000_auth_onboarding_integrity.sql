-- Phase 2: Authentication, Onboarding, Verified Email Enforcement & Profile Integrity

create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- 1. Helper returning the caller's verified email (NULL if unauthenticated or unverified)
create or replace function public.get_verified_auth_email()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select nullif(lower(trim(u.email)), '')
  from auth.users u
  where u.id = auth.uid()
    and u.email_confirmed_at is not null
    and nullif(trim(coalesce(u.email, '')), '') is not null;
$$;

revoke all on function public.get_verified_auth_email() from public;
grant execute on function public.get_verified_auth_email() to authenticated;

-- 2. Idempotent auth.users -> public.profiles sync trigger (never overwrites workspace_id or role)
create or replace function public.handle_auth_user_profile_sync()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
  v_full_name text;
begin
  v_email := nullif(lower(trim(coalesce(new.email, ''))), '');
  v_full_name := nullif(
    trim(
      coalesce(
        new.raw_user_meta_data ->> 'full_name',
        new.raw_user_meta_data ->> 'name',
        ''
      )
    ),
    ''
  );

  perform set_config('app.internal_membership_sync', 'on', true);

  insert into public.profiles (id, email, full_name)
  values (new.id, v_email, v_full_name)
  on conflict (id) do update
  set
    email = coalesce(excluded.email, public.profiles.email),
    full_name = coalesce(nullif(trim(public.profiles.full_name), ''), excluded.full_name);

  return new;
end;
$$;

revoke all on function public.handle_auth_user_profile_sync() from public;

drop trigger if exists trg_sync_profile_from_auth_user on auth.users;
create trigger trg_sync_profile_from_auth_user
  after insert or update of email, raw_user_meta_data on auth.users
  for each row
  execute function public.handle_auth_user_profile_sync();

-- Backfill any existing auth.users rows missing profiles safely without altering workspace_id/role
do $$
begin
  perform set_config('app.internal_membership_sync', 'on', true);

  insert into public.profiles (id, email, full_name)
  select
    u.id,
    nullif(lower(trim(coalesce(u.email, ''))), ''),
    nullif(
      trim(
        coalesce(
          u.raw_user_meta_data ->> 'full_name',
          u.raw_user_meta_data ->> 'name',
          ''
        )
      ),
      ''
    )
  from auth.users u
  on conflict (id) do update
  set
    email = coalesce(excluded.email, public.profiles.email),
    full_name = coalesce(nullif(trim(public.profiles.full_name), ''), excluded.full_name);
end $$;

-- 3. Preserve multi-workspace relationships on membership changes
create or replace function public.sync_profile_from_workspace_member()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_fallback_workspace_id uuid;
  v_fallback_role text;
begin
  perform set_config('app.internal_membership_sync', 'on', true);

  if tg_op = 'DELETE' then
    select m.workspace_id, m.role
    into v_fallback_workspace_id, v_fallback_role
    from public.workspace_members m
    where m.user_id = old.user_id
      and m.workspace_id <> old.workspace_id
      and m.status = 'Active'
    order by m.joined_at asc
    limit 1;

    update public.profiles
    set workspace_id = v_fallback_workspace_id,
        role = coalesce(v_fallback_role, 'Viewer')
    where id = old.user_id
      and workspace_id = old.workspace_id;

    return old;
  end if;

  if new.status = 'Active' then
    update public.profiles p
    set workspace_id = new.workspace_id,
        role = new.role
    where p.id = new.user_id
      and (
        p.workspace_id is null
        or p.workspace_id = new.workspace_id
        or not exists (
          select 1
          from public.workspace_members m
          where m.workspace_id = p.workspace_id
            and m.user_id = new.user_id
            and m.status = 'Active'
        )
      );
  else
    select m.workspace_id, m.role
    into v_fallback_workspace_id, v_fallback_role
    from public.workspace_members m
    where m.user_id = new.user_id
      and m.workspace_id <> new.workspace_id
      and m.status = 'Active'
    order by m.joined_at asc
    limit 1;

    update public.profiles
    set workspace_id = v_fallback_workspace_id,
        role = coalesce(v_fallback_role, 'Viewer')
    where id = new.user_id
      and workspace_id = new.workspace_id;
  end if;

  return new;
end;
$$;

-- 4. Transactional & idempotent workspace onboarding RPC
create or replace function public.complete_workspace_onboarding(
  p_workspace_name text,
  p_industry text default '',
  p_description text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_user_email text;
  v_user_name text;
  v_clean_name text;
  v_clean_industry text;
  v_clean_description text;
  v_existing_workspace_id uuid;
  v_existing_role text;
  v_workspace_id uuid;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Authentication required to complete workspace onboarding';
  end if;

  v_clean_name := trim(coalesce(p_workspace_name, ''));
  v_clean_industry := trim(coalesce(p_industry, ''));
  v_clean_description := trim(coalesce(p_description, ''));

  if char_length(v_clean_name) < 2 or char_length(v_clean_name) > 120 then
    raise exception 'Workspace name must be between 2 and 120 characters';
  end if;

  if char_length(v_clean_industry) > 120 then
    raise exception 'Industry must be 120 characters or fewer';
  end if;

  if char_length(v_clean_description) > 2000 then
    raise exception 'Business description must be 2000 characters or fewer';
  end if;

  select
    nullif(lower(trim(coalesce(u.email, ''))), ''),
    nullif(trim(coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', '')), '')
  into v_user_email, v_user_name
  from auth.users u
  where u.id = v_user_id;

  perform set_config('app.internal_membership_sync', 'on', true);

  -- Ensure profile exists and serialize concurrent onboarding submissions per user
  insert into public.profiles (id, email, full_name)
  values (v_user_id, v_user_email, v_user_name)
  on conflict (id) do update
  set email = coalesce(excluded.email, public.profiles.email);

  select p.workspace_id
  into v_existing_workspace_id
  from public.profiles p
  where p.id = v_user_id
  for update;

  if v_existing_workspace_id is not null and exists (
    select 1
    from public.workspace_members m
    where m.workspace_id = v_existing_workspace_id
      and m.user_id = v_user_id
      and m.status = 'Active'
  ) then
    return v_existing_workspace_id;
  end if;

  select m.workspace_id, m.role
  into v_existing_workspace_id, v_existing_role
  from public.workspace_members m
  where m.user_id = v_user_id
    and m.status = 'Active'
  order by m.joined_at asc
  limit 1;

  if v_existing_workspace_id is not null then
    update public.profiles
    set workspace_id = v_existing_workspace_id,
        role = coalesce(v_existing_role, 'Owner')
    where id = v_user_id;

    return v_existing_workspace_id;
  end if;

  insert into public.workspaces (name, industry, description)
  values (v_clean_name, v_clean_industry, v_clean_description)
  returning id into v_workspace_id;

  insert into public.workspace_members (workspace_id, user_id, role, status)
  values (v_workspace_id, v_user_id, 'Owner', 'Active');

  update public.profiles
  set workspace_id = v_workspace_id,
      role = 'Owner'
  where id = v_user_id;

  return v_workspace_id;
end;
$$;

revoke all on function public.complete_workspace_onboarding(text, text, text) from public;
grant execute on function public.complete_workspace_onboarding(text, text, text) to authenticated;

-- 5. Enforce verified email on invitation visibility & acceptance + UPSERT missing profile safely
drop policy if exists "Workspace admins can view invitations" on public.workspace_invitations;
create policy "Workspace admins can view invitations"
  on public.workspace_invitations
  for select
  to authenticated
  using (
    public.get_workspace_role(workspace_id) in ('Owner', 'Admin')
    or (
      public.get_verified_auth_email() is not null
      and lower(trim(invited_email)) = public.get_verified_auth_email()
      and status = 'Pending'
    )
  );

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
        and public.get_verified_auth_email() is not null
        and exists (
          select 1
          from public.workspace_invitations wi
          where wi.id = p_entity_id
            and wi.workspace_id = p_workspace_id
            and lower(trim(wi.invited_email)) = public.get_verified_auth_email()
        )
      )
    );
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
  v_user_name text;
  v_email_confirmed_at timestamp with time zone;
  v_token_hash text;
  v_inv public.workspace_invitations%rowtype;
  v_has_other_active_workspace boolean;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'You must be signed in to accept an invitation';
  end if;

  select
    nullif(lower(trim(coalesce(u.email, ''))), ''),
    u.email_confirmed_at,
    nullif(trim(coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', '')), '')
  into v_user_email, v_email_confirmed_at, v_user_name
  from auth.users u
  where u.id = v_user_id;

  if v_user_email is null then
    raise exception 'Authenticated user email could not be found';
  end if;

  if v_email_confirmed_at is null then
    raise exception 'Please verify your email address before accepting a workspace invitation';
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

  if lower(trim(v_inv.invited_email)) <> v_user_email then
    raise exception 'This invitation was issued for a different email address';
  end if;

  perform set_config('app.internal_membership_sync', 'on', true);

  insert into public.workspace_members (workspace_id, user_id, role, status)
  values (v_inv.workspace_id, v_user_id, v_inv.role, 'Active')
  on conflict (workspace_id, user_id)
  do update set role = excluded.role, status = 'Active';

  select exists (
    select 1
    from public.profiles p
    join public.workspace_members m
      on m.workspace_id = p.workspace_id
     and m.user_id = p.id
    where p.id = v_user_id
      and p.workspace_id is not null
      and p.workspace_id <> v_inv.workspace_id
      and m.status = 'Active'
  ) into v_has_other_active_workspace;

  insert into public.profiles (id, email, full_name, workspace_id, role)
  values (v_user_id, v_user_email, v_user_name, v_inv.workspace_id, v_inv.role)
  on conflict (id) do update
  set
    email = coalesce(excluded.email, public.profiles.email),
    full_name = coalesce(nullif(trim(public.profiles.full_name), ''), excluded.full_name),
    workspace_id = case
      when not v_has_other_active_workspace then v_inv.workspace_id
      else public.profiles.workspace_id
    end,
    role = case
      when not v_has_other_active_workspace then v_inv.role
      else public.profiles.role
    end;

  update public.workspace_invitations
  set status = 'Accepted',
      accepted_at = timezone('utc'::text, now()),
      accepted_by = v_user_id
  where id = v_inv.id;

  return query
  select v_inv.workspace_id, v_inv.role, 'Accepted'::text;
end;
$$;
