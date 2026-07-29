/**
 * apiAuth.js — Server-side authentication helpers for API routes.
 *
 * Import and use requireAdmin() at the top of any API route handler
 * that should be restricted to authenticated admin users only.
 */
import { createClient } from '@supabase/supabase-js';

/**
 * Verifies the caller is an authenticated, active admin.
 *
 * @param {Request} req - The incoming Next.js Request object.
 * @returns {{ user, supabaseAdmin } | NextResponse} — Returns the verified user
 *   and an admin Supabase client on success, or a NextResponse error on failure.
 *
 * Usage:
 *   const result = await requireAdmin(req);
 *   if (result instanceof Response) return result;   // auth failed — return early
 *   const { supabaseAdmin } = result;                // proceed with admin client
 */
export async function requireAdmin(req) {
  const { NextResponse } = await import('next/server');

  // 1. Extract Bearer token from Authorization header
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const token = authHeader.substring(7);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
    return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
  }

  // 2. Verify the token belongs to a real, active Supabase session
  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false },
  });
  const { data: { user }, error: authError } = await userClient.auth.getUser(token);
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // 3. Look up the profile using the service role (bypasses RLS for the lookup itself)
  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: profile, error: profileError } = await supabaseAdmin
    .from('profiles')
    .select('role, is_active')
    .eq('id', user.id)
    .single();

  if (profileError || !profile || profile.role !== 'admin' || !profile.is_active) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  return { user, supabaseAdmin };
}

/**
 * Simple in-memory rate limiter keyed by IP address.
 * Limits each IP to `maxRequests` per `windowMs` milliseconds.
 *
 * @param {Request} req
 * @param {object} store    - A module-level Map used as the counter store
 * @param {number} maxRequests
 * @param {number} windowMs
 * @returns {NextResponse | null} — Returns a 429 response if rate-limited, else null
 */
export async function checkRateLimit(req, store, maxRequests = 5, windowMs = 60_000) {
  const { NextResponse } = await import('next/server');

  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    req.headers.get('x-real-ip') ||
    'unknown';

  const now = Date.now();
  const entry = store.get(ip) || { count: 0, resetAt: now + windowMs };

  if (now > entry.resetAt) {
    // Window expired — reset
    entry.count = 1;
    entry.resetAt = now + windowMs;
  } else {
    entry.count += 1;
  }

  store.set(ip, entry);

  if (entry.count > maxRequests) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { status: 429 }
    );
  }

  return null;
}
