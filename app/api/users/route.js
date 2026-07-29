/**
 * POST /api/users — Admin-only user creation endpoint.
 *
 * This route allows authenticated admins to create users with any role
 * (student, teacher, admin). It is protected by requireAdmin() so only
 * verified admins can call it.
 *
 * Self-registration (unauthenticated) must use POST /api/auth/register,
 * which always creates 'student' accounts and enforces the official student list.
 */
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { requireAdmin } from '@/lib/apiAuth';

function getAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY on server');
  }

  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

const ALLOWED_ROLES = ['student', 'teacher', 'admin'];

export async function POST(req) {
  // Verify the caller is an authenticated, active admin
  const authResult = await requireAdmin(req);
  if (authResult instanceof Response) return authResult;

  try {
    const body = await req.json();
    const { name, email, password, role, phone, gender } = body;

    // ── Required fields ───────────────────────────────────────────────────────
    if (!email || !password || !name) {
      return NextResponse.json({ error: 'Name, email, and password are required' }, { status: 400 });
    }

    // ── Password length ───────────────────────────────────────────────────────
    if (password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters' },
        { status: 400 }
      );
    }

    // ── Role validation ───────────────────────────────────────────────────────
    const targetRole = ALLOWED_ROLES.includes(role) ? role : 'student';

    // ── Name validation ───────────────────────────────────────────────────────
    const trimmedName = String(name).trim();
    if (!trimmedName || trimmedName.length < 2) {
      return NextResponse.json({ error: 'Name must be at least 2 characters' }, { status: 400 });
    }
    if (trimmedName.length > 200) {
      return NextResponse.json({ error: 'Name is too long' }, { status: 400 });
    }

    const supabaseAdmin = getAdminClient();

    // ── Create the auth user ──────────────────────────────────────────────────
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name: trimmedName, role: targetRole },
    });

    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 400 });
    }

    const userId = authData.user.id;

    // ── Upsert profile ────────────────────────────────────────────────────────
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .upsert(
        {
          id: userId,
          email,
          name: trimmedName,
          role: targetRole,
          phone: phone || '',
          gender: gender || '',
        },
        { onConflict: 'id' }
      );

    if (profileError) {
      // Non-fatal — trigger may have already created the profile
    }

    return NextResponse.json(
      { user: { id: userId, email, name: trimmedName, role: targetRole } },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json({ error: 'User creation failed' }, { status: 500 });
  }
}
