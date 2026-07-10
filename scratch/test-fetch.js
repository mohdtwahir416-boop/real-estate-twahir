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

async function testFetch() {
  const url = `${env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`;
  const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  console.log('Fetching:', url);
  try {
    const resp = await fetch(url, {
      headers: {
        'apikey': key,
        'Authorization': `Bearer ${key}`
      }
    });
    console.log('Status:', resp.status);
    console.log('Headers:', Object.fromEntries(resp.headers.entries()));
    const text = await resp.text();
    console.log('Body:', text);
  } catch (err) {
    console.error('Fetch failed with error:', err);
    if (err.cause) {
      console.error('Error cause:', err.cause);
    }
  }
}

testFetch();
