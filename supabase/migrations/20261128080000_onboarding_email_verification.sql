
CREATE OR REPLACE FUNCTION public.complete_workspace_onboarding(
  p_workspace_name text,
  p_industry text DEFAULT '',
  p_description text DEFAULT ''
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user_id uuid;
  v_user_email text;
  v_user_name text;
  v_email_confirmed_at timestamptz;
  v_clean_name text;
  v_clean_industry text;
  v_clean_description text;
  v_existing_workspace_id uuid;
  v_existing_role text;
  v_workspace_id uuid;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to complete workspace onboarding';
  END IF;

  -- Require verified email before allowing workspace creation.
  SELECT
    nullif(lower(trim(coalesce(u.email, ''))), ''),
    nullif(trim(coalesce(
      u.raw_user_meta_data ->> 'full_name',
      u.raw_user_meta_data ->> 'name',
      ''
    )), ''),
    u.email_confirmed_at
  INTO v_user_email, v_user_name, v_email_confirmed_at
  FROM auth.users u
  WHERE u.id = v_user_id;

  IF v_email_confirmed_at IS NULL THEN
    RAISE EXCEPTION 'Please verify your email address before completing workspace onboarding';
  END IF;

  v_clean_name := trim(coalesce(p_workspace_name, ''));
  v_clean_industry := trim(coalesce(p_industry, ''));
  v_clean_description := trim(coalesce(p_description, ''));

  IF char_length(v_clean_name) < 2 OR char_length(v_clean_name) > 120 THEN
    RAISE EXCEPTION 'Workspace name must be between 2 and 120 characters';
  END IF;

  IF char_length(v_clean_industry) > 120 THEN
    RAISE EXCEPTION 'Industry must be 120 characters or fewer';
  END IF;

  IF char_length(v_clean_description) > 2000 THEN
    RAISE EXCEPTION 'Business description must be 2000 characters or fewer';
  END IF;

  PERFORM set_config('app.internal_membership_sync', 'on', true);

  -- Ensure profile exists and serialize concurrent onboarding submissions per user.
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (v_user_id, v_user_email, v_user_name)
  ON CONFLICT (id) DO UPDATE
  SET email = coalesce(excluded.email, public.profiles.email);

  SELECT p.workspace_id
  INTO v_existing_workspace_id
  FROM public.profiles p
  WHERE p.id = v_user_id
  FOR UPDATE;

  IF v_existing_workspace_id IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.workspace_members m
    WHERE m.workspace_id = v_existing_workspace_id
      AND m.user_id = v_user_id
      AND m.status = 'Active'
  ) THEN
    RETURN v_existing_workspace_id;
  END IF;

  SELECT m.workspace_id, m.role
  INTO v_existing_workspace_id, v_existing_role
  FROM public.workspace_members m
  WHERE m.user_id = v_user_id
    AND m.status = 'Active'
  ORDER BY m.joined_at ASC
  LIMIT 1;

  IF v_existing_workspace_id IS NOT NULL THEN
    UPDATE public.profiles
    SET workspace_id = v_existing_workspace_id,
        role = coalesce(v_existing_role, 'Owner')
    WHERE id = v_user_id;

    RETURN v_existing_workspace_id;
  END IF;

  INSERT INTO public.workspaces (name, industry, description)
  VALUES (v_clean_name, v_clean_industry, v_clean_description)
  RETURNING id INTO v_workspace_id;

  INSERT INTO public.workspace_members (workspace_id, user_id, role, status)
  VALUES (v_workspace_id, v_user_id, 'Owner', 'Active');

  UPDATE public.profiles
  SET workspace_id = v_workspace_id,
      role = 'Owner'
  WHERE id = v_user_id;

  RETURN v_workspace_id;
END;
$function$;
