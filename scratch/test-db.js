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

async function main() {
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  
  console.log('Connecting to Supabase at:', url);
  if (!url || !key) {
    console.error('Missing env configuration!');
    process.exit(1);
  }

  const supabase = createClient(url, key);

  console.log('Testing organizations table...');
  const { data: orgs, error: orgsError } = await supabase.from('organizations').select('*').limit(1);
  if (orgsError) {
    console.error('Error fetching organizations:', orgsError.message);
  } else {
    console.log('Success! Fetch orgs:', orgs);
  }

  console.log('Testing users table...');
  const { data: users, error: usersError } = await supabase.from('users').select('*').limit(1);
  if (usersError) {
    console.error('Error fetching users:', usersError.message);
  } else {
    console.log('Success! Fetch users:', users);
  }
}

main();
