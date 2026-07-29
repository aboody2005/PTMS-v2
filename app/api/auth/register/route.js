import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { checkRateLimit } from '@/lib/apiAuth';

// In-memory rate limit store (module-level, persists across requests in the same process)
const registrationRateLimitStore = new Map();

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

export async function POST(req) {
  // Rate limiting: max 5 registration attempts per IP per 10 minutes
  const rateLimitResult = await checkRateLimit(req, registrationRateLimitStore, 5, 600_000);
  if (rateLimitResult) return rateLimitResult;

  try {
    const body = await req.json();
    const { name, email, password, phone, gender, locationId } = body;

    // ── Basic required field checks ───────────────────────────────────────────

    if (!email || !password || !name) {
      return NextResponse.json({ error: 'Name, email, and password are required' }, { status: 400 });
    }

    // ── SECURITY: Enforce `student` role for all self-registrations ───────────
    // The `role` field from the request body is intentionally ignored here.
    // Only admins can create teacher or admin accounts (via the admin users page
    // which calls a separate authenticated flow).
    const targetRole = 'student';

    // ── Password length (enforced server-side) ────────────────────────────────
    if (password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters' },
        { status: 400 }
      );
    }

    // ── Name validation ───────────────────────────────────────────────────────
    const trimmedName = String(name).trim();
    if (!trimmedName || trimmedName.length < 3) {
      return NextResponse.json({ error: 'Name must be at least 3 characters' }, { status: 400 });
    }
    if (trimmedName.length > 200) {
      return NextResponse.json({ error: 'Name is too long' }, { status: 400 });
    }

    // ── Phone: required, must be 07XXXXXXXXX (11 digits) ─────────────────────
    if (!phone || !/^07\d{9}$/.test(phone)) {
      return NextResponse.json(
        { error: 'رقم الهاتف مطلوب ويجب أن يبدأ بـ 07 ويتكون من 11 رقماً' },
        { status: 400 }
      );
    }

    // ── Email: must be a university email ─────────────────────────────────────
    if (!email.toLowerCase().endsWith('@hu.edu.iq')) {
      return NextResponse.json(
        { error: 'البريد الإلكتروني يجب أن ينتهي بـ @hu.edu.iq' },
        { status: 400 }
      );
    }

    // ── Email: must contain only ASCII (English) characters ───────────────────
    if (/[^\x00-\x7F]/.test(email)) {
      return NextResponse.json(
        { error: 'البريد الإلكتروني يجب أن يحتوي على أحرف إنجليزية فقط' },
        { status: 400 }
      );
    }

    const supabaseAdmin = getAdminClient();

    // ── 1. Validate name against official_students ────────────────────────────
    const { data: match, error: matchError } = await supabaseAdmin
      .from('official_students')
      .select('id, name, is_registered')
      .ilike('name', trimmedName)
      .maybeSingle();

    if (matchError || !match) {
      return NextResponse.json(
        { error: 'اسمك غير موجود في قائمة الطلبة الرسمية. تواصل مع إدارة الجامعة.' },
        { status: 400 }
      );
    }

    if (match.is_registered) {
      return NextResponse.json(
        { error: 'هذا الاسم مسجّل مسبقاً. إذا كان الحساب لك فتواصل مع الإدارة.' },
        { status: 400 }
      );
    }

    // ── 2. Create the auth user ───────────────────────────────────────────────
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

    // ── 3. Upsert profile ─────────────────────────────────────────────────────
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
      // Don't fail the whole registration — the trigger may still fix it
    }

    // ── 4. If student, set locationId on the students row ─────────────────────
    if (locationId) {
      let studentUpdated = false;
      for (let attempt = 0; attempt < 4; attempt++) {
        if (attempt > 0) {
          await new Promise((r) => setTimeout(r, 50));
        }

        const { data, error: studentError } = await supabaseAdmin
          .from('students')
          .update({ location_id: locationId })
          .eq('user_id', userId)
          .select('id');

        if (!studentError && data && data.length > 0) {
          studentUpdated = true;
          break;
        }
      }

      if (!studentUpdated) {
        // Last resort: insert the student row directly
        await supabaseAdmin
          .from('students')
          .insert({ user_id: userId, location_id: locationId });
      }
    }

    // ── 5. Sync official_students — mark the matching row as registered ────────
    try {
      await supabaseAdmin
        .from('official_students')
        .update({
          is_registered: true,
          registered_at: new Date().toISOString(),
          linked_user_id: userId,
        })
        .eq('id', match.id);
    } catch (syncErr) {
      // Non-fatal
    }

    return NextResponse.json(
      { user: { id: userId, email, name: trimmedName, role: targetRole } },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json({ error: 'Registration failed' }, { status: 500 });
  }
}
