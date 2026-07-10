const fs = require('fs');
const path = require('path');

// Parse .env.local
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

async function checkAndApply() {
  const { createClient } = require('@supabase/supabase-js');
  const supabase = createClient(url, key);
  
  console.log('Checking table existence...');
  const tables = ['saved_searches', 'messages', 'reviews', 'appointments'];
  const missing = [];
  
  for (const t of tables) {
    const res = await fetch(url + '/rest/v1/' + t + '?limit=0', {
      headers: { 'apikey': key, 'Authorization': 'Bearer ' + key }
    });
    const exists = res.status === 200;
    console.log(t + ': ' + (exists ? 'EXISTS' : 'MISSING (' + res.status + ')'));
    if (!exists) missing.push(t);
  }
  
  if (missing.length === 0) {
    console.log('\nAll tables exist! No migration needed.');
    return;
  }
  
  console.log('\nMissing tables: ' + missing.join(', '));
  console.log('\nAttempting to apply via Supabase Admin API...');
  
  // Try Supabase Management API
  const projectRef = url.replace('https://', '').split('.')[0];
  const migrationSql = fs.readFileSync(
    path.join(__dirname, '..', 'supabase', 'migrations', '005_apply_missing.sql'),
    'utf-8'
  );
  
  // Try different endpoints
  const endpoints = [
    url.replace('.supabase.co', '.supabase.co') + '/pg_meta/v0/query',
    'https://api.supabase.com/v1/projects/' + projectRef + '/database/query',
  ];
  
  for (const endpoint of endpoints) {
    console.log('Trying: ' + endpoint);
    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'apikey': key,
          'Authorization': 'Bearer ' + key,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query: migrationSql })
      });
      const text = await resp.text();
      console.log('Status:', resp.status, text.substring(0, 300));
      if (resp.ok) {
        console.log('SUCCESS: Migration applied!');
        break;
      }
    } catch(e) {
      console.log('Error:', e.message);
    }
  }
}

checkAndApply().catch(console.error);
