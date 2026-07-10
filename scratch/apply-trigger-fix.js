const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '..', '.env.local');
const envContent = fs.readFileSync(envPath, 'utf-8');
const envVars = {};
envContent.split('\n').forEach(line => {
  const t = line.trim();
  if (t && !t.startsWith('#')) {
    const idx = t.indexOf('=');
    if (idx > 0) {
      envVars[t.substring(0, idx).trim()] = t.substring(idx+1).trim();
    }
  }
});

const url = envVars.NEXT_PUBLIC_SUPABASE_URL;
const key = envVars.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error("Missing credentials in .env.local");
  process.exit(1);
}

const sqlPath = path.join(__dirname, '..', 'supabase', 'migrations', '006_fix_trigger.sql');
const migrationSql = fs.readFileSync(sqlPath, 'utf-8');

async function run() {
  const projectRef = url.replace('https://', '').split('.')[0];
  const endpoints = [
    `${url}/pg_meta/v0/query`,
    `https://api.supabase.com/v1/projects/${projectRef}/database/query`
  ];

  console.log('Attempting to apply SQL fix for trigger...');
  
  for (const endpoint of endpoints) {
    console.log(`Trying endpoint: ${endpoint}`);
    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'apikey': key,
          'Authorization': `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query: migrationSql })
      });
      const text = await resp.text();
      console.log('Status:', resp.status);
      console.log('Response:', text.substring(0, 500));
      if (resp.ok) {
        console.log('🎉 SUCCESS: Trigger fix migration applied successfully!');
        return;
      }
    } catch (e) {
      console.error('Fetch error:', e.message);
    }
  }
  
  console.log('\n❌ Failed to apply trigger fix programmatically via API.');
  console.log('This is expected on production/live Supabase instances where direct pg_meta/query is disabled.');
}

run().catch(console.error);
