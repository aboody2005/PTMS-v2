/**
 * POST /api/users/[id]/reset-token
 *
 * Admin-only endpoint to generate a password reset token for a specific user.
 * The token is generated server-side using Node's crypto module (not the browser),
 * stored in profiles, and returned to the calling admin.
 */
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { requireAdmin } from '@/lib/apiAuth';
import { randomBytes } from 'crypto';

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

export async function POST(req, { params }) {
  // Only admins can generate reset tokens for other users
  const authResult = await requireAdmin(req);
  if (authResult instanceof Response) return authResult;

  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    // Generate a cryptographically secure token server-side
    const token = randomBytes(32).toString('hex');
    const expiry = new Date(Date.now() + 3_600_000).toISOString(); // 1 hour

    const supabaseAdmin = getAdminClient();

    const { data, error } = await supabaseAdmin
      .from('profiles')
      .update({
        reset_token: token,
        reset_token_expiry: expiry,
      })
      .eq('id', id)
      .select('id')
      .single();

    if (error || !data) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json(
      {
        message: 'Reset token generated successfully',
        resetToken: token,
        resetTokenExpiry: expiry,
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json({ error: 'Failed to generate reset token' }, { status: 500 });
  }
}
