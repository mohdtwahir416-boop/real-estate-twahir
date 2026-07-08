const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

// Parse .env.local manually
const envPath = path.join(__dirname, '..', '.env.local');
const envContent = fs.readFileSync(envPath, 'utf8');
const env = {};
envContent.split('\n').forEach(line => {
  const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    const key = match[1];
    let value = match[2] || '';
    if (value.startsWith('"') && value.endsWith('"')) {
      value = value.substring(1, value.length - 1);
    } else if (value.startsWith("'") && value.endsWith("'")) {
      value = value.substring(1, value.length - 1);
    }
    env[key] = value.trim();
  }
});

const tables = [
  'users',
  'agent_profiles',
  'properties',
  'property_images',
  'favorites',
  'saved_searches',
  'inquiries',
  'messages',
  'notifications',
  'reviews',
  'appointments',
  'organizations',
  'audit_logs',
  'locations',
  'property_views'
];

async function main() {
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const supabase = createClient(url, key);

  console.log('Verifying table existence:');
  for (const table of tables) {
    const { error } = await supabase.from(table).select('*').limit(0);
    if (error) {
      if (error.code === 'P0001' || error.message.includes('does not exist')) {
        console.log(`❌ Table "${table}" DOES NOT EXIST (error: ${error.message})`);
      } else {
        console.log(`⚠️ Table "${table}" returned error but might exist: ${error.message} (${error.code})`);
      }
    } else {
      console.log(`✅ Table "${table}" EXISTS`);
    }
  }
}

main();
