import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { requireAdmin } from '@/lib/apiAuth';

function getAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

// POST — bulk delete by array of IDs (admin only)
export async function POST(req) {
  const authResult = await requireAdmin(req);
  if (authResult instanceof Response) return authResult;

  try {
    const { ids } = await req.json();
    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'ids array is required' }, { status: 400 });
    }

    // Cap to prevent accidentally deleting everything
    if (ids.length > 500) {
      return NextResponse.json({ error: 'Cannot delete more than 500 records at once' }, { status: 400 });
    }

    const supabase = getAdminClient();
    const { error } = await supabase
      .from('official_students')
      .delete()
      .in('id', ids);

    if (error) throw error;
    return NextResponse.json({ success: true, deleted: ids.length });
  } catch (err) {
    console.error('[official-students bulk-delete]', err);
    return NextResponse.json({ error: 'Failed to delete records' }, { status: 500 });
  }
}
