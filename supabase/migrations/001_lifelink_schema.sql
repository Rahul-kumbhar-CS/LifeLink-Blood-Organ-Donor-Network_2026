-- ============================================================================
-- LifeLink – Blood & Organ Donor Network
-- Complete Supabase PostgreSQL Schema, Constraints, Triggers & RLS Policies
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  email text not null,
  phone text check (phone is null or phone ~ '^[6-9][0-9]{9}$'),
  role text not null default 'user' check (role in ('user', 'donor', 'admin')),
  preferred_language text not null default 'en' check (preferred_language in ('en', 'kn')),
  state text default 'Karnataka',
  district text,
  village_city text,
  is_suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. ADMIN ROLES (Created early so RLS helper can reference it)
create table if not exists public.admin_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  role_level text not null default 'panchayat_admin' check (role_level in ('super_admin', 'panchayat_admin', 'moderator')),
  assigned_district text,
  granted_by uuid references public.profiles(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. DONOR PROFILES
create table if not exists public.donor_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  display_name text not null,
  age integer not null check (age >= 18 and age <= 65),
  gender text check (gender is null or gender in ('male', 'female', 'other', 'prefer_not_to_say')),
  blood_group text not null check (blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  mobile_number text not null unique check (mobile_number ~ '^[6-9][0-9]{9}$'),
  email text not null,
  state text not null,
  district text not null,
  village_city text not null,
  latitude double precision,
  longitude double precision,
  is_available boolean not null default true,
  whatsapp_consent boolean not null default false,
  phone_share_consent boolean not null default false,
  data_consent boolean not null check (data_consent = true),
  verification_status text not null default 'pending' check (verification_status in ('pending', 'approved', 'rejected', 'suspended')),
  is_reported boolean not null default false,
  report_reason text,
  last_donated_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. BLOOD REQUESTS
create table if not exists public.blood_requests (
  id uuid primary key default gen_random_uuid(),
  requester_user_id uuid not null references public.profiles(id) on delete cascade,
  patient_name text not null check (char_length(trim(patient_name)) >= 2),
  required_blood_group text not null check (required_blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  units_requested integer not null check (units_requested >= 1 and units_requested <= 20),
  hospital_name text not null check (char_length(trim(hospital_name)) >= 2),
  hospital_location text not null,
  state text not null default 'Karnataka',
  district text not null,
  village_city text,
  required_date date not null,
  emergency_priority text not null default 'urgent' check (emergency_priority in ('critical', 'urgent', 'normal')),
  contact_person_name text not null,
  contact_number text not null check (contact_number ~ '^[6-9][0-9]{9}$'),
  additional_info text,
  status text not null default 'active' check (status in ('active', 'fulfilled', 'closed', 'expired')),
  is_reported boolean not null default false,
  report_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. DONOR RESPONSES
create table if not exists public.donor_responses (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.blood_requests(id) on delete cascade,
  donor_id uuid not null references public.donor_profiles(id) on delete cascade,
  responder_user_id uuid not null references public.profiles(id) on delete cascade,
  message text,
  consent_to_share_contact boolean not null default false,
  status text not null default 'pledged' check (status in ('pledged', 'connected', 'completed', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (request_id, donor_id)
);

-- 6. ORGAN INTEREST (Awareness & Voluntary Interest Only - No Matching)
create table if not exists public.organ_interest (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  age integer not null check (age >= 18 and age <= 100),
  email text not null,
  mobile_number text not null check (mobile_number ~ '^[6-9][0-9]{9}$'),
  state text not null,
  district text not null,
  village_city text,
  organs_of_interest text[] not null default '{}',
  awareness_notes text,
  notto_guided boolean not null default true,
  consent_given boolean not null check (consent_given = true),
  created_at timestamptz not null default now()
);

-- 7. CONTACT REQUESTS (Privacy-Preserving Donor Contact + General Contact Us)
create table if not exists public.contact_requests (
  id uuid primary key default gen_random_uuid(),
  request_type text not null default 'donor_contact' check (request_type in ('donor_contact', 'general_inquiry')),
  donor_id uuid references public.donor_profiles(id) on delete cascade,
  blood_request_id uuid references public.blood_requests(id) on delete set null,
  requester_user_id uuid references public.profiles(id) on delete set null,
  requester_name text not null check (char_length(trim(requester_name)) >= 2),
  requester_email text,
  requester_phone text check (requester_phone is null or requester_phone ~ '^[6-9][0-9]{9}$'),
  subject text,
  message text not null check (char_length(trim(message)) >= 5),
  donor_approved boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined', 'resolved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for fast regional and blood group queries
create index if not exists idx_donor_profiles_search
  on public.donor_profiles (blood_group, state, district, is_available, verification_status);
create index if not exists idx_blood_requests_active
  on public.blood_requests (status, required_blood_group, district, required_date);
create index if not exists idx_donor_responses_request
  on public.donor_responses (request_id, donor_id);
create index if not exists idx_contact_requests_donor
  on public.contact_requests (donor_id, status);

-- Updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_donor_profiles_updated_at on public.donor_profiles;
create trigger trg_donor_profiles_updated_at before update on public.donor_profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_blood_requests_updated_at on public.blood_requests;
create trigger trg_blood_requests_updated_at before update on public.blood_requests
  for each row execute function public.set_updated_at();

drop trigger if exists trg_donor_responses_updated_at on public.donor_responses;
create trigger trg_donor_responses_updated_at before update on public.donor_responses
  for each row execute function public.set_updated_at();

drop trigger if exists trg_contact_requests_updated_at on public.contact_requests;
create trigger trg_contact_requests_updated_at before update on public.contact_requests
  for each row execute function public.set_updated_at();

-- Auto-create profile row when a new auth.users account signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  derived_name text;
begin
  derived_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(split_part(coalesce(new.email, ''), '@', 1)), ''),
    'Community Member'
  );
  if char_length(derived_name) < 2 then
    derived_name := 'Community Member';
  end if;

  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    derived_name,
    coalesce(new.email, ''),
    'user'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Admin check helpers (SECURITY DEFINER avoids infinite recursion in RLS)
create or replace function public.is_admin(check_uid uuid)
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.admin_roles
    where user_id = check_uid and is_active = true
  );
$$;

create or replace function public.is_super_admin(check_uid uuid)
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.admin_roles
    where user_id = check_uid and role_level = 'super_admin' and is_active = true
  );
$$;

grant execute on function public.is_admin(uuid) to anon, authenticated, service_role;
grant execute on function public.is_super_admin(uuid) to authenticated, service_role;

-- Protect privileged columns when updated directly via client JWT
create or replace function public.protect_profile_privileged_cols()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if auth.role() = 'authenticated' and not public.is_admin(auth.uid()) then
    new.role = old.role;
    new.is_suspended = old.is_suspended;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_cols on public.profiles;
create trigger trg_protect_profile_cols before update on public.profiles
  for each row execute function public.protect_profile_privileged_cols();

create or replace function public.protect_donor_verification_col()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if auth.role() = 'authenticated' and not public.is_admin(auth.uid()) then
    new.verification_status = old.verification_status;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_donor_verification on public.donor_profiles;
create trigger trg_protect_donor_verification before update on public.donor_profiles
  for each row execute function public.protect_donor_verification_col();

-- ============================================================================
-- SCHEMA GRANTS (Least-Privilege Table Grants; Enforced Together With RLS)
-- ============================================================================

grant usage on schema public to anon, authenticated, service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated;

grant select, insert, update on public.profiles to authenticated;
grant select on public.admin_roles to authenticated;
grant select, insert, update, delete on public.donor_profiles to authenticated;
revoke select on public.blood_requests from anon;
grant select, insert, update on public.blood_requests to authenticated;
grant select, insert, update on public.donor_responses to authenticated;
grant insert on public.organ_interest to anon;
grant select, insert on public.organ_interest to authenticated;
grant insert on public.contact_requests to anon;
grant select, insert, update on public.contact_requests to authenticated;

-- Non-PII public donor search RPC (never exposes mobile_number, email, or full_name)
create or replace function public.search_public_donors(
  p_blood_group text default null,
  p_state text default null,
  p_district text default null,
  p_village_city text default null,
  p_availability text default 'available'
)
returns table (
  id uuid,
  display_name text,
  blood_group text,
  state text,
  district text,
  village_city text,
  latitude double precision,
  longitude double precision,
  is_available boolean,
  whatsapp_consent boolean,
  verification_status text,
  last_donated_at date,
  created_at timestamptz
)
language sql
stable
security definer set search_path = public
as $$
  select
    dp.id,
    dp.display_name,
    dp.blood_group,
    dp.state,
    dp.district,
    dp.village_city,
    null::double precision as latitude,
    null::double precision as longitude,
    dp.is_available,
    dp.whatsapp_consent,
    dp.verification_status,
    dp.last_donated_at,
    dp.created_at
  from public.donor_profiles dp
  where dp.verification_status = 'approved'
    and (coalesce(p_availability, 'available') <> 'available' or dp.is_available = true)
    and (nullif(trim(p_blood_group), '') is null or dp.blood_group = trim(p_blood_group))
    and (nullif(trim(p_state), '') is null or dp.state ilike '%' || trim(p_state) || '%')
    and (nullif(trim(p_district), '') is null or dp.district ilike '%' || trim(p_district) || '%')
    and (nullif(trim(p_village_city), '') is null or dp.village_city ilike '%' || trim(p_village_city) || '%')
  order by dp.created_at desc
  limit 60;
$$;

grant execute on function public.search_public_donors(text, text, text, text, text) to anon, authenticated, service_role;

-- Privacy-safe public blood request summary RPC (masks patient name & contact PII for anonymous visitors)
create or replace function public.get_public_blood_requests(
  p_status text default 'active',
  p_blood_group text default null,
  p_district text default null
)
returns table (
  id uuid,
  requester_user_id uuid,
  patient_name text,
  required_blood_group text,
  units_requested integer,
  hospital_name text,
  hospital_location text,
  state text,
  district text,
  village_city text,
  required_date date,
  emergency_priority text,
  contact_person_name text,
  contact_number text,
  contact_masked boolean,
  additional_info text,
  status text,
  created_at timestamptz,
  response_count bigint
)
language sql
stable
security definer set search_path = public
as $$
  select
    br.id,
    null::uuid as requester_user_id,
    'Protected Patient'::text as patient_name,
    br.required_blood_group,
    br.units_requested,
    br.hospital_name,
    br.hospital_location,
    br.state,
    br.district,
    br.village_city,
    br.required_date,
    br.emergency_priority,
    'Verified Coordinator'::text as contact_person_name,
    'Sign in to view'::text as contact_number,
    true as contact_masked,
    null::text as additional_info,
    br.status,
    br.created_at,
    (
      select count(*)::bigint
      from public.donor_responses dr
      where dr.request_id = br.id
    ) as response_count
  from public.blood_requests br
  where br.status in ('active', 'fulfilled', 'expired')
    and (nullif(trim(p_status), '') is null or br.status = trim(p_status))
    and (nullif(trim(p_blood_group), '') is null or br.required_blood_group = trim(p_blood_group))
    and (nullif(trim(p_district), '') is null or br.district ilike '%' || trim(p_district) || '%')
  order by br.created_at desc
  limit 50;
$$;

grant execute on function public.get_public_blood_requests(text, text, text) to anon, authenticated, service_role;

-- Non-PII public platform statistics RPC
create or replace function public.get_public_stats()
returns jsonb
language plpgsql
stable
security definer set search_path = public
as $$
declare
  v_registered_donors bigint := 0;
  v_active_donors bigint := 0;
  v_total_requests bigint := 0;
  v_active_requests bigint := 0;
  v_fulfilled_requests bigint := 0;
  v_connected_responses bigint := 0;
  v_organ_interests bigint := 0;
  v_bg_counts jsonb := jsonb_build_object(
    'A+', 0, 'A-', 0, 'B+', 0, 'B-', 0,
    'AB+', 0, 'AB-', 0, 'O+', 0, 'O-', 0
  );
  rec record;
begin
  select count(*) into v_registered_donors
  from public.donor_profiles where verification_status = 'approved';

  select count(*) into v_active_donors
  from public.donor_profiles where verification_status = 'approved' and is_available = true;

  for rec in
    select blood_group, count(*)::bigint as cnt
    from public.donor_profiles
    where verification_status = 'approved'
    group by blood_group
  loop
    v_bg_counts := jsonb_set(v_bg_counts, array[rec.blood_group], to_jsonb(rec.cnt));
  end loop;

  select count(*) into v_total_requests from public.blood_requests;
  select count(*) into v_active_requests from public.blood_requests where status = 'active';
  select count(*) into v_fulfilled_requests from public.blood_requests where status = 'fulfilled';
  select count(*) into v_connected_responses from public.donor_responses where status in ('connected', 'completed');
  select count(*) into v_organ_interests from public.organ_interest;

  return jsonb_build_object(
    'registeredDonors', v_registered_donors,
    'activeDonors', v_active_donors,
    'totalRequests', v_total_requests,
    'activeRequests', v_active_requests,
    'fulfilledRequests', v_fulfilled_requests,
    'successfulConnections', v_fulfilled_requests + v_connected_responses,
    'organInterests', v_organ_interests,
    'bloodGroupCounts', v_bg_counts
  );
end;
$$;

grant execute on function public.get_public_stats() to anon, authenticated, service_role;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.admin_roles enable row level security;
alter table public.donor_profiles enable row level security;
alter table public.blood_requests enable row level security;
alter table public.donor_responses enable row level security;
alter table public.organ_interest enable row level security;
alter table public.contact_requests enable row level security;

-- PROFILES
drop policy if exists "Users can view own profile or admins view all" on public.profiles;
create policy "Users can view own profile or admins view all"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin(auth.uid()));

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update own non-privileged profile" on public.profiles;
create policy "Users can update own non-privileged profile"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin(auth.uid()))
  with check (auth.uid() = id or public.is_admin(auth.uid()));

-- ADMIN ROLES
drop policy if exists "Admins and self can read admin_roles" on public.admin_roles;
create policy "Admins and self can read admin_roles"
  on public.admin_roles for select
  using (auth.uid() = user_id or public.is_admin(auth.uid()));

drop policy if exists "Only super_admin can manage admin_roles" on public.admin_roles;
drop policy if exists "Only super_admin can insert admin_roles" on public.admin_roles;
create policy "Only super_admin can insert admin_roles"
  on public.admin_roles for insert
  with check (public.is_super_admin(auth.uid()));

drop policy if exists "Only super_admin can update admin_roles" on public.admin_roles;
create policy "Only super_admin can update admin_roles"
  on public.admin_roles for update
  using (public.is_super_admin(auth.uid()))
  with check (public.is_super_admin(auth.uid()));

drop policy if exists "Only super_admin can delete admin_roles" on public.admin_roles;
create policy "Only super_admin can delete admin_roles"
  on public.admin_roles for delete
  using (public.is_super_admin(auth.uid()));

-- DONOR PROFILES (Private numbers are NEVER queried directly by public clients; server masks PII)
drop policy if exists "Donors can read own donor_profile and admins read all" on public.donor_profiles;
create policy "Donors can read own donor_profile and admins read all"
  on public.donor_profiles for select
  using (auth.uid() = user_id or public.is_admin(auth.uid()));

drop policy if exists "Authenticated users can create own donor_profile" on public.donor_profiles;
create policy "Authenticated users can create own donor_profile"
  on public.donor_profiles for insert
  with check (auth.uid() = user_id and data_consent = true);

drop policy if exists "Donors can update own donor_profile or admins manage" on public.donor_profiles;
create policy "Donors can update own donor_profile or admins manage"
  on public.donor_profiles for update
  using (auth.uid() = user_id or public.is_admin(auth.uid()))
  with check (auth.uid() = user_id or public.is_admin(auth.uid()));

drop policy if exists "Admins can delete donor_profiles" on public.donor_profiles;
create policy "Admins can delete donor_profiles"
  on public.donor_profiles for delete
  using (public.is_admin(auth.uid()));

-- BLOOD REQUESTS
drop policy if exists "Anyone signed in can read active requests; owners and admins read all" on public.blood_requests;
create policy "Anyone signed in can read active requests; owners and admins read all"
  on public.blood_requests for select
  to authenticated
  using (
    status in ('active', 'fulfilled')
    or auth.uid() = requester_user_id
    or public.is_admin(auth.uid())
  );

drop policy if exists "Authenticated users can insert blood requests" on public.blood_requests;
create policy "Authenticated users can insert blood requests"
  on public.blood_requests for insert
  to authenticated
  with check (auth.uid() = requester_user_id);

drop policy if exists "Requesters and admins can update blood requests" on public.blood_requests;
create policy "Requesters and admins can update blood requests"
  on public.blood_requests for update
  to authenticated
  using (auth.uid() = requester_user_id or public.is_admin(auth.uid()))
  with check (auth.uid() = requester_user_id or public.is_admin(auth.uid()));

-- DONOR RESPONSES
drop policy if exists "Request owners, responding donors, and admins can read donor_responses" on public.donor_responses;
create policy "Request owners, responding donors, and admins can read donor_responses"
  on public.donor_responses for select
  using (
    auth.uid() = responder_user_id
    or public.is_admin(auth.uid())
    or exists (
      select 1 from public.blood_requests br
      where br.id = request_id and br.requester_user_id = auth.uid()
    )
  );

drop policy if exists "Authenticated donors can respond to requests" on public.donor_responses;
create policy "Authenticated donors can respond to requests"
  on public.donor_responses for insert
  with check (auth.uid() = responder_user_id);

drop policy if exists "Responders and request owners can update responses" on public.donor_responses;
create policy "Responders and request owners can update responses"
  on public.donor_responses for update
  using (
    auth.uid() = responder_user_id
    or public.is_admin(auth.uid())
    or exists (
      select 1 from public.blood_requests br
      where br.id = request_id and br.requester_user_id = auth.uid()
    )
  );

-- ORGAN INTEREST
drop policy if exists "Users can view own organ_interest and admins view all" on public.organ_interest;
create policy "Users can view own organ_interest and admins view all"
  on public.organ_interest for select
  using (auth.uid() = user_id or public.is_admin(auth.uid()));

drop policy if exists "Anyone can submit organ_interest with consent" on public.organ_interest;
create policy "Anyone can submit organ_interest with consent"
  on public.organ_interest for insert
  with check (consent_given = true);

-- CONTACT REQUESTS
drop policy if exists "Participants and admins can read contact_requests" on public.contact_requests;
create policy "Participants and admins can read contact_requests"
  on public.contact_requests for select
  using (
    auth.uid() = requester_user_id
    or public.is_admin(auth.uid())
    or exists (
      select 1 from public.donor_profiles dp
      where dp.id = donor_id and dp.user_id = auth.uid()
    )
  );

drop policy if exists "Users can create contact_requests" on public.contact_requests;
create policy "Users can create contact_requests"
  on public.contact_requests for insert
  with check (
    (request_type = 'general_inquiry')
    or (auth.uid() = requester_user_id)
  );

drop policy if exists "Donor recipient or admin can update contact_requests" on public.contact_requests;
create policy "Donor recipient or admin can update contact_requests"
  on public.contact_requests for update
  using (
    public.is_admin(auth.uid())
    or exists (
      select 1 from public.donor_profiles dp
      where dp.id = donor_id and dp.user_id = auth.uid()
    )
  );
