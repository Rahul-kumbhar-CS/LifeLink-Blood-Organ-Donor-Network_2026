-- ============================================================================
-- LifeLink – Atomic Initial Super Admin Bootstrap Migration (003_atomic_admin_bootstrap.sql)
-- Additive migration: preserves all existing tables, policies, and admin_roles rows.
-- ============================================================================

-- Atomic one-time bootstrap RPC for assigning the very first super_admin.
-- Uses a transaction-level advisory lock so concurrent callers serialize cleanly
-- and at most one bootstrap transaction can insert when zero active admins exist.
create or replace function public.claim_initial_super_admin(
  p_user_id uuid,
  p_assigned_district text default 'All Districts'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_active_admin_count bigint;
  v_district text;
  v_inserted_role jsonb;
begin
  if p_user_id is null then
    return jsonb_build_object(
      'ok', false,
      'code', 'INVALID_USER',
      'error', 'Authenticated user ID is required.'
    );
  end if;

  -- Serialize all concurrent bootstrap attempts until transaction commit/rollback
  perform pg_advisory_xact_lock(7429183650192837);

  -- Ensure target profile exists (required by admin_roles.user_id FK)
  if not exists (
    select 1 from public.profiles where id = p_user_id
  ) then
    return jsonb_build_object(
      'ok', false,
      'code', 'PROFILE_NOT_FOUND',
      'error', 'User profile record does not exist yet.'
    );
  end if;

  -- Re-check active administrator count inside the serialized transaction
  select count(*)
  into v_active_admin_count
  from public.admin_roles
  where is_active = true;

  if coalesce(v_active_admin_count, 0) > 0 then
    return jsonb_build_object(
      'ok', false,
      'code', 'ADMIN_ALREADY_EXISTS',
      'error', 'An active administrator already exists for this platform.'
    );
  end if;

  -- Reject if the user already has a revoked/inactive admin_roles row
  if exists (
    select 1 from public.admin_roles where user_id = p_user_id
  ) then
    return jsonb_build_object(
      'ok', false,
      'code', 'ADMIN_ROLE_CONFLICT',
      'error', 'An administrator record already exists for this account.'
    );
  end if;

  v_district := coalesce(nullif(btrim(p_assigned_district), ''), 'All Districts');

  insert into public.admin_roles (
    user_id,
    role_level,
    assigned_district,
    is_active
  )
  values (
    p_user_id,
    'super_admin',
    v_district,
    true
  )
  returning to_jsonb(admin_roles.*) into v_inserted_role;

  update public.profiles
  set role = 'admin',
      updated_at = now()
  where id = p_user_id;

  if not found then
    raise exception 'Failed to update profiles.role for user %', p_user_id;
  end if;

  return jsonb_build_object(
    'ok', true,
    'code', 'BOOTSTRAP_SUCCEEDED',
    'adminRole', v_inserted_role,
    'message', 'Initial super administrator role assigned successfully.'
  );
exception
  when unique_violation then
    return jsonb_build_object(
      'ok', false,
      'code', 'ADMIN_ROLE_CONFLICT',
      'error', 'An administrator record already exists.'
    );
end;
$$;

-- Strictly lock down execution: only trusted server-side service_role may execute
revoke all on function public.claim_initial_super_admin(uuid, text) from public, anon, authenticated;
grant execute on function public.claim_initial_super_admin(uuid, text) to service_role;
