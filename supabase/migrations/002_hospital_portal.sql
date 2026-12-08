-- ============================================================================
-- LifeLink – Hospital Portal Migration (002_hospital_portal.sql)
-- Additive schema for Hospitals, Hospital Staff, RBAC, Triggers & RLS
-- Safe to run on top of existing schema without dropping data
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. HOSPITALS TABLE
create table if not exists public.hospitals (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles(id) on delete cascade,
  hospital_name text not null check (char_length(trim(hospital_name)) >= 2),
  registration_number text not null unique check (char_length(trim(registration_number)) >= 3),
  hospital_type text not null check (
    hospital_type in ('government', 'private', 'trust_ngo', 'blood_bank', 'medical_college', 'phc_chc')
  ),
  address text not null check (char_length(trim(address)) >= 5),
  city text not null check (char_length(trim(city)) >= 2),
  district text not null check (char_length(trim(district)) >= 2),
  state text not null default 'Karnataka' check (char_length(trim(state)) >= 2),
  pin_code text not null check (pin_code ~ '^[1-9][0-9]{5}$'),
  official_email text not null check (official_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  contact_number text not null check (contact_number ~ '^([6-9][0-9]{9}|0[0-9]{9,11})$'),
  authorized_rep_name text not null check (char_length(trim(authorized_rep_name)) >= 2),
  authorized_rep_designation text not null check (char_length(trim(authorized_rep_designation)) >= 2),
  verification_status text not null default 'pending' check (
    verification_status in ('pending', 'approved', 'rejected', 'suspended')
  ),
  can_publish_inventory boolean not null default false,
  verification_notes text,
  verified_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. HOSPITAL STAFF TABLE
create table if not exists public.hospital_staff (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospitals(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  designation text not null check (char_length(trim(designation)) >= 2),
  staff_role text not null default 'hospital_admin' check (
    staff_role in ('hospital_admin', 'blood_bank_officer', 'coordinator')
  ),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (hospital_id, user_id)
);

-- Indexes for regional lookups and staff authorization checks
create index if not exists idx_hospitals_status_district
  on public.hospitals (verification_status, state, district);
create index if not exists idx_hospitals_created_by
  on public.hospitals (created_by);
create index if not exists idx_hospital_staff_user
  on public.hospital_staff (user_id, is_active);

-- 3. SHARED UPDATED_AT HELPER & TRIGGERS
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public, anon;

drop trigger if exists trg_hospitals_updated_at on public.hospitals;
create trigger trg_hospitals_updated_at
  before update on public.hospitals
  for each row execute function public.set_updated_at();

drop trigger if exists trg_hospital_staff_updated_at on public.hospital_staff;
create trigger trg_hospital_staff_updated_at
  before update on public.hospital_staff
  for each row execute function public.set_updated_at();

-- 4. SECURITY DEFINER RBAC HELPERS (Avoids RLS infinite recursion)
-- Uses existing public.admin_roles (user_id, role_level = 'super_admin', is_active = true).
-- Restricts authenticated callers from probing arbitrary user IDs via direct RPC.
create or replace function public.is_super_admin(check_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1
    from public.admin_roles ar
    where ar.user_id = check_uid
      and ar.role_level = 'super_admin'
      and ar.is_active = true
      and (auth.uid() is null or check_uid = auth.uid())
  );
$$;

revoke all on function public.is_super_admin(uuid) from public, anon;
grant execute on function public.is_super_admin(uuid) to authenticated, service_role;

create or replace function public.is_hospital_staff(check_hospital_id uuid, check_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1
    from public.hospital_staff hs
    where hs.hospital_id = check_hospital_id
      and hs.user_id = check_uid
      and hs.is_active = true
      and (
        auth.uid() is null
        or check_uid = auth.uid()
        or public.is_super_admin(auth.uid())
      )
  );
$$;

revoke all on function public.is_hospital_staff(uuid, uuid) from public, anon;
grant execute on function public.is_hospital_staff(uuid, uuid) to authenticated, service_role;

-- 5. PROTECT VERIFICATION, OWNERSHIP, LICENSE & PUBLISHING FLAGS FROM NON-SUPER-ADMINS
create or replace function public.protect_hospital_verification_cols()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  is_non_privileged_caller boolean;
begin
  is_non_privileged_caller :=
    (auth.uid() is not null or coalesce(auth.role(), '') = 'authenticated')
    and coalesce(auth.role(), '') <> 'service_role'
    and not public.is_super_admin(auth.uid());

  if tg_op = 'INSERT' then
    if is_non_privileged_caller then
      if auth.uid() is not null then
        new.created_by := auth.uid();
      end if;
      new.verification_status := 'pending';
      new.can_publish_inventory := false;
      new.verification_notes := null;
      new.verified_by := null;
      new.verified_at := null;
    end if;
    if new.verification_status <> 'approved' then
      new.can_publish_inventory := false;
    end if;
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if is_non_privileged_caller then
      new.created_by := old.created_by;
      new.registration_number := old.registration_number;
      new.verification_status := old.verification_status;
      new.can_publish_inventory := old.can_publish_inventory;
      new.verification_notes := old.verification_notes;
      new.verified_by := old.verified_by;
      new.verified_at := old.verified_at;
    end if;
    if new.verification_status <> 'approved' then
      new.can_publish_inventory := false;
    end if;
    return new;
  end if;

  return new;
end;
$$;

revoke all on function public.protect_hospital_verification_cols() from public, anon;

drop trigger if exists trg_protect_hospital_verification on public.hospitals;
create trigger trg_protect_hospital_verification
  before insert or update on public.hospitals
  for each row execute function public.protect_hospital_verification_cols();

-- Auto-register creator as primary hospital_admin in hospital_staff on hospital creation
create or replace function public.handle_new_hospital()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  insert into public.hospital_staff (
    hospital_id,
    user_id,
    full_name,
    designation,
    staff_role,
    is_active
  )
  values (
    new.id,
    new.created_by,
    new.authorized_rep_name,
    new.authorized_rep_designation,
    'hospital_admin',
    true
  )
  on conflict (hospital_id, user_id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_hospital() from public, anon;

drop trigger if exists on_hospital_created on public.hospitals;
create trigger on_hospital_created
  after insert on public.hospitals
  for each row execute function public.handle_new_hospital();

-- 6. LEAST-PRIVILEGE GRANTS
grant usage on schema public to anon, authenticated, service_role;
grant all privileges on public.hospitals, public.hospital_staff to service_role;

revoke all on public.hospitals from public, anon;
revoke all on public.hospital_staff from public, anon;

grant select, insert, update on public.hospitals to authenticated;
grant select, insert, update on public.hospital_staff to authenticated;

-- 7. PUBLIC VERIFIED HOSPITALS DIRECTORY RPC (Strictly approved hospitals only, non-PII)
create or replace function public.get_verified_hospitals(
  p_state text default null,
  p_district text default null
)
returns table (
  id uuid,
  hospital_name text,
  hospital_type text,
  city text,
  district text,
  state text,
  verification_status text,
  can_publish_inventory boolean,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select
    h.id,
    h.hospital_name,
    h.hospital_type,
    h.city,
    h.district,
    h.state,
    h.verification_status,
    h.can_publish_inventory,
    h.created_at
  from public.hospitals h
  where h.verification_status = 'approved'
    and (nullif(pg_catalog.btrim(p_state), '') is null or h.state ilike '%' || pg_catalog.btrim(p_state) || '%')
    and (nullif(pg_catalog.btrim(p_district), '') is null or h.district ilike '%' || pg_catalog.btrim(p_district) || '%')
  order by h.hospital_name asc
  limit 100;
$$;

revoke all on function public.get_verified_hospitals(text, text) from public;
grant execute on function public.get_verified_hospitals(text, text) to anon, authenticated, service_role;

-- 8. ROW LEVEL SECURITY (RLS) POLICIES
alter table public.hospitals enable row level security;
alter table public.hospital_staff enable row level security;

-- HOSPITALS POLICIES
drop policy if exists "Hospital staff read own hospital; super admins read all" on public.hospitals;
create policy "Hospital staff read own hospital; super admins read all"
  on public.hospitals for select
  to authenticated
  using (
    created_by = auth.uid()
    or public.is_hospital_staff(id, auth.uid())
    or public.is_super_admin(auth.uid())
  );

drop policy if exists "Authenticated users can register own pending hospital" on public.hospitals;
create policy "Authenticated users can register own pending hospital"
  on public.hospitals for insert
  to authenticated
  with check (
    auth.uid() = created_by
    and verification_status = 'pending'
    and can_publish_inventory = false
  );

drop policy if exists "Hospital staff update own hospital profile; super admins verify" on public.hospitals;
create policy "Hospital staff update own hospital profile; super admins verify"
  on public.hospitals for update
  to authenticated
  using (
    public.is_hospital_staff(id, auth.uid())
    or public.is_super_admin(auth.uid())
  )
  with check (
    public.is_hospital_staff(id, auth.uid())
    or public.is_super_admin(auth.uid())
  );

-- HOSPITAL STAFF POLICIES
drop policy if exists "Staff read own hospital staff; super admins read all" on public.hospital_staff;
create policy "Staff read own hospital staff; super admins read all"
  on public.hospital_staff for select
  to authenticated
  using (
    user_id = auth.uid()
    or public.is_hospital_staff(hospital_id, auth.uid())
    or public.is_super_admin(auth.uid())
  );

drop policy if exists "Hospital creator or super admin can add staff" on public.hospital_staff;
drop policy if exists "Only super admins can insert hospital_staff" on public.hospital_staff;
create policy "Only super admins can insert hospital_staff"
  on public.hospital_staff for insert
  to authenticated
  with check (public.is_super_admin(auth.uid()));

drop policy if exists "Only super admins can update hospital_staff" on public.hospital_staff;
create policy "Only super admins can update hospital_staff"
  on public.hospital_staff for update
  to authenticated
  using (public.is_super_admin(auth.uid()))
  with check (public.is_super_admin(auth.uid()));
