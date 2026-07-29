import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { requireAdmin } from '@/lib/apiAuth';

function getAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing Supabase server env vars');
  }
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/** GET /api/locations — public, no auth required (for register page dropdown) */
export async function GET() {
  try {
    const supabaseAdmin = getAdminClient();

    const { data: locations, error } = await supabaseAdmin
      .from('locations')
      .select('*')
      .eq('is_active', true)
      .order('city', { ascending: true })
      .order('name', { ascending: true });

    if (error) {
      return NextResponse.json({ error: 'Failed to fetch locations' }, { status: 500 });
    }

    return NextResponse.json({ locations: locations || [] });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to fetch locations' }, { status: 500 });
  }
}

/** POST /api/locations — create a new location (admin only) */
export async function POST(req) {
  // Only admins can create new pharmacy locations
  const authResult = await requireAdmin(req);
  if (authResult instanceof Response) return authResult;

  try {
    const body = await req.json();
    const { name, city, region } = body;

    if (!city || !city.trim()) {
      return NextResponse.json({ error: 'City is required' }, { status: 400 });
    }

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Location name is required' }, { status: 400 });
    }

    const supabaseAdmin = getAdminClient();

    const { data: location, error } = await supabaseAdmin
      .from('locations')
      .insert({ name: name.trim() || region || city, city: city.trim(), region: region || '' })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: 'Failed to create location' }, { status: 500 });
    }

    return NextResponse.json({ location }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to create location' }, { status: 500 });
  }
}
