const fs = require('fs');
const path = require('path');

const originalFetch = globalThis.fetch;
globalThis.fetch = function(url, options) {
  console.log('--- OVERRIDDEN FETCH CALLED ---');
  console.log('URL:', url);
  console.log('Headers:', options ? options.headers : 'none');
  console.log('Method:', options ? options.method : 'GET');
  console.log('Body:', options ? options.body : 'none');
  
  return originalFetch(url, options).then(async resp => {
    console.log('Response status:', resp.status);
    console.log('Response headers:', Object.fromEntries(resp.headers.entries()));
    const clone = resp.clone();
    try {
      const text = await clone.text();
      console.log('Response body:', text);
    } catch (e) {
      console.log('Could not read response body:', e.message);
    }
    return resp;
  }).catch(err => {
    console.error('Fetch network/local error:', err);
    throw err;
  });
};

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

const email = `test.detailed.${Date.now()}@example.com`;
console.log('Signup email:', email);

supabase.auth.signUp({
  email,
  password: 'Password@123',
  options: {
    data: {
      full_name: 'Detailed Test',
      role: 'user'
    }
  }
}).then(({ data, error }) => {
  console.log('Sign up completed.');
  console.log('Data:', data);
  console.log('Error:', error);
}).catch(err => {
  console.error('Unhandled rejection:', err);
});
