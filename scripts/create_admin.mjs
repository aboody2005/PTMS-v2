import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing SUPABASE env vars');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const email = process.argv[2] || 'admin@hu.edu.iq';
const password = process.argv[3] || 'Admin@123456';
const name = process.argv[4] || 'مدير النظام (Admin)';

async function createAdmin() {
  console.log(`Creating/Verifying admin user: ${email}...`);

  // Check if user already exists in auth.users
  const { data: userList } = await supabase.auth.admin.listUsers();
  const existing = userList?.users?.find(u => u.email?.toLowerCase() === email.toLowerCase());

  let userId;
  if (existing) {
    console.log(`User already exists with ID: ${existing.id}. Updating password...`);
    userId = existing.id;
    const { error: updateErr } = await supabase.auth.admin.updateUserById(userId, {
      password,
      email_confirm: true,
      user_metadata: { name, role: 'admin' },
    });
    if (updateErr) throw updateErr;
  } else {
    const { data: newUser, error: createErr } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name, role: 'admin' },
    });
    if (createErr) throw createErr;
    userId = newUser.user.id;
    console.log(`Created auth user with ID: ${userId}`);
  }

  // Ensure profile has role 'admin'
  const { error: profileErr } = await supabase
    .from('profiles')
    .upsert({
      id: userId,
      email,
      name,
      role: 'admin',
      is_active: true,
      phone: '07500000000',
    }, { onConflict: 'id' });

  if (profileErr) throw profileErr;

  console.log('--- ADMIN USER READY ---');
  console.log('Email:', email);
  console.log('Password:', password);
  console.log('Role: admin');
  console.log('Name:', name);
}

createAdmin().catch((err) => {
  console.error('Failed to create admin:', err);
  process.exit(1);
});
