const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '..', '.env.local');
const lines = fs.readFileSync(envPath, 'utf-8').split('\n');
const env = {};
for (const line of lines) {
  const t = line.trim();
  if (t && !t.startsWith('#')) {
    const idx = t.indexOf('=');
    if (idx > 0) env[t.substring(0, idx).trim()] = t.substring(idx + 1).trim();
  }
}

const { createClient } = require('@supabase/supabase-js');
const adminSupabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

const email = `test.admin.${Date.now()}@example.com`;
console.log('Attempting signup via admin client for:', email);

adminSupabase.auth.admin.createUser({
  email,
  password: 'Password@123',
  email_confirm: false,
  user_metadata: {
    full_name: 'Admin Client Created',
    role: 'user'
  }
}).then(async ({ data, error }) => {
  console.log('Data:', data);
  console.log('Error:', error);
  if (data.user) {
    console.log('Successfully created user in Auth! Checking public.users...');
    // wait a moment for trigger
    await new Promise(r => setTimeout(r, 1000));
    const { data: dbUser } = await adminSupabase.from('users').select('*').eq('id', data.user.id).single();
    console.log('DB User:', dbUser);
  }
}).catch(console.error);
