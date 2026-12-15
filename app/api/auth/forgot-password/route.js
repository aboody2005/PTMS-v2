/**
 * POST /api/auth/forgot-password
 *
 * Public endpoint: generates a password reset token for a user by email.
 * The token is generated server-side (not in the browser) and stored in
 * the profiles table. The response is intentionally vague to prevent
 * email enumeration.
 *
 * The token must be retrieved from the admin (not emailed) and then used
 * on the forgot-password page to reset the password.
 */
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { checkRateLimit } from '@/lib/apiAuth';
import { issueResetToken } from '@/lib/resetToken';

// In-memory rate limit store (module-level)
const forgotPasswordRateLimitStore = new Map();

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

// Standard vague response — always return this regardless of whether email exists
const VAGUE_RESPONSE = {
  message: 'If the email is registered, a reset token has been generated. Please contact your administrator to retrieve it.',
};

export async function POST(req) {
  // Rate limiting: max 5 forgot-password requests per IP per 15 minutes
  const rateLimitResult = await checkRateLimit(req, forgotPasswordRateLimitStore, 5, 900_000);
  if (rateLimitResult) return rateLimitResult;

  try {
    const body = await req.json();
    const { email } = body;

    if (!email || typeof email !== 'string') {
      // Return vague response even for missing email to prevent probing
      return NextResponse.json(VAGUE_RESPONSE);
    }

    const supabaseAdmin = getAdminClient();

    // Look up profile by email (using service role to bypass RLS)
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('email', email.toLowerCase().trim())
      .maybeSingle();

    if (!profile) {
      // Return vague response — don't reveal whether email exists
      return NextResponse.json(VAGUE_RESPONSE);
    }

    // Generate a unique 6-digit code server-side (retrieved from the admin)
    await issueResetToken(supabaseAdmin, profile.id);

    return NextResponse.json(VAGUE_RESPONSE);
  } catch (err) {
    // Return vague response even on error
    return NextResponse.json(VAGUE_RESPONSE);
  }
}
