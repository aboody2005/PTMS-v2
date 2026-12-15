/**
 * POST   /api/users/[id]/reset-token — generate a 6-digit reset code for a user
 * DELETE /api/users/[id]/reset-token — delete (revoke) the user's active reset code
 *
 * Admin-only. The code is generated server-side with Node's crypto module
 * (not the browser), stored in profiles, and returned to the calling admin.
 */
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/apiAuth';
import { issueResetToken, revokeResetToken } from '@/lib/resetToken';

export async function POST(req, { params }) {
  // Only admins can generate reset tokens for other users
  const authResult = await requireAdmin(req);
  if (authResult instanceof Response) return authResult;
  const { supabaseAdmin } = authResult;

  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const issued = await issueResetToken(supabaseAdmin, id);
    if (!issued) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json(
      {
        message: 'Reset token generated successfully',
        resetToken: issued.token,
        resetTokenExpiry: issued.expiry,
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json({ error: 'Failed to generate reset token' }, { status: 500 });
  }
}

export async function DELETE(req, { params }) {
  const authResult = await requireAdmin(req);
  if (authResult instanceof Response) return authResult;
  const { supabaseAdmin } = authResult;

  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const ok = await revokeResetToken(supabaseAdmin, id);
    if (!ok) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Reset token deleted successfully' }, { status: 200 });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to delete reset token' }, { status: 500 });
  }
}
