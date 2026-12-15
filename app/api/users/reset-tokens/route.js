/**
 * GET /api/users/reset-tokens
 *
 * Admin-only. Returns every currently valid (non-expired) 6-digit reset code
 * so the Users page can show it under the matching user. Expired codes are
 * deleted from the database as part of this call.
 */
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/apiAuth';
import { listActiveResetTokens } from '@/lib/resetToken';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const authResult = await requireAdmin(req);
  if (authResult instanceof Response) return authResult;
  const { supabaseAdmin } = authResult;

  try {
    const tokens = await listActiveResetTokens(supabaseAdmin);
    return NextResponse.json(
      {
        tokens: tokens.map((t) => ({
          userId: t.id,
          resetToken: t.token,
          resetTokenExpiry: t.expiry,
        })),
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return NextResponse.json({ error: 'Failed to load reset codes' }, { status: 500 });
  }
}
