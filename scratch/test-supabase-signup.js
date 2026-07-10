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
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

const email = `test.direct.${Date.now()}@example.com`;
console.log('Attempting signup directly with Supabase for:', email);

supabase.auth.signUp({
  email,
  password: 'Password@123',
  options: {
    data: {
      full_name: 'Direct Test',
      role: 'user'
    }
  }
}).then(({ data, error }) => {
  console.log('Data:', data);
  console.log('Error:', error);
  if (error) {
    console.log('Error properties:', Object.getOwnPropertyNames(error));
    console.log('Error message:', error.message);
    console.log('Error status:', error.status);
  }
}).catch(console.error);
