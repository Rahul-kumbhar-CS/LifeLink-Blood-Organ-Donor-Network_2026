import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient, User } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '1mb' }));

// ============================================================================
// SUPABASE SERVER CLIENTS (Service Role NEVER leaves the server)
// ============================================================================

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

function isActualServiceRoleKey(key: string): boolean {
  const trimmed = key.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('sb_secret_')) return true;
  if (trimmed.startsWith('sb_publishable_')) return false;
  const parts = trimmed.split('.');
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as { role?: string };
      return payload.role === 'service_role';
    } catch {
      return false;
    }
  }
  return false;
}

function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

let cachedAnonClient: SupabaseClient | null = null;
let cachedAdminClient: SupabaseClient | null = null;

function getAnonClient(): SupabaseClient | null {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return null;
  if (!cachedAnonClient) {
    cachedAnonClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cachedAnonClient;
}

function getPrivilegedClient(): SupabaseClient | null {
  if (!SUPABASE_URL || !isActualServiceRoleKey(SUPABASE_SERVICE_ROLE_KEY)) return null;
  if (!cachedAdminClient) {
    cachedAdminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cachedAdminClient;
}

function getPublicClient(): SupabaseClient | null {
  return getPrivilegedClient() || getAnonClient();
}

function getUserScopedClient(accessToken: string): SupabaseClient | null {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return null;
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

const BLOOD_GROUPS = new Set(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']);
const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeText(val: unknown, maxLen = 240): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizePostgrestTerm(val: unknown, maxLen = 80): string {
  return sanitizeText(val, maxLen).replace(/[,()%*\\]/g, ' ').trim();
}

function makePrivacyDisplayName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Registered Donor';
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

function maskPhone(phone: string): string {
  if (!phone || phone.length < 4) return 'Hidden';
  return `+91 ******${phone.slice(-4)}`;
}

function isPermissionDeniedError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return err.code === '42501' || /permission denied/i.test(err.message || '');
}

const SCHEMA_PERMISSION_GUIDANCE =
  'Database table permissions are missing in Supabase. Please run supabase/migrations/001_lifelink_schema.sql in your Supabase SQL Editor.';

function formatDbError(err: { code?: string; message?: string } | null | undefined, fallback: string): string {
  if (isPermissionDeniedError(err)) {
    return SCHEMA_PERMISSION_GUIDANCE;
  }
  return err?.message || fallback;
}

// ============================================================================
// AUTHENTICATION & ADMIN MIDDLEWARE
// ============================================================================

interface AuthedRequest extends Request {
  authUser?: User;
  accessToken?: string;
}

async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  if (!isSupabaseConfigured()) {
    res.status(503).json({
      error: 'Supabase connection is not configured on the server yet.',
      code: 'SUPABASE_NOT_CONFIGURED',
    });
    return;
  }

  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  const anon = getAnonClient();
  if (!anon) {
    res.status(503).json({ error: 'Authentication service unavailable.' });
    return;
  }

  const { data, error } = await anon.auth.getUser(token);
  if (error || !data?.user) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }

  req.authUser = data.user;
  req.accessToken = token;
  next();
}

async function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ') && isSupabaseConfigured()) {
    const token = header.slice('Bearer '.length).trim();
    const anon = getAnonClient();
    if (anon) {
      const { data } = await anon.auth.getUser(token);
      if (data?.user) {
        req.authUser = data.user;
        req.accessToken = token;
      }
    }
  }
  next();
}

async function isUserAdmin(userId: string, token?: string): Promise<boolean> {
  const clients = [getPrivilegedClient(), token ? getUserScopedClient(token) : null].filter(
    (c): c is SupabaseClient => Boolean(c)
  );
  for (const db of clients) {
    const { data, error } = await db
      .from('admin_roles')
      .select('id, is_active')
      .eq('user_id', userId)
      .eq('is_active', true)
      .maybeSingle();
    if (!error) {
      return Boolean(data);
    }
  }
  return false;
}

async function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const ok = await isUserAdmin(req.authUser.id, req.accessToken);
  if (!ok) {
    res.status(403).json({ error: 'Administrator authorization required.' });
    return;
  }
  next();
}

async function isUserSuperAdmin(userId: string, token?: string): Promise<boolean> {
  const clients = [getPrivilegedClient(), token ? getUserScopedClient(token) : null].filter(
    (c): c is SupabaseClient => Boolean(c)
  );
  for (const db of clients) {
    const { data, error } = await db
      .from('admin_roles')
      .select('id, role_level, is_active')
      .eq('user_id', userId)
      .eq('role_level', 'super_admin')
      .eq('is_active', true)
      .maybeSingle();
    if (!error) {
      return Boolean(data);
    }
  }
  return false;
}

async function requireSuperAdmin(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const ok = await isUserSuperAdmin(req.authUser.id, req.accessToken);
  if (!ok) {
    res.status(403).json({ error: 'Super administrator authorization is required to verify hospitals.' });
    return;
  }
  next();
}

interface EnsureProfileResult {
  ok: boolean;
  permissionDenied: boolean;
  error?: string;
}

let loggedSchemaPermissionWarning = false;

async function ensureProfileExists(user: User, token?: string): Promise<EnsureProfileResult> {
  const clients = [getPrivilegedClient(), token ? getUserScopedClient(token) : null].filter(
    (c): c is SupabaseClient => Boolean(c)
  );
  if (clients.length === 0) {
    return { ok: false, permissionDenied: false, error: 'Database client unavailable.' };
  }

  const rawName =
    sanitizeText(user.user_metadata?.full_name, 120) ||
    (user.email ? user.email.split('@')[0].trim() : '');
  const fullName = rawName.length >= 2 ? rawName : 'Community Member';

  let sawPermissionDenied = false;
  let lastError: string | undefined;

  for (const db of clients) {
    const { data: existing, error: selectError } = await db
      .from('profiles')
      .select('id')
      .eq('id', user.id)
      .maybeSingle();

    if (!selectError && existing) {
      return { ok: true, permissionDenied: false };
    }

    if (selectError) {
      if (isPermissionDeniedError(selectError)) {
        sawPermissionDenied = true;
      }
      lastError = selectError.message;
      continue;
    }

    const { error: insertError } = await db.from('profiles').insert({
      id: user.id,
      full_name: fullName,
      email: user.email || '',
    });

    if (!insertError || insertError.code === '23505') {
      return { ok: true, permissionDenied: false };
    }

    if (isPermissionDeniedError(insertError)) {
      sawPermissionDenied = true;
    }
    lastError = insertError.message;
  }

  if (sawPermissionDenied) {
    if (!loggedSchemaPermissionWarning) {
      loggedSchemaPermissionWarning = true;
      console.warn('Supabase schema grants missing for profiles table; awaiting SQL migration execution.');
    }
  } else if (lastError) {
    console.error('ensureProfileExists failed:', lastError);
  }
  return { ok: false, permissionDenied: sawPermissionDenied, error: lastError };
}

async function expireOutdatedRequests(db: SupabaseClient): Promise<void> {
  try {
    const todayIso = new Date().toISOString().slice(0, 10);
    await db
      .from('blood_requests')
      .update({ status: 'expired' })
      .eq('status', 'active')
      .lt('required_date', todayIso);
  } catch {
    // Non-fatal: expiry sweep should never block read endpoints
  }
}

// ============================================================================
// PUBLIC CONFIG & LIVE DATABASE STATS
// ============================================================================

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, service: 'lifelink-api', supabaseConfigured: isSupabaseConfigured() });
});

app.get('/api/config', (_req: Request, res: Response) => {
  const serviceRoleValid = isActualServiceRoleKey(SUPABASE_SERVICE_ROLE_KEY);
  res.json({
    configured: isSupabaseConfigured(),
    hasServiceRole: serviceRoleValid,
    serviceRoleMisconfigured: Boolean(SUPABASE_SERVICE_ROLE_KEY.trim() && !serviceRoleValid),
    supabaseUrl: SUPABASE_URL || null,
    supabaseAnonKey: SUPABASE_ANON_KEY || null,
  });
});

app.get('/api/stats', async (_req: Request, res: Response) => {
  if (!isSupabaseConfigured()) {
    res.json({ configured: false, stats: null });
    return;
  }

  const db = getPublicClient();
  if (!db) {
    res.json({ configured: false, stats: null });
    return;
  }

  try {
    await expireOutdatedRequests(db);

    const [donorsRes, activeDonorsRes, requestsRes, activeReqRes, fulfilledReqRes, responsesRes, organRes] =
      await Promise.all([
        db.from('donor_profiles').select('id, blood_group', { count: 'exact' }).eq('verification_status', 'approved'),
        db
          .from('donor_profiles')
          .select('id', { count: 'exact', head: true })
          .eq('verification_status', 'approved')
          .eq('is_available', true),
        db.from('blood_requests').select('id', { count: 'exact', head: true }),
        db.from('blood_requests').select('id', { count: 'exact', head: true }).eq('status', 'active'),
        db.from('blood_requests').select('id', { count: 'exact', head: true }).eq('status', 'fulfilled'),
        db
          .from('donor_responses')
          .select('id', { count: 'exact', head: true })
          .in('status', ['connected', 'completed']),
        db.from('organ_interest').select('id', { count: 'exact', head: true }),
      ]);

    const firstPermErr = [
      donorsRes.error,
      activeDonorsRes.error,
      requestsRes.error,
      activeReqRes.error,
      fulfilledReqRes.error,
      responsesRes.error,
      organRes.error,
    ].find((e) => isPermissionDeniedError(e));

    if (firstPermErr) {
      const rpcStats = await db.rpc('get_public_stats');
      if (!rpcStats.error && rpcStats.data) {
        res.json({ configured: true, stats: rpcStats.data });
        return;
      }
      res.json({
        configured: true,
        stats: null,
        schemaSetupRequired: true,
        error: SCHEMA_PERMISSION_GUIDANCE,
      });
      return;
    }

    const bloodGroupCounts: Record<string, number> = {
      'A+': 0,
      'A-': 0,
      'B+': 0,
      'B-': 0,
      'AB+': 0,
      'AB-': 0,
      'O+': 0,
      'O-': 0,
    };

    if (donorsRes.data) {
      for (const row of donorsRes.data) {
        if (row.blood_group && row.blood_group in bloodGroupCounts) {
          bloodGroupCounts[row.blood_group] += 1;
        }
      }
    }

    const successfulConnections = (fulfilledReqRes.count || 0) + (responsesRes.count || 0);

    res.json({
      configured: true,
      stats: {
        registeredDonors: donorsRes.count || 0,
        activeDonors: activeDonorsRes.count || 0,
        totalRequests: requestsRes.count || 0,
        activeRequests: activeReqRes.count || 0,
        fulfilledRequests: fulfilledReqRes.count || 0,
        successfulConnections,
        organInterests: organRes.count || 0,
        bloodGroupCounts,
      },
    });
  } catch (err) {
    console.error('Error fetching live stats:', err);
    res.status(500).json({ error: 'Unable to fetch platform statistics.' });
  }
});

// ============================================================================
// PROFILE & ROLE ROUTES
// ============================================================================

app.get('/api/profile', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.authUser!;
    const ensured = await ensureProfileExists(user, req.accessToken);
    const candidates = [getPrivilegedClient(), getUserScopedClient(req.accessToken!)].filter(
      (c): c is SupabaseClient => Boolean(c)
    );

    let profileData: Record<string, unknown> | null = null;
    let adminRoleData: Record<string, unknown> | null = null;
    let adminCountValue: number | null = null;
    let permissionDenied = ensured.permissionDenied;

    for (const db of candidates) {
      const [profileRes, adminRoleRes, adminCountRes] = await Promise.all([
        db.from('profiles').select('*').eq('id', user.id).maybeSingle(),
        db.from('admin_roles').select('*').eq('user_id', user.id).eq('is_active', true).maybeSingle(),
        db.from('admin_roles').select('id', { count: 'exact', head: true }).eq('is_active', true),
      ]);

      if (isPermissionDeniedError(profileRes.error)) {
        permissionDenied = true;
        continue;
      }

      if (!profileRes.error) {
        profileData = profileRes.data;
        adminRoleData = adminRoleRes.error ? null : adminRoleRes.data;
        adminCountValue = adminCountRes.error ? null : adminCountRes.count ?? 0;
        permissionDenied = false;
        break;
      }
    }

    const isSuperAdminFlag = Boolean(
      adminRoleData && (adminRoleData as { role_level?: string; is_active?: boolean }).role_level === 'super_admin'
    );

    res.json({
      profile: profileData,
      isAdmin: Boolean(adminRoleData),
      isSuperAdmin: isSuperAdminFlag,
      adminRole: adminRoleData,
      canClaimInitialAdmin: adminCountValue === 0,
      schemaSetupRequired: permissionDenied,
      schemaError: permissionDenied ? SCHEMA_PERMISSION_GUIDANCE : null,
    });
  } catch (err) {
    console.error('Profile fetch failed:', err);
    res.status(500).json({ error: 'Failed to load user profile.' });
  }
});

app.patch('/api/profile', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.authUser!;
    const ensured = await ensureProfileExists(user, req.accessToken);
    const fullName = sanitizeText(req.body.full_name, 120);
    const phone = sanitizeText(req.body.phone, 20);
    const preferredLanguage = req.body.preferred_language === 'kn' ? 'kn' : 'en';
    const state = sanitizeText(req.body.state, 80);
    const district = sanitizeText(req.body.district, 80);
    const villageCity = sanitizeText(req.body.village_city, 120);

    if (fullName.length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }
    if (phone && !INDIAN_MOBILE_REGEX.test(phone)) {
      res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
      return;
    }

    if (!ensured.ok && ensured.permissionDenied) {
      res.status(403).json({
        error: SCHEMA_PERMISSION_GUIDANCE,
        schemaSetupRequired: true,
      });
      return;
    }

    const db = getUserScopedClient(req.accessToken!) || getPrivilegedClient();
    if (!db) {
      res.status(503).json({ error: 'Database client unavailable.' });
      return;
    }

    const { data, error } = await db
      .from('profiles')
      .upsert(
        {
          id: user.id,
          email: user.email || '',
          full_name: fullName,
          phone: phone || null,
          preferred_language: preferredLanguage,
          state: state || 'Karnataka',
          district: district || null,
          village_city: villageCity || null,
        },
        { onConflict: 'id' }
      )
      .select()
      .single();

    if (error) {
      const permDenied = isPermissionDeniedError(error);
      res.status(permDenied ? 403 : 400).json({
        error: formatDbError(error, 'Failed to save profile.'),
        schemaSetupRequired: permDenied,
      });
      return;
    }
    res.json({ profile: data });
  } catch (err) {
    console.error('Profile update failed:', err);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

// Secure one-time atomic initial super_admin bootstrap.
// Requires ADMIN_BOOTSTRAP_EMAIL to be configured and matched to the verified JWT email,
// and delegates serialization + insertion + profile role sync to the atomic DB RPC.
app.post('/api/admin/bootstrap', requireAuth, async (req: AuthedRequest, res: Response) => {
  const db = getPrivilegedClient();
  if (!db) {
    res.status(503).json({
      code: 'SERVICE_ROLE_REQUIRED',
      error: SUPABASE_SERVICE_ROLE_KEY.trim()
        ? 'SUPABASE_SERVICE_ROLE_KEY is misconfigured (must be a service_role or sb_secret_ key, not an anon/publishable key).'
        : 'Server SUPABASE_SERVICE_ROLE_KEY is required to claim initial administrator access.',
    });
    return;
  }

  try {
    const allowedEmail = (process.env.ADMIN_BOOTSTRAP_EMAIL || '').trim().toLowerCase();
    if (!allowedEmail || !EMAIL_REGEX.test(allowedEmail)) {
      res.status(503).json({
        code: 'BOOTSTRAP_EMAIL_NOT_CONFIGURED',
        error:
          'Initial administrator bootstrap is disabled because ADMIN_BOOTSTRAP_EMAIL is not configured on the server.',
      });
      return;
    }

    const user = req.authUser!;
    const verifiedUserEmail = (user.email || '').trim().toLowerCase();
    if (!verifiedUserEmail || verifiedUserEmail !== allowedEmail) {
      res.status(403).json({
        code: 'BOOTSTRAP_EMAIL_MISMATCH',
        error:
          'Your signed-in email is not authorized for initial administrator bootstrap (does not match ADMIN_BOOTSTRAP_EMAIL).',
      });
      return;
    }

    const { count: activeAdminCount, error: countError } = await db
      .from('admin_roles')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true);

    if (countError) {
      const schemaMissing =
        isPermissionDeniedError(countError) || countError.code === '42P01' || countError.code === 'PGRST205';
      res.status(schemaMissing ? 403 : 500).json({
        code: countError.code || 'ADMIN_COUNT_CHECK_FAILED',
        error: schemaMissing
          ? SCHEMA_PERMISSION_GUIDANCE
          : countError.message || 'Unable to verify existing administrator count.',
        schemaSetupRequired: schemaMissing,
      });
      return;
    }

    if ((activeAdminCount ?? 0) > 0) {
      res.status(403).json({
        code: 'ADMIN_ALREADY_EXISTS',
        error: 'An administrator already exists for this platform.',
      });
      return;
    }

    const ensured = await ensureProfileExists(user, req.accessToken);
    if (!ensured.ok) {
      if (ensured.permissionDenied) {
        res.status(403).json({
          code: '42501',
          error: SCHEMA_PERMISSION_GUIDANCE,
          schemaSetupRequired: true,
        });
        return;
      }
      res.status(500).json({
        code: 'PROFILE_ENSURE_FAILED',
        error: ensured.error || 'Unable to verify your user profile before administrator bootstrap.',
      });
      return;
    }

    const assignedDistrict = sanitizeText(req.body?.assigned_district, 80) || 'All Districts';
    const { data: rpcResult, error: rpcError } = await db.rpc('claim_initial_super_admin', {
      p_user_id: user.id,
      p_assigned_district: assignedDistrict,
    });

    if (rpcError) {
      const missingRpc =
        rpcError.code === 'PGRST202' ||
        rpcError.code === '42883' ||
        /claim_initial_super_admin|does not exist|schema cache/i.test(rpcError.message || '');
      res.status(missingRpc ? 503 : 500).json({
        code: rpcError.code || 'BOOTSTRAP_RPC_ERROR',
        error: missingRpc
          ? 'Atomic administrator bootstrap RPC is not installed in Supabase yet. Please run supabase/migrations/003_atomic_admin_bootstrap.sql in your Supabase SQL Editor.'
          : rpcError.message || 'Failed to execute atomic administrator bootstrap.',
        bootstrapMigrationRequired: missingRpc,
      });
      return;
    }

    const outcome = (rpcResult || null) as {
      ok?: boolean;
      code?: string;
      error?: string;
      adminRole?: Record<string, unknown>;
      message?: string;
    } | null;

    if (!outcome || !outcome.ok) {
      const code = outcome?.code || 'BOOTSTRAP_REJECTED';
      const status =
        code === 'ADMIN_ALREADY_EXISTS' || code === 'ADMIN_ROLE_CONFLICT'
          ? 403
          : code === 'PROFILE_NOT_FOUND' || code === 'INVALID_USER'
            ? 400
            : 403;
      res.status(status).json({
        code,
        error: outcome?.error || 'Unable to claim initial administrator access.',
      });
      return;
    }

    if (
      !outcome.adminRole ||
      outcome.adminRole.user_id !== user.id ||
      outcome.adminRole.role_level !== 'super_admin' ||
      outcome.adminRole.is_active !== true
    ) {
      res.status(500).json({
        code: 'BOOTSTRAP_VERIFICATION_FAILED',
        error: 'Administrator role insertion could not be verified.',
      });
      return;
    }

    res.json({
      adminRole: outcome.adminRole,
      message: outcome.message || 'Initial super administrator role assigned successfully.',
    });
  } catch (err) {
    console.error('Admin bootstrap failed:', err);
    res.status(500).json({ error: 'Failed to initialize administrator role.' });
  }
});

// ============================================================================
// DONOR REGISTRATION & PRIVACY-PRESERVING SEARCH
// ============================================================================

app.get('/api/donors/search', async (req: Request, res: Response) => {
  if (!isSupabaseConfigured()) {
    res.status(503).json({ error: 'Database not configured yet.', donors: [] });
    return;
  }

  const privileged = getPrivilegedClient();
  const anon = getAnonClient();
  const clients = [privileged, anon].filter((c): c is SupabaseClient => Boolean(c));
  if (clients.length === 0) {
    res.status(503).json({ error: 'Database client unavailable.', donors: [] });
    return;
  }

  try {
    const bloodGroup = sanitizeText(req.query.blood_group, 5);
    const state = sanitizeText(req.query.state, 80);
    const district = sanitizeText(req.query.district, 80);
    const villageCity = sanitizeText(req.query.village_city, 120);
    const availability = sanitizeText(req.query.availability, 20) || 'available';

    const validBloodGroup = bloodGroup && BLOOD_GROUPS.has(bloodGroup) ? bloodGroup : null;
    const toPublicDonorRow = (row: Record<string, any>) => ({
      id: row.id,
      display_name: row.display_name,
      blood_group: row.blood_group,
      state: row.state,
      district: row.district,
      village_city: row.village_city,
      latitude: null,
      longitude: null,
      is_available: Boolean(row.is_available),
      whatsapp_consent: Boolean(row.whatsapp_consent),
      verification_status: 'approved' as const,
      last_donated_at: row.last_donated_at || null,
      created_at: row.created_at,
    });

    let lastRpcError: { code?: string; message?: string } | null = null;
    let lastTableError: { code?: string; message?: string } | null = null;

    // 1. Prefer direct approved-only query when privileged service_role client works
    if (privileged) {
      let query = privileged
        .from('donor_profiles')
        .select(
          'id, display_name, blood_group, state, district, village_city, is_available, whatsapp_consent, verification_status, last_donated_at, created_at'
        )
        .eq('verification_status', 'approved');

      if (availability !== 'all') {
        query = query.eq('is_available', true);
      }
      if (validBloodGroup) {
        query = query.eq('blood_group', validBloodGroup);
      }
      if (state) {
        query = query.ilike('state', `%${state}%`);
      }
      if (district) {
        query = query.ilike('district', `%${district}%`);
      }
      if (villageCity) {
        query = query.ilike('village_city', `%${villageCity}%`);
      }

      const { data, error } = await query.order('created_at', { ascending: false }).limit(60);
      if (!error) {
        const safeDonors = ((data || []) as Record<string, any>[])
          .filter((r) => r.verification_status === 'approved')
          .map(toPublicDonorRow);
        res.json({ donors: safeDonors });
        return;
      }
      lastTableError = error;
    }

    // 2. Try non-PII SECURITY DEFINER RPC search_public_donors across available clients
    for (const client of clients) {
      const rpcRes = await client.rpc('search_public_donors', {
        p_blood_group: validBloodGroup,
        p_state: state || null,
        p_district: district || null,
        p_village_city: villageCity || null,
        p_availability: availability === 'all' ? 'all' : 'available',
      });

      if (!rpcRes.error) {
        const safeDonors = ((rpcRes.data || []) as Record<string, any>[])
          .filter((r) => r.verification_status === 'approved')
          .map(toPublicDonorRow);
        res.json({ donors: safeDonors });
        return;
      }
      lastRpcError = rpcRes.error;
    }

    const effectiveError = lastRpcError || lastTableError;
    const permDenied = isPermissionDeniedError(lastTableError) || isPermissionDeniedError(lastRpcError);
    const missingRpc = lastRpcError?.code === 'PGRST202';

    res.status(permDenied || missingRpc ? 403 : 400).json({
      error:
        missingRpc || permDenied
          ? 'Donor search setup is incomplete in Supabase (missing search_public_donors function or table permissions). Please run supabase/migrations/001_lifelink_schema.sql in your Supabase SQL Editor.'
          : effectiveError?.message || 'Failed to search donors.',
      code: effectiveError?.code || null,
      details: effectiveError?.message || null,
      schemaSetupRequired: permDenied || missingRpc,
      donors: [],
    });
  } catch (err) {
    console.error('Donor search failed:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to search donors.',
      donors: [],
    });
  }
});

app.get('/api/donors/me', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const clients = [getUserScopedClient(req.accessToken!), getPrivilegedClient()].filter(
      (c): c is SupabaseClient => Boolean(c)
    );
    if (clients.length === 0) {
      res.status(503).json({ error: 'Database client unavailable.' });
      return;
    }

    let lastError: { code?: string; message?: string; details?: string } | null = null;
    for (const db of clients) {
      const { data, error } = await db
        .from('donor_profiles')
        .select('*')
        .eq('user_id', req.authUser!.id)
        .maybeSingle();

      if (!error) {
        res.json({ donor: data });
        return;
      }
      lastError = error;
      if (!isPermissionDeniedError(error)) {
        break;
      }
    }

    const permDenied = isPermissionDeniedError(lastError);
    res.status(permDenied ? 403 : 400).json({
      error: formatDbError(lastError, 'Failed to load donor profile.'),
      code: lastError?.code || null,
      details: lastError?.message || null,
      schemaSetupRequired: permDenied,
    });
  } catch (err) {
    console.error('Donor fetch failed:', err);
    res.status(500).json({ error: 'Failed to load donor profile.' });
  }
});

const ALLOWED_GENDERS = new Set(['male', 'female', 'other', 'prefer_not_to_say']);

app.post('/api/donors/register', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.authUser!;
    const ensured = await ensureProfileExists(user, req.accessToken);
    if (!ensured.ok && ensured.permissionDenied) {
      res.status(403).json({
        error: SCHEMA_PERMISSION_GUIDANCE,
        code: '42501',
        details: ensured.error || null,
        schemaSetupRequired: true,
      });
      return;
    }

    const clients = [getUserScopedClient(req.accessToken!), getPrivilegedClient()].filter(
      (c): c is SupabaseClient => Boolean(c)
    );
    if (clients.length === 0) {
      res.status(503).json({ error: 'Database client unavailable.' });
      return;
    }

    const fullName = sanitizeText(req.body.full_name, 120);
    const age = Number(req.body.age);
    const rawGender = sanitizeText(req.body.gender, 30);
    const gender = rawGender && ALLOWED_GENDERS.has(rawGender) ? rawGender : null;
    const bloodGroup = sanitizeText(req.body.blood_group, 5);
    const mobileNumber = sanitizeText(req.body.mobile_number, 15).replace(/[\s-]/g, '');
    const email = sanitizeText(req.body.email, 160) || user.email || '';
    const state = sanitizeText(req.body.state, 80);
    const district = sanitizeText(req.body.district, 80);
    const villageCity = sanitizeText(req.body.village_city, 120);
    const isAvailable = req.body.is_available !== false;
    const whatsappConsent = Boolean(req.body.whatsapp_consent);
    const phoneShareConsent = Boolean(req.body.phone_share_consent);
    const dataConsent = Boolean(req.body.data_consent);
    const rawLastDonated = sanitizeText(req.body.last_donated_at, 20);
    const lastDonatedAt = /^\d{4}-\d{2}-\d{2}$/.test(rawLastDonated) ? rawLastDonated : null;
    const latitude = typeof req.body.latitude === 'number' && Number.isFinite(req.body.latitude) ? req.body.latitude : null;
    const longitude =
      typeof req.body.longitude === 'number' && Number.isFinite(req.body.longitude) ? req.body.longitude : null;

    if (fullName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (minimum 2 characters).' });
      return;
    }
    if (!Number.isInteger(age) || age < 18 || age > 65) {
      res.status(400).json({ error: 'Eligible donor age must be between 18 and 65 years.' });
      return;
    }
    if (!BLOOD_GROUPS.has(bloodGroup)) {
      res.status(400).json({ error: 'Please select a valid blood group.' });
      return;
    }
    if (!INDIAN_MOBILE_REGEX.test(mobileNumber)) {
      res.status(400).json({
        error: 'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.',
      });
      return;
    }
    if (!EMAIL_REGEX.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!state || !district || !villageCity) {
      res.status(400).json({ error: 'State, district, and village/city are required.' });
      return;
    }
    if (!dataConsent) {
      res.status(400).json({ error: 'Explicit consent for data usage and contact is required.' });
      return;
    }

    // Pre-check existing user donor or duplicate phone (using privileged client if granted, otherwise user-scoped)
    const checkClient = getPrivilegedClient() || getUserScopedClient(req.accessToken!)!;
    const [existingUserRes, existingPhoneRes] = await Promise.all([
      checkClient.from('donor_profiles').select('id').eq('user_id', user.id).maybeSingle(),
      checkClient.from('donor_profiles').select('id, user_id').eq('mobile_number', mobileNumber).maybeSingle(),
    ]);

    if (existingPhoneRes.data && existingPhoneRes.data.user_id !== user.id) {
      res.status(409).json({
        error: 'This mobile number is already registered with another donor profile.',
        code: '23505',
      });
      return;
    }

    if (existingUserRes.data) {
      res.status(409).json({
        error: 'You already have a registered donor profile. Please update it from your dashboard.',
        code: '23505',
      });
      return;
    }

    const displayName = makePrivacyDisplayName(fullName);
    const insertPayload = {
      user_id: user.id,
      full_name: fullName,
      display_name: displayName,
      age,
      gender,
      blood_group: bloodGroup,
      mobile_number: mobileNumber,
      email,
      state,
      district,
      village_city: villageCity,
      latitude,
      longitude,
      is_available: isAvailable,
      whatsapp_consent: whatsappConsent,
      phone_share_consent: phoneShareConsent,
      data_consent: true,
      last_donated_at: lastDonatedAt,
      verification_status: 'pending',
    };

    let inserted: Record<string, unknown> | null = null;
    let workingClient: SupabaseClient | null = null;
    let lastError: { code?: string; message?: string; details?: string; hint?: string } | null = null;

    for (const db of clients) {
      const { data, error } = await db.from('donor_profiles').insert(insertPayload).select().single();
      if (!error && data) {
        inserted = data;
        workingClient = db;
        break;
      }
      lastError = error;
      if (!isPermissionDeniedError(error)) {
        break;
      }
    }

    if (!inserted || lastError) {
      const code = lastError?.code || null;
      if (isPermissionDeniedError(lastError)) {
        res.status(403).json({
          error: SCHEMA_PERMISSION_GUIDANCE,
          code,
          details: lastError?.message || null,
          schemaSetupRequired: true,
        });
        return;
      }
      if (code === '23505') {
        const isMobileDup = /mobile_number/i.test(lastError?.message || '');
        res.status(409).json({
          error: isMobileDup
            ? 'This mobile number is already registered with another donor profile.'
            : 'You already have a registered donor profile. Please update it from your dashboard.',
          code,
          details: lastError?.message || null,
        });
        return;
      }
      if (code === '23503') {
        res.status(400).json({
          error: 'User profile record is missing in public.profiles. Please save your profile in Account Dashboard first.',
          code,
          details: lastError?.message || null,
        });
        return;
      }
      res.status(400).json({
        error: lastError?.message || 'Failed to save donor registration.',
        code,
        details: lastError?.details || null,
        hint: lastError?.hint || null,
      });
      return;
    }

    if (workingClient) {
      await workingClient
        .from('profiles')
        .update({ role: 'donor', state, district, village_city: villageCity })
        .eq('id', user.id);
    }

    res.status(201).json({
      donor: inserted,
      message: 'Donor registration submitted successfully. Your profile is pending administrator review.',
    });
  } catch (err) {
    console.error('Donor registration error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to save donor registration.',
    });
  }
});

app.patch('/api/donors/me', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const clients = [getUserScopedClient(req.accessToken!), getPrivilegedClient()].filter(
      (c): c is SupabaseClient => Boolean(c)
    );
    if (clients.length === 0) {
      res.status(503).json({ error: 'Database client unavailable.' });
      return;
    }
    const user = req.authUser!;

    const updates: Record<string, unknown> = {};
    if (typeof req.body.is_available === 'boolean') updates.is_available = req.body.is_available;
    if (typeof req.body.whatsapp_consent === 'boolean') updates.whatsapp_consent = req.body.whatsapp_consent;
    if (typeof req.body.phone_share_consent === 'boolean') updates.phone_share_consent = req.body.phone_share_consent;
    if (req.body.state) updates.state = sanitizeText(req.body.state, 80);
    if (req.body.district) updates.district = sanitizeText(req.body.district, 80);
    if (req.body.village_city) updates.village_city = sanitizeText(req.body.village_city, 120);
    if (typeof req.body.latitude === 'number' && Number.isFinite(req.body.latitude)) updates.latitude = req.body.latitude;
    if (typeof req.body.longitude === 'number' && Number.isFinite(req.body.longitude)) {
      updates.longitude = req.body.longitude;
    }
    if (req.body.last_donated_at !== undefined) {
      const rawDate = sanitizeText(req.body.last_donated_at, 20);
      updates.last_donated_at = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : null;
    }
    if (req.body.mobile_number) {
      const mobile = sanitizeText(req.body.mobile_number, 15).replace(/[\s-]/g, '');
      if (!INDIAN_MOBILE_REGEX.test(mobile)) {
        res.status(400).json({ error: 'Invalid Indian mobile number format.' });
        return;
      }
      updates.mobile_number = mobile;
    }

    let updated: Record<string, unknown> | null = null;
    let lastError: { code?: string; message?: string; details?: string } | null = null;

    for (const db of clients) {
      const { data, error } = await db
        .from('donor_profiles')
        .update(updates)
        .eq('user_id', user.id)
        .select()
        .single();

      if (!error && data) {
        updated = data;
        break;
      }
      lastError = error;
      if (!isPermissionDeniedError(error)) {
        break;
      }
    }

    if (!updated || lastError) {
      const permDenied = isPermissionDeniedError(lastError);
      const code = lastError?.code || null;
      if (code === '23505') {
        res.status(409).json({
          error: 'This mobile number is already registered with another donor profile.',
          code,
          details: lastError?.message || null,
        });
        return;
      }
      res.status(permDenied ? 403 : 400).json({
        error: formatDbError(lastError, 'Failed to update donor profile.'),
        code,
        details: lastError?.message || null,
        schemaSetupRequired: permDenied,
      });
      return;
    }

    res.json({ donor: updated, message: 'Donor availability and profile updated.' });
  } catch (err) {
    console.error('Donor update failed:', err);
    res.status(500).json({ error: 'Failed to update donor profile.' });
  }
});

// ============================================================================
// EMERGENCY BLOOD REQUESTS & DONOR RESPONSES
// ============================================================================

app.get('/api/requests', optionalAuth, async (req: AuthedRequest, res: Response) => {
  if (!isSupabaseConfigured()) {
    res.status(503).json({ error: 'Database not configured yet.', requests: [] });
    return;
  }

  const privileged = getPrivilegedClient();
  const anon = getAnonClient();
  const userScoped = req.accessToken ? getUserScopedClient(req.accessToken) : null;

  if (!privileged && !anon && !userScoped) {
    res.status(503).json({ error: 'Database client unavailable.', requests: [] });
    return;
  }

  try {
    if (privileged) {
      await expireOutdatedRequests(privileged);
    }

    const statusFilter = sanitizeText(req.query.status, 20);
    const bloodGroup = sanitizeText(req.query.blood_group, 5);
    const district = sanitizeText(req.query.district, 80);
    const mine = req.query.mine === 'true';

    if (mine && !req.authUser) {
      res.status(401).json({ error: 'Please sign in to view your submitted blood requests.', requests: [] });
      return;
    }

    const viewerId = req.authUser?.id || null;
    const validStatus =
      statusFilter && ['active', 'fulfilled', 'closed', 'expired'].includes(statusFilter) ? statusFilter : null;
    const validBloodGroup = bloodGroup && BLOOD_GROUPS.has(bloodGroup) ? bloodGroup : null;

    const sanitizeRequestRow = (row: Record<string, any>) => {
      if (!viewerId) {
        const respList = Array.isArray(row.donor_responses) ? row.donor_responses : [];
        const responseCount =
          typeof row.response_count === 'number' || typeof row.response_count === 'string'
            ? Number(row.response_count)
            : respList.length;
        return {
          id: row.id,
          requester_user_id: null,
          patient_name: 'Protected Patient',
          required_blood_group: row.required_blood_group,
          units_requested: row.units_requested,
          hospital_name: row.hospital_name,
          hospital_location: row.hospital_location,
          state: row.state,
          district: row.district,
          village_city: row.village_city || null,
          required_date: row.required_date,
          emergency_priority: row.emergency_priority,
          contact_person_name: 'Verified Coordinator',
          contact_number: 'Sign in to view',
          contact_masked: true,
          additional_info: null,
          status: row.status,
          created_at: row.created_at,
          response_count: Number.isFinite(responseCount) ? responseCount : 0,
          has_responded: false,
          is_owner: false,
          responses: [],
        };
      }

      const isOwner = row.requester_user_id === viewerId;
      const responses = Array.isArray(row.donor_responses) ? row.donor_responses : [];
      const hasResponded = responses.some((r: { responder_user_id?: string }) => r.responder_user_id === viewerId);
      const responseCount =
        typeof row.response_count === 'number' || typeof row.response_count === 'string'
          ? Number(row.response_count)
          : responses.length;

      return {
        id: row.id,
        requester_user_id: row.requester_user_id,
        patient_name: row.patient_name,
        required_blood_group: row.required_blood_group,
        units_requested: row.units_requested,
        hospital_name: row.hospital_name,
        hospital_location: row.hospital_location,
        state: row.state,
        district: row.district,
        village_city: row.village_city || null,
        required_date: row.required_date,
        emergency_priority: row.emergency_priority,
        contact_person_name: row.contact_person_name,
        contact_number: row.contact_number,
        contact_masked: false,
        additional_info: row.additional_info || null,
        status: row.status,
        created_at: row.created_at,
        response_count: Number.isFinite(responseCount) ? responseCount : 0,
        has_responded: hasResponded,
        is_owner: isOwner,
        responses: isOwner ? responses : [],
      };
    };

    const runTableQuery = async (db: SupabaseClient, includeResponses: boolean, enforceRlsFilter: boolean) => {
      let query = includeResponses
        ? db
            .from('blood_requests')
            .select(
              '*, donor_responses(id, donor_id, responder_user_id, status, message, consent_to_share_contact, created_at)'
            )
        : db.from('blood_requests').select('*');

      if (mine && viewerId) {
        query = query.eq('requester_user_id', viewerId);
      } else {
        if (enforceRlsFilter) {
          if (viewerId) {
            query = query.or(`status.in.(active,fulfilled),requester_user_id.eq.${viewerId}`);
          } else {
            query = query.in('status', ['active', 'fulfilled', 'expired']);
          }
        }
        if (validStatus) {
          query = query.eq('status', validStatus);
        } else if (!mine) {
          query = query.in('status', ['active', 'fulfilled', 'expired']);
        }
      }

      if (validBloodGroup) {
        query = query.eq('required_blood_group', validBloodGroup);
      }
      if (district) {
        query = query.ilike('district', `%${district}%`);
      }

      return query.order('created_at', { ascending: false }).limit(50);
    };

    let lastError: { code?: string; message?: string; details?: string; hint?: string } | null = null;

    if (viewerId) {
      const adminViewer = await isUserAdmin(viewerId, req.accessToken);
      const authedClients = [
        userScoped ? { db: userScoped, enforceRlsFilter: false } : null,
        privileged ? { db: privileged, enforceRlsFilter: !adminViewer } : null,
      ].filter((c): c is { db: SupabaseClient; enforceRlsFilter: boolean } => Boolean(c));

      for (const entry of authedClients) {
        let result = await runTableQuery(entry.db, true, entry.enforceRlsFilter);
        if (result.error && !isPermissionDeniedError(result.error)) {
          // If embedded donor_responses relation fails (e.g. missing FK or response permissions), retry core table query
          result = await runTableQuery(entry.db, false, entry.enforceRlsFilter);
        }
        if (!result.error) {
          const rows = ((result.data || []) as Record<string, any>[]).map(sanitizeRequestRow);
          res.json({ requests: rows });
          return;
        }
        lastError = result.error;
        if (!isPermissionDeniedError(result.error)) {
          break;
        }
      }
    } else {
      // Anonymous request: try privileged read (masked before returning) first, then privacy-safe RPC
      if (privileged) {
        let result = await runTableQuery(privileged, true, false);
        if (result.error && !isPermissionDeniedError(result.error)) {
          result = await runTableQuery(privileged, false, false);
        }
        if (!result.error) {
          const rows = ((result.data || []) as Record<string, any>[]).map(sanitizeRequestRow);
          res.json({ requests: rows });
          return;
        }
        lastError = result.error;
      }

      const rpcClients = [privileged, anon].filter((c): c is SupabaseClient => Boolean(c));
      for (const client of rpcClients) {
        const rpcRes = await client.rpc('get_public_blood_requests', {
          p_status: validStatus,
          p_blood_group: validBloodGroup,
          p_district: district || null,
        });
        if (!rpcRes.error) {
          const rows = ((rpcRes.data || []) as Record<string, any>[]).map(sanitizeRequestRow);
          res.json({ requests: rows });
          return;
        }
        lastError = rpcRes.error;
      }
    }

    const permDenied = isPermissionDeniedError(lastError);
    const missingSchemaObj = lastError?.code === 'PGRST202' || lastError?.code === '42P01';
    res.status(permDenied || missingSchemaObj ? 403 : 400).json({
      error:
        permDenied || missingSchemaObj
          ? 'Blood request table permissions or public summary RPC are missing in Supabase. Please run the blood_requests grants/RPC SQL in your Supabase SQL Editor.'
          : formatDbError(lastError, 'Failed to load blood requests.'),
      code: lastError?.code || null,
      details: lastError?.message || null,
      schemaSetupRequired: permDenied || missingSchemaObj,
      requests: [],
    });
  } catch (err) {
    console.error('Fetch blood requests failed:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to load blood requests.',
      requests: [],
    });
  }
});

app.post('/api/requests', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.authUser!;
    const ensured = await ensureProfileExists(user, req.accessToken);
    if (!ensured.ok && ensured.permissionDenied) {
      res.status(403).json({
        error: SCHEMA_PERMISSION_GUIDANCE,
        code: '42501',
        details: ensured.error || null,
        schemaSetupRequired: true,
      });
      return;
    }

    const clients = [getUserScopedClient(req.accessToken!), getPrivilegedClient()].filter(
      (c): c is SupabaseClient => Boolean(c)
    );
    if (clients.length === 0) {
      res.status(503).json({ error: 'Database client unavailable.' });
      return;
    }

    const patientName = sanitizeText(req.body.patient_name, 120);
    const requiredBloodGroup = sanitizeText(req.body.required_blood_group, 5);
    const unitsRequested = Number(req.body.units_requested);
    const hospitalName = sanitizeText(req.body.hospital_name, 160);
    const hospitalLocation = sanitizeText(req.body.hospital_location, 180);
    const state = sanitizeText(req.body.state, 80) || 'Karnataka';
    const district = sanitizeText(req.body.district, 80);
    const villageCity = sanitizeText(req.body.village_city, 120);
    const requiredDate = sanitizeText(req.body.required_date, 20);
    const emergencyPriority = ['critical', 'urgent', 'normal'].includes(req.body.emergency_priority)
      ? req.body.emergency_priority
      : 'urgent';
    const contactPersonName = sanitizeText(req.body.contact_person_name, 120);
    const contactNumber = sanitizeText(req.body.contact_number, 15).replace(/[\s-]/g, '');
    const additionalInfo = sanitizeText(req.body.additional_info, 500);

    if (patientName.length < 2) {
      res.status(400).json({ error: 'Patient name is required.' });
      return;
    }
    if (!BLOOD_GROUPS.has(requiredBloodGroup)) {
      res.status(400).json({ error: 'Valid required blood group must be selected.' });
      return;
    }
    if (!Number.isInteger(unitsRequested) || unitsRequested < 1 || unitsRequested > 20) {
      res.status(400).json({ error: 'Units requested must be between 1 and 20.' });
      return;
    }
    if (!hospitalName || !hospitalLocation || !district) {
      res.status(400).json({ error: 'Hospital name, hospital location, and district are required.' });
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(requiredDate)) {
      res.status(400).json({ error: 'Please select a valid required date.' });
      return;
    }
    if (contactPersonName.length < 2) {
      res.status(400).json({ error: 'Contact person name is required.' });
      return;
    }
    if (!INDIAN_MOBILE_REGEX.test(contactNumber)) {
      res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
      return;
    }

    const insertPayload = {
      requester_user_id: user.id,
      patient_name: patientName,
      required_blood_group: requiredBloodGroup,
      units_requested: unitsRequested,
      hospital_name: hospitalName,
      hospital_location: hospitalLocation,
      state,
      district,
      village_city: villageCity || null,
      required_date: requiredDate,
      emergency_priority: emergencyPriority,
      contact_person_name: contactPersonName,
      contact_number: contactNumber,
      additional_info: additionalInfo || null,
      status: 'active',
    };

    let inserted: Record<string, any> | null = null;
    let workingClient: SupabaseClient | null = null;
    let lastError: { code?: string; message?: string; details?: string; hint?: string } | null = null;

    for (const db of clients) {
      const { data, error } = await db.from('blood_requests').insert(insertPayload).select().single();
      if (!error && data) {
        inserted = data;
        workingClient = db;
        break;
      }
      lastError = error;
      if (!isPermissionDeniedError(error)) {
        break;
      }
    }

    if (!inserted || lastError) {
      const permDenied = isPermissionDeniedError(lastError);
      const code = lastError?.code || null;
      if (code === '23503') {
        res.status(400).json({
          error: 'User profile record is missing in public.profiles. Please save your profile in Account Dashboard first.',
          code,
          details: lastError?.message || null,
        });
        return;
      }
      res.status(permDenied ? 403 : 400).json({
        error: formatDbError(lastError, 'Failed to create blood request.'),
        code,
        details: lastError?.message || null,
        schemaSetupRequired: permDenied,
      });
      return;
    }

    let consentedMatches = 0;
    try {
      const matchClient = getPrivilegedClient() || workingClient;
      if (matchClient) {
        const { count } = await matchClient
          .from('donor_profiles')
          .select('id', { count: 'exact', head: true })
          .eq('verification_status', 'approved')
          .eq('is_available', true)
          .eq('blood_group', requiredBloodGroup)
          .ilike('district', `%${district}%`)
          .eq('data_consent', true);
        consentedMatches = count || 0;
      }
    } catch {
      consentedMatches = 0;
    }

    res.status(201).json({
      request: inserted,
      consentedMatchingDonors: consentedMatches,
      message: 'Emergency blood request posted successfully.',
    });
  } catch (err) {
    console.error('Create blood request failed:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to create blood request.',
    });
  }
});

app.patch('/api/requests/:id/status', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const requestId = sanitizeText(req.params.id, 60);
    const nextStatus = sanitizeText(req.body.status, 20);
    if (!['active', 'fulfilled', 'closed'].includes(nextStatus)) {
      res.status(400).json({ error: 'Invalid status value.' });
      return;
    }

    const clients = [getUserScopedClient(req.accessToken!), getPrivilegedClient()].filter(
      (c): c is SupabaseClient => Boolean(c)
    );
    if (clients.length === 0) {
      res.status(503).json({ error: 'Database client unavailable.' });
      return;
    }

    let existing: { id: string; requester_user_id: string } | null = null;
    let workingClient: SupabaseClient | null = null;
    let lastError: { code?: string; message?: string } | null = null;

    for (const db of clients) {
      const { data, error } = await db
        .from('blood_requests')
        .select('id, requester_user_id')
        .eq('id', requestId)
        .maybeSingle();
      if (!error) {
        existing = data;
        workingClient = db;
        break;
      }
      lastError = error;
      if (!isPermissionDeniedError(error)) {
        break;
      }
    }

    if (lastError && !workingClient) {
      const permDenied = isPermissionDeniedError(lastError);
      res.status(permDenied ? 403 : 400).json({
        error: formatDbError(lastError, 'Failed to look up blood request.'),
        code: lastError.code || null,
        details: lastError.message || null,
        schemaSetupRequired: permDenied,
      });
      return;
    }

    if (!existing || !workingClient) {
      res.status(404).json({ error: 'Blood request not found.' });
      return;
    }

    const admin = await isUserAdmin(req.authUser!.id, req.accessToken);
    if (existing.requester_user_id !== req.authUser!.id && !admin) {
      res.status(403).json({ error: 'Only the request creator or an administrator can update this request.' });
      return;
    }

    const { data, error } = await workingClient
      .from('blood_requests')
      .update({ status: nextStatus })
      .eq('id', requestId)
      .select()
      .single();

    if (error) {
      const permDenied = isPermissionDeniedError(error);
      res.status(permDenied ? 403 : 400).json({
        error: formatDbError(error, 'Failed to update blood request status.'),
        code: error.code || null,
        details: error.message || null,
        schemaSetupRequired: permDenied,
      });
      return;
    }
    res.json({ request: data, message: `Request marked as ${nextStatus}.` });
  } catch (err) {
    console.error('Update request status failed:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to update blood request status.',
    });
  }
});

app.post('/api/requests/:id/respond', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const requestId = sanitizeText(req.params.id, 60);
    const consentToShare = Boolean(req.body.consent_to_share_contact);
    const message = sanitizeText(req.body.message, 400);

    if (!consentToShare) {
      res.status(400).json({
        error: 'Explicit consent to share your contact with the patient coordinator is required before responding.',
      });
      return;
    }

    const clients = [getUserScopedClient(req.accessToken!), getPrivilegedClient()].filter(
      (c): c is SupabaseClient => Boolean(c)
    );
    if (clients.length === 0) {
      res.status(503).json({ error: 'Database client unavailable.' });
      return;
    }

    let workingClient: SupabaseClient | null = null;
    let donor: { id: string; verification_status: string; is_available: boolean } | null = null;
    let lastError: { code?: string; message?: string } | null = null;

    for (const db of clients) {
      const { data, error } = await db
        .from('donor_profiles')
        .select('id, verification_status, is_available')
        .eq('user_id', req.authUser!.id)
        .maybeSingle();
      if (!error) {
        donor = data;
        workingClient = db;
        break;
      }
      lastError = error;
      if (!isPermissionDeniedError(error)) {
        break;
      }
    }

    if (lastError && !workingClient) {
      const permDenied = isPermissionDeniedError(lastError);
      res.status(permDenied ? 403 : 400).json({
        error: formatDbError(lastError, 'Failed to verify donor registration.'),
        code: lastError.code || null,
        details: lastError.message || null,
        schemaSetupRequired: permDenied,
      });
      return;
    }

    if (!donor || !workingClient) {
      res.status(400).json({
        error: 'Please complete your Blood Donor Registration before responding to an emergency request.',
      });
      return;
    }
    if (donor.verification_status !== 'approved') {
      res.status(403).json({
        error: 'Your donor profile is awaiting administrator verification before you can respond to requests.',
      });
      return;
    }

    const { data: bloodReq, error: reqLookupErr } = await workingClient
      .from('blood_requests')
      .select('id, status')
      .eq('id', requestId)
      .maybeSingle();

    if (reqLookupErr) {
      const permDenied = isPermissionDeniedError(reqLookupErr);
      res.status(permDenied ? 403 : 400).json({
        error: formatDbError(reqLookupErr, 'Unable to verify blood request status.'),
        code: reqLookupErr.code || null,
        details: reqLookupErr.message || null,
        schemaSetupRequired: permDenied,
      });
      return;
    }

    if (!bloodReq || bloodReq.status !== 'active') {
      res.status(400).json({ error: 'This blood request is no longer active.' });
      return;
    }

    const { data, error } = await workingClient
      .from('donor_responses')
      .insert({
        request_id: requestId,
        donor_id: donor.id,
        responder_user_id: req.authUser!.id,
        message: message || 'Available to coordinate through an authorized blood bank.',
        consent_to_share_contact: true,
        status: 'pledged',
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        res.status(409).json({
          error: 'You have already responded to this blood request.',
          code: error.code,
        });
        return;
      }
      const permDenied = isPermissionDeniedError(error);
      res.status(permDenied ? 403 : 400).json({
        error: formatDbError(error, 'Failed to submit donor response.'),
        code: error.code || null,
        details: error.message || null,
        schemaSetupRequired: permDenied,
      });
      return;
    }

    res.status(201).json({
      response: data,
      message: 'Your voluntary response has been recorded. Please coordinate final screening at a licensed blood bank.',
    });
  } catch (err) {
    console.error('Donor response failed:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to submit donor response.',
    });
  }
});

// ============================================================================
// PRIVACY-PRESERVING CONTACT REQUESTS & GENERAL CONTACT US
// ============================================================================

app.post('/api/contact-requests', optionalAuth, async (req: AuthedRequest, res: Response) => {
  if (!isSupabaseConfigured()) {
    res.status(503).json({ error: 'Database not configured yet.' });
    return;
  }

  const db = req.accessToken
    ? getPrivilegedClient() || getUserScopedClient(req.accessToken)
    : getPublicClient();
  if (!db) {
    res.status(503).json({ error: 'Database service unavailable.' });
    return;
  }

  try {
    const requestType = req.body.request_type === 'general_inquiry' ? 'general_inquiry' : 'donor_contact';
    const requesterName = sanitizeText(req.body.requester_name, 120);
    const requesterEmail = sanitizeText(req.body.requester_email, 160);
    const requesterPhone = sanitizeText(req.body.requester_phone, 15).replace(/[\s-]/g, '');
    const subject = sanitizeText(req.body.subject, 160);
    const message = sanitizeText(req.body.message, 600);
    const donorId = sanitizeText(req.body.donor_id, 60);

    if (requesterName.length < 2) {
      res.status(400).json({ error: 'Your name is required.' });
      return;
    }
    if (message.length < 5) {
      res.status(400).json({ error: 'Please include a clear message (minimum 5 characters).' });
      return;
    }

    if (requestType === 'donor_contact') {
      if (!req.authUser) {
        res.status(401).json({ error: 'Please sign in to send a donor contact request.' });
        return;
      }
      await ensureProfileExists(req.authUser, req.accessToken);
      if (!donorId) {
        res.status(400).json({ error: 'Donor reference is missing.' });
        return;
      }
      if (!INDIAN_MOBILE_REGEX.test(requesterPhone)) {
        res.status(400).json({ error: 'Please provide a valid 10-digit Indian mobile number so the donor can verify your request.' });
        return;
      }

      const { data: donor } = await db
        .from('donor_profiles')
        .select('id, verification_status, phone_share_consent, whatsapp_consent, mobile_number, display_name')
        .eq('id', donorId)
        .maybeSingle();

      if (!donor || donor.verification_status !== 'approved') {
        res.status(404).json({ error: 'Approved donor profile not found.' });
        return;
      }

      const { data, error } = await db
        .from('contact_requests')
        .insert({
          request_type: 'donor_contact',
          donor_id: donorId,
          requester_user_id: req.authUser.id,
          requester_name: requesterName,
          requester_email: req.authUser.email || requesterEmail || null,
          requester_phone: requesterPhone,
          subject: subject || 'Blood Donation Support Request',
          message,
          donor_approved: false,
          status: 'pending',
        })
        .select()
        .single();

      if (error) {
        res.status(400).json({ error: error.message });
        return;
      }

      res.status(201).json({
        contactRequest: data,
        message: `Contact request sent to ${donor.display_name}. Their phone number remains private unless they approve your request.`,
      });
      return;
    }

    // General Contact Us inquiry
    if (!EMAIL_REGEX.test(requesterEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (requesterPhone && !INDIAN_MOBILE_REGEX.test(requesterPhone)) {
      res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number or leave it blank.' });
      return;
    }

    const { data, error } = await db
      .from('contact_requests')
      .insert({
        request_type: 'general_inquiry',
        requester_user_id: req.authUser?.id || null,
        requester_name: requesterName,
        requester_email: requesterEmail,
        requester_phone: requesterPhone || null,
        subject: subject || 'Community Inquiry',
        message,
        donor_approved: false,
        status: 'pending',
      })
      .select()
      .single();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.status(201).json({
      contactRequest: data,
      message: 'Your inquiry has been submitted to the LifeLink community team.',
    });
  } catch (err) {
    console.error('Contact request submission failed:', err);
    res.status(500).json({ error: 'Failed to submit contact request.' });
  }
});

app.get('/api/contact-requests/inbox', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const db = getPrivilegedClient() || getUserScopedClient(req.accessToken!);
    if (!db) {
      res.status(503).json({ error: 'Database client unavailable.' });
      return;
    }
    const user = req.authUser!;

    const { data: myDonor, error: donorErr } = await db
      .from('donor_profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (donorErr) {
      const permDenied = isPermissionDeniedError(donorErr);
      res.status(permDenied ? 403 : 400).json({
        error: formatDbError(donorErr, 'Failed to verify donor profile for inbox.'),
        code: donorErr.code || null,
        schemaSetupRequired: permDenied,
      });
      return;
    }

    const [incomingRes, outgoingRes] = await Promise.all([
      myDonor
        ? db
            .from('contact_requests')
            .select('*')
            .eq('donor_id', myDonor.id)
            .eq('request_type', 'donor_contact')
            .order('created_at', { ascending: false })
        : Promise.resolve({ data: [], error: null }),
      db
        .from('contact_requests')
        .select(
          'id, donor_id, request_type, subject, message, donor_approved, status, created_at, donor_profiles(display_name, blood_group, district, village_city, mobile_number, phone_share_consent, whatsapp_consent)'
        )
        .eq('requester_user_id', user.id)
        .eq('request_type', 'donor_contact')
        .order('created_at', { ascending: false }),
    ]);

    const queryErr = incomingRes.error || outgoingRes.error;
    if (queryErr) {
      const permDenied = isPermissionDeniedError(queryErr);
      res.status(permDenied ? 403 : 400).json({
        error: formatDbError(queryErr, 'Failed to load contact inbox.'),
        code: queryErr.code || null,
        schemaSetupRequired: permDenied,
      });
      return;
    }

    // Only expose donor mobile_number / Call / WhatsApp to requester IF:
    // 1. The contact request is approved (donor_approved === true && status === 'approved')
    // 2. The donor has explicitly consented to mobile sharing (phone_share_consent === true)
    // 3. A valid 10-digit Indian mobile number is available on the donor profile
    const outgoing = (outgoingRes.data || []).map((item: Record<string, unknown>) => {
      const donorProfile = item.donor_profiles as Record<string, unknown> | null;
      const isApproved = Boolean(item.donor_approved) && item.status === 'approved';
      const hasPhoneConsent = Boolean(donorProfile?.phone_share_consent);
      const hasWhatsappConsent = Boolean(donorProfile?.whatsapp_consent);
      const rawPhone =
        typeof donorProfile?.mobile_number === 'string'
          ? donorProfile.mobile_number.replace(/[\s-]/g, '')
          : '';
      const hasValidPhone = INDIAN_MOBILE_REGEX.test(rawPhone);
      const canCall = isApproved && hasPhoneConsent && hasValidPhone;

      return {
        id: item.id,
        donor_id: item.donor_id,
        subject: item.subject,
        message: item.message,
        donor_approved: Boolean(item.donor_approved),
        status: item.status,
        created_at: item.created_at,
        donor_display_name: donorProfile?.display_name || 'Donor',
        donor_blood_group: donorProfile?.blood_group || '',
        donor_location: donorProfile ? `${donorProfile.village_city}, ${donorProfile.district}` : '',
        phone_share_consent: hasPhoneConsent,
        whatsapp_consent: hasWhatsappConsent,
        has_valid_phone: hasValidPhone,
        can_call: canCall,
        revealed_phone: canCall ? rawPhone : null,
        whatsapp_link: canCall && hasWhatsappConsent ? `https://wa.me/91${rawPhone}` : null,
      };
    });

    res.json({
      incoming: incomingRes.data || [],
      outgoing,
    });
  } catch (err) {
    console.error('Inbox fetch failed:', err);
    res.status(500).json({ error: 'Failed to load contact inbox.' });
  }
});

app.patch('/api/contact-requests/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const id = sanitizeText(req.params.id, 60);
    const decision = req.body.decision === 'approve' ? 'approve' : 'decline';

    const db = getPrivilegedClient() || getUserScopedClient(req.accessToken!);
    if (!db) {
      res.status(503).json({ error: 'Database client unavailable.' });
      return;
    }

    const { data: myDonor, error: donorErr } = await db
      .from('donor_profiles')
      .select('id, phone_share_consent')
      .eq('user_id', req.authUser!.id)
      .maybeSingle();

    if (donorErr) {
      const permDenied = isPermissionDeniedError(donorErr);
      res.status(permDenied ? 403 : 400).json({
        error: formatDbError(donorErr, 'Failed to verify donor profile.'),
        code: donorErr.code || null,
        schemaSetupRequired: permDenied,
      });
      return;
    }

    if (!myDonor) {
      res.status(403).json({ error: 'Donor profile required.' });
      return;
    }

    const { data, error } = await db
      .from('contact_requests')
      .update({
        donor_approved: decision === 'approve',
        status: decision === 'approve' ? 'approved' : 'declined',
      })
      .eq('id', id)
      .eq('donor_id', myDonor.id)
      .select()
      .single();

    if (error || !data) {
      if (isPermissionDeniedError(error)) {
        res.status(403).json({ error: SCHEMA_PERMISSION_GUIDANCE, schemaSetupRequired: true });
        return;
      }
      res.status(404).json({ error: 'Contact request not found.' });
      return;
    }

    const approvedMessage = myDonor.phone_share_consent
      ? 'Contact request approved. The requester can now call, copy, or message your consented number.'
      : 'Contact request approved, but mobile number sharing is currently disabled in your Donor Settings. Enable mobile sharing there if you wish to share your number.';

    res.json({
      contactRequest: data,
      message:
        decision === 'approve'
          ? approvedMessage
          : 'Contact request declined. Your phone number remains private.',
    });
  } catch (err) {
    console.error('Update contact request failed:', err);
    res.status(500).json({ error: 'Failed to update contact request.' });
  }
});

// ============================================================================
// ORGAN DONATION AWARENESS INTEREST (Strictly Educational / NOTTO Guidance)
// ============================================================================

app.post('/api/organ-interest', optionalAuth, async (req: AuthedRequest, res: Response) => {
  if (!isSupabaseConfigured()) {
    res.status(503).json({ error: 'Database not configured yet.' });
    return;
  }

  const db = req.accessToken
    ? getPrivilegedClient() || getUserScopedClient(req.accessToken)
    : getPublicClient();
  if (!db) {
    res.status(503).json({ error: 'Database service unavailable.' });
    return;
  }

  try {
    const fullName = sanitizeText(req.body.full_name, 120);
    const age = Number(req.body.age);
    const email = sanitizeText(req.body.email, 160);
    const mobileNumber = sanitizeText(req.body.mobile_number, 15).replace(/[\s-]/g, '');
    const state = sanitizeText(req.body.state, 80);
    const district = sanitizeText(req.body.district, 80);
    const villageCity = sanitizeText(req.body.village_city, 120);
    const organs = Array.isArray(req.body.organs_of_interest)
      ? req.body.organs_of_interest.map((o: unknown) => sanitizeText(o, 40)).filter(Boolean)
      : [];
    const awarenessNotes = sanitizeText(req.body.awareness_notes, 400);
    const consentGiven = Boolean(req.body.consent_given);

    if (fullName.length < 2) {
      res.status(400).json({ error: 'Full name is required.' });
      return;
    }
    if (!Number.isInteger(age) || age < 18 || age > 100) {
      res.status(400).json({ error: 'Age must be 18 or older to record voluntary organ pledge interest.' });
      return;
    }
    if (!EMAIL_REGEX.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!INDIAN_MOBILE_REGEX.test(mobileNumber)) {
      res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
      return;
    }
    if (!state || !district) {
      res.status(400).json({ error: 'State and district are required.' });
      return;
    }
    if (!consentGiven) {
      res.status(400).json({ error: 'Please acknowledge the voluntary awareness consent statement.' });
      return;
    }

    if (req.authUser) {
      await ensureProfileExists(req.authUser, req.accessToken);
    }

    const { data, error } = await db
      .from('organ_interest')
      .insert({
        user_id: req.authUser?.id || null,
        full_name: fullName,
        age,
        email,
        mobile_number: mobileNumber,
        state,
        district,
        village_city: villageCity || null,
        organs_of_interest: organs,
        awareness_notes: awarenessNotes || null,
        notto_guided: true,
        consent_given: true,
      })
      .select()
      .single();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.status(201).json({
      organInterest: data,
      message:
        'Your voluntary awareness interest has been recorded. Please complete official organ donor registration directly on the Government of India NOTTO portal.',
    });
  } catch (err) {
    console.error('Organ interest submission failed:', err);
    res.status(500).json({ error: 'Failed to record organ awareness interest.' });
  }
});

// ============================================================================
// ADMIN DASHBOARD ROUTES (Protected by requireAuth + requireAdmin)
// ============================================================================

app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req: AuthedRequest, res: Response) => {
  const db = getPrivilegedClient();
  if (!db) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  try {
    await expireOutdatedRequests(db);

    const [
      totalDonors,
      activeDonors,
      pendingDonors,
      reportedDonors,
      totalRequests,
      pendingRequests,
      fulfilledRequests,
      organInterests,
      inquiries,
    ] = await Promise.all([
      db.from('donor_profiles').select('id', { count: 'exact', head: true }),
      db
        .from('donor_profiles')
        .select('id', { count: 'exact', head: true })
        .eq('verification_status', 'approved')
        .eq('is_available', true),
      db.from('donor_profiles').select('id', { count: 'exact', head: true }).eq('verification_status', 'pending'),
      db.from('donor_profiles').select('id', { count: 'exact', head: true }).eq('is_reported', true),
      db.from('blood_requests').select('id', { count: 'exact', head: true }),
      db.from('blood_requests').select('id', { count: 'exact', head: true }).eq('status', 'active'),
      db.from('blood_requests').select('id', { count: 'exact', head: true }).eq('status', 'fulfilled'),
      db.from('organ_interest').select('id', { count: 'exact', head: true }),
      db.from('contact_requests').select('id', { count: 'exact', head: true }).eq('request_type', 'general_inquiry'),
    ]);

    res.json({
      overview: {
        totalDonors: totalDonors.count || 0,
        activeDonors: activeDonors.count || 0,
        pendingDonors: pendingDonors.count || 0,
        reportedDonors: reportedDonors.count || 0,
        totalRequests: totalRequests.count || 0,
        pendingRequests: pendingRequests.count || 0,
        fulfilledRequests: fulfilledRequests.count || 0,
        organInterests: organInterests.count || 0,
        generalInquiries: inquiries.count || 0,
      },
    });
  } catch (err) {
    console.error('Admin overview failed:', err);
    res.status(500).json({ error: 'Failed to load admin overview.' });
  }
});

app.get('/api/admin/donors', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  const db = getPrivilegedClient();
  if (!db) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  try {
    const search = sanitizePostgrestTerm(req.query.search, 100);
    const status = sanitizeText(req.query.status, 30);
    const reportedOnly = req.query.reported === 'true';
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = 10;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = db.from('donor_profiles').select('*', { count: 'exact' });
    if (status && ['pending', 'approved', 'rejected', 'suspended'].includes(status)) {
      query = query.eq('verification_status', status);
    }
    if (reportedOnly) {
      query = query.eq('is_reported', true);
    }
    if (search) {
      query = query.or(
        `full_name.ilike.%${search}%,district.ilike.%${search}%,village_city.ilike.%${search}%,blood_group.ilike.%${search}%`
      );
    }

    const { data, count, error } = await query
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.json({
      donors: data || [],
      total: count || 0,
      page,
      pageSize,
    });
  } catch (err) {
    console.error('Admin donors fetch failed:', err);
    res.status(500).json({ error: 'Failed to fetch donor records.' });
  }
});

app.patch('/api/admin/donors/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  const db = getPrivilegedClient();
  if (!db) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  try {
    const id = sanitizeText(req.params.id, 60);
    const updates: Record<string, unknown> = {};
    if (
      req.body.verification_status &&
      ['pending', 'approved', 'rejected', 'suspended'].includes(req.body.verification_status)
    ) {
      updates.verification_status = req.body.verification_status;
    }
    if (typeof req.body.is_reported === 'boolean') updates.is_reported = req.body.is_reported;
    if (req.body.report_reason !== undefined) updates.report_reason = sanitizeText(req.body.report_reason, 300) || null;
    if (typeof req.body.is_available === 'boolean') updates.is_available = req.body.is_available;

    const { data, error } = await db
      .from('donor_profiles')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }
    res.json({ donor: data, message: 'Donor record updated.' });
  } catch (err) {
    console.error('Admin donor update failed:', err);
    res.status(500).json({ error: 'Failed to update donor record.' });
  }
});

app.get('/api/admin/requests', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  const db = getPrivilegedClient();
  if (!db) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  try {
    await expireOutdatedRequests(db);
    const status = sanitizeText(req.query.status, 20);
    const search = sanitizePostgrestTerm(req.query.search, 100);
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = 10;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = db.from('blood_requests').select('*', { count: 'exact' });
    if (status && ['active', 'fulfilled', 'closed', 'expired'].includes(status)) {
      query = query.eq('status', status);
    }
    if (search) {
      query = query.or(
        `patient_name.ilike.%${search}%,hospital_name.ilike.%${search}%,district.ilike.%${search}%,required_blood_group.ilike.%${search}%`
      );
    }

    const { data, count, error } = await query
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.json({ requests: data || [], total: count || 0, page, pageSize });
  } catch (err) {
    console.error('Admin requests fetch failed:', err);
    res.status(500).json({ error: 'Failed to fetch blood requests.' });
  }
});

app.patch('/api/admin/requests/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  const db = getPrivilegedClient();
  if (!db) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  try {
    const id = sanitizeText(req.params.id, 60);
    const updates: Record<string, unknown> = {};
    if (req.body.status && ['active', 'fulfilled', 'closed', 'expired'].includes(req.body.status)) {
      updates.status = req.body.status;
    }
    if (typeof req.body.is_reported === 'boolean') updates.is_reported = req.body.is_reported;
    if (req.body.report_reason !== undefined) updates.report_reason = sanitizeText(req.body.report_reason, 300) || null;

    const { data, error } = await db
      .from('blood_requests')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }
    res.json({ request: data, message: 'Blood request updated.' });
  } catch (err) {
    console.error('Admin request update failed:', err);
    res.status(500).json({ error: 'Failed to update blood request.' });
  }
});

app.get('/api/admin/inquiries', requireAuth, requireAdmin, async (_req: AuthedRequest, res: Response) => {
  const db = getPrivilegedClient();
  if (!db) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  try {
    const [inquiriesRes, organRes] = await Promise.all([
      db
        .from('contact_requests')
        .select('*')
        .eq('request_type', 'general_inquiry')
        .order('created_at', { ascending: false })
        .limit(50),
      db.from('organ_interest').select('*').order('created_at', { ascending: false }).limit(50),
    ]);

    res.json({
      inquiries: inquiriesRes.data || [],
      organInterests: organRes.data || [],
    });
  } catch (err) {
    console.error('Admin inquiries fetch failed:', err);
    res.status(500).json({ error: 'Failed to load inquiries.' });
  }
});

// Report suspicious donor or request (Authenticated users)
app.post('/api/report', requireAuth, async (req: AuthedRequest, res: Response) => {
  const db = getPrivilegedClient();
  if (!db) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  try {
    const targetType = req.body.target_type === 'request' ? 'request' : 'donor';
    const targetId = sanitizeText(req.body.target_id, 60);
    const reason = sanitizeText(req.body.reason, 300);

    if (!targetId || reason.length < 5) {
      res.status(400).json({ error: 'Please specify a clear reason for reporting.' });
      return;
    }

    const table = targetType === 'request' ? 'blood_requests' : 'donor_profiles';
    const { error } = await db
      .from(table)
      .update({ is_reported: true, report_reason: reason })
      .eq('id', targetId);

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }
    res.json({ message: 'Report submitted for administrator review.' });
  } catch (err) {
    console.error('Report submission failed:', err);
    res.status(500).json({ error: 'Failed to submit report.' });
  }
});

// ============================================================================
// HOSPITAL PORTAL ROUTES (Registration, Staff Dashboard, Super Admin Verify)
// ============================================================================

const HOSPITAL_TYPES = new Set([
  'government',
  'private',
  'trust_ngo',
  'blood_bank',
  'medical_college',
  'phc_chc',
]);
const PIN_CODE_REGEX = /^[1-9]\d{5}$/;
const HOSPITAL_PHONE_REGEX = /^([6-9]\d{9}|0\d{9,11})$/;
const HOSPITAL_SCHEMA_GUIDANCE =
  'Hospital portal tables (hospitals, hospital_staff) or permissions are not set up in Supabase yet. Please run supabase/migrations/002_hospital_portal.sql in your Supabase SQL Editor.';

function isHospitalSchemaMissingError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return (
    isPermissionDeniedError(err) ||
    err.code === '42P01' ||
    err.code === 'PGRST205' ||
    err.code === 'PGRST202' ||
    /does not exist|schema cache/i.test(err.message || '')
  );
}

app.get('/api/hospitals/verified', async (req: Request, res: Response) => {
  if (!isSupabaseConfigured()) {
    res.status(503).json({ error: 'Database not configured yet.', hospitals: [] });
    return;
  }

  const privileged = getPrivilegedClient();
  const anon = getAnonClient();
  const state = sanitizeText(req.query.state, 80);
  const district = sanitizeText(req.query.district, 80);

  try {
    let lastError: { code?: string; message?: string } | null = null;

    if (privileged) {
      let query = privileged
        .from('hospitals')
        .select('id, hospital_name, hospital_type, city, district, state, verification_status, can_publish_inventory, created_at')
        .eq('verification_status', 'approved');
      if (state) query = query.ilike('state', `%${state}%`);
      if (district) query = query.ilike('district', `%${district}%`);

      const { data, error } = await query.order('hospital_name', { ascending: true }).limit(100);
      if (!error) {
        res.json({ hospitals: (data || []).filter((h) => h.verification_status === 'approved') });
        return;
      }
      lastError = error;
    }

    const rpcClients = [privileged, anon].filter((c): c is SupabaseClient => Boolean(c));
    for (const client of rpcClients) {
      const rpcRes = await client.rpc('get_verified_hospitals', {
        p_state: state || null,
        p_district: district || null,
      });
      if (!rpcRes.error) {
        res.json({
          hospitals: ((rpcRes.data || []) as Array<Record<string, unknown>>).filter(
            (h) => h.verification_status === 'approved'
          ),
        });
        return;
      }
      lastError = rpcRes.error;
    }

    const schemaMissing = isHospitalSchemaMissingError(lastError);
    res.status(schemaMissing ? 403 : 400).json({
      error: schemaMissing ? HOSPITAL_SCHEMA_GUIDANCE : lastError?.message || 'Unable to load verified hospitals.',
      code: lastError?.code || null,
      details: lastError?.message || null,
      hospitalSchemaSetupRequired: schemaMissing,
      hospitals: [],
    });
  } catch (err) {
    console.error('Verified hospitals fetch failed:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to load verified hospitals.',
      hospitals: [],
    });
  }
});

app.post('/api/hospitals/register', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.authUser!;
    const ensured = await ensureProfileExists(user, req.accessToken);
    if (!ensured.ok && ensured.permissionDenied) {
      res.status(403).json({
        error: SCHEMA_PERMISSION_GUIDANCE,
        code: '42501',
        details: ensured.error || null,
        schemaSetupRequired: true,
      });
      return;
    }

    const clients = [getUserScopedClient(req.accessToken!), getPrivilegedClient()].filter(
      (c): c is SupabaseClient => Boolean(c)
    );
    if (clients.length === 0) {
      res.status(503).json({ error: 'Database client unavailable.' });
      return;
    }

    const hospitalName = sanitizeText(req.body.hospital_name, 160);
    const registrationNumber = sanitizeText(req.body.registration_number, 80);
    const hospitalType = sanitizeText(req.body.hospital_type, 40);
    const address = sanitizeText(req.body.address, 260);
    const city = sanitizeText(req.body.city, 100);
    const district = sanitizeText(req.body.district, 80);
    const state = sanitizeText(req.body.state, 80) || 'Karnataka';
    const pinCode = sanitizeText(req.body.pin_code, 10).replace(/\s/g, '');
    const officialEmail = sanitizeText(req.body.official_email, 160).toLowerCase();
    const contactNumber = sanitizeText(req.body.contact_number, 18).replace(/[\s-]/g, '');
    const authorizedRepName = sanitizeText(req.body.authorized_rep_name, 120);
    const authorizedRepDesignation = sanitizeText(req.body.authorized_rep_designation, 120);

    if (hospitalName.length < 2) {
      res.status(400).json({ error: 'Hospital name is required (minimum 2 characters).' });
      return;
    }
    if (registrationNumber.length < 3) {
      res.status(400).json({ error: 'Hospital registration or license number is required.' });
      return;
    }
    if (!HOSPITAL_TYPES.has(hospitalType)) {
      res.status(400).json({ error: 'Please select a valid hospital type.' });
      return;
    }
    if (address.length < 5 || city.length < 2 || district.length < 2 || state.length < 2) {
      res.status(400).json({ error: 'Complete address, city, district, and state are required.' });
      return;
    }
    if (!PIN_CODE_REGEX.test(pinCode)) {
      res.status(400).json({ error: 'Please enter a valid 6-digit Indian PIN code.' });
      return;
    }
    if (!EMAIL_REGEX.test(officialEmail)) {
      res.status(400).json({ error: 'Please enter a valid official hospital email address.' });
      return;
    }
    if (!HOSPITAL_PHONE_REGEX.test(contactNumber)) {
      res.status(400).json({
        error: 'Please enter a valid 10-digit Indian mobile number or STD landline starting with 0.',
      });
      return;
    }
    if (authorizedRepName.length < 2 || authorizedRepDesignation.length < 2) {
      res.status(400).json({ error: 'Authorized representative name and designation are required.' });
      return;
    }

    // Check if user already belongs to an active hospital staff record (handles multiple memberships safely)
    for (const db of clients) {
      const existingStaffRes = await db
        .from('hospital_staff')
        .select('id, hospital_id')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1);

      if (!existingStaffRes.error && existingStaffRes.data && existingStaffRes.data.length > 0) {
        res.status(409).json({
          error: 'Your account is already linked to a registered hospital. Open Hospital Portal to view your dashboard.',
          code: 'HOSPITAL_ALREADY_LINKED',
        });
        return;
      }
      if (existingStaffRes.error && !isHospitalSchemaMissingError(existingStaffRes.error)) {
        break;
      }
    }

    const insertPayload = {
      created_by: user.id,
      hospital_name: hospitalName,
      registration_number: registrationNumber,
      hospital_type: hospitalType,
      address,
      city,
      district,
      state,
      pin_code: pinCode,
      official_email: officialEmail,
      contact_number: contactNumber,
      authorized_rep_name: authorizedRepName,
      authorized_rep_designation: authorizedRepDesignation,
      verification_status: 'pending',
      can_publish_inventory: false,
    };

    let insertedHospital: Record<string, any> | null = null;
    let workingClient: SupabaseClient | null = null;
    let lastError: { code?: string; message?: string; details?: string; hint?: string } | null = null;

    for (const db of clients) {
      const { data, error } = await db.from('hospitals').insert(insertPayload).select().single();
      if (!error && data) {
        insertedHospital = data;
        workingClient = db;
        lastError = null;
        break;
      }
      lastError = error;
      if (!isHospitalSchemaMissingError(error)) {
        break;
      }
    }

    if (!insertedHospital || lastError) {
      const code = lastError?.code || null;
      if (code === '23505') {
        res.status(409).json({
          error: 'A hospital with this registration/license number is already registered.',
          code,
          details: lastError?.message || null,
        });
        return;
      }
      const schemaMissing = isHospitalSchemaMissingError(lastError);
      res.status(schemaMissing ? 403 : 400).json({
        error: schemaMissing
          ? HOSPITAL_SCHEMA_GUIDANCE
          : lastError?.message || 'Failed to submit hospital registration.',
        code,
        details: lastError?.message || null,
        hospitalSchemaSetupRequired: schemaMissing,
      });
      return;
    }

    // Read the hospital_admin staff record created automatically by the on_hospital_created trigger
    let staffRecord: Record<string, any> | null = null;
    const lookupClient = getPrivilegedClient() || workingClient;
    if (lookupClient) {
      const staffLookup = await lookupClient
        .from('hospital_staff')
        .select('*')
        .eq('hospital_id', insertedHospital.id)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1);

      if (!staffLookup.error && staffLookup.data && staffLookup.data.length > 0) {
        staffRecord = staffLookup.data[0];
      }
    }

    res.status(201).json({
      hospital: insertedHospital,
      staff: staffRecord,
      message:
        'Hospital registration submitted with status "pending". Super administrator verification is required before publishing blood inventory.',
    });
  } catch (err) {
    console.error('Hospital registration error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to register hospital.',
    });
  }
});

app.get('/api/hospitals/me', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.authUser!;
    const clients = [getUserScopedClient(req.accessToken!), getPrivilegedClient()].filter(
      (c): c is SupabaseClient => Boolean(c)
    );
    if (clients.length === 0) {
      res.status(503).json({ error: 'Database client unavailable.' });
      return;
    }

    const requestedHospitalId = sanitizeText(req.query.hospitalId, 60);
    let staffRecord: Record<string, any> | null = null;
    let hospitalRecord: Record<string, any> | null = null;
    let workingClient: SupabaseClient | null = null;
    let lastError: { code?: string; message?: string } | null = null;

    for (const db of clients) {
      const staffRes = await db
        .from('hospital_staff')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (staffRes.error) {
        lastError = staffRes.error;
        if (isHospitalSchemaMissingError(staffRes.error)) {
          continue;
        }
        break;
      }

      const staffRows = (staffRes.data || []) as Record<string, any>[];
      const matchedStaff =
        (requestedHospitalId ? staffRows.find((row) => row.hospital_id === requestedHospitalId) : undefined) ||
        staffRows[0] ||
        null;

      if (matchedStaff) {
        const hospRes = await db
          .from('hospitals')
          .select('*')
          .eq('id', matchedStaff.hospital_id)
          .maybeSingle();
        if (!hospRes.error && hospRes.data) {
          staffRecord = matchedStaff;
          hospitalRecord = hospRes.data;
          workingClient = db;
          lastError = null;
          break;
        }
        if (hospRes.error) {
          lastError = hospRes.error;
          if (!isHospitalSchemaMissingError(hospRes.error)) break;
          continue;
        }
      } else {
        // Fallback: check if user created a hospital directly
        const createdHospRes = await db
          .from('hospitals')
          .select('*')
          .eq('created_by', user.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (!createdHospRes.error) {
          hospitalRecord = createdHospRes.data || null;
          workingClient = db;
          lastError = null;
          break;
        }
        lastError = createdHospRes.error;
        if (!isHospitalSchemaMissingError(createdHospRes.error)) {
          break;
        }
      }
    }

    if (lastError && !workingClient) {
      const schemaMissing = isHospitalSchemaMissingError(lastError);
      res.status(schemaMissing ? 403 : 400).json({
        error: schemaMissing ? HOSPITAL_SCHEMA_GUIDANCE : lastError.message || 'Unable to load hospital profile.',
        code: lastError.code || null,
        details: lastError.message || null,
        hospitalSchemaSetupRequired: schemaMissing,
      });
      return;
    }

    if (!hospitalRecord) {
      res.json({
        hospital: null,
        staff: null,
        inventorySummary: [],
        emergencyRequests: [],
        hospitalResponses: [],
        notifications: [],
      });
      return;
    }

    const isApprovedHospital = hospitalRecord.verification_status === 'approved';
    const isVerified = isApprovedHospital && Boolean(hospitalRecord.can_publish_inventory);
    const inventorySummary = Array.from(BLOOD_GROUPS).map((bg) => ({
      blood_group: bg,
      units_available: null,
      status: isVerified ? 'not_configured' : 'locked',
    }));

    // Strictly prevent pending, rejected, or suspended hospitals from receiving private patient details
    let emergencyRequests: Record<string, any>[] = [];
    let hospitalResponses: Record<string, any>[] = [];

    if (workingClient) {
      if (isApprovedHospital) {
        const requestClient = getUserScopedClient(req.accessToken!) || workingClient;
        const reqRes = await requestClient
          .from('blood_requests')
          .select('id, requester_user_id, patient_name, required_blood_group, units_requested, hospital_name, hospital_location, state, district, required_date, emergency_priority, status, created_at')
          .in('status', ['active', 'fulfilled'])
          .order('created_at', { ascending: false })
          .limit(20);

        if (!reqRes.error && reqRes.data) {
          const allReqs = reqRes.data as Record<string, any>[];
          const districtLower = String(hospitalRecord.district || '').toLowerCase();
          emergencyRequests = [...allReqs].sort((a, b) => {
            const aMatch = String(a.district || '').toLowerCase() === districtLower ? 0 : 1;
            const bMatch = String(b.district || '').toLowerCase() === districtLower ? 0 : 1;
            return aMatch - bMatch;
          });
        }
      }

      // Responses linked strictly to requests created by this authenticated account
      const ownReqRes = await workingClient
        .from('blood_requests')
        .select('id, required_blood_group, units_requested, hospital_name, status, created_at, donor_responses(id, donor_id, status, message, consent_to_share_contact, created_at)')
        .eq('requester_user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20);

      if (!ownReqRes.error && ownReqRes.data) {
        hospitalResponses = (ownReqRes.data as Record<string, any>[]).flatMap((r) => {
          const resps = Array.isArray(r.donor_responses) ? r.donor_responses : [];
          return resps.map((resp: Record<string, any>) => ({
            id: resp.id,
            request_id: r.id,
            required_blood_group: r.required_blood_group,
            units_requested: r.units_requested,
            request_status: r.status,
            response_status: resp.status,
            message: resp.message,
            created_at: resp.created_at,
          }));
        });
      }
    }

    const districtUrgentCount = emergencyRequests.filter(
      (r) =>
        r.status === 'active' &&
        String(r.district || '').toLowerCase() === String(hospitalRecord.district || '').toLowerCase()
    ).length;

    const notifications: Array<{
      id: string;
      severity: 'info' | 'warning' | 'success' | 'critical';
      title: string;
      message: string;
      created_at: string;
    }> = [];

    if (hospitalRecord.verification_status === 'pending') {
      notifications.push({
        id: 'hosp-status-pending',
        severity: 'warning',
        title: 'Hospital Verification Pending',
        message:
          'Your institution is awaiting review by a LifeLink Super Administrator. Blood inventory publishing remains locked until approved.',
        created_at: hospitalRecord.created_at,
      });
    } else if (hospitalRecord.verification_status === 'approved') {
      notifications.push({
        id: 'hosp-status-approved',
        severity: 'success',
        title: 'Hospital Verified',
        message:
          'Your hospital has been verified by a Super Administrator. Inventory operations will be enabled in the upcoming stock management release.',
        created_at: hospitalRecord.verified_at || hospitalRecord.updated_at,
      });
    } else {
      notifications.push({
        id: 'hosp-status-restricted',
        severity: 'critical',
        title: `Hospital Status: ${String(hospitalRecord.verification_status).toUpperCase()}`,
        message:
          hospitalRecord.verification_notes ||
          'Your hospital account is currently not verified for publishing blood inventory. Contact a LifeLink Super Administrator.',
        created_at: hospitalRecord.verified_at || hospitalRecord.updated_at,
      });
    }

    if (districtUrgentCount > 0) {
      notifications.push({
        id: 'hosp-district-requests',
        severity: 'info',
        title: `${districtUrgentCount} Active Blood Request${districtUrgentCount === 1 ? '' : 's'} in ${hospitalRecord.district}`,
        message: 'Review active community requests in your district under the Emergency Blood Requests tab.',
        created_at: new Date().toISOString(),
      });
    }

    res.json({
      hospital: hospitalRecord,
      staff: staffRecord,
      inventorySummary,
      emergencyRequests,
      hospitalResponses,
      notifications,
    });
  } catch (err) {
    console.error('Fetch hospital dashboard failed:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to load hospital dashboard.',
    });
  }
});

app.patch('/api/hospitals/me', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.authUser!;
    const clients = [getUserScopedClient(req.accessToken!), getPrivilegedClient()].filter(
      (c): c is SupabaseClient => Boolean(c)
    );
    if (clients.length === 0) {
      res.status(503).json({ error: 'Database client unavailable.' });
      return;
    }

    const updates: Record<string, unknown> = {};
    if (req.body.address !== undefined) {
      const address = sanitizeText(req.body.address, 260);
      if (address.length < 5) {
        res.status(400).json({ error: 'Address must be at least 5 characters.' });
        return;
      }
      updates.address = address;
    }
    if (req.body.city !== undefined) {
      const city = sanitizeText(req.body.city, 100);
      if (city.length < 2) {
        res.status(400).json({ error: 'City / town must be at least 2 characters.' });
        return;
      }
      updates.city = city;
    }
    if (req.body.district !== undefined) {
      const district = sanitizeText(req.body.district, 80);
      if (district.length < 2) {
        res.status(400).json({ error: 'District must be at least 2 characters.' });
        return;
      }
      updates.district = district;
    }
    if (req.body.state !== undefined) {
      const state = sanitizeText(req.body.state, 80);
      if (state.length < 2) {
        res.status(400).json({ error: 'State must be at least 2 characters.' });
        return;
      }
      updates.state = state;
    }
    if (req.body.pin_code !== undefined) {
      const pin = sanitizeText(req.body.pin_code, 10).replace(/\s/g, '');
      if (!PIN_CODE_REGEX.test(pin)) {
        res.status(400).json({ error: 'Please enter a valid 6-digit Indian PIN code.' });
        return;
      }
      updates.pin_code = pin;
    }
    if (req.body.official_email !== undefined) {
      const email = sanitizeText(req.body.official_email, 160).toLowerCase();
      if (!EMAIL_REGEX.test(email)) {
        res.status(400).json({ error: 'Please enter a valid official email address.' });
        return;
      }
      updates.official_email = email;
    }
    if (req.body.contact_number !== undefined) {
      const phone = sanitizeText(req.body.contact_number, 18).replace(/[\s-]/g, '');
      if (!HOSPITAL_PHONE_REGEX.test(phone)) {
        res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number or STD landline.' });
        return;
      }
      updates.contact_number = phone;
    }
    if (req.body.authorized_rep_name !== undefined) {
      const rep = sanitizeText(req.body.authorized_rep_name, 120);
      if (rep.length < 2) {
        res.status(400).json({ error: 'Authorized representative name is required.' });
        return;
      }
      updates.authorized_rep_name = rep;
    }
    if (req.body.authorized_rep_designation !== undefined) {
      const desig = sanitizeText(req.body.authorized_rep_designation, 120);
      if (desig.length < 2) {
        res.status(400).json({ error: 'Representative designation is required.' });
        return;
      }
      updates.authorized_rep_designation = desig;
    }

    if (Object.keys(updates).length === 0) {
      res.status(400).json({ error: 'No editable profile fields provided.' });
      return;
    }

    const requestedHospitalId = sanitizeText(req.body.hospital_id, 60);
    let updatedHospital: Record<string, any> | null = null;
    let lastError: { code?: string; message?: string } | null = null;

    for (const db of clients) {
      const staffRes = await db
        .from('hospital_staff')
        .select('hospital_id')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (staffRes.error) {
        lastError = staffRes.error;
        if (isHospitalSchemaMissingError(staffRes.error)) continue;
        break;
      }

      const staffRows = (staffRes.data || []) as Array<{ hospital_id: string }>;
      const targetStaff =
        (requestedHospitalId ? staffRows.find((row) => row.hospital_id === requestedHospitalId) : undefined) ||
        staffRows[0] ||
        null;

      if (!targetStaff) {
        res.status(403).json({ error: 'You are not assigned as active staff for a registered hospital.' });
        return;
      }

      const { data, error } = await db
        .from('hospitals')
        .update(updates)
        .eq('id', targetStaff.hospital_id)
        .select()
        .single();

      if (!error && data) {
        updatedHospital = data;
        lastError = null;
        break;
      }
      lastError = error;
      if (!isHospitalSchemaMissingError(error)) break;
    }

    if (!updatedHospital || lastError) {
      const schemaMissing = isHospitalSchemaMissingError(lastError);
      res.status(schemaMissing ? 403 : 400).json({
        error: schemaMissing ? HOSPITAL_SCHEMA_GUIDANCE : lastError?.message || 'Failed to update hospital profile.',
        code: lastError?.code || null,
        hospitalSchemaSetupRequired: schemaMissing,
      });
      return;
    }

    res.json({ hospital: updatedHospital, message: 'Hospital profile updated successfully.' });
  } catch (err) {
    console.error('Update hospital profile failed:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to update hospital profile.',
    });
  }
});

app.get('/api/admin/hospitals', requireAuth, requireSuperAdmin, async (req: AuthedRequest, res: Response) => {
  const clients = [getPrivilegedClient(), getUserScopedClient(req.accessToken!)].filter(
    (c): c is SupabaseClient => Boolean(c)
  );
  if (clients.length === 0) {
    res.status(503).json({ error: 'Database unavailable.', hospitals: [] });
    return;
  }

  try {
    const status = sanitizeText(req.query.status, 30);
    const search = sanitizePostgrestTerm(req.query.search, 100);
    let lastError: { code?: string; message?: string } | null = null;

    for (const db of clients) {
      let query = db.from('hospitals').select('*');
      if (status && ['pending', 'approved', 'rejected', 'suspended'].includes(status)) {
        query = query.eq('verification_status', status);
      }
      if (search) {
        query = query.or(
          `hospital_name.ilike.%${search}%,registration_number.ilike.%${search}%,city.ilike.%${search}%,district.ilike.%${search}%`
        );
      }
      const { data, error } = await query.order('created_at', { ascending: false }).limit(50);
      if (!error) {
        res.json({ hospitals: data || [] });
        return;
      }
      lastError = error;
      if (!isHospitalSchemaMissingError(error)) break;
    }

    const schemaMissing = isHospitalSchemaMissingError(lastError);
    res.status(schemaMissing ? 403 : 400).json({
      error: schemaMissing ? HOSPITAL_SCHEMA_GUIDANCE : lastError?.message || 'Failed to load hospitals.',
      code: lastError?.code || null,
      hospitalSchemaSetupRequired: schemaMissing,
      hospitals: [],
    });
  } catch (err) {
    console.error('Admin hospitals fetch failed:', err);
    res.status(500).json({ error: 'Failed to load hospitals.', hospitals: [] });
  }
});

app.patch('/api/admin/hospitals/:id/verify', requireAuth, requireSuperAdmin, async (req: AuthedRequest, res: Response) => {
  const clients = [getPrivilegedClient(), getUserScopedClient(req.accessToken!)].filter(
    (c): c is SupabaseClient => Boolean(c)
  );
  if (clients.length === 0) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  try {
    const id = sanitizeText(req.params.id, 60);
    const nextStatus = sanitizeText(req.body.verification_status, 30);
    const notes = sanitizeText(req.body.verification_notes, 400);

    if (!['pending', 'approved', 'rejected', 'suspended'].includes(nextStatus)) {
      res.status(400).json({ error: 'Invalid hospital verification status.' });
      return;
    }

    const updates = {
      verification_status: nextStatus,
      can_publish_inventory: nextStatus === 'approved',
      verification_notes: notes || null,
      verified_by: req.authUser!.id,
      verified_at: new Date().toISOString(),
    };

    let updated: Record<string, any> | null = null;
    let lastError: { code?: string; message?: string } | null = null;

    for (const db of clients) {
      const { data, error } = await db
        .from('hospitals')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (!error && data) {
        updated = data;
        lastError = null;
        break;
      }
      lastError = error;
      if (!isHospitalSchemaMissingError(error)) break;
    }

    if (!updated || lastError) {
      const schemaMissing = isHospitalSchemaMissingError(lastError);
      res.status(schemaMissing ? 403 : 400).json({
        error: schemaMissing ? HOSPITAL_SCHEMA_GUIDANCE : lastError?.message || 'Failed to update hospital verification.',
        code: lastError?.code || null,
        hospitalSchemaSetupRequired: schemaMissing,
      });
      return;
    }

    res.json({
      hospital: updated,
      message: `Hospital status updated to ${nextStatus}.`,
    });
  } catch (err) {
    console.error('Admin hospital verify failed:', err);
    res.status(500).json({ error: 'Failed to update hospital verification.' });
  }
});

// ============================================================================
// VITE DEV MIDDLEWARE & PRODUCTION STATIC SERVING
// ============================================================================

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });

    // When HMR/WebSocket is disabled, keep Vite's DOM/CSS helpers intact while
    // skipping the HMR WebSocket connection that otherwise rejects in proxy iframes.
    app.get('/@vite/client', async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const cleanCode = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR WebSocket connection disabled */'
        );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.send(cleanCode);
      } catch {
        next();
      }
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LifeLink server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start LifeLink server:', err);
  process.exit(1);
});
