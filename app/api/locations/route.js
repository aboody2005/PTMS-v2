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

/** POST /api/locations — create a new location (accessible during registration and admin) */
export async function POST(req) {
  try {
    const body = await req.json();
    const { name, city, region } = body;

    const trimmedCity = String(city || '').trim();
    const trimmedName = String(name || '').trim();

    if (!trimmedCity || trimmedCity.length < 2) {
      return NextResponse.json({ error: 'City is required' }, { status: 400 });
    }

    if (!trimmedName || trimmedName.length < 2) {
      return NextResponse.json({ error: 'Location name is required' }, { status: 400 });
    }

    const supabaseAdmin = getAdminClient();

    // Check if an identical location already exists in this city to prevent duplicates
    const { data: existing } = await supabaseAdmin
      .from('locations')
      .select('*')
      .ilike('city', trimmedCity)
      .ilike('name', trimmedName)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ location: existing }, { status: 200 });
    }

    const { data: location, error } = await supabaseAdmin
      .from('locations')
      .insert({
        name: trimmedName,
        city: trimmedCity,
        region: (region || '').trim(),
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: 'Failed to create location' }, { status: 500 });
    }

    return NextResponse.json({ location }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Failed to create location' }, { status: 500 });
  }
}
